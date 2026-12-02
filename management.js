
// =============================================
// TAPEX SMART MENU PRO
// Restaurant Food Management System
// Translation Provider: MyMemory Free API
// Languages: English, Russian, Simplified Chinese
// =============================================

const mg = id => document.getElementById(id);

let adminFoods = [];
let adminCategories = [];
let managementBusy = false;
let managementSession = 0;
let previewObjectUrl = null;
let translationSource = "";

const imageTypes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
};


// =============================================
// STATUS MESSAGES
// =============================================

function managementMessage(text, success = false) {

    mg("managementMessage").textContent = text;

    mg("managementMessage").style.color =
        success ? "#32D6A1" : "#FF9999";
}


function translationMessage(text, success = false) {

    mg("translationStatus").textContent = text;

    mg("translationStatus").style.color =
        success ? "#32D6A1" : "#FF9999";
}


// =============================================
// SESSION VERIFICATION
// =============================================

function isCurrentManagement(ctx) {

    return activeRestaurant?.id === ctx.restaurantId &&
           managementSession === ctx.session;
}


function ensureCurrentManagement(ctx) {

    if (!isCurrentManagement(ctx)) {

        throw new Error(
            "Your session has changed. Please sign in again."
        );
    }
}


// =============================================
// MANAGEMENT BUSY STATE
// =============================================

function setManagementBusy(busy) {

    managementBusy = busy;

    mg("foodFields").disabled = busy;

    mg("addFoodButton").disabled = busy;

    mg("logoutButton").disabled = busy;

    mg("foodList")
        .querySelectorAll("button")
        .forEach(button => {

            button.disabled = busy;

        });
}


async function runManagementAction(action) {

    if (managementBusy || !activeRestaurant) return;

    const ctx = {

        restaurantId: activeRestaurant.id,

        session: managementSession

    };

    setManagementBusy(true);

    managementMessage("");

    try {

        await action(ctx);

    } catch (error) {

        if (isCurrentManagement(ctx)) {

            managementMessage(
                error.message || "Something went wrong."
            );
        }

    } finally {

        if (isCurrentManagement(ctx)) {

            setManagementBusy(false);

            mg("saveFoodButton").textContent =
                "Save Food Item";

            mg("translateButton").textContent =
                "Generate Translations";
        }
    }
}


// =============================================
// LOAD RESTAURANT DATA
// =============================================

async function loadManagement(ctx) {

    ensureCurrentManagement(ctx);

    const [categoryResult, foodResult] =
        await Promise.all([

            db.from("categories")
                .select("*")
                .eq("restaurant_id", ctx.restaurantId)
                .order("sort_order")
                .order("name_en"),

            db.from("menu_items")
                .select("*")
                .eq("restaurant_id", ctx.restaurantId)
                .order("sort_order")
                .order("name_en")

        ]);

    ensureCurrentManagement(ctx);

    if (categoryResult.error) {

        throw categoryResult.error;
    }

    if (foodResult.error) {

        throw foodResult.error;
    }

    adminCategories = categoryResult.data || [];

    adminFoods = foodResult.data || [];

    renderCategoryOptions();

    renderAdminFoods();
}


// =============================================
// REFRESH DASHBOARD AFTER SAVING
// =============================================

async function refreshAfterSave(ctx, successText) {

    ensureCurrentManagement(ctx);

    try {

        await loadManagement(ctx);

        managementMessage(
            successText,
            true
        );

    } catch {

        if (isCurrentManagement(ctx)) {

            managementMessage(
                "Changes saved, but the dashboard could not " +
                "refresh. Please reload the page."
            );
        }
    }
}


// =============================================
// DASHBOARD STATISTICS
// =============================================

function renderStatistics() {

    const totalItems = adminFoods.length;

    const visibleItems = adminFoods.filter(
        food => food.is_visible
    ).length;

    const hiddenItems = adminFoods.filter(
        food => !food.is_visible
    ).length;

    mg("totalItems").textContent = totalItems;

    mg("visibleItems").textContent = visibleItems;

    mg("hiddenItems").textContent = hiddenItems;
}


