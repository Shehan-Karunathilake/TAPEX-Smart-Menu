
const RESTAURANT_SLUG = "abeys-beach";

let restaurant = null;
let categories = [];
let foods = [];
let selectedCategory = "all";

let language = "en";

try {
    const saved = localStorage.getItem("tapex-language");

    if (["en", "ru", "zh"].includes(saved)) {
        language = saved;
    }
} catch (error) {
    console.warn("Language storage unavailable.");
}

const translations = {

    en: {
        welcome: "WELCOME TO",
        hero: "Digital Menu",
        discover: "DISCOVER OUR FLAVOURS",
        title: "Explore Our Menu",
        search: "Search food...",
        all: "All",
        loading: "Loading menu...",
        empty: "No food items found.",
        failed: "Unable to load menu. Please refresh.",
        photo: "PHOTO COMING SOON",
        review: "Enjoyed your experience?",
        google: "Google Reviews",
        tripadvisor: "Tripadvisor",
        contact: "Contact us",
        currency: "All prices in Sri Lankan rupees."
    },

    ru: {
        welcome: "ДОБРО ПОЖАЛОВАТЬ",
        hero: "Цифровое меню",
        discover: "ОТКРОЙТЕ НАШИ ВКУСЫ",
        title: "Наше меню",
        search: "Поиск блюд...",
        all: "Все",
        loading: "Загрузка меню...",
        empty: "Блюда не найдены.",
        failed: "Не удалось загрузить меню.",
        photo: "ФОТО СКОРО",
        review: "Вам понравилось?",
        google: "Отзывы Google",
        tripadvisor: "Tripadvisor",
        contact: "Связаться с нами",
        currency: "Все цены в шри-ланкийских рупиях."
    },

    zh: {
        welcome: "欢迎来到",
        hero: "电子菜单",
        discover: "探索美味",
        title: "浏览我们的菜单",
        search: "搜索美食...",
        all: "全部",
        loading: "正在加载菜单...",
        empty: "没有找到菜品。",
        failed: "无法加载菜单，请刷新。",
        photo: "图片即将上线",
        review: "喜欢您的用餐体验吗？",
        google: "Google 评价",
        tripadvisor: "Tripadvisor",
        contact: "联系我们",
        currency: "所有价格均为斯里兰卡卢比。"
    }
};

const $ = id => document.getElementById(id);

let loading = true;
let failed = false;

// Allow only valid HTTPS URLs.

