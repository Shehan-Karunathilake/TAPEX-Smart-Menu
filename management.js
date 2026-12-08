// TAPEX — Shared food/category management, Step 08.7
// Loaded before categories.js and admin.js. Existing auth remains in admin.js.
const mg = id => document.getElementById(id);
let adminFoods = [], adminCategories = [];
let managementBusy = false, managementSession = 0;
let previewObjectUrl = null;
const imageTypes = {"image/jpeg":"jpg", "image/png":"png", "image/webp":"webp"};
const menuLabels = {main:"Main Menu", breakfast:"Breakfast Menu"};
const categorySection = c => c.menu_section || "main";
const normalizeAdmin = value => String(value ?? "").normalize("NFKC").trim().toLowerCase();
const byOrder = (a,b) => a.sort_order-b.sort_order || a.name_en.localeCompare(b.name_en) || a.id.localeCompare(b.id);
const priceText = price => "LKR " + Number(price).toLocaleString("en-LK", {maximumFractionDigits:2});

function node(tag, className = "", text = "") {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text;
    return el;
}
function statusMessage(id, text, success = false) {
    const el = mg(id);
    el.textContent = text;
    el.style.color = success ? "#32d6a1" : "#ffaaaa";
}
function managementMessage(text, success = false) {
    statusMessage("managementMessage", text, success);
}
function isCurrentManagement(ctx) {
    return activeRestaurant?.id === ctx.restaurantId && managementSession === ctx.session;
}
function ensureCurrentManagement(ctx) {
    if (!isCurrentManagement(ctx)) throw new Error("Session changed. Please sign in again.");
}
function setManagementBusy(busy) {
    managementBusy = busy;
    ["foodFields","categoryFields","addFoodButton","addCategoryButton","logoutButton","adminSearch","foodSectionFilter","categoryFilter"].forEach(id => { mg(id).disabled = busy; });
    document.querySelectorAll("#foodList button,#categoryList button").forEach(b => { b.disabled = busy; });
}
async function runManagementAction(action, messageId = "managementMessage") {
    if (managementBusy || !activeRestaurant) return;
    const ctx = {restaurantId:activeRestaurant.id, session:managementSession};
    setManagementBusy(true);
    statusMessage(messageId, "");
    try { await action(ctx); }
    catch (error) {
        if (isCurrentManagement(ctx)) statusMessage(messageId, error?.message || "Operation failed. Please try again.");
    } finally {
        if (isCurrentManagement(ctx)) {
            setManagementBusy(false);
            mg("saveFoodButton").textContent = "Save Food Item";
            mg("saveCategoryButton").textContent = "Save Category";
            mg("translateButton").textContent = "Generate Translations";
            mg("translateCategoryButton").textContent = "Generate Translations";
        }
    }
}
async function fetchManagementRows(table, ctx) {
    const rows = [], size = 200;
    for (let offset = 0; ; offset += size) {
        const {data,error} = await db.from(table).select("*")
            .eq("restaurant_id",ctx.restaurantId)
            .order("sort_order").order("name_en").order("id")
            .range(offset,offset+size-1);
        ensureCurrentManagement(ctx);
        if (error) throw error;
        rows.push(...(data || []));
        if (!data || data.length < size) return rows;
    }
}
async function loadManagement(ctx) {
    ensureCurrentManagement(ctx);
    const [categories,foods] = await Promise.all([
        fetchManagementRows("categories",ctx), fetchManagementRows("menu_items",ctx)
    ]);
    ensureCurrentManagement(ctx);
    adminCategories = categories;
    adminFoods = foods;
    renderCategoryOptions();
    renderAdminFoods();
    window.renderCategoryManagement();
}
async function refreshAfterSave(ctx, text, messageId = "managementMessage") {
    try {
        await loadManagement(ctx);
        ensureCurrentManagement(ctx);
        statusMessage(messageId,text,true);
    } catch (error) {
        if (isCurrentManagement(ctx)) statusMessage(messageId,"Change saved, but refresh failed. Reload the dashboard.");
    }
}
function formIsOpen() {
    return !mg("foodFormSection").hidden || !mg("categoryFormSection").hidden;
}
function mayOpenEditor(messageId) {
    if (managementBusy || !activeRestaurant) return false;
    if (formIsOpen()) {
        statusMessage(messageId,"Please save or cancel the open editor first.");
        return false;
    }
    return true;
}
function createActionButton(text, className, action) {
    const b = node("button",className,text);
    b.type = "button";
    b.disabled = managementBusy;
    b.addEventListener("click",() => { if (!managementBusy && activeRestaurant) action(); });
    return b;
}
function validImageUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
    } catch { return null; }
}
function validateEnglishName(value) {
    const text = value.trim();
    if (!text || text.length > 150 || new TextEncoder().encode(text).length > 500) {
        throw new Error("Enter an English name up to 150 characters and 500 UTF-8 bytes.");
    }
    return text;
}