// =============================================
// CATEGORY DROPDOWN
// =============================================

function renderCategoryOptions() {

    const select = mg("foodCategory");

    select.replaceChildren();

    const placeholder =
        document.createElement("option");

    placeholder.value = "";

    placeholder.textContent = "Select a category";

    placeholder.disabled = true;

    placeholder.selected = true;

    select.appendChild(placeholder);

    adminCategories.forEach(category => {

        const option =
            document.createElement("option");

        option.value = category.id;

        option.textContent = category.name_en;

        select.appendChild(option);

    });
}


// =============================================
// VALIDATE IMAGE URL
// =============================================

function validImageUrl(value) {

    if (!value) return null;

    try {

        const url = new URL(value);

        return url.protocol === "https:"
            ? url.href
            : null;

    } catch {

        return null;
    }
}


// =============================================
// CREATE ACTION BUTTONS
// =============================================

function createActionButton(
    text,
    className,
    action
) {

    const button =
        document.createElement("button");

    button.type = "button";

    button.textContent = text;

    button.className = className || "";

    button.disabled = managementBusy;

    button.addEventListener("click", () => {

        if (!managementBusy && activeRestaurant) {

            action();
        }

    });

    return button;
}


// =============================================
// DISPLAY FOOD ITEMS
// =============================================

function renderAdminFoods() {

    renderStatistics();

    const list = mg("foodList");

    list.replaceChildren();

    const search = mg("adminSearch")
        .value
        .trim()
        .toLowerCase();

    const filtered = adminFoods.filter(food =>

        [
            food.name_en,
            food.name_ru,
            food.name_zh

        ].some(name =>

            (name || "")
                .toLowerCase()
                .includes(search)
        )
    );


    // Empty food list.

    if (!filtered.length) {

        const empty =
            document.createElement("p");

        empty.textContent = "No food items found.";

        list.appendChild(empty);

        return;
    }


    // Create food cards.

    filtered.forEach(food => {

        const card =
            document.createElement("article");

        card.className = "admin-food-card";


        // Image placeholder.

        const placeholder = () => {

            const box =
                document.createElement("div");

            box.className =
                "admin-food-photo photo-placeholder";

            box.textContent = "No photo";

            return box;
        };

        let photo = placeholder();

        const imageUrl =
            validImageUrl(food.image_url);


        // Food image.

        if (imageUrl) {

            photo = document.createElement("img");

            photo.className = "admin-food-photo";

            photo.alt = food.name_en;

            photo.loading = "lazy";

            photo.onerror = () => {

                photo.replaceWith(placeholder());
            };

            photo.src = imageUrl;
        }


        // Food information.

        const info =
            document.createElement("div");

        info.className = "admin-food-info";


        // English food name.

        const name =
            document.createElement("h3");

        name.textContent = food.name_en;


        // Category.

        const category = adminCategories.find(

            item => item.id === food.category_id

        );

        const categoryText =
            document.createElement("p");

        categoryText.textContent =
            category?.name_en || "Uncategorized";


        // Food price.

        const price =
            document.createElement("strong");

        price.textContent =

            "LKR " +

            Number(food.price).toLocaleString(
                "en-LK",
                {
                    maximumFractionDigits: 2
                }
            );


        // Visibility status.

        const visibility =
            document.createElement("div");

        visibility.className =

            "visibility-label" +

            (food.is_visible ? " visible" : "");

        visibility.textContent =
            food.is_visible ? "Visible" : "Hidden";


        // Append food information.

        info.append(

            name,

            categoryText,

            price,

            visibility

        );


        // Food action buttons.

        const actions =
            document.createElement("div");

        actions.className = "food-actions";

        actions.append(

            createActionButton(

                "Edit",

                "secondary-btn",

                () => openFoodForm(food)

            ),

            createActionButton(

                food.is_visible ? "Hide" : "Show",

                "secondary-btn",

                () => toggleFoodVisibility(food)

            ),

            createActionButton(

                "Delete",

                "delete-btn",

                () => deleteFood(food)

            )
        );


        // Append the complete card.

        card.append(

            photo,

            info,

            actions

        );

        list.appendChild(card);

    });
}


