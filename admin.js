
// ==========================================
// TAPEX SMART MENU PRO
// Secure Admin Authentication System
// Compatible with MyMemory management.js
// ==========================================

const ADMIN_RESTAURANT_SLUG = "abeys-beach";


// ==========================================
// HTML ELEMENTS
// ==========================================

const loginSection =
    document.getElementById("loginSection");

const dashboardSection =
    document.getElementById("dashboardSection");

const loginForm =
    document.getElementById("loginForm");

const loginButton =
    document.getElementById("loginButton");

const logoutButton =
    document.getElementById("logoutButton");

const message =
    document.getElementById("message");


// ==========================================
// APPLICATION STATE
// ==========================================

let activeRestaurant = null;

let authGeneration = 0;


// ==========================================
// DISPLAY AUTHENTICATION MESSAGES
// ==========================================

function showMessage(text, success = false) {

    message.textContent = text;

    message.style.color =

        success

            ? "#32D6A1"

            : "#FF9999";

}


// ==========================================
// CHECK APPLICATION REQUIREMENTS
// ==========================================

function checkApplicationSetup() {

    const requiredElements = [

        "loginSection",

        "dashboardSection",

        "loginForm",

        "email",

        "password",

        "loginButton",

        "logoutButton",

        "message",

        "restaurantName",

        "welcomeMessage",

        "totalItems",

        "visibleItems",

        "hiddenItems",

        "managementMessage",

        "addFoodButton",

        "adminSearch",

        "foodList",

        "foodFormSection",

        "formTitle",

        "foodForm",

        "foodFields",

        "foodId",

        "foodNameEn",

        "foodNameRu",

        "foodNameZh",

        "foodCategory",

        "foodPrice",

        "foodImage",

        "photoPreview",

        "foodVisible",

        "saveFoodButton",

        "cancelFoodButton",

        "translateButton",

        "translationStatus",

        "translationDetails"

    ];


    const missingElements =

        requiredElements.filter(id =>

            !document.getElementById(id)

        );


    if (missingElements.length > 0) {

        console.error(

            "Missing HTML elements:",

            missingElements

        );

        throw new Error(

            "Admin HTML is incomplete. Missing elements: " +

            missingElements.join(", ")

        );
    }


    // Verify Supabase client.

    if (typeof db === "undefined") {

        throw new Error(

            "Supabase client not loaded. Check supabase.js."

        );
    }


    // Verify management functions.

    if (

        typeof loadManagement !== "function" ||

        typeof resetManagement !== "function" ||

        typeof runManagementAction !== "function" ||

        typeof managementMessage !== "function" ||

        typeof managementBusy === "undefined"

    ) {

        throw new Error(

            "Food management system not loaded. " +

            "Check management.js."

        );
    }


    console.info(

        "TAPEX application setup verified."

    );
}


// ==========================================
// SHOW LOGIN PAGE
// ==========================================

function showLogin() {

    authGeneration++;

    activeRestaurant = null;


    // Hide admin dashboard.

    dashboardSection.hidden = true;

    loginSection.hidden = false;


    // Clear restaurant information.

    document.getElementById(
        "restaurantName"
    ).textContent = "";


    document.getElementById(
        "welcomeMessage"
    ).textContent = "";


    // Clear management data.

    resetManagement();

}


// ==========================================
// VERIFY RESTAURANT ADMIN ACCESS
// ==========================================

async function verifyAdmin() {

    const generation = authGeneration;


    // Verify authenticated user.

    const {

        data: { user },

        error: userError

    } = await db.auth.getUser();


    if (generation !== authGeneration) {

        return;
    }


    if (userError || !user) {

        throw new Error(

            "Your session has expired. Please sign in again."

        );
    }


    // Load restaurant information.

    const {

        data: restaurant,

        error: restaurantError

    } = await db

        .from("restaurants")

        .select("id, name, slug")

        .eq(

            "slug",

            ADMIN_RESTAURANT_SLUG

        )

        .maybeSingle();


    if (generation !== authGeneration) {

        return;
    }


    if (restaurantError) {

        throw restaurantError;
    }


    if (!restaurant) {

        await db.auth.signOut({

            scope: "local"

        });

        throw new Error(

            "Restaurant not found or access denied."

        );
    }


    // ======================================
    // CHECK RESTAURANT ADMIN MEMBERSHIP
    // ======================================

    const {

        data: membership,

        error: membershipError

    } = await db

        .from("restaurant_admins")

        .select("restaurant_id, user_id")

        .eq(

            "restaurant_id",

            restaurant.id

        )

        .eq(

            "user_id",

            user.id

        )

        .maybeSingle();


    if (generation !== authGeneration) {

        return;
    }


    if (membershipError) {

        throw membershipError;
    }


    if (!membership) {

        await db.auth.signOut({

            scope: "local"

        });

        throw new Error(

            "You do not have administrator access."

        );
    }


    // ======================================
    // SET ACTIVE RESTAURANT
    // ======================================

    activeRestaurant = restaurant;


    document.getElementById(
        "restaurantName"
    ).textContent = restaurant.name;


    document.getElementById(
        "welcomeMessage"
    ).textContent =

        "Signed in as " + user.email;


    // Open dashboard.

    loginSection.hidden = true;

    dashboardSection.hidden = false;


    // Authentication success.

    showMessage(

        "Successfully signed in!",

        true

    );


    // ======================================
    // LOAD FOOD MANAGEMENT DASHBOARD
    // ======================================

    await runManagementAction(async ctx => {

        managementMessage(

            "Loading restaurant menu...",

            true

        );


        // Load food items and categories.

        await loadManagement(ctx);


        managementMessage(

            "",

            true

        );


        console.info(

            "TAPEX restaurant menu loaded successfully."

        );

    });

}