function safeUrl(value) {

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

// Get the correct language from the database.

function translatedName(item) {

    return item["name_" + language]
        || item.name_en;

}

// Load restaurant and menu from Supabase.

async function loadMenu() {

    try {

        const restaurantResult = await db
            .from("restaurants")
            .select("*")
            .eq("slug", RESTAURANT_SLUG)
            .eq("is_published", true)
            .maybeSingle();

        if (restaurantResult.error) {
            throw restaurantResult.error;
        }

        restaurant = restaurantResult.data;

        if (!restaurant) {
            throw new Error("Restaurant not found.");
        }

        const [categoryResult, foodResult] =
            await Promise.all([

                db.from("categories")
                    .select("*")
                    .eq("restaurant_id", restaurant.id)
                    .order("sort_order"),

                db.from("menu_items")
                    .select("*")
                    .eq("restaurant_id", restaurant.id)
                    .eq("is_visible", true)
                    .order("sort_order")
            ]);

        if (categoryResult.error) {
            throw categoryResult.error;
        }

        if (foodResult.error) {
            throw foodResult.error;
        }

        categories = categoryResult.data || [];
        foods = foodResult.data || [];

        renderRestaurant();

    } catch (error) {

        failed = true;
        console.error("Menu loading failed:", error);

    } finally {

        loading = false;
        renderAll();

    }
}

// Restaurant branding and links.

function renderRestaurant() {

    $("restaurantName").textContent =
        restaurant.name;

    $("restaurantLocation").textContent =
        restaurant.location || "";

    document.title =
        restaurant.name + " | Digital Menu";

    const logo = safeUrl(restaurant.logo_url);

    if (logo) {

        $("restaurantLogo").src = logo;
        $("restaurantLogo").hidden = false;

        $("restaurantLogo").onerror = () => {
            $("restaurantLogo").hidden = true;
        };
    }

    const cover = safeUrl(restaurant.cover_url);

    if (cover) {

        document.querySelector(".hero")
            .style.backgroundImage =
            `linear-gradient(#061e30aa, #061e30dd),
             url(${JSON.stringify(cover)})`;
    }

    const google = setLink(
        "googleLink",
        restaurant.google_review_url
    );

    const tripadvisor = setLink(
        "tripadvisorLink",
        restaurant.tripadvisor_url
    );

    const whatsapp = setLink(
        "whatsappLink",
        restaurant.whatsapp_url
    );

    $("reviewsSection").hidden =
        !(google || tripadvisor || whatsapp);
}

function setLink(id, value) {

    const url = safeUrl(value);
    const link = $(id);

    link.hidden = !url;

    if (url) {
        link.href = url;
    } else {
        link.removeAttribute("href");
    }

    return Boolean(url);
}

// Update the website language.

function renderLanguage() {

    const t = translations[language];

    document.documentElement.lang =
        language === "zh" ? "zh-CN" : language;

    $("welcome").textContent = t.welcome;
    $("heroTitle").textContent = t.hero;
    $("discover").textContent = t.discover;
    $("menuTitle").textContent = t.title;

    $("searchInput").placeholder = t.search;
    $("searchInput").setAttribute(
        "aria-label", t.search
    );

    $("reviewTitle").textContent = t.review;
    $("googleLink").textContent = t.google;
    $("tripadvisorLink").textContent = t.tripadvisor;
    $("whatsappLink").textContent = t.contact;
    $("currencyNote").textContent = t.currency;

    document.querySelectorAll("[data-lang]")
        .forEach(button => {

            const active =
                button.dataset.lang === language;

            button.classList.toggle("active", active);

            button.setAttribute(
                "aria-pressed", String(active)
            );
        });
}

// Create category buttons.

function renderCategories() {

    const container = $("categories");

    container.replaceChildren();

    const list = [
        {
            id: "all",
            name_en: translations[language].all
        },
        ...categories
    ];

    list.forEach(category => {

        const button =
            document.createElement("button");

        button.className = "category-btn";

        button.textContent =
            translatedName(category);

        const active =
            selectedCategory === category.id;

        button.classList.toggle("active", active);

        button.setAttribute(
            "aria-pressed", String(active)
        );

        button.addEventListener("click", () => {

            selectedCategory = category.id;

            renderCategories();
            renderFoods();
        });

        container.appendChild(button);
    });
}

// Display food items.

function renderFoods() {

    const grid = $("foodGrid");
    const status = $("status");
    const t = translations[language];

    grid.replaceChildren();

    if (loading || failed) {

        status.hidden = false;

        status.textContent =
            failed ? t.failed : t.loading;

        return;
    }

    const search = $("searchInput")
        .value.trim().toLowerCase();

    const filtered = foods.filter(food => {

        const categoryMatch =
            selectedCategory === "all"
            || food.category_id === selectedCategory;

        const searchMatch = [
            food.name_en,
            food.name_ru,
            food.name_zh
        ].some(name =>
            (name || "").toLowerCase().includes(search)
        );

        return categoryMatch && searchMatch;
    });

    status.hidden = filtered.length > 0;
    status.textContent = t.empty;

    filtered.forEach(food => {

        const card =
            document.createElement("article");

        card.className = "food-card";

        const imageBox =
            document.createElement("div");

        imageBox.className = "food-image";

        const placeholder = () => {

            const text = document.createElement("span");

            text.className = "image-placeholder";
            text.textContent = t.photo;

            imageBox.replaceChildren(text);
        };

        const imageUrl = safeUrl(food.image_url);

        if (imageUrl) {

            const image =
                document.createElement("img");

            image.src = imageUrl;
            image.alt = translatedName(food);
            image.loading = "lazy";
            image.onerror = placeholder;

            imageBox.appendChild(image);

        } else {

            placeholder();

        }

        const details =
            document.createElement("div");

        details.className = "food-details";

        const name = document.createElement("h3");

        name.textContent = translatedName(food);

        const price = document.createElement("div");

        price.className = "food-price";

        price.textContent = "LKR " +
            Number(food.price).toLocaleString("en-LK", {
                maximumFractionDigits: 2
            });

        details.append(name, price);

        card.append(imageBox, details);

        grid.appendChild(card);

    });
}

function renderAll() {

    renderLanguage();
    renderCategories();
    renderFoods();

}

// Language button events.

document.querySelectorAll("[data-lang]")
    .forEach(button => {

        button.addEventListener("click", () => {

            language = button.dataset.lang;

            try {
                localStorage.setItem(
                    "tapex-language",
                    language
                );
            } catch {}

            renderAll();

        });
    });

// Search event.

$("searchInput").addEventListener(
    "input",
    renderFoods
);

// Start the website.

renderAll();
loadMenu();