// =============================================
// CLEAR PHOTO PREVIEW
// =============================================

function clearPhotoPreview() {

    if (previewObjectUrl) {

        URL.revokeObjectURL(previewObjectUrl);

        previewObjectUrl = null;
    }

    mg("photoPreview").removeAttribute("src");

    mg("photoPreview").hidden = true;
}


// =============================================
// RESTORE EXISTING PHOTO PREVIEW
// =============================================

function restoreExistingPhotoPreview() {

    clearPhotoPreview();

    const food = adminFoods.find(

        item => item.id === mg("foodId").value

    );

    const imageUrl =
        validImageUrl(food?.image_url);

    if (imageUrl) {

        mg("photoPreview").src = imageUrl;

        mg("photoPreview").hidden = false;
    }
}


// =============================================
// OPEN ADD / EDIT FOOD FORM
// =============================================

function openFoodForm(food = null) {

    mg("foodForm").reset();

    clearPhotoPreview();

    managementMessage("");

    translationMessage("");


    // Food item ID.

    mg("foodId").value = food?.id || "";


    // Form title.

    mg("formTitle").textContent =

        food

            ? "Edit Food Item"

            : "Add New Food Item";


    // Food names.

    mg("foodNameEn").value =
        food?.name_en || "";

    mg("foodNameRu").value =
        food?.name_ru || "";

    mg("foodNameZh").value =
        food?.name_zh || "";


    // Food price.

    mg("foodPrice").value =
        food?.price ?? "";


    // Food category.

    mg("foodCategory").value =
        food?.category_id || "";


    // Food visibility.

    mg("foodVisible").checked =
        food?.is_visible ?? true;


    // Collapse translation fields.

    mg("translationDetails").open = false;


    // Preserve previously saved translations.

    if (

        food?.name_ru?.trim() &&

        food?.name_zh?.trim()

    ) {

        translationSource =
            food.name_en.trim();

        translationMessage(

            "Saved translations are available.",

            true

        );

    } else {

        translationSource = "";

        translationMessage(

            "Translations will be generated automatically when you save.",

            true

        );
    }


    // Display existing photo.

    const imageUrl =
        validImageUrl(food?.image_url);

    if (imageUrl) {

        mg("photoPreview").src = imageUrl;

        mg("photoPreview").hidden = false;
    }


    // Display the food form.

    mg("foodFormSection").hidden = false;

    mg("foodFormSection").scrollIntoView({

        behavior: "auto",

        block: "start"

    });

    mg("foodNameEn").focus({

        preventScroll: true

    });
}


// =============================================
// CLOSE FOOD FORM
// =============================================

function closeFoodForm() {

    mg("foodForm").reset();

    mg("foodId").value = "";

    translationSource = "";

    translationMessage("");

    clearPhotoPreview();

    mg("translationDetails").open = false;

    mg("foodFormSection").hidden = true;
}


// =============================================
// MYMEMORY AUTOMATIC TRANSLATION
// =============================================