// Shared translation controller. Keeps existing translations unless English changes.
function createNameTranslator(ids) {
    let source = "";
    const en = mg(ids.en), ru = mg(ids.ru), zh = mg(ids.zh);
    const status = (text, ok=false) => statusMessage(ids.status,text,ok);
    const ready = () => !!ru.value.trim() && !!zh.value.trim();
    en.addEventListener("input",() => {
        if (en.value.trim() !== source) {
            source = ""; ru.value = ""; zh.value = "";
            status("Translations will be generated when saving.",true);
        }
    });
    [ru,zh].forEach(el => el.addEventListener("input",() => {
        source = ready() ? en.value.trim() : "";
        status(ready() ? "Translations ready to save." : "Enter both translations or generate them.",true);
    }));
    async function generate(ctx) {
        ensureCurrentManagement(ctx);
        const text = validateEnglishName(en.value);
        mg(ids.button).textContent = "Translating...";
        status("Generating Russian and Chinese translations...",true);
        try {
            const {data,error} = await db.functions.invoke("translate-food", {body:{text,restaurant_id:ctx.restaurantId}});
            ensureCurrentManagement(ctx);
            if (error) {
                let message = error.message || "Translation request failed.";
                try { const body = await error.context.json(); if (typeof body?.error === "string") message = body.error; } catch {}
                ensureCurrentManagement(ctx);
                throw new Error(message);
            }
            if (data?.name_en !== text || [data.name_ru,data.name_zh].some(v => typeof v !== "string" || !v.trim() || v.length > 500)) {
                throw new Error("Invalid translation response. Enter translations manually or retry.");
            }
            ru.value = data.name_ru.trim(); zh.value = data.name_zh.trim(); source = text;
            status("Translations generated. Please review them.",true);
        } catch (error) {
            if (isCurrentManagement(ctx)) { status(error.message || "Translation failed."); mg(ids.details).open = true; }
            throw error;
        } finally { if (isCurrentManagement(ctx)) mg(ids.button).textContent = "Generate Translations"; }
    }
    mg(ids.button).addEventListener("click",() => runManagementAction(async ctx => {
        await generate(ctx); ensureCurrentManagement(ctx); mg(ids.details).open = true;
    },ids.message));
    return {
        reset(item) {
            en.value = item?.name_en || ""; ru.value = item?.name_ru || ""; zh.value = item?.name_zh || "";
            source = ready() ? en.value.trim() : "";
            mg(ids.details).open = false;
            status(item && ready() ? "Existing translations preserved." : "",true);
        },
        async values(ctx) {
            const name_en = validateEnglishName(en.value);
            if (source !== name_en || !ready()) await generate(ctx);
            ensureCurrentManagement(ctx);
            const name_ru = ru.value.trim(), name_zh = zh.value.trim();
            if (!ready() || name_ru.length > 500 || name_zh.length > 500) throw new Error("Enter valid Russian and Chinese translations.");
            return {name_en,name_ru,name_zh};
        }
    };
}
const foodTranslator = createNameTranslator({en:"foodNameEn",ru:"foodNameRu",zh:"foodNameZh",status:"translationStatus",button:"translateButton",details:"translationDetails",message:"foodMessage"});

