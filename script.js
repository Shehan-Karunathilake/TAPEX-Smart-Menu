// TAPEX SMART MENU PRO — Customer Digital Menu v3.0
// Abey's Beach Restaurant | Supabase | EN / RU / ZH
// Load after supabase.js, before reviews.js and restaurant-hero.js.

(() => {
    "use strict";

    const RESTAURANT_SLUG = "abeys-beach";
    const LANGUAGE_KEY = "tapex-language";
    const PAGE_SIZE = 200;
    const $ = id => document.getElementById(id);

    const translations = {
        en: {
            welcome: "WELCOME TO",
            hero: "Digital Menu",
            discover: "DISCOVER OUR FLAVOURS",
            title: "Explore Our Menu",
            main: "Main Menu",
            breakfast: "Breakfast Menu",
            search: "Search food...",
            all: "All",
            loading: "Loading menu...",
            empty: "No food items are currently available in this menu.",
            noResults: "No matching food items found.",
            unavailable: "The menu is currently unavailable.",
            failed: "Unable to load the menu. Please refresh and try again.",
            photo: "PHOTO COMING SOON",
            review: "Enjoyed your experience?",
            google: "Google Review",
            tripadvisor: "Tripadvisor",
            contact: "WhatsApp",
            currency: "All prices are in Sri Lankan rupees.",
            languageGroup: "Select language",
            menuGroup: "Select menu",
            categoryGroup: "Food categories",
            foodGroup: "Restaurant food menu",
            logo: "Restaurant logo"
        },
        ru: {
            welcome: "ДОБРО ПОЖАЛОВАТЬ В",
            hero: "Цифровое меню",
            discover: "ОТКРОЙТЕ ДЛЯ СЕБЯ НАШИ ВКУСЫ",
            title: "Наше меню",
            main: "Основное меню",
            breakfast: "Меню завтраков",
            search: "Поиск блюд...",
            all: "Все",
            loading: "Загрузка меню...",
            empty: "В этом меню пока нет доступных блюд.",
            noResults: "Подходящие блюда не найдены.",
            unavailable: "Меню временно недоступно.",
            failed: "Не удалось загрузить меню. Обновите страницу.",
            photo: "ФОТО СКОРО ПОЯВИТСЯ",
            review: "Вам понравилось у нас?",
            google: "Оставить отзыв в Google",
            tripadvisor: "Tripadvisor",
            contact: "WhatsApp",
            currency: "Все цены указаны в шри-ланкийских рупиях.",
            languageGroup: "Выбор языка",
            menuGroup: "Выбор меню",
            categoryGroup: "Категории блюд",
            foodGroup: "Меню ресторана",
            logo: "Логотип ресторана"
        },
        zh: {
            welcome: "欢迎来到",
            hero: "电子菜单",
            discover: "探索我们的美味",
            title: "浏览我们的菜单",
            main: "主菜单",
            breakfast: "早餐菜单",
            search: "搜索美食...",
            all: "全部",
            loading: "正在加载菜单...",
            empty: "此菜单暂无可供应的菜品。",
            noResults: "未找到符合条件的菜品。",
            unavailable: "菜单暂时不可用。",
            failed: "菜单加载失败，请刷新页面后重试。",
            photo: "图片即将上线",
            review: "喜欢您的用餐体验吗？",
            google: "在 Google 上评价",
            tripadvisor: "Tripadvisor",
            contact: "WhatsApp",
            currency: "所有价格均以斯里兰卡卢比标示。",
            languageGroup: "选择语言",
            menuGroup: "选择菜单",
            categoryGroup: "菜品分类",
            foodGroup: "餐厅菜单",
            logo: "餐厅标志"
        }
    };

    let restaurant = null;
    let categories = [];
    let foods = [];
    let language = "en";
    let selectedSection = "main";
    let selectedCategory = "all";
    let state = "loading";

    try {
        const saved = localStorage.getItem(LANGUAGE_KEY);
        if (["en", "ru", "zh"].includes(saved)) language = saved;
    } catch {
        // Menu still works if local storage is unavailable.
    }

    const t = () => translations[language];
    const priceFormatter = new Intl.NumberFormat("en-LK", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });

    function localized(item, field = "name") {
        return item?.[`${field}_${language}`]?.trim() ||
               item?.[`${field}_en`]?.trim() || "";
    }

    function normalize(value) {
        return String(value ?? "").normalize("NFKC").toLowerCase().trim();
    }

    function safeUrl(value) {
        if (!value) return null;
        try {
            const url = new URL(value);
            return url.protocol === "https:" && !url.username && !url.password
                ? url.href : null;
        } catch {
            return null;
        }
    }

    function setLink(id, value) {
        const link = $(id);
        const url = safeUrl(value);
        if (url) link.href = url;
        else link.removeAttribute("href");
        link.hidden = !url;
        return Boolean(url);
    }

    function renderRestaurant() {
        if (!restaurant) return;
        $("restaurantName").textContent = restaurant.name;
        $("restaurantLocation").textContent = restaurant.location || "";
        $("restaurantLocation").hidden = !restaurant.location;

        const logo = $("restaurantLogo");
        const logoUrl = safeUrl(restaurant.logo_url);
        logo.onerror = () => { logo.hidden = true; };
        if (logoUrl) logo.src = logoUrl;
        else logo.removeAttribute("src");
        logo.hidden = !logoUrl;

        // The uploaded cover is also passed to the slideshow.
        const cover = safeUrl(restaurant.cover_url);
        const hero = document.querySelector(".hero");
        if (hero) hero.dataset.restaurantCover = cover || "";
        if (hero && cover) {
            hero.style.backgroundImage =
                `linear-gradient(rgba(6,30,48,.60), rgba(6,30,48,.78)), url(${JSON.stringify(cover)})`;
        }

        const google = setLink("googleLink", restaurant.google_review_url);
        const tripadvisor = setLink("tripadvisorLink", restaurant.tripadvisor_url);
        const whatsapp = setLink("whatsappLink", restaurant.whatsapp_url);
        $("reviewsSection").hidden = !(google || tripadvisor || whatsapp);
    }

    function renderLanguage() {
        const labels = t();
        document.documentElement.lang = language === "zh" ? "zh-CN" : language;
        $("welcome").textContent = labels.welcome;
        $("heroTitle").textContent = labels.hero;
        $("discover").textContent = labels.discover;
        $("menuTitle").textContent = labels.title;
        $("mainMenuLabel").textContent = labels.main;
        $("breakfastMenuLabel").textContent = labels.breakfast;
        $("searchInput").placeholder = labels.search;
        $("searchInput").setAttribute("aria-label", labels.search);
        $("reviewTitle").textContent = labels.review;
        $("googleLink").textContent = labels.google;
        $("tripadvisorLink").textContent = labels.tripadvisor;
        $("whatsappLink").textContent = labels.contact;
        $("currencyNote").textContent = labels.currency;
        $("restaurantLogo").alt = labels.logo;
        $("menuSectionTabs").setAttribute("aria-label", labels.menuGroup);
        $("categories").setAttribute("aria-label", labels.categoryGroup);
        $("foodGrid").setAttribute("aria-label", labels.foodGroup);
        document.querySelector(".languages")?.setAttribute("aria-label", labels.languageGroup);

        document.querySelectorAll(".languages [data-lang]").forEach(button => {
            const active = button.dataset.lang === language;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
        if (restaurant) document.title = `${restaurant.name} | ${labels.hero}`;
    }

    function getSectionCategories() {
        // Only show categories containing publicly visible food items.
        const used = new Set(foods.map(food => food.category_id));
        return categories.filter(category =>
            (category.menu_section || "main") === selectedSection && used.has(category.id)
        );
    }

    function renderMenuTabs() {
        $("menuSectionTabs").hidden = state !== "ready";
        document.querySelectorAll("[data-menu-section]").forEach(button => {
            const active = button.dataset.menuSection === selectedSection;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    function updateCategoryButtons() {
        $("categories").querySelectorAll("button").forEach(button => {
            const active = button.dataset.category === selectedCategory;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    function renderCategories() {
        const nav = $("categories");
        nav.replaceChildren();
        const available = getSectionCategories();
        if (!available.some(category => category.id === selectedCategory)) {
            selectedCategory = "all";
        }
        if (state !== "ready" || !available.length) return;

        function addButton(id, label) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "category-btn";
            button.dataset.category = id;
            button.textContent = label;
            button.addEventListener("click", () => {
                selectedCategory = id;
                updateCategoryButtons();
                renderFoods();
            });
            nav.append(button);
        }
        addButton("all", t().all);
        available.forEach(category => addButton(category.id, localized(category)));
        updateCategoryButtons();
    }

    function makeFoodCard(food) {
        const card = document.createElement("article");
        card.className = "food-card";
        const name = localized(food);
        const description = localized(food, "description");

        const photo = document.createElement("div");
        photo.className = "food-photo";

        function showPlaceholder() {
            const placeholder = document.createElement("div");
            placeholder.className = "food-placeholder";
            placeholder.textContent = t().photo;
            photo.replaceChildren(placeholder);
        }

        const imageUrl = safeUrl(food.image_url);
        if (imageUrl) {
            const img = document.createElement("img");
            img.alt = name;
            img.loading = "lazy";
            img.decoding = "async";
            img.addEventListener("error", showPlaceholder, { once: true });
            photo.append(img);
            img.src = imageUrl;
        } else {
            showPlaceholder();
        }

        const info = document.createElement("div");
        info.className = "food-info";
        const heading = document.createElement("h3");
        heading.className = "food-name";
        heading.textContent = name;
        info.append(heading);

        if (description) {
            const paragraph = document.createElement("p");
            paragraph.className = "food-description";
            paragraph.textContent = description;
            info.append(paragraph);
        }

        const price = document.createElement("strong");
        price.className = "food-price";
        price.textContent = `LKR ${priceFormatter.format(Number(food.price))}`;
        info.append(price);
        card.append(photo, info);
        return card;
    }

    function matchesSearch(food, category, query) {
        return !query || [
            food.name_en, food.name_ru, food.name_zh,
            food.description_en, food.description_ru, food.description_zh,
            category.name_en, category.name_ru, category.name_zh
        ].some(value => normalize(value).includes(query));
    }

    function renderFoods() {
        const grid = $("foodGrid");
        const status = $("status");
        grid.replaceChildren();
        $("categoryInformation").hidden = true;
        $("categoryDescription").hidden = true;
        status.classList.toggle("is-error", state === "error");
        grid.setAttribute("aria-busy", String(state === "loading"));
        $("currencyNote").hidden = true;

        if (state !== "ready") {
            status.textContent = state === "loading" ? t().loading :
                state === "unavailable" ? t().unavailable : t().failed;
            return;
        }

        const available = getSectionCategories();
        const query = normalize($("searchInput").value);
        const selected = available.filter(category =>
            selectedCategory === "all" || category.id === selectedCategory
        );
        let shown = 0;

        selected.forEach(category => {
            const matching = foods.filter(food =>
                food.category_id === category.id && matchesSearch(food, category, query)
            );
            if (!matching.length) return;

            if (selectedCategory === "all") {
                const group = document.createElement("section");
                group.className = "menu-category-group";
                const heading = document.createElement("h3");
                heading.className = "menu-category-heading";
                heading.textContent = localized(category);
                const cards = document.createElement("div");
                cards.className = "menu-category-grid";
                matching.forEach(food => cards.append(makeFoodCard(food)));
                group.append(heading, cards);
                grid.append(group);
            } else {
                $("selectedCategoryName").textContent = localized(category);
                $("categoryInformation").hidden = false;
                matching.forEach(food => grid.append(makeFoodCard(food)));
            }
            shown += matching.length;
        });

        status.textContent = shown ? "" : query ? t().noResults : t().empty;
        $("currencyNote").hidden = shown === 0;
    }

    function renderAll() {
        renderLanguage();
        renderMenuTabs();
        renderCategories();
        renderFoods();
    }

    // Retrieve pages in stable order so larger menus are supported.
    async function fetchAll(makeQuery) {
        const rows = [];
        for (let offset = 0; ; offset += PAGE_SIZE) {
            const { data, error } = await makeQuery().range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            const page = data || [];
            rows.push(...page);
            if (page.length < PAGE_SIZE) return rows;
        }
    }

    async function loadMenu() {
        state = "loading";
        renderAll();
        try {
            const { data, error } = await db.from("restaurants")
                .select("id,name,location,logo_url,cover_url,google_review_url,tripadvisor_url,whatsapp_url")
                .eq("slug", RESTAURANT_SLUG)
                .eq("is_published", true)
                .maybeSingle();
            if (error) throw error;
            if (!data) {
                state = "unavailable";
                return;
            }
            restaurant = data;
            renderRestaurant();

            const [categoryRows, foodRows] = await Promise.all([
                fetchAll(() => db.from("categories")
                    .select("id,name_en,name_ru,name_zh,menu_section,sort_order")
                    .eq("restaurant_id", restaurant.id)
                    .order("sort_order").order("name_en").order("id")),
                fetchAll(() => db.from("menu_items")
                    .select("id,category_id,name_en,name_ru,name_zh,description_en,description_ru,description_zh,price,image_url,is_visible,sort_order")
                    .eq("restaurant_id", restaurant.id)
                    .eq("is_visible", true)
                    .order("sort_order").order("name_en").order("id"))
            ]);

            categories = categoryRows;
            const categoryIds = new Set(categories.map(category => category.id));
            foods = foodRows.filter(food => food.is_visible === true && categoryIds.has(food.category_id));
            state = "ready";
            console.info("TAPEX visible food items loaded:", foods.length);
        } catch (error) {
            state = "error";
            console.error("TAPEX menu loading error:", error);
        } finally {
            renderAll();
        }
    }

    function initializeMenu() {
        document.querySelectorAll(".languages [data-lang]").forEach(button => {
            button.addEventListener("click", () => {
                const next = button.dataset.lang;
                if (!["en", "ru", "zh"].includes(next)) return;
                language = next;
                try { localStorage.setItem(LANGUAGE_KEY, language); } catch {}
                renderAll();
            });
        });

        document.querySelectorAll("[data-menu-section]").forEach(button => {
            button.addEventListener("click", () => {
                const next = button.dataset.menuSection;
                if (!["main", "breakfast"].includes(next) || next === selectedSection) return;
                selectedSection = next;
                selectedCategory = "all";
                $("searchInput").value = "";
                renderAll();
                $("categories").scrollLeft = 0;
            });
        });

        $("searchInput").addEventListener("input", renderFoods);
        loadMenu();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeMenu, { once: true });
    } else {
        initializeMenu();
    }
})();