async function generateTranslations(
    ctx,
    englishName
) {

    ensureCurrentManagement(ctx);

    const text = englishName.trim();


    // Validate the English food name.

    if (

        !text ||

        text.length > 150 ||

        new TextEncoder()
            .encode(text).length > 500

    ) {

        throw new Error(

            "Please enter a valid English food name."

        );
    }


    translationMessage(

        "Generating Russian and Chinese translations...",

        true

    );

    mg("translateButton").textContent =
        "Translating...";


    try {


        // Call the secure Supabase Edge Function.
        // The Edge Function communicates with MyMemory.
        // No Google Cloud API key is required.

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


        // Handle Edge Function errors.

        if (error) {

            let errorText =

                "Unable to generate translations. " +
                "Please try again.";


            try {

                const body =
                    await error.context.json();

                if (
                    typeof body?.error === "string"
                ) {

                    errorText = body.error;
                }

            } catch {

                // Use the default error message.
            }

            throw new Error(errorText);
        }


        // Validate translation response.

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


        // Update Russian food name.

        mg("foodNameRu").value =
            data.name_ru.trim();


        // Update Chinese food name.

        mg("foodNameZh").value =
            data.name_zh.trim();


        // Remember the English source name.

        translationSource = text;


        // Show success message.

        translationMessage(

            "Russian and Chinese translations generated successfully!",

            true

        );


        return {

            name_ru: data.name_ru.trim(),

            name_zh: data.name_zh.trim()

        };


    } catch (error) {

        if (isCurrentManagement(ctx)) {

            translationMessage(

                error.message ||

                "Automatic translation failed."

            );

            mg("translationDetails").open = true;
        }

        throw error;


    } finally {

        if (isCurrentManagement(ctx)) {

            mg("translateButton").textContent =
                "Generate Translations";
        }
    }
}


// =============================================
// CLEAR OLD TRANSLATIONS WHEN ENGLISH CHANGES
// =============================================

mg("foodNameEn").addEventListener("input", () => {

    const currentEnglishName =

        mg("foodNameEn").value.trim();


    if (currentEnglishName !== translationSource) {

        translationSource = "";

        mg("foodNameRu").value = "";

        mg("foodNameZh").value = "";


        translationMessage(

            "Translations will be generated automatically when you save.",

            true

        );
    }
});


// =============================================
// ALLOW OPTIONAL MANUAL TRANSLATION CORRECTIONS
// =============================================

