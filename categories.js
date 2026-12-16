// TAPEX — Category Management for Main and Breakfast menus
// Requires management.js; load before admin.js.
(() => {
    "use strict";
    const translator = createNameTranslator({en:"categoryNameEn",ru:"categoryNameRu",zh:"categoryNameZh",status:"categoryTranslationStatus",button:"translateCategoryButton",details:"categoryTranslationDetails",message:"categoryMessage"});
    const message = (text,ok=false) => statusMessage("categoryMessage",text,ok);
    const sectionFilter = () => mg("categoryFilter").value;
    const nextOrder = section => Math.min(2147483647,Math.max(0,...adminCategories.filter(c => categorySection(c)===section).map(c => Number(c.sort_order)||0))+1);

    const mobile = window.matchMedia("(max-width:850px)");
    let editorOpener = null;
    const feedback = mg("categoryMessage");
    const feedbackHome = feedback.parentNode;
    const feedbackNext = feedback.nextSibling;

    function renderCategoryManagement() {
        const list = mg("categoryList"); list.replaceChildren();
        let shown = 0;
        for (const section of ["main","breakfast"]) {
            if (sectionFilter() !== "all" && sectionFilter() !== section) continue;
            const categories = adminCategories.filter(c => categorySection(c)===section).sort(byOrder);
            if (!categories.length) continue;
            list.append(node("h3","category-group-title",`${menuLabels[section]} · ${categories.length} categories`));
            for (const [position, category] of categories.entries()) {
                const foods = adminFoods.filter(f => f.category_id===category.id);
                const visible = foods.filter(f => f.is_visible).length;
                const card = node("article","category-admin-card");
                // List positions are always sequential within each menu. Stored display
                // order remains an editable sorting priority, not a row number.
                const order = node("div","category-order",String(position + 1));
                order.title = `Position ${position + 1} · Saved display order: ${category.sort_order}`;
                order.setAttribute("aria-label", `Category position ${position + 1}`);
                const info = node("div","category-admin-info");
                const translations = node("details","category-card-translations");
                translations.open = !mobile.matches;
                translations.append(node("summary","","Translations"),node("p","",`RU: ${category.name_ru || "Not translated"}`),node("p","",`ZH: ${category.name_zh || "Not translated"}`));
                info.append(node("h3","",category.name_en),node("p","category-item-count",`${foods.length} items · ${visible} visible · ${foods.length-visible} hidden`));
                if (Number(category.sort_order) !== position + 1) {
                    info.append(node("p","helper-text",`Saved display order: ${category.sort_order}`));
                }
                info.append(translations);
                const actions = node("div","category-actions");
                actions.append(createActionButton("Edit","secondary-btn",() => openCategoryForm(category)),createActionButton("Delete","delete-btn",() => deleteCategory(category)));
                card.append(order,info,actions); list.append(card); shown++;
            }
        }
        if (!shown) list.append(node("p","helper-text","No categories found."));
    }
    function openCategoryForm(category=null) {
        if (!mayOpenEditor("categoryMessage")) return;
        editorOpener = document.activeElement;
        mg("categoryForm").reset(); translator.reset(category);
        const section = category ? categorySection(category) : sectionFilter()==="breakfast" ? "breakfast" : "main";
        mg("categoryId").value = category?.id || "";
        mg("categoryFormTitle").textContent = category ? "Edit Category" : "Add Category";
        mg("categoryMenuSection").value = section;
        mg("categorySortOrder").value = category?.sort_order ?? nextOrder(section);
        mg("categoryEditorFeedback").append(feedback);
        mg("categoryFormSection").hidden = false; message("");
        mg("categoryFormSection").scrollIntoView({block:"start"});
        mg(mobile.matches ? "categoryFormTitle" : "categoryNameEn").focus({preventScroll:true});
    }
    function closeCategoryForm() {
        const wasOpen = !mg("categoryFormSection").hidden;
        mg("categoryForm").reset(); mg("categoryId").value=""; translator.reset(null); mg("categoryFormSection").hidden=true;
        feedbackHome.insertBefore(feedback,feedbackNext);
        const opener = editorOpener; editorOpener = null;
        if (wasOpen && opener?.isConnected && !mg("dashboardSection").hidden && !mg("categoryPanel").hidden) opener.focus({preventScroll:true});
    }
    async function linkedFoodCount(ctx,id) {
        ensureCurrentManagement(ctx);
        const {count,error} = await db.from("menu_items").select("id",{count:"exact",head:true}).eq("restaurant_id",ctx.restaurantId).eq("category_id",id);
        ensureCurrentManagement(ctx); if (error) throw error;
        if (typeof count!=="number") throw new Error("Unable to verify linked food items.");
        return count;
    }
    function saveCategory(event) {
        event.preventDefault();
        runManagementAction(async ctx => {
            const id = mg("categoryId").value, menu_section = mg("categoryMenuSection").value;
            const name = validateEnglishName(mg("categoryNameEn").value);
            const raw = mg("categorySortOrder").value, sort_order = Number(raw);
            if (!["main","breakfast"].includes(menu_section)) throw new Error("Choose a valid menu section.");
            if (!raw || !Number.isInteger(sort_order) || sort_order<0 || sort_order>2147483647) throw new Error("Enter a valid non-negative display order.");
            const existing = adminCategories.find(c => c.id===id);
            if (id && !existing) throw new Error("Category not found. Reload the dashboard.");
            if (adminCategories.some(c => c.id!==id && categorySection(c)===menu_section && normalizeAdmin(c.name_en)===normalizeAdmin(name))) throw new Error("This menu already has a category with that name.");
            if (existing && categorySection(existing)!==menu_section) {
                const count = await linkedFoodCount(ctx,id);
                if (count>0 && !window.confirm(`Move this category and all ${count} linked food items to ${menuLabels[menu_section]}? Visibility will not change.`)) return;
            }
            mg("saveCategoryButton").textContent="Saving...";
            const names = await translator.values(ctx); ensureCurrentManagement(ctx);
            const payload = {...names,menu_section,sort_order};
            // Never modify the imported identifier or change item visibility.
            const result = id ? await db.from("categories").update(payload).eq("id",id).eq("restaurant_id",ctx.restaurantId).select("id").single()
                : await db.from("categories").insert({...payload,restaurant_id:ctx.restaurantId}).select("id").single();
            ensureCurrentManagement(ctx); if (result.error) throw result.error;
            closeCategoryForm(); mg("categoryFilter").value=menu_section;
            await refreshAfterSave(ctx,id?"Category updated.":"Category added.","categoryMessage");
        },"categoryMessage");
    }
    function deleteCategory(category) {
        if (!mayOpenEditor("categoryMessage")) return;
        runManagementAction(async ctx => {
            const count = await linkedFoodCount(ctx,category.id);
            if (count>0) throw new Error(`Cannot delete: ${count} food item(s) use this category, including hidden items. Move them to another category first.`);
            if (!window.confirm(`Delete empty category ${category.name_en}? This cannot be undone.`)) return;
            const {error} = await db.from("categories").delete().eq("id",category.id).eq("restaurant_id",ctx.restaurantId).select("id").single();
            ensureCurrentManagement(ctx);
            if (error?.code==="23503") throw new Error("Category is linked to food items and cannot be deleted.");
            if (error) throw error;
            await refreshAfterSave(ctx,"Category deleted.","categoryMessage");
        },"categoryMessage");
    }
    function resetCategoryManagement() {
        closeCategoryForm(); mg("categoryFilter").value="all"; mg("categoryList").replaceChildren(); message("");
        mg("saveCategoryButton").textContent="Save Category"; mg("translateCategoryButton").textContent="Generate Translations";
    }
    mg("addCategoryButton").addEventListener("click",() => openCategoryForm());
    mg("cancelCategoryButton").addEventListener("click",() => { if (!managementBusy) { closeCategoryForm(); message(""); } });
    mg("categoryFilter").addEventListener("change",renderCategoryManagement);
    mg("categoryMenuSection").addEventListener("change",() => { if (!mg("categoryId").value) mg("categorySortOrder").value=nextOrder(mg("categoryMenuSection").value); });
    mg("categoryForm").addEventListener("submit",saveCategory);
    mobile.addEventListener?.("change", () => {
        document.querySelectorAll(".category-card-translations").forEach(detail => { detail.open = !mobile.matches; });
    });
    window.renderCategoryManagement = renderCategoryManagement;
    window.resetCategoryManagement = resetCategoryManagement;
    console.info("TAPEX Category Management initialized.");
})();
