// TAPEX — Shared food/category management, Step 09.10.5
// Loaded before categories.js and admin.js. Existing auth remains in admin.js.
const mg = id => document.getElementById(id);
let adminFoods = [], adminCategories = [];
let managementBusy = false, managementSession = 0;
let previewObjectUrl = null;
let selectedFoodPhoto = null;
let foodEditorOpener = null;
let foodPage = 1;
const FOOD_PAGE_SIZE = 25;
let foodPageRows = [];
const selectedFoodIds = new Set();
const importedFood = food => String(food.tapex_import_key || "").startsWith("abeys-owner-2026:");
const foodFilterIds = ["foodSectionFilter","foodCategoryFilter","foodVisibilityFilter","foodPhotoFilter","foodSourceFilter"];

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
    ["foodFields","categoryFields","settingsFields","openSettingsButton","addFoodButton","addCategoryButton","logoutButton","adminSearch","categoryFilter","clearFoodFilters","foodSortFilter",...foodFilterIds].forEach(id => { mg(id).disabled = busy; });
    document.querySelectorAll("#foodList button,#categoryList button").forEach(b => { b.disabled = busy; });
    updateFoodPager();
    syncFoodFilterUI();
    updateFoodSelection();
    window.setReviewManagementBusy?.(busy);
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
            mg("translateDescriptionButton").textContent = "Translate Description";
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
    renderFoodCategoryFilter();
    renderAdminFoods();
    window.renderCategoryManagement();
    await window.loadReviewManagement?.(ctx);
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
    return ["foodFormSection","categoryFormSection","settingsForm","reviewFormSection"].some(id => mg(id) && !mg(id).hidden);
}
function mayOpenEditor(messageId) {
    if (managementBusy || !activeRestaurant) return false;
    if (formIsOpen()) {
        const open = ["foodFormSection","categoryFormSection","settingsForm","reviewFormSection"].map(mg).find(el => el && !el.hidden);
        statusMessage(messageId,"Please save or cancel the open editor first.");
        open?.scrollIntoView({block:"start"});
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

// Descriptions are optional. Preserve untouched imported text exactly.
const descriptionIds = ["foodDescriptionEn","foodDescriptionRu","foodDescriptionZh"];
const descriptionKeys = ["description_en","description_ru","description_zh"];
let originalDescriptions = [null,null,null];
let descriptionEnglishChanged = false;
const descriptionStatus = (text,ok=false) => statusMessage("descriptionStatus",text,ok);
function resetDescriptions(food) {
    originalDescriptions = descriptionKeys.map(key => food?.[key] ?? null);
    descriptionIds.forEach((id,i) => { mg(id).value = originalDescriptions[i] ?? ""; });
    descriptionEnglishChanged = false;
    mg("descriptionDetails").open = false;
    descriptionStatus(food && originalDescriptions.some(Boolean) ? "Existing descriptions loaded." : "",true);
}
mg("foodDescriptionEn").addEventListener("input",() => {
    descriptionEnglishChanged = true;
    mg("foodDescriptionRu").value = "";
    mg("foodDescriptionZh").value = "";
    descriptionStatus("English changed. Translate again or enter both translations manually.",true);
});
async function translateDescription(ctx) {
    ensureCurrentManagement(ctx);
    const text = mg("foodDescriptionEn").value.trim();
    if (!text) throw new Error("Enter an English description first.");
    if (text.length > 150 || new TextEncoder().encode(text).length > 500) {
        mg("descriptionDetails").open = true;
        throw new Error("Description exceeds the current translation limit. Enter both translations manually.");
    }
    mg("translateDescriptionButton").textContent = "Translating...";
    descriptionStatus("Generating description translations...",true);
    try {
        const {data,error} = await db.functions.invoke("translate-food",{body:{text,restaurant_id:ctx.restaurantId}});
        ensureCurrentManagement(ctx);
        if (error) {
            let message = error.message || "Description translation failed.";
            try { const body = await error.context.json(); if (typeof body?.error === "string") message = body.error; } catch {}
            ensureCurrentManagement(ctx); throw new Error(message);
        }
        if (data?.name_en !== text || [data.name_ru,data.name_zh].some(v => typeof v !== "string" || !v.trim() || v.length > 500)) throw new Error("Invalid translation response. Please retry or translate manually.");
        mg("foodDescriptionRu").value = data.name_ru.trim();
        mg("foodDescriptionZh").value = data.name_zh.trim();
        mg("descriptionDetails").open = true;
        descriptionStatus("Translations generated. Review before saving.",true);
    } catch (error) {
        if (isCurrentManagement(ctx)) { descriptionStatus(error.message || "Translation failed."); mg("descriptionDetails").open = true; }
        throw error;
    } finally {
        if (isCurrentManagement(ctx)) mg("translateDescriptionButton").textContent = "Translate Description";
    }
}
mg("translateDescriptionButton").addEventListener("click",() => runManagementAction(async ctx => {
    if (mg("foodDescriptionRu").value.trim() || mg("foodDescriptionZh").value.trim()) {
        if (!window.confirm("Replace existing description translations with automatic translations?")) return;
    }
    await translateDescription(ctx);
},"foodMessage"));
async function descriptionValues(ctx) {
    const raw = descriptionIds.map(id => mg(id).value);
    // No update for unchanged descriptions, including NULL and older long descriptions.
    if (raw.every((value,i) => value === (originalDescriptions[i] ?? ""))) return {};
    const en = raw[0].trim();
    if (!en && raw.slice(1).some(v => v.trim())) throw new Error("Enter an English description or clear all descriptions.");
    if (!en && originalDescriptions.some(v => v?.trim()) && !window.confirm("Remove all descriptions for this item?")) return null;
    if (en && (descriptionEnglishChanged || en !== (originalDescriptions[0] || "").trim()) && (!raw[1].trim() || !raw[2].trim())) {
        if (raw[1].trim() || raw[2].trim()) {
            mg("descriptionDetails").open = true;
            throw new Error("Complete both manual description translations or use Translate Description.");
        }
        await translateDescription(ctx);
    }
    ensureCurrentManagement(ctx);
    const values = descriptionIds.map(id => mg(id).value.trim());
    if (values.some(v => v.length > 2000)) throw new Error("Descriptions must be 2000 characters or fewer.");
    return Object.fromEntries(descriptionKeys.map((key,i) => [key,values[i] || null]));
}
let foodPageCount = 1;
function updateFoodPager() {
    mg("previousFoodPage").disabled = managementBusy || foodPage <= 1;
    mg("nextFoodPage").disabled = managementBusy || foodPage >= foodPageCount;
}
function renderFoodCategoryFilter() {
    const select = mg("foodCategoryFilter"), previous = select.value;
    const all = node("option","","All categories"); all.value = "all";
    select.replaceChildren(all);
    for (const section of ["main","breakfast"]) {
        if (mg("foodSectionFilter").value !== "all" && mg("foodSectionFilter").value !== section) continue;
        const group = document.createElement("optgroup"); group.label = menuLabels[section];
        adminCategories.filter(c => categorySection(c)===section).sort(byOrder).forEach(c => {
            const option = node("option","",c.name_en); option.value=c.id; group.append(option);
        });
        if (group.children.length) select.append(group);
    }
    select.value = Array.from(select.options).some(o=>o.value===previous) ? previous : "all";
}
function clearFoodFilters() {
    mg("adminSearch").value = "";
    foodFilterIds.forEach(id => { mg(id).value="all"; });
    mg("foodSortFilter").value="default";
    foodPage=1; renderFoodCategoryFilter(); renderAdminFoods();
}
function nextFoodOrder(categoryId) {
    return Math.min(2147483647,Math.max(0,...adminFoods.filter(f=>f.category_id===categoryId).map(f=>Number(f.sort_order)||0))+1);
}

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
function updateFoodSelection() {
    const blocked = managementBusy || !activeRestaurant || formIsOpen();
    const selected = foodPageRows.filter(f => selectedFoodIds.has(f.id));
    const all = mg("selectFoodPage");
    all.disabled = blocked || !foodPageRows.length;
    all.checked = foodPageRows.length > 0 && selected.length === foodPageRows.length;
    all.indeterminate = selected.length > 0 && selected.length < foodPageRows.length;
    mg("foodSelectionCount").textContent = `${selected.length} selected`;
    mg("foodBulkToolbar").classList.toggle("has-food-selection", selected.length > 0);
    mg("bulkShowFood").disabled = blocked || !selected.some(f => !f.is_visible);
    mg("bulkHideFood").disabled = blocked || !selected.some(f => f.is_visible);
    mg("clearFoodSelection").disabled = blocked || !selected.length;
    document.querySelectorAll("#foodList .food-select").forEach(input => {
        input.checked = selectedFoodIds.has(input.value);
        input.disabled = blocked;
        input.closest(".admin-food-card")?.classList.toggle("food-card-selected",input.checked);
    });
}
function clearFoodSelection() { selectedFoodIds.clear(); updateFoodSelection(); }
function bulkFoodVisibility(visible) {
    if (!mayOpenEditor("foodMessage")) return;
    const rows = foodPageRows.filter(f => selectedFoodIds.has(f.id) && !!f.is_visible !== visible);
    if (!rows.length) return;
    const verb = visible ? "Show" : "Hide";
    if (!window.confirm(`${verb} ${rows.length} selected item(s) on the customer menu?\n\n${rows.map(f => f.name_en).join("\n")}\n\n${visible ? "Confirm names, prices and availability before publishing." : "These items will no longer appear to customers."}`)) return;
    const ids = rows.map(f => f.id);
    runManagementAction(async ctx => {
        ensureCurrentManagement(ctx);
        const {data,error} = await db.from("menu_items").update({is_visible:visible})
            .eq("restaurant_id",ctx.restaurantId).in("id",ids).eq("is_visible",!visible).select("id");
        ensureCurrentManagement(ctx);
        if (error) throw new Error("Bulk update could not be confirmed. Reload the dashboard before retrying. " + error.message);
        const count = (data || []).length;
        try {
            await loadManagement(ctx);
            ensureCurrentManagement(ctx);
            statusMessage("foodMessage", count === ids.length
                ? `${count} item(s) ${visible ? "shown" : "hidden"}.`
                : `${count} of ${ids.length} item(s) changed. Some items may already have changed or no longer be accessible. Review the refreshed list.`, count === ids.length);
        } catch (error) {
            if (isCurrentManagement(ctx)) statusMessage("foodMessage",`${count} update(s) returned, but refresh failed. Reload the dashboard.`);
        }
    },"foodMessage");
}
function renderAdminFoods() {
    renderStatistics();
    syncFoodFilterUI();
    const list = mg("foodList"), q = normalizeAdmin(mg("adminSearch").value), section = mg("foodSectionFilter").value;
    list.replaceChildren();
    const cats = new Map(adminCategories.map(c => [c.id,c]));
    const categoryId=mg("foodCategoryFilter").value, visibility=mg("foodVisibilityFilter").value;
    const photoFilter=mg("foodPhotoFilter").value, source=mg("foodSourceFilter").value;
    const filtered = adminFoods.filter(f => {
        const c = cats.get(f.category_id);
        return (section === "all" || (c && categorySection(c) === section)) &&
            (categoryId === "all" || f.category_id === categoryId) &&
            (visibility === "all" || (visibility === "visible") === !!f.is_visible) &&
            (photoFilter === "all" || (photoFilter === "with") === !!validImageUrl(f.image_url)) &&
            (source === "all" || (source === "imported") === importedFood(f)) &&
            [f.name_en,f.name_ru,f.name_zh,f.description_en,f.description_ru,f.description_zh,c?.name_en,c?.name_ru,c?.name_zh].some(v => normalizeAdmin(v).includes(q));
    });
    const sort = mg("foodSortFilter").value;
    filtered.sort((a,b)=> {
        if (sort === "name") return a.name_en.localeCompare(b.name_en) || byOrder(a,b);
        if (sort === "price-asc") return Number(a.price)-Number(b.price) || byOrder(a,b);
        if (sort === "price-desc") return Number(b.price)-Number(a.price) || byOrder(a,b);
        const ca=cats.get(a.category_id), cb=cats.get(b.category_id);
        const sectionOrder = Number(categorySection(ca||{})==="breakfast")-Number(categorySection(cb||{})==="breakfast");
        return sectionOrder || (ca && cb ? byOrder(ca,cb) : 0) || byOrder(a,b);
    });
    foodPageCount = Math.max(1,Math.ceil(filtered.length/FOOD_PAGE_SIZE));
    foodPage = Math.min(Math.max(1,foodPage),foodPageCount);
    const start=(foodPage-1)*FOOD_PAGE_SIZE;
    mg("foodResultCount").textContent = filtered.length ? `Showing ${start+1}–${Math.min(start+FOOD_PAGE_SIZE,filtered.length)} of ${filtered.length} matching items (${adminFoods.length} total)` : `0 matching items (${adminFoods.length} total)`;
    mg("foodPagination").hidden=foodPageCount<=1;
    mg("foodPageLabel").textContent=`Page ${foodPage} of ${foodPageCount}`;
    updateFoodPager();
    foodPageRows = filtered.slice(start,start+FOOD_PAGE_SIZE);
    selectedFoodIds.clear();
    if (!filtered.length) { list.append(node("p","helper-text","No food items found.")); updateFoodSelection(); return; }
    const cards = document.createDocumentFragment();
    for (const food of foodPageRows) {
        const card = node("article","admin-food-card"), c = cats.get(food.category_id);
        const placeholder = () => node("div","admin-food-photo photo-placeholder","No photo");
        let photo = placeholder();
        const url = validImageUrl(food.image_url);
        if (url) {
            photo = node("img","admin-food-photo"); photo.alt = ""; photo.loading = "lazy"; photo.decoding = "async";
            photo.addEventListener("error",() => photo.replaceWith(placeholder()),{once:true}); photo.src = url;
        }
        const info = node("div","admin-food-info");
        info.append(node("h3","",food.name_en),node("p","",`${menuLabels[categorySection(c || {})]} · ${c?.name_en || "Unknown category"}`),node("strong","",priceText(food.price)),node("span","visibility-label"+(food.is_visible?" visible":""),food.is_visible?"Visible":"Hidden"));
        if (food.is_featured === true) {
            info.append(node("span","food-source imported",food.is_visible ? "Featured" : "Featured · hidden"));
        }
        const details = node("details","food-card-details");
        details.open = !foodMobileLayout.matches;
        details.append(node("summary","","Item details"));
        if (food.description_en) details.append(node("p","",food.description_en));
        details.append(node("p","",`Display order: ${food.sort_order}`));
        details.append(node("span","food-source"+(importedFood(food)?" imported":""),importedFood(food)?"Owner menu import":"Other item"));
        info.append(details);
        const actions = node("div","food-actions");
        actions.append(createActionButton("Edit","secondary-btn",() => openFoodForm(food)),createActionButton(food.is_visible?"Hide":"Show","secondary-btn",() => toggleFoodVisibility(food)),createActionButton("Delete","delete-btn",() => deleteFood(food)));
        // Keep visible button labels short, but identify the food for assistive technology.
        [...actions.children].forEach(button => button.setAttribute("aria-label", `${button.textContent} ${food.name_en}`));
        const check = node("input","food-select"); check.type="checkbox"; check.value=food.id;
        check.setAttribute("aria-label",`Select ${food.name_en}`);
        check.addEventListener("change",()=>{
            if (managementBusy || !activeRestaurant || formIsOpen()) { updateFoodSelection(); return; }
            if (check.checked) selectedFoodIds.add(food.id); else selectedFoodIds.delete(food.id);
            updateFoodSelection();
        });
        const checkTarget = node("label","food-select-target");
        checkTarget.append(check);
        card.append(checkTarget,photo,info,actions); cards.append(card);
    }
    list.append(cards);
    updateFoodSelection();
}
// Both native pickers share a single selected file; no DataTransfer dependency.
function clearFoodPhotoSelection() {
    selectedFoodPhoto = null;
    mg("foodImage").value = "";
    mg("foodCamera").value = "";
}
const foodMessageAnchor = document.createComment("Food message home");
mg("foodMessage").before(foodMessageAnchor);
function clearPhotoPreview() {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null; mg("photoPreview").removeAttribute("src"); mg("photoPreview").hidden = true;
}
function restoreExistingPhotoPreview() {
    clearPhotoPreview();
    mg("discardNewPhoto").hidden=true;
    const existing=adminFoods.find(f=>f.id===mg("foodId").value);
    const url=validImageUrl(existing?.image_url);
    mg("removePhotoLabel").hidden=!existing?.image_url;
    const remove=mg("removeFoodPhoto").checked;
    if (url && !remove) { mg("photoPreview").src=url; mg("photoPreview").hidden=false; }
    mg("photoStatus").textContent=remove ? "Photo will be removed from this item when saved." : url ? "Current photo will be kept unless replaced." : "No current photo.";
}
const foodDietFields = [["ingredients_note","foodIngredientsNote"],["allergen_note","foodAllergenNote"],["dietary_note","foodDietaryNote"]];
// A recipe, description or note change requires the owner to reconfirm the notes.
for (const id of [...foodDietFields.map(([,id])=>id), "foodNameEn", "foodCategory", "foodDescriptionEn"]) {
    mg(id).addEventListener("input",()=>{ mg("foodDietaryConfirmed").checked = false; });
    mg(id).addEventListener("change",()=>{ mg("foodDietaryConfirmed").checked = false; });
}
function foodDietValues() {
    const notes = Object.fromEntries(foodDietFields.map(([key,id])=>[key,mg(id).value.trim() || null]));
    if (Object.values(notes).some(value=>value && value.length>1000)) throw new Error("Dietary notes must be at most 1000 characters each.");
    const confirmed = mg("foodDietaryConfirmed").checked;
    if (!confirmed && Object.values(notes).some(Boolean)) throw new Error("Confirm the kitchen-verified notes before saving, or clear all three fields.");
    if (confirmed && !Object.values(notes).some(Boolean)) throw new Error("Enter verified dietary information or leave confirmation unchecked.");
    return {...notes,dietary_confirmed:confirmed};
}
function openFoodForm(food = null) {
    if (!mayOpenEditor("foodMessage")) return;
    if (!adminCategories.length) { statusMessage("foodMessage","Create a category first."); return; }
    foodEditorOpener = document.activeElement;
    mg("foodForm").reset(); clearFoodPhotoSelection(); clearPhotoPreview(); foodTranslator.reset(food);
    mg("foodId").value = food?.id || "";
    mg("formTitle").textContent = food ? "Edit Food Item" : "Add New Food Item";
    const suggested = mg("foodCategoryFilter").value;
    mg("foodCategory").value = food?.category_id || (suggested!=="all" ? suggested : "");
    mg("foodSortOrder").value = food?.sort_order ?? nextFoodOrder(mg("foodCategory").value);
    resetDescriptions(food);
    for (const [field,id] of foodDietFields) mg(id).value = food?.[field] || "";
    mg("foodDietaryConfirmed").checked = food?.dietary_confirmed === true;
    mg("foodPrice").value = food?.price ?? "";
    mg("foodVisible").checked = food?.is_visible ?? false;
    mg("foodFeatured").checked = food?.is_featured === true;
    restoreExistingPhotoPreview(); statusMessage("foodMessage","");
    mg("foodFormSection").hidden = false;
    mg("foodEditorFeedback").append(mg("foodMessage"));
    clearFoodSelection();
    mg("foodFormSection").scrollIntoView({block:"start"});
    // Avoid opening the virtual keyboard before the owner chooses a field.
    (foodMobileLayout.matches ? mg("formTitle") : mg("foodNameEn")).focus({preventScroll:true});
}
function closeFoodForm() {
    mg("foodForm").reset(); clearFoodPhotoSelection(); mg("foodId").value = ""; foodTranslator.reset(null); resetDescriptions(null); clearPhotoPreview();
    mg("discardNewPhoto").hidden=true; mg("removePhotoLabel").hidden=true; mg("photoStatus").textContent="";
    foodMessageAnchor.after(mg("foodMessage"));
    mg("foodFormSection").hidden = true;
    const opener = foodEditorOpener;
    foodEditorOpener = null;
    if (opener && activeRestaurant && !mg("foodPanel").hidden && !mg("dashboardSection").hidden) {
        const target = opener.isConnected && opener.getClientRects().length && !opener.disabled ? opener : mg("addFoodButton");
        if (!target.disabled) target.focus();
        else mg("foodPanel").scrollIntoView({block:"start"});
    }
    updateFoodSelection();
}
function validatePhoto(file) {
    if (!Object.hasOwn(imageTypes,file.type) || !file.size || file.size > 5*1024*1024) throw new Error("Choose a JPEG, PNG or WebP image up to 5 MB.");
}
async function uploadFoodPhoto(file,ctx) {
    ensureCurrentManagement(ctx);
    const originalSize = file.size;
    mg("photoStatus").textContent = "Optimizing image before upload...";
    file = await window.TapexFoodImage.optimize(file);
    ensureCurrentManagement(ctx); validatePhoto(file);
    const summary = `${window.TapexFoodImage.sizeText(originalSize)} → ${window.TapexFoodImage.sizeText(file.size)}`;
    mg("photoStatus").textContent = `Uploading photo (${summary})...`;
    const path = `${ctx.restaurantId}/food/${crypto.randomUUID()}.${imageTypes[file.type]}`;
    const {error} = await db.storage.from("menu-images").upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});
    ensureCurrentManagement(ctx); if (error) throw error;
    const {data} = db.storage.from("menu-images").getPublicUrl(path);
    if (!validImageUrl(data?.publicUrl)) throw new Error("Invalid uploaded image URL.");
    return {url:data.publicUrl,summary};
}
function saveFood(event) {
    event.preventDefault();
    runManagementAction(async ctx => {
        const id = mg("foodId").value, category_id = mg("foodCategory").value;
        const raw = mg("foodPrice").value, price = Number(raw), file = selectedFoodPhoto;
        if (!raw || !Number.isFinite(price) || price<0 || price>99999999.99 || Math.abs(price*100-Math.round(price*100))>0.00001) throw new Error("Enter a valid price with up to 2 decimal places.");
        if (!adminCategories.some(c => c.id === category_id)) throw new Error("Select a valid category.");
        if (id && !adminFoods.some(f => f.id === id)) throw new Error("Food item not found. Reload the dashboard.");
        if (file) window.TapexFoodImage.validateSource(file);
        const orderRaw=mg("foodSortOrder").value, sort_order=Number(orderRaw);
        if (!orderRaw || !Number.isInteger(sort_order) || sort_order<0 || sort_order>2147483647) throw new Error("Enter a valid non-negative display order.");
        const existing=adminFoods.find(f=>f.id===id);
        const visible=mg("foodVisible").checked;
        if (visible && !existing?.is_visible && !window.confirm("Make this item visible on the customer menu?")) return;
        const remove=mg("removeFoodPhoto").checked;
        if (remove && file) throw new Error("Choose either replacement or removal, not both.");
        const dietary = foodDietValues();
        mg("saveFoodButton").textContent = "Saving...";
        const descriptions=await descriptionValues(ctx);
        if (descriptions===null) return;
        ensureCurrentManagement(ctx);
        const names = await foodTranslator.values(ctx);
        ensureCurrentManagement(ctx);
        const payload = {...names,...descriptions,...dietary,category_id,price,sort_order,is_visible:visible,is_featured:mg("foodFeatured").checked};
        if (remove) payload.image_url=null;
        let upload = null;
        if (file) { upload = await uploadFoodPhoto(file,ctx); payload.image_url = upload.url; }
        ensureCurrentManagement(ctx);
        // Import keys and unchanged descriptions/photos are deliberately not overwritten.
        const result = id ? await db.from("menu_items").update(payload).eq("id",id).eq("restaurant_id",ctx.restaurantId).select("id").single()
            : await db.from("menu_items").insert({...payload,restaurant_id:ctx.restaurantId}).select("id").single();
        ensureCurrentManagement(ctx); if (result.error) throw result.error;
        closeFoodForm(); await refreshAfterSave(ctx,upload ? `Food item saved. Photo upload: ${upload.summary}.` : "Food item saved.","foodMessage");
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
    closeFoodForm(); window.resetRestaurantSettings(); clearFoodFilters();
    renderCategoryOptions(); window.resetCategoryManagement();
    window.resetReviewManagement?.();
    setManagementBusy(false); managementMessage(""); statusMessage("foodMessage","");
    mg("saveFoodButton").textContent="Save Food Item"; mg("translateButton").textContent="Generate Translations";
}
// Step 09.9A.4 — UI only. Existing select and filter handlers remain authoritative.
const foodMobileLayout = window.matchMedia("(max-width:850px)");
const foodAdvancedFilters = mg("foodAdvancedFilters");
const foodVisibilityShortcuts = [...document.querySelectorAll("#foodPanel [data-food-visibility]")];
function syncFoodFilterUI() {
    const count = foodFilterIds.filter(id => mg(id).value !== "all").length +
        Number(mg("foodSortFilter").value !== "default");
    mg("foodActiveFilters").textContent = `${count} active`;
    for (const button of foodVisibilityShortcuts) {
        button.setAttribute("aria-pressed", String(button.dataset.foodVisibility === mg("foodVisibilityFilter").value));
        button.disabled = managementBusy || mg("foodVisibilityFilter").disabled;
    }
}
function adaptFoodFilters() {
    foodAdvancedFilters.open = !foodMobileLayout.matches;
    document.querySelectorAll("#foodList .food-card-details").forEach(details => {
        details.open = !foodMobileLayout.matches;
    });
}
foodVisibilityShortcuts.forEach(button => button.addEventListener("click", () => {
    const select = mg("foodVisibilityFilter");
    if (managementBusy || select.disabled || select.value === button.dataset.foodVisibility) return;
    select.value = button.dataset.foodVisibility;
    select.dispatchEvent(new Event("change", {bubbles:true}));
}));
if (foodMobileLayout.addEventListener) foodMobileLayout.addEventListener("change", adaptFoodFilters);
else foodMobileLayout.addListener(adaptFoodFilters);
adaptFoodFilters();
syncFoodFilterUI();
mg("addFoodButton").addEventListener("click",() => openFoodForm());
mg("cancelFoodButton").addEventListener("click",() => { if (!managementBusy) { closeFoodForm(); statusMessage("foodMessage",""); } });
mg("adminSearch").addEventListener("input",()=>{foodPage=1;renderAdminFoods();});
foodFilterIds.forEach(id=>mg(id).addEventListener("change",()=>{
    foodPage=1;
    if(id==="foodSectionFilter") renderFoodCategoryFilter();
    renderAdminFoods();
}));
mg("clearFoodFilters").addEventListener("click",clearFoodFilters);
mg("foodSortFilter").addEventListener("change",()=>{foodPage=1;renderAdminFoods();});
mg("selectFoodPage").addEventListener("change",()=>{
    if (managementBusy || !activeRestaurant || formIsOpen()) {updateFoodSelection();return;}
    selectedFoodIds.clear();
    if (mg("selectFoodPage").checked) foodPageRows.forEach(f=>selectedFoodIds.add(f.id));
    updateFoodSelection();
});
mg("clearFoodSelection").addEventListener("click",clearFoodSelection);
mg("bulkShowFood").addEventListener("click",()=>bulkFoodVisibility(true));
mg("bulkHideFood").addEventListener("click",()=>bulkFoodVisibility(false));
const foodSelectionObserver = new MutationObserver(()=>updateFoodSelection());
["foodFormSection","categoryFormSection","settingsForm","reviewFormSection"].map(mg).filter(Boolean).forEach(el=>foodSelectionObserver.observe(el,{attributes:true,attributeFilter:["hidden"]}));
mg("previousFoodPage").addEventListener("click",()=>{if(!managementBusy && foodPage>1){foodPage--;renderAdminFoods();mg("foodResultCount").focus({preventScroll:true});mg("foodResultCount").scrollIntoView({block:"start"});}});
mg("nextFoodPage").addEventListener("click",()=>{if(!managementBusy && foodPage<foodPageCount){foodPage++;renderAdminFoods();mg("foodResultCount").focus({preventScroll:true});mg("foodResultCount").scrollIntoView({block:"start"});}});
mg("foodCategory").addEventListener("change",()=>{if(!mg("foodId").value) mg("foodSortOrder").value=nextFoodOrder(mg("foodCategory").value);});
mg("foodForm").addEventListener("submit",saveFood);
function selectFoodPhoto(event) {
    if (managementBusy || mg("foodFormSection").hidden) return;
    const file = event.target.files[0];
    // Canceling a native picker must not discard a previous selection.
    if (!file) return;
    try {
        window.TapexFoodImage.validateSource(file);
        clearPhotoPreview();
        selectedFoodPhoto = file;
        // Clear the other picker, so only one filename is shown as selected.
        mg(event.target.id === "foodImage" ? "foodCamera" : "foodImage").value = "";
        mg("removeFoodPhoto").checked = false;
        previewObjectUrl = URL.createObjectURL(file);
        mg("photoPreview").src = previewObjectUrl;
        mg("photoPreview").hidden = false;
        mg("discardNewPhoto").hidden = false;
        mg("photoStatus").textContent = `New photo selected (${window.TapexFoodImage.sizeText(file.size)}). Save to optimize and upload.`;
        statusMessage("foodMessage", "");
    } catch (error) {
        clearFoodPhotoSelection();
        restoreExistingPhotoPreview();
        statusMessage("foodMessage", error.message);
    }
}
["foodImage", "foodCamera"].forEach(id => mg(id).addEventListener("change", selectFoodPhoto));
mg("discardNewPhoto").addEventListener("click", () => {
    clearFoodPhotoSelection(); restoreExistingPhotoPreview(); statusMessage("foodMessage", "");
});
mg("removeFoodPhoto").addEventListener("change", () => {
    if (mg("removeFoodPhoto").checked) clearFoodPhotoSelection();
    // Unchecking removal does not discard a newly selected replacement.
    if (!selectedFoodPhoto) restoreExistingPhotoPreview();
});
mg("photoPreview").addEventListener("error",()=>{mg("photoPreview").hidden=true;mg("photoStatus").textContent="Preview unavailable. Check the photo before saving.";});
console.info("TAPEX Advanced Food Management initialized.");