function updateManualTranslationState() {

    const englishName =
        mg("foodNameEn").value.trim();

    const russianName =
        mg("foodNameRu").value.trim();

    const chineseName =
        mg("foodNameZh").value.trim();


    if (

        englishName &&

        russianName &&

        chineseName

    ) {

        translationSource = englishName;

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


mg("foodNameRu").addEventListener(

    "input",

    updateManualTranslationState

);


mg("foodNameZh").addEventListener(

    "input",

    updateManualTranslationState

);


// =============================================
// GENERATE TRANSLATIONS BUTTON
// =============================================

mg("translateButton").addEventListener("click", () => {

    runManagementAction(async ctx => {

        await generateTranslations(

            ctx,

            mg("foodNameEn").value

        );

        ensureCurrentManagement(ctx);

        mg("translationDetails").open = true;

    });
});


// =============================================
// VALIDATE FOOD PHOTO
// =============================================

function validatePhoto(file) {

    if (!Object.hasOwn(imageTypes, file.type)) {

        throw new Error(

            "Please select a JPEG, PNG or WebP image."

        );
    }


    if (

        !file.size ||

        file.size > 5 * 1024 * 1024

    ) {

        throw new Error(

            "Photo must be a valid image no larger than 5 MB."

        );
    }
}


// =============================================
// UPLOAD FOOD PHOTO TO SUPABASE STORAGE
// =============================================

async function uploadFoodPhoto(file, ctx) {

    ensureCurrentManagement(ctx);

    validatePhoto(file);


    const extension =
        imageTypes[file.type];


    const fileName =

        crypto.randomUUID() +

        "." +

        extension;


    const filePath =

        ctx.restaurantId +

        "/food/" +

        fileName;


    // Upload the photo.

    const { error } = await db.storage

        .from("menu-images")

        .upload(

            filePath,

            file,

            {

                contentType: file.type,

                cacheControl: "3600",

                upsert: false

            }
        );


    ensureCurrentManagement(ctx);


    if (error) {

        throw error;
    }


    // Get the public image URL.

    const { data } = db.storage

        .from("menu-images")

        .getPublicUrl(filePath);


    if (!data?.publicUrl) {

        throw new Error(

            "Unable to retrieve the uploaded image URL."

        );
    }


    return data.publicUrl;
}


// =============================================
// SAVE FOOD ITEM
// AUTOMATIC TRANSLATION + DATABASE SAVING
// =============================================

async function saveFood(event) {

    event.preventDefault();


    await runManagementAction(async ctx => {


        // Read form values.

        const foodId =
            mg("foodId").value;


        const nameEn =
            mg("foodNameEn").value.trim();


        const categoryId =
            mg("foodCategory").value;


        const priceInput =
            mg("foodPrice").value;


        const price =
            Number(priceInput);


        const file =
            mg("foodImage").files[0];


        const isVisible =
            mg("foodVisible").checked;


        // Validate English food name.

        if (

            !nameEn ||

            nameEn.length > 150 ||

            new TextEncoder()
                .encode(nameEn).length > 500

        ) {

            throw new Error(

                "Please enter a valid English food name."

            );
        }


        // Validate price.

        if (

            !priceInput ||

            !Number.isFinite(price) ||

            price < 0 ||

            price > 99999999.99

        ) {

            throw new Error(

                "Please enter a valid price."

            );
        }


        // Validate the selected category.

        if (

            !adminCategories.some(

                category => category.id === categoryId

            )

        ) {

            throw new Error(

                "Please select a category."

            );
        }


        // Validate the photo before translating.

        if (file) {

            validatePhoto(file);
        }


        // Verify an edited food item still exists.

        if (

            foodId &&

            !adminFoods.some(

                food => food.id === foodId

            )

        ) {

            throw new Error(

                "Food item not found."

            );
        }


        mg("saveFoodButton").textContent =
            "Saving...";


        // =====================================
        // AUTOMATIC LANGUAGE TRANSLATION
        // =====================================

        // Generate translations only when needed.

        if (

            translationSource !== nameEn ||

            !mg("foodNameRu").value.trim() ||

            !mg("foodNameZh").value.trim()

        ) {

            managementMessage(

                "Generating Russian and Chinese translations...",

                true

            );


            await generateTranslations(

                ctx,

                nameEn

            );
        }


        ensureCurrentManagement(ctx);


        // Read generated or manually corrected names.

        const nameRu =
            mg("foodNameRu").value.trim();

        const nameZh =
            mg("foodNameZh").value.trim();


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


        // =====================================
        // PREPARE DATABASE PAYLOAD
        // =====================================

        const payload = {

            restaurant_id: ctx.restaurantId,

            category_id: categoryId,

            name_en: nameEn,

            name_ru: nameRu,

            name_zh: nameZh,

            price: price,

            is_visible: isVisible

        };


        // =====================================
        // UPLOAD PHOTO IF SELECTED
        // =====================================

        if (file) {

            managementMessage(

                "Uploading food photo...",

                true

            );

            payload.image_url =

                await uploadFoodPhoto(

                    file,

                    ctx

                );
        }


        ensureCurrentManagement(ctx);


        // =====================================
        // SAVE TO SUPABASE DATABASE
        // =====================================

        managementMessage(

            "Saving food item...",

            true

        );


        let result;


        if (foodId) {


            // Update existing food item.

            result = await db

                .from("menu_items")

                .update(payload)

                .eq("id", foodId)

                .eq(

                    "restaurant_id",

                    ctx.restaurantId

                )

                .select("id")

                .single();


        } else {


            // Insert new food item.

            result = await db

                .from("menu_items")

                .insert(payload)

                .select("id")

                .single();

        }


        ensureCurrentManagement(ctx);


        if (result.error) {

            throw result.error;
        }


        // Close form after successful saving.

        closeFoodForm();


        // Refresh dashboard.

        await refreshAfterSave(

            ctx,

            "Food item saved successfully in all three languages!"

        );

    });
}


// =============================================
// HIDE / SHOW FOOD ITEM
// =============================================

function toggleFoodVisibility(food) {

    runManagementAction(async ctx => {

        const newVisibility =
            !food.is_visible;


        const { error } = await db

            .from("menu_items")

            .update({

                is_visible: newVisibility

            })

            .eq("id", food.id)

            .eq(

                "restaurant_id",

                ctx.restaurantId

            )

            .select("id")

            .single();


        ensureCurrentManagement(ctx);


        if (error) {

            throw error;
        }


        closeFoodForm();


        await refreshAfterSave(

            ctx,

            newVisibility

                ? "Food item is now visible."

                : "Food item hidden successfully."

        );

    });
}


// =============================================
// DELETE FOOD ITEM
// =============================================

function deleteFood(food) {

    if (

        managementBusy ||

        !activeRestaurant

    ) return;


    const confirmed = window.confirm(

        'Delete "' +

        food.name_en +

        '" from your menu? This cannot be undone.'

    );


    if (!confirmed) return;


    runManagementAction(async ctx => {


        const { error } = await db

            .from("menu_items")

            .delete()

            .eq("id", food.id)

            .eq(

                "restaurant_id",

                ctx.restaurantId

            )

            .select("id")

            .single();


        ensureCurrentManagement(ctx);


        if (error) {

            throw error;
        }


        closeFoodForm();


        await refreshAfterSave(

            ctx,

            "Food item deleted successfully."

        );

    });
}


// =============================================
// RESET DASHBOARD AFTER LOGOUT
// =============================================

function resetManagement() {


    // Invalidate previous management requests.

    managementSession++;


    // Clear loaded restaurant data.

    adminFoods = [];

    adminCategories = [];


    // Reset food form.

    closeFoodForm();


    // Clear search.

    mg("adminSearch").value = "";


    // Clear dashboard.

    renderCategoryOptions();

    renderAdminFoods();


    // Reset buttons.

    setManagementBusy(false);


    mg("saveFoodButton").textContent =
        "Save Food Item";


    mg("translateButton").textContent =
        "Generate Translations";


    // Clear status messages.

    managementMessage("");

    translationMessage("");
}


// =============================================
// ADD FOOD BUTTON
// =============================================

mg("addFoodButton").addEventListener("click", () => {

    if (

        !managementBusy &&

        activeRestaurant

    ) {

        openFoodForm();
    }
});


// =============================================
// CANCEL FOOD FORM BUTTON
// =============================================

mg("cancelFoodButton").addEventListener("click", () => {

    if (!managementBusy) {

        closeFoodForm();

        managementMessage("");
    }
});


// =============================================
// FOOD SEARCH
// =============================================

mg("adminSearch").addEventListener(

    "input",

    renderAdminFoods

);


// =============================================
// FOOD FORM SUBMISSION
// =============================================

mg("foodForm").addEventListener(

    "submit",

    saveFood

);


// =============================================
// PHOTO PREVIEW EVENT
// =============================================

mg("foodImage").addEventListener("change", event => {


    const file =
        event.target.files[0];


    clearPhotoPreview();


    try {


        // Restore existing image if no file is selected.

        if (!file) {

            restoreExistingPhotoPreview();

            return;
        }


        // Validate the selected file.

        validatePhoto(file);


        // Create temporary preview URL.

        previewObjectUrl =
            URL.createObjectURL(file);


        // Display the photo preview.

        mg("photoPreview").src =
            previewObjectUrl;


        mg("photoPreview").hidden = false;


        managementMessage("");


    } catch (error) {


        // Clear invalid file.

        event.target.value = "";


        restoreExistingPhotoPreview();


        managementMessage(

            error.message ||

            "Invalid photo selected."

        );
    }
});


// =============================================
// END OF TAPEX FOOD MANAGEMENT SYSTEM
// =============================================
