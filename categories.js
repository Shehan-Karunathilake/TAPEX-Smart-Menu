
// ==========================================
// TAPEX SMART MENU PRO
// Category Management System
// MyMemory Automatic Translation
// ==========================================

(() => {

    const $ = id => document.getElementById(id);

    let translationSource = "";

    let categoryBusy = false;


    // ======================================
    // CREATE CATEGORY MANAGEMENT INTERFACE
    // ======================================

    function createCategoryInterface() {

        const foodPanel =
            $("foodList")?.closest(".management-panel");

        if (!foodPanel) {

            throw new Error(
                "Food management panel not found."
            );
        }

        const panel =
            document.createElement("section");

        panel.id = "categoryPanel";

        panel.className = "management-panel";

        panel.innerHTML = `

            <div class="section-heading">

                <div>

                    <h2>Manage Categories</h2>

                    <p class="helper-text">
                        Add, edit and organize food categories.
                    </p>

                </div>

                <button type="button"
                        id="addCategoryButton">

                    + Add Category

                </button>

            </div>

            <p id="categoryMessage"
               role="status"
               aria-live="polite"></p>

            <div id="categoryList"></div>


            <section id="categoryFormSection" hidden>

                <h2 id="categoryFormTitle">
                    Add New Category
                </h2>

                <form id="categoryForm" method="post">

                    <input type="hidden"
                           id="categoryId">

                    <fieldset id="categoryFields">

                        <label for="categoryNameEn">
                            Category Name — English *
                        </label>

                        <input type="text"
                               id="categoryNameEn"
                               maxlength="150"
                               placeholder="e.g. Fresh Juices"
                               required>


                        <div class="category-translation-box">

                            <h3>Automatic Translation</h3>

                            <p class="helper-text">

                                Russian and Chinese translations
                                will be generated automatically
                                when you save.

                            </p>

                            <button type="button"
                                    id="translateCategoryButton"
                                    class="secondary-btn">

                                Generate Translations

                            </button>

                            <p id="categoryTranslationStatus"
                               role="status"
                               aria-live="polite"></p>

                            <details id="categoryTranslationDetails">

                                <summary>
                                    View or edit translations
                                </summary>

                                <div class="category-translation-fields">

                                    <label for="categoryNameRu">
                                        Russian
                                    </label>

                                    <input type="text"
                                           id="categoryNameRu"
                                           lang="ru"
                                           maxlength="500"
                                           placeholder="Generated automatically">

                                    <label for="categoryNameZh">
                                        Simplified Chinese
                                    </label>

                                    <input type="text"
                                           id="categoryNameZh"
                                           lang="zh-CN"
                                           maxlength="500"
                                           placeholder="Generated automatically">

                                </div>

                            </details>

                        </div>


                        <label for="categorySortOrder">
                            Display Order *
                        </label>

                        <input type="number"
                               id="categorySortOrder"
                               min="0"
                               max="9999"
                               step="1"
                               required>

                        <p class="helper-text">

                            Categories with smaller numbers
                            appear first on the customer menu.

                        </p>


                        <div class="category-form-actions">

                            <button type="submit"
                                    id="saveCategoryButton">

                                Save Category

                            </button>

                            <button type="button"
                                    id="cancelCategoryButton"
                                    class="secondary-btn">

                                Cancel

                            </button>

                        </div>

                    </fieldset>

                </form>

            </section>

        `;

        foodPanel.before(panel);
    }


    // ======================================
    // STATUS MESSAGES
    // ======================================

    function categoryMessage(text, success = false) {

        $("categoryMessage").textContent = text;

        $("categoryMessage").style.color =
            success ? "#32D6A1" : "#FF9999";
    }


    function translationMessage(text, success = false) {

        $("categoryTranslationStatus").textContent = text;

        $("categoryTranslationStatus").style.color =
            success ? "#32D6A1" : "#FF9999";
    }


    // ======================================
    // CATEGORY BUSY STATE
    // ======================================

    function setCategoryManagementBusy(busy) {

        categoryBusy = busy;

        $("categoryFields").disabled = busy;

        $("addCategoryButton").disabled = busy;

        $("categoryList")
            .querySelectorAll("button")
            .forEach(button => {

                button.disabled = busy;

            });
    }


    // ======================================
    // CREATE CATEGORY ACTION BUTTON
    // ======================================

    function createButton(text, className, action) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.textContent = text;

        button.className = className;

        button.disabled =
            categoryBusy || managementBusy;

        button.addEventListener("click", () => {

            if (

                categoryBusy ||

                managementBusy ||

                !activeRestaurant

            ) return;

            action();
        });

        return button;
    }


    // ======================================
    // RENDER CATEGORY LIST
    // ======================================

    function renderCategoryManagement() {

        const list = $("categoryList");

        list.replaceChildren();

        if (!adminCategories.length) {

            const empty =
                document.createElement("p");

            empty.className = "helper-text";

            empty.textContent =
                "No categories found.";

            list.appendChild(empty);

            return;
        }


        const sorted = [...adminCategories].sort(

            (a, b) =>

                Number(a.sort_order) -
                Number(b.sort_order) ||

                a.name_en.localeCompare(b.name_en)

        );


        sorted.forEach(category => {

            const card =
                document.createElement("article");

            card.className =
                "category-admin-card";


            // Category display order.

            const order =
                document.createElement("div");

            order.className = "category-order";

            order.textContent =
                category.sort_order;


            // Category information.

            const info =
                document.createElement("div");

            info.className =
                "category-admin-info";


            const name =
                document.createElement("h3");

            name.textContent =
                category.name_en;


            const russian =
                document.createElement("p");

            russian.textContent =

                "RU: " +

                (category.name_ru || "Not translated");


            const chinese =
                document.createElement("p");

            chinese.textContent =

                "CN: " +

                (category.name_zh || "Not translated");


            // Count loaded food items in this category.

            const foodCount = adminFoods.filter(

                food => food.category_id === category.id

            ).length;


            const count =
                document.createElement("p");

            count.className =
                "category-item-count";

            count.textContent =

                foodCount +

                (foodCount === 1
                    ? " food item"
                    : " food items");


            info.append(

                name,

                russian,

                chinese,

                count

            );


            // Category action buttons.

            const actions =
                document.createElement("div");

            actions.className =
                "category-actions";


            actions.append(

                createButton(

                    "Edit",

                    "secondary-btn",

                    () => openCategoryForm(category)

                ),

                createButton(

                    "Delete",

                    "category-delete-btn",

                    () => deleteCategory(category)

                )

            );


            card.append(order, info, actions);

            list.appendChild(card);

        });
    }


    // ======================================
    // OPEN ADD / EDIT CATEGORY FORM
    // ======================================

    function openCategoryForm(category = null) {

        $("categoryForm").reset();

        categoryMessage("");

        translationMessage("");


        $("categoryId").value =
            category?.id || "";


        $("categoryFormTitle").textContent =

            category

                ? "Edit Category"

                : "Add New Category";


        $("categoryNameEn").value =
            category?.name_en || "";


        $("categoryNameRu").value =
            category?.name_ru || "";


        $("categoryNameZh").value =
            category?.name_zh || "";


        // Automatically suggest next display order.

        const nextOrder = Math.min(

            9999,

            Math.max(

                0,

                ...adminCategories.map(

                    item => Number(item.sort_order) || 0

                )

            ) + 1

        );


        $("categorySortOrder").value =

            category?.sort_order ?? nextOrder;


        $("categoryTranslationDetails").open =
            false;


        // Preserve existing translations.

        if (

            category?.name_ru?.trim() &&

            category?.name_zh?.trim()

        ) {

            translationSource =
                category.name_en.trim();

            translationMessage(

                "Saved translations are available.",

                true

            );

        } else {

            translationSource = "";

            translationMessage(

                "Translations will be generated when you save.",

                true

            );
        }


        $("categoryFormSection").hidden =
            false;


        $("categoryFormSection").scrollIntoView({

            behavior: "auto",

            block: "start"

        });


        $("categoryNameEn").focus({

            preventScroll: true

        });
    }


    // ======================================
    // CLOSE CATEGORY FORM
    // ======================================

    function closeCategoryForm() {

        $("categoryForm").reset();

        $("categoryId").value = "";

        translationSource = "";

        translationMessage("");

        $("categoryTranslationDetails").open =
            false;

        $("categoryFormSection").hidden =
            true;
    }


    // ======================================
    // RUN SECURE CATEGORY ACTION
    // ======================================

    function runCategoryAction(action) {

        if (

            categoryBusy ||

            managementBusy ||

            !activeRestaurant

        ) return;


        // Protect any unsaved food form data.

        if (!$("foodFormSection").hidden) {

            categoryMessage(

                "Please save or close the food form " +
                "before changing categories."

            );

            return;
        }


        categoryMessage("");


        return runManagementAction(async ctx => {

            try {

                await action(ctx);

            } catch (error) {

                if (isCurrentManagement(ctx)) {

                    categoryMessage(

                        error.message ||

                        "Category operation failed."

                    );
                }

            } finally {

                if (isCurrentManagement(ctx)) {

                    $("saveCategoryButton").textContent =
                        "Save Category";

                    $("translateCategoryButton").textContent =
                        "Generate Translations";
                }
            }

        });
    }


    // ======================================
    // VALIDATE CATEGORY NAME
    // ======================================

    function validateEnglishName(value) {

        const text = value.trim();

        if (

            !text ||

            text.length > 150 ||

            new TextEncoder().encode(text).length > 500

        ) {

            throw new Error(

                "Please enter a valid English category name."

            );
        }

        return text;
    }


    // ======================================
    // MYMEMORY AUTOMATIC TRANSLATION
    // ======================================

    async function generateCategoryTranslations(
        ctx,
        englishName
    ) {

        ensureCurrentManagement(ctx);

        const text =
            validateEnglishName(englishName);


        translationMessage(

            "Generating Russian and Chinese translations...",

            true

        );


        $("translateCategoryButton").textContent =
            "Translating...";


        try {


            // Reuse existing secure Edge Function.

            const { data, error } =

                await db.functions.invoke(

                    "translate-food",

                    {

                        body: {

                            text: text,

                            restaurant_id:
                                ctx.restaurantId

                        }
                    }
                );


            ensureCurrentManagement(ctx);


            if (error) {

                let errorText =

                    "Unable to generate translations. " +
                    "Please try again.";


                try {

                    const response =
                        await error.context.json();

                    if (
                        typeof response?.error === "string"
                    ) {

                        errorText = response.error;
                    }

                } catch {

                    // Use default error message.
                }


                throw new Error(errorText);
            }


            if (

                data?.name_en !== text ||

                typeof data?.name_ru !== "string" ||

                typeof data?.name_zh !== "string" ||

                !data.name_ru.trim() ||

                !data.name_zh.trim() ||

                data.name_ru.length > 500 ||

                data.name_zh.length > 500

            ) {

                throw new Error(

                    "Invalid translation result received."

                );
            }


            $("categoryNameRu").value =
                data.name_ru.trim();


            $("categoryNameZh").value =
                data.name_zh.trim();


            translationSource = text;


            translationMessage(

                "Russian and Chinese translations generated successfully!",

                true

            );


        } catch (error) {

            if (isCurrentManagement(ctx)) {

                translationMessage(error.message);

                $("categoryTranslationDetails").open =
                    true;
            }

            throw error;


        } finally {

            if (isCurrentManagement(ctx)) {

                $("translateCategoryButton").textContent =
                    "Generate Translations";
            }
        }
    }


    // ======================================
    // UPDATE MANUAL TRANSLATION STATE
    // ======================================

    function updateTranslationState() {

        const en =
            $("categoryNameEn").value.trim();

        const ru =
            $("categoryNameRu").value.trim();

        const zh =
            $("categoryNameZh").value.trim();


        if (en && ru && zh) {

            translationSource = en;

            translationMessage(

                "Translations are ready to save.",

                true

            );

        } else {

            translationSource = "";

            translationMessage(

                "Missing translations will be generated when you save.",

                true

            );
        }
    }


    // ======================================
    // REFRESH CATEGORY AND FOOD MANAGEMENT
    // ======================================

    async function refreshCategoryData(
        ctx,
        successMessage
    ) {

        ensureCurrentManagement(ctx);

        try {

            await loadManagement(ctx);

            categoryMessage(
                successMessage,
                true
            );

        } catch {

            if (isCurrentManagement(ctx)) {

                categoryMessage(

                    "Change saved, but the dashboard " +
                    "could not refresh. Please reload the page."

                );
            }
        }
    }


    // ======================================
    // SAVE CATEGORY
    // ======================================

    function saveCategory(event) {

        event.preventDefault();


        runCategoryAction(async ctx => {

            const categoryId =
                $("categoryId").value;


            const nameEn = validateEnglishName(

                $("categoryNameEn").value

            );


            const orderValue =
                $("categorySortOrder").value;


            const sortOrder =
                Number(orderValue);


            // Validate display order.

            if (

                orderValue === "" ||

                !Number.isInteger(sortOrder) ||

                sortOrder < 0 ||

                sortOrder > 9999

            ) {

                throw new Error(

                    "Please enter a valid display order."

                );
            }


            // Verify edited category exists.

            if (

                categoryId &&

                !adminCategories.some(

                    item => item.id === categoryId

                )

            ) {

                throw new Error(

                    "Category not found."

                );
            }


            // Prevent duplicate category names
            // among the currently loaded categories.

            const duplicate = adminCategories.some(

                item =>

                    item.id !== categoryId &&

                    item.name_en.trim().toLowerCase() ===

                    nameEn.toLowerCase()

            );


            if (duplicate) {

                throw new Error(

                    "A category with this name already exists."

                );
            }


            $("saveCategoryButton").textContent =
                "Saving...";


            // Generate translations only when needed.

            if (

                translationSource !== nameEn ||

                !$("categoryNameRu").value.trim() ||

                !$("categoryNameZh").value.trim()

            ) {

                await generateCategoryTranslations(

                    ctx,

                    nameEn

                );
            }


            ensureCurrentManagement(ctx);


            const nameRu =
                $("categoryNameRu").value.trim();

            const nameZh =
                $("categoryNameZh").value.trim();


            if (

                !nameRu ||

                !nameZh ||

                nameRu.length > 500 ||

                nameZh.length > 500

            ) {

                throw new Error(

                    "Valid Russian and Chinese translations are required."

                );
            }


            // Prepare database payload.

            const payload = {

                restaurant_id:
                    ctx.restaurantId,

                name_en: nameEn,

                name_ru: nameRu,

                name_zh: nameZh,

                sort_order: sortOrder

            };


            let result;


            if (categoryId) {


                // Update existing category.

                result = await db

                    .from("categories")

                    .update(payload)

                    .eq("id", categoryId)

                    .eq(

                        "restaurant_id",

                        ctx.restaurantId

                    )

                    .select("id")

                    .single();


            } else {


                // Insert new category.

                result = await db

                    .from("categories")

                    .insert(payload)

                    .select("id")

                    .single();

            }


            ensureCurrentManagement(ctx);


            if (result.error) {

                throw result.error;
            }


            closeCategoryForm();


            await refreshCategoryData(

                ctx,

                categoryId

                    ? "Category updated successfully!"

                    : "Category added successfully in all three languages!"

            );

        });
    }


    // ======================================
    // DELETE CATEGORY SAFELY
    // ======================================

    function deleteCategory(category) {

        if (

            categoryBusy ||

            managementBusy ||

            !activeRestaurant

        ) return;


        // Prevent deleting categories with food items.

        const foodCount = adminFoods.filter(

            food => food.category_id === category.id

        ).length;


        if (foodCount > 0) {

            categoryMessage(

                "This category contains " +

                foodCount +

                " food item(s). Move those items to another " +

                "category before deleting it."

            );

            return;
        }


        if (!$("foodFormSection").hidden) {

            categoryMessage(

                "Please save or close the food form first."

            );

            return;
        }


        const confirmed = window.confirm(

            'Delete category "' +

            category.name_en +

            '"? This cannot be undone.'

        );


        if (!confirmed) return;


        runCategoryAction(async ctx => {


            // Check database for linked food items.
            // This also checks items not loaded in the UI.

            const {

                count,

                error: countError

            } = await db

                .from("menu_items")

                .select("id", {

                    count: "exact",

                    head: true

                })

                .eq(

                    "restaurant_id",

                    ctx.restaurantId

                )

                .eq("category_id", category.id);


            ensureCurrentManagement(ctx);


            if (countError) {

                throw countError;
            }


            if (count === null) {

                throw new Error(

                    "Unable to verify linked food items."

                );
            }


            if (count > 0) {

                throw new Error(

                    "This category still contains food items. " +

                    "Move them to another category first."

                );
            }


            const { error } = await db

                .from("categories")

                .delete()

                .eq("id", category.id)

                .eq(

                    "restaurant_id",

                    ctx.restaurantId

                )

                .select("id")

                .single();


            ensureCurrentManagement(ctx);


            if (error) {


                // PostgreSQL foreign key protection.

                if (error.code === "23503") {

                    throw new Error(

                        "This category is still linked to food items " +

                        "and cannot be deleted."

                    );
                }

                throw error;
            }


            closeCategoryForm();


            await refreshCategoryData(

                ctx,

                "Category deleted successfully."

            );

        });
    }


    // ======================================
    // RESET CATEGORY MANAGEMENT
    // ======================================

    function resetCategoryManagement() {

        closeCategoryForm();

        $("categoryList").replaceChildren();

        categoryMessage("");

        setCategoryManagementBusy(false);

        $("saveCategoryButton").textContent =
            "Save Category";

        $("translateCategoryButton").textContent =
            "Generate Translations";
    }


    // ======================================
    // INITIALIZE CATEGORY MANAGEMENT
    // ======================================

    function initializeCategories() {

        createCategoryInterface();


        // Add new category.

        $("addCategoryButton").addEventListener(

            "click",

            () => {

                if (

                    !categoryBusy &&

                    !managementBusy &&

                    activeRestaurant

                ) {

                    openCategoryForm();
                }
            }
        );


        // Close category form.

        $("cancelCategoryButton").addEventListener(

            "click",

            () => {

                if (!categoryBusy && !managementBusy) {

                    closeCategoryForm();

                    categoryMessage("");
                }
            }
        );


        // Clear translations when English changes.

        $("categoryNameEn").addEventListener(

            "input",

            () => {

                const current =
                    $("categoryNameEn").value.trim();


                if (current !== translationSource) {

                    translationSource = "";

                    $("categoryNameRu").value = "";

                    $("categoryNameZh").value = "";

                    translationMessage(

                        "Translations will be generated when you save.",

                        true

                    );
                }
            }
        );


        // Support manual translation corrections.

        $("categoryNameRu").addEventListener(

            "input",

            updateTranslationState

        );


        $("categoryNameZh").addEventListener(

            "input",

            updateTranslationState

        );


        // Generate translations manually.

        $("translateCategoryButton").addEventListener(

            "click",

            () => {

                runCategoryAction(async ctx => {

                    await generateCategoryTranslations(

                        ctx,

                        $("categoryNameEn").value

                    );

                    ensureCurrentManagement(ctx);

                    $("categoryTranslationDetails").open =
                        true;

                });
            }
        );


        // Save category form.

        $("categoryForm").addEventListener(

            "submit",

            saveCategory

        );


        console.info(

            "TAPEX Category Management initialized."

        );
    }


    // ======================================
    // CONNECT WITH EXISTING MANAGEMENT SYSTEM
    // ======================================

    initializeCategories();


    window.renderCategoryManagement =
        renderCategoryManagement;


    window.resetCategoryManagement =
        resetCategoryManagement;


    window.setCategoryManagementBusy =
        setCategoryManagementBusy;

})();

// ==========================================
// END OF CATEGORY MANAGEMENT SYSTEM
// ==========================================