// ==========================================
// ADMIN LOGIN
// ==========================================

loginForm.addEventListener("submit", async event => {

    event.preventDefault();


    if (loginButton.disabled) {

        return;
    }


    const email =

        document.getElementById("email")

            .value

            .trim();


    const password =

        document.getElementById("password")

            .value;


    if (!email || !password) {

        showMessage(

            "Please enter your email and password."

        );

        return;
    }


    loginButton.disabled = true;

    loginButton.textContent = "Signing in...";


    showMessage("");


    try {


        // Authenticate with Supabase.

        const { error } =

            await db.auth.signInWithPassword({

                email,

                password

            });


        if (error) {

            throw error;
        }


        // Verify restaurant access
        // and load the food dashboard.

        await verifyAdmin();


    } catch (error) {


        showLogin();


        showMessage(

            error.message ||

            "Unable to sign in. Please try again."

        );


    } finally {


        document.getElementById(
            "password"
        ).value = "";


        loginButton.disabled = false;

        loginButton.textContent = "Sign In";

    }

});


// ==========================================
// ADMIN LOGOUT
// ==========================================

logoutButton.addEventListener("click", async () => {


    // Prevent logout while a management
    // operation is running.

    if (managementBusy) {

        return;
    }


    logoutButton.disabled = true;

    logoutButton.textContent = "Signing out...";


    try {


        const { error } =

            await db.auth.signOut({

                scope: "local"

            });


        if (error) {

            throw error;
        }


        loginForm.reset();


        showLogin();


        showMessage(

            "Successfully signed out.",

            true

        );


    } catch (error) {


        showMessage(

            error.message ||

            "Unable to sign out."

        );


    } finally {


        logoutButton.disabled = false;

        logoutButton.textContent = "Sign Out";

    }

});


// ==========================================
// RESTORE EXISTING LOGIN SESSION
// ==========================================

async function initializeAdmin() {

    loginButton.disabled = true;


    showMessage(

        "Checking session...",

        true

    );


    // Verify the required HTML and JS files.

    try {

        checkApplicationSetup();

    } catch (error) {

        console.error(error);

        loginSection.hidden = true;

        dashboardSection.hidden = true;

        showMessage(error.message);

        return;
    }


    try {


        // Check for an existing session.

        const { data, error } =

            await db.auth.getSession();


        if (error) {

            throw error;
        }


        if (data.session) {


            // Restore admin access.

            await verifyAdmin();


        } else {


            // No authenticated session.

            showLogin();

            showMessage("");

        }


    } catch (error) {


        showLogin();


        showMessage(

            error.message ||

            "Unable to restore your session."

        );


    } finally {


        loginButton.disabled = false;

    }

}


// ==========================================
// AUTHENTICATION STATE CHANGES
// ==========================================

async function startAdminApplication() {

    // Complete initial setup first.

    await initializeAdmin();


    // Stop if setup failed.

    if (

        loginSection.hidden &&

        dashboardSection.hidden

    ) {

        return;
    }


    db.auth.onAuthStateChange((event) => {


        // Handle logout events.

        if (event === "SIGNED_OUT") {


            showLogin();


            loginForm.reset();


            showMessage(

                "Please sign in to continue.",

                true

            );

        }

    });

}


// ==========================================
// START TAPEX ADMIN APPLICATION
// ==========================================

startAdminApplication();


// ==========================================
// END OF ADMIN AUTHENTICATION SYSTEM
// ==========================================
