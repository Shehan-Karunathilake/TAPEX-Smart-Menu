
const ADMIN_RESTAURANT_SLUG = "abeys-beach";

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

let activeRestaurant = null;


// Display success or error messages.

function showMessage(text, success = false) {

    message.textContent = text;

    message.style.color = success
        ? "#32D6A1"
        : "#FF8888";
}


// Display the login screen.

function showLogin() {

    activeRestaurant = null;

    loginSection.hidden = false;

    dashboardSection.hidden = true;
}


// Verify the user's restaurant permissions.

async function verifyAdmin() {

    const {
        data: { user },
        error: userError
    } = await db.auth.getUser();

    if (userError || !user) {
        throw new Error("Please sign in.");
    }

    const {
        data: restaurant,
        error: restaurantError
    } = await db
        .from("restaurants")
        .select("id, name, slug")
        .eq("slug", ADMIN_RESTAURANT_SLUG)
        .maybeSingle();

    if (restaurantError || !restaurant) {
        throw new Error("Restaurant not found.");
    }

    const {
        data: membership,
        error: membershipError
    } = await db
        .from("restaurant_admins")
        .select("restaurant_id, user_id")
        .eq("restaurant_id", restaurant.id)
        .eq("user_id", user.id)
        .maybeSingle();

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

    activeRestaurant = restaurant;

    document.getElementById(
        "restaurantName"
    ).textContent = restaurant.name;

    document.getElementById(
        "welcomeMessage"
    ).textContent = "Signed in as " + user.email;

    loginSection.hidden = true;

    dashboardSection.hidden = false;

    showMessage(
        "Successfully signed in!",
        true
    );
}


// Login form submission.

loginForm.addEventListener("submit", async event => {

    event.preventDefault();

    const email =
        document.getElementById("email")
        .value.trim();

    const password =
        document.getElementById("password")
        .value;

    loginButton.disabled = true;

    loginButton.textContent = "Signing in...";

    showMessage("");

    try {

        const { error } =
            await db.auth.signInWithPassword({
                email,
                password
            });

        if (error) {
            throw error;
        }

        await verifyAdmin();

    } catch (error) {

        showLogin();

        showMessage(
            error.message || "Unable to sign in."
        );

    } finally {

        document.getElementById("password")
            .value = "";

        loginButton.disabled = false;

        loginButton.textContent = "Sign In";
    }
});


// Logout.

logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;

    try {

        const { error } =
            await db.auth.signOut({
                scope: "local"
            });

        if (error) throw error;

        loginForm.reset();

        showLogin();

        showMessage(
            "Successfully signed out.",
            true
        );

    } catch (error) {

        showMessage(error.message);

    } finally {

        logoutButton.disabled = false;
    }
});


// Check whether the admin is already signed in.

async function initializeAdmin() {

    loginButton.disabled = true;

    try {

        const { data, error } =
            await db.auth.getSession();

        if (error) throw error;

        if (data.session) {
            await verifyAdmin();
        } else {
            showLogin();
        }

    } catch (error) {

        showLogin();

        showMessage(error.message);

    } finally {

        loginButton.disabled = false;
    }
}

initializeAdmin();