function renderStatistics() {
    const visible = adminFoods.filter(f => f.is_visible).length;
    mg("totalItems").textContent = adminFoods.length;
    mg("visibleItems").textContent = visible;
    mg("hiddenItems").textContent = adminFoods.length - visible;
}
function renderCategoryOptions() {
    const select = mg("foodCategory"), old = select.value;
    const placeholder = node("option","","Select a category");
    placeholder.value = ""; placeholder.disabled = true; placeholder.selected = true;
    select.replaceChildren(placeholder);
    for (const section of ["main","breakfast"]) {
        const group = document.createElement("optgroup"); group.label = menuLabels[section];
        adminCategories.filter(c => categorySection(c) === section).sort(byOrder).forEach(c => {
            const option = node("option","",c.name_en); option.value = c.id; group.append(option);
        });
        if (group.children.length) select.append(group);
    }
    select.value = adminCategories.some(c => c.id === old) ? old : "";
}
function renderAdminFoods() {
    renderStatistics();
    const list = mg("foodList"), q = normalizeAdmin(mg("adminSearch").value), section = mg("foodSectionFilter").value;
    list.replaceChildren();
    const cats = new Map(adminCategories.map(c => [c.id,c]));
    const filtered = adminFoods.filter(f => {
        const c = cats.get(f.category_id);
        return (section === "all" || (c && categorySection(c) === section)) &&
            [f.name_en,f.name_ru,f.name_zh,c?.name_en,c?.name_ru,c?.name_zh].some(v => normalizeAdmin(v).includes(q));
    });
    if (!filtered.length) { list.append(node("p","helper-text","No food items found.")); return; }
    for (const food of filtered) {
        const card = node("article","admin-food-card"), c = cats.get(food.category_id);
        const placeholder = () => node("div","admin-food-photo photo-placeholder","No photo");
        let photo = placeholder();
        const url = validImageUrl(food.image_url);
        if (url) {
            photo = node("img","admin-food-photo"); photo.alt = food.name_en; photo.loading = "lazy";
            photo.addEventListener("error",() => photo.replaceWith(placeholder()),{once:true}); photo.src = url;
        }
        const info = node("div","admin-food-info");
        info.append(node("h3","",food.name_en),node("p","",`${menuLabels[categorySection(c || {})]} · ${c?.name_en || "Unknown category"}`),node("strong","",priceText(food.price)),node("span","visibility-label"+(food.is_visible?" visible":""),food.is_visible?"Visible":"Hidden"));
        const actions = node("div","food-actions");
        actions.append(createActionButton("Edit","secondary-btn",() => openFoodForm(food)),createActionButton(food.is_visible?"Hide":"Show","secondary-btn",() => toggleFoodVisibility(food)),createActionButton("Delete","delete-btn",() => deleteFood(food)));
        card.append(photo,info,actions); list.append(card);
    }
}
function clearPhotoPreview() {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null; mg("photoPreview").removeAttribute("src"); mg("photoPreview").hidden = true;
}
function restoreExistingPhotoPreview() {
    clearPhotoPreview();
    const url = validImageUrl(adminFoods.find(f => f.id === mg("foodId").value)?.image_url);
    if (url) { mg("photoPreview").src = url; mg("photoPreview").hidden = false; }
}
function openFoodForm(food = null) {
    if (!mayOpenEditor("foodMessage")) return;
    if (!adminCategories.length) { statusMessage("foodMessage","Create a category first."); return; }
    mg("foodForm").reset(); clearPhotoPreview(); foodTranslator.reset(food);
    mg("foodId").value = food?.id || "";
    mg("formTitle").textContent = food ? "Edit Food Item" : "Add New Food Item";
    mg("foodCategory").value = food?.category_id || "";
    mg("foodPrice").value = food?.price ?? "";
    mg("foodVisible").checked = food?.is_visible ?? false;
    restoreExistingPhotoPreview(); statusMessage("foodMessage","");
    mg("foodFormSection").hidden = false;
    mg("foodFormSection").scrollIntoView({block:"start"}); mg("foodNameEn").focus({preventScroll:true});
}
function closeFoodForm() {
    mg("foodForm").reset(); mg("foodId").value = ""; foodTranslator.reset(null); clearPhotoPreview(); mg("foodFormSection").hidden = true;
}
function validatePhoto(file) {
    if (!Object.hasOwn(imageTypes,file.type) || !file.size || file.size > 5*1024*1024) throw new Error("Choose a JPEG, PNG or WebP image up to 5 MB.");
}
async function uploadFoodPhoto(file,ctx) {
    ensureCurrentManagement(ctx); validatePhoto(file);
    const path = `${ctx.restaurantId}/food/${crypto.randomUUID()}.${imageTypes[file.type]}`;
    const {error} = await db.storage.from("menu-images").upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});
    ensureCurrentManagement(ctx); if (error) throw error;
    const {data} = db.storage.from("menu-images").getPublicUrl(path);
    if (!validImageUrl(data?.publicUrl)) throw new Error("Invalid uploaded image URL.");
    return data.publicUrl;
}
function saveFood(event) {
    event.preventDefault();
    runManagementAction(async ctx => {
        const id = mg("foodId").value, category_id = mg("foodCategory").value;
        const raw = mg("foodPrice").value, price = Number(raw), file = mg("foodImage").files[0];
        if (!raw || !Number.isFinite(price) || price<0 || price>99999999.99 || Math.abs(price*100-Math.round(price*100))>0.00001) throw new Error("Enter a valid price with up to 2 decimal places.");
        if (!adminCategories.some(c => c.id === category_id)) throw new Error("Select a valid category.");
        if (id && !adminFoods.some(f => f.id === id)) throw new Error("Food item not found. Reload the dashboard.");
        if (file) validatePhoto(file);
        mg("saveFoodButton").textContent = "Saving...";
        const names = await foodTranslator.values(ctx);
        ensureCurrentManagement(ctx);
        const payload = {...names,category_id,price,is_visible:mg("foodVisible").checked};
        if (file) payload.image_url = await uploadFoodPhoto(file,ctx);
        ensureCurrentManagement(ctx);
        // Descriptions, import keys, sort order and unchanged photos are deliberately not overwritten.
        const result = id ? await db.from("menu_items").update(payload).eq("id",id).eq("restaurant_id",ctx.restaurantId).select("id").single()
            : await db.from("menu_items").insert({...payload,restaurant_id:ctx.restaurantId}).select("id").single();
        ensureCurrentManagement(ctx); if (result.error) throw result.error;
        closeFoodForm(); await refreshAfterSave(ctx,"Food item saved.","foodMessage");
    },"foodMessage");
}
function toggleFoodVisibility(food) {
    if (!mayOpenEditor("foodMessage")) return;
    if (!food.is_visible && !window.confirm(`Show ${food.name_en} on the customer menu?`)) return;
    runManagementAction(async ctx => {
        const {error} = await db.from("menu_items").update({is_visible:!food.is_visible}).eq("id",food.id).eq("restaurant_id",ctx.restaurantId).select("id").single();
        ensureCurrentManagement(ctx); if (error) throw error;
        await refreshAfterSave(ctx,food.is_visible?"Food item hidden.":"Food item visible.","foodMessage");
    },"foodMessage");
}
function deleteFood(food) {
    if (!mayOpenEditor("foodMessage") || !window.confirm(`Delete ${food.name_en}? This cannot be undone.`)) return;
    runManagementAction(async ctx => {
        const {error} = await db.from("menu_items").delete().eq("id",food.id).eq("restaurant_id",ctx.restaurantId).select("id").single();
        ensureCurrentManagement(ctx); if (error) throw error;
        await refreshAfterSave(ctx,"Food item deleted.","foodMessage");
    },"foodMessage");
}
function resetManagement() {
    managementSession++; adminFoods = []; adminCategories = [];
    closeFoodForm(); mg("adminSearch").value = ""; mg("foodSectionFilter").value = "all";
    renderCategoryOptions(); renderAdminFoods(); window.resetCategoryManagement();
    setManagementBusy(false); managementMessage(""); statusMessage("foodMessage","");
    mg("saveFoodButton").textContent="Save Food Item"; mg("translateButton").textContent="Generate Translations";
}
mg("addFoodButton").addEventListener("click",() => openFoodForm());
mg("cancelFoodButton").addEventListener("click",() => { if (!managementBusy) { closeFoodForm(); statusMessage("foodMessage",""); } });
mg("adminSearch").addEventListener("input",renderAdminFoods);
mg("foodSectionFilter").addEventListener("change",renderAdminFoods);
mg("foodForm").addEventListener("submit",saveFood);
mg("foodImage").addEventListener("change",event => {
    const file = event.target.files[0]; clearPhotoPreview();
    if (!file) { restoreExistingPhotoPreview(); return; }
    try { validatePhoto(file); previewObjectUrl = URL.createObjectURL(file); mg("photoPreview").src = previewObjectUrl; mg("photoPreview").hidden = false; statusMessage("foodMessage",""); }
    catch (error) { event.target.value = ""; restoreExistingPhotoPreview(); statusMessage("foodMessage",error.message); }
});
console.info("TAPEX Food Management initialized.");
