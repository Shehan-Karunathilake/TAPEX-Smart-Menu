// TAPEX SMART MENU PRO — Customer Digital Menu — Step 09.10.7
// Abey's Beach Restaurant | Supabase | EN / RU / ZH
// Load after supabase.js, before reviews.js and restaurant-hero.js.

(() => {
    "use strict";

    const RESTAURANT_SLUG = "abeys-beach";
    const LANGUAGE_KEY = "tapex-language";
    const PAGE_SIZE = 200;
    const SEARCH_DELAY = 120;
    const SIGNATURE_LIMIT = 6;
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
            logo: "Restaurant logo",
            viewMenu: "View Menu",
            backToMenu: "Back to menu",
            itemCount: "items",
            details: "Food details",
            closeDetails: "Close food details",
            signatureEyebrow: "RESTAURANT SELECTION",
            signatureTitle: "Signature Dishes",
            signatureHint: "Explore our featured dishes. Scroll sideways for more."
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
            logo: "Логотип ресторана",
            viewMenu: "Посмотреть меню",
            backToMenu: "К меню",
            itemCount: "позиций",
            details: "О блюде",
            closeDetails: "Закрыть описание блюда",
            signatureEyebrow: "ВЫБОР РЕСТОРАНА",
            signatureTitle: "Фирменные блюда",
            signatureHint: "Наши избранные блюда. Листайте вбок, чтобы увидеть больше."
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
            logo: "餐厅标志",
            viewMenu: "查看菜单",
            backToMenu: "返回菜单",
            itemCount: "道菜品",
            details: "菜品详情",
            closeDetails: "关闭菜品详情",
            signatureEyebrow: "餐厅精选",
            signatureTitle: "招牌菜",
            signatureHint: "探索精选菜品，横向滑动查看更多。"
        }
    };

    // Safety-related text is owner-entered English; translate interface labels only.
    const infoCopy = {
        en: {eyebrow:"PLAN YOUR VISIT",title:"Restaurant information",location:"Location",hours:"Opening hours (local time, English)",directions:"Get directions",phone:"Call restaurant",diet:"Ingredients & dietary information",ingredients:"Ingredients",allergens:"Allergens & cross-contact",notes:"Dietary notes",source:"Kitchen-confirmed notes (English)",empty:"Detailed information has not been provided.",warning:"If you have an allergy or dietary requirement, confirm ingredients and cross-contact risks with restaurant staff before ordering. Missing information does not mean a dish is allergen-free."},
        ru: {eyebrow:"ПЛАНИРУЙТЕ ВИЗИТ",title:"Информация о ресторане",location:"Местоположение",hours:"Часы работы (местное время, на английском)",directions:"Проложить маршрут",phone:"Позвонить в ресторан",diet:"Состав и диетическая информация",ingredients:"Ингредиенты",allergens:"Аллергены и перекрёстный контакт",notes:"Диетические примечания",source:"Информация подтверждена кухней (на английском)",empty:"Подробная информация не предоставлена.",warning:"При аллергии или особых требованиях к питанию уточните состав и риск перекрёстного контакта у сотрудников до заказа. Отсутствие информации не означает отсутствие аллергенов."},
        zh: {eyebrow:"计划您的到访",title:"餐厅信息",location:"位置",hours:"营业时间（当地时间，英文）",directions:"获取路线",phone:"致电餐厅",diet:"配料与饮食信息",ingredients:"配料",allergens:"过敏原与交叉接触",notes:"饮食说明",source:"厨房已确认的信息（英文）",empty:"尚未提供详细信息。",warning:"如有食物过敏或特殊饮食需求，请在点餐前向餐厅工作人员确认配料和交叉接触风险。缺少信息并不表示菜品不含过敏原。"}
    };
    function setInfoText(id,row,value) {
        const text = typeof value === "string" ? value.trim() : "";
        $(id).textContent=text; $(row).hidden=!text; return Boolean(text);
    }
    function renderRestaurantInfo() {
        const c=infoCopy[language];
        for (const [id,key] of [["restaurantInfoEyebrow","eyebrow"],["restaurantInfoTitle","title"],["restaurantInfoLocationLabel","location"],["restaurantInfoHoursLabel","hours"],["restaurantInfoDirections","directions"],["restaurantInfoPhone","phone"]]) $(id).textContent=c[key];
        const location=setInfoText("restaurantInfoLocation","restaurantInfoLocationRow",restaurant?.location);
        const hours=setInfoText("restaurantInfoHours","restaurantInfoHoursRow",restaurant?.opening_hours);
        const directions=safeUrl(restaurant?.directions_url);
        let valid=false;
        if(directions) {
            const u=new URL(directions);
            valid=u.hostname==="maps.app.goo.gl" || u.hostname==="maps.google.com" || (["google.com","www.google.com","google.lk","www.google.lk"].includes(u.hostname) && /^\/maps(?:\/|$)/.test(u.pathname));
        }
        setLink("restaurantInfoDirections",valid?directions:null);
        const phone=restaurant?.contact_phone;
        const hasPhone=typeof phone==="string" && /^\+[1-9][0-9]{6,14}$/.test(phone);
        const call=$("restaurantInfoPhone");
        if(hasPhone) call.href="tel:"+phone; else call.removeAttribute("href");
        call.hidden=!hasPhone;
        $("restaurantInfo").hidden=!(location||hours||valid||hasPhone);
    }
    function renderDietary(food) {
        const c=infoCopy[language];
        for(const [id,key] of [["fdDietaryTitle","diet"],["fdIngredientsLabel","ingredients"],["fdAllergenLabel","allergens"],["fdDietaryLabel","notes"],["fdDietarySource","source"],["fdDietaryEmpty","empty"],["fdAllergyWarning","warning"]]) $(id).textContent=c[key];
        const verified=food.dietary_confirmed===true;
        const ingredients=setInfoText("fdIngredientsNote","fdIngredientsRow",verified?food.ingredients_note:null);
        const allergens=setInfoText("fdAllergenNote","fdAllergenRow",verified?food.allergen_note:null);
        const notes=setInfoText("fdDietaryNote","fdDietaryRow",verified?food.dietary_note:null);
        $("fdDietarySource").hidden=!(ingredients||allergens||notes);
        $("fdDietaryEmpty").hidden=ingredients||allergens||notes;
    }
    let restaurant = null;
    let categories = [];
    let foods = [];
    let foodsByCategory = new Map();
    let categoryById = new Map();
    let searchIndex = new Map();
    let searchTimer = null;
    let composing = false;
    let renderedQuery = null;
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
        if (hero && (hero.dataset.restaurantCover || "") !== (cover || "")) {
            hero.dataset.restaurantCover = cover || "";
        }
        if (hero && cover && !hero.classList.contains("tapex-photo-hero")) {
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
        $("viewMenuLink").textContent = `${labels.viewMenu} ↓`;
        $("backToMenuLink").textContent = `${labels.backToMenu} ↑`;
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
        return categories.filter(category =>
            (category.menu_section || "main") === selectedSection && foodsByCategory.has(category.id)
        );
    }

    function renderMenuTabs() {
        $("menuSectionTabs").hidden = state !== "ready";
        $("viewMenuLink").hidden = state !== "ready";
        $("backToMenuLink").hidden = state !== "ready";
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

    function returnToMenuIfScrolled() {
        const start = $("menuStart");
        if (start.getBoundingClientRect().top < -20) {
            start.scrollIntoView({ block: "start", behavior: "instant" });
        }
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
                returnToMenuIfScrolled();
            });
            nav.append(button);
        }
        addButton("all", t().all);
        available.forEach(category => addButton(category.id, localized(category)));
        updateCategoryButtons();
    }

    // Native modal keeps keyboard focus inside and makes the background inert.
    let detailTrigger = null;
    let detailPhoto = null;
    let backdropPressed = false;
    function closeFoodDetails() {
        const dialog = $("foodDetailsDialog");
        if (dialog?.open) dialog.close();
    }

    function openFoodDetails(food, trigger, photoAvailable) {
        const dialog = $("foodDetailsDialog");
        if (!dialog || typeof dialog.showModal !== "function" || document.querySelector("dialog[open]")) return;
        // Use the exact existing menu record, never guess ingredients or prices.
        const category = categoryById.get(food.category_id);
        const name = localized(food);
        const description = localized(food, "description");
        $("fdLabel").textContent = t().details;
        $("fdClose").setAttribute("aria-label", t().closeDetails);
        $("fdBack").textContent = t().backToMenu;
        $("fdName").textContent = name;
        $("fdCategory").textContent = localized(category);
        $("fdCategory").hidden = !$("fdCategory").textContent;
        $("fdDescription").textContent = description;
        $("fdDescription").hidden = !description;
        $("fdPrice").textContent = `LKR ${priceFormatter.format(Number(food.price))}`;
        $("fdCurrency").textContent = t().currency;
        renderDietary(food);
        const holder = $("fdPhoto");
        holder.replaceChildren();
        holder.hidden = true;
        detailPhoto = null;
        const url = photoAvailable ? safeUrl(food.image_url) : null;
        if (url) {
            const img = document.createElement("img");
            img.alt = name;
            img.decoding = "async";
            detailPhoto = img;
            img.addEventListener("load", () => {
                if (detailPhoto === img && dialog.open) holder.hidden = false;
            }, { once: true });
            img.addEventListener("error", () => {
                if (detailPhoto === img) { holder.hidden = true; img.remove(); }
            }, { once: true });
            holder.append(img);
            img.src = url;
        }
        detailTrigger = trigger;
        dialog.showModal();
        if (detailPhoto?.complete && detailPhoto.naturalWidth) holder.hidden = false;
        document.documentElement.classList.add("fd-modal-open");
        dialog.scrollTop = 0;
        dialog.querySelector(".fd-scroll")?.scrollTo({ top: 0, behavior: "instant" });
        $("fdClose").focus({ preventScroll: true });
    }

    function initializeFoodDetails() {
        const dialog = $("foodDetailsDialog");
        if (!dialog || typeof dialog.showModal !== "function") return;
        $("fdClose").addEventListener("click", closeFoodDetails);
        $("fdBack").addEventListener("click", closeFoodDetails);
        // Only dismiss when both press and release occur on the backdrop.
        dialog.addEventListener("pointerdown", event => {
            backdropPressed = event.target === dialog;
        });
        dialog.addEventListener("pointercancel", () => { backdropPressed = false; });
        dialog.addEventListener("click", event => {
            if (backdropPressed && event.target === dialog) closeFoodDetails();
            backdropPressed = false;
        });
        dialog.addEventListener("close", () => {
            if (dialog.open) return;
            document.documentElement.classList.remove("fd-modal-open");
            detailPhoto = null;
            $("fdPhoto").replaceChildren();
            $("fdPhoto").hidden = true;
            backdropPressed = false;
            const trigger = detailTrigger;
            detailTrigger = null;
            if (trigger?.isConnected) trigger.focus({ preventScroll: true });
        });
        window.addEventListener("pagehide", closeFoodDetails);
    }

    function makeFoodCard(food) {
        const card = document.createElement("article");
        card.className = "food-card";
        const name = localized(food);
        const description = localized(food, "description");
        const priceText = `LKR ${priceFormatter.format(Number(food.price))}`;

        // No image URL? Render a compact text card without a placeholder.
        const imageUrl = safeUrl(food.image_url);
        if (imageUrl) {
            const photo = document.createElement("div");
            photo.className = "food-photo";
            const img = document.createElement("img");
            img.alt = name;
            img.loading = "lazy";
            img.decoding = "async";
            img.addEventListener("error", () => {
                photo.remove();
                card.classList.add("no-image");
            }, { once: true });
            photo.append(img);
            card.append(photo);
            img.src = imageUrl;
        } else {
            card.classList.add("no-image");
        }

        const info = document.createElement("div");
        info.className = "food-info";
        const heading = document.createElement("h3");
        heading.className = "food-name";
        const dialog = $("foodDetailsDialog");
        const interactive = dialog && typeof dialog.showModal === "function";
        if (interactive) {
            const trigger = document.createElement("button");
            trigger.type = "button";
            trigger.className = "fd-card-trigger";
            trigger.textContent = name;
            trigger.setAttribute("aria-haspopup", "dialog");
            trigger.setAttribute("aria-controls", "foodDetailsDialog");
            trigger.setAttribute("aria-label", `${name} — ${priceText} — ${t().details}`);
            trigger.addEventListener("click", () => openFoodDetails(food, trigger, !card.classList.contains("no-image")));
            heading.append(trigger);
            card.classList.add("fd-interactive");
        } else {
            heading.textContent = name;
        }
        info.append(heading);

        if (description) {
            const paragraph = document.createElement("p");
            paragraph.className = "food-description";
            paragraph.textContent = description;
            info.append(paragraph);
        }

        const price = document.createElement("strong");
        price.className = "food-price";
        price.textContent = priceText;
        if (interactive) {
            const priceRow = document.createElement("div");
            priceRow.className = "fd-price-row";
            const arrow = document.createElement("span");
            arrow.className = "fd-arrow";
            arrow.textContent = "›";
            arrow.setAttribute("aria-hidden", "true");
            priceRow.append(price, arrow);
            info.append(priceRow);
        } else info.append(price);
        card.append(info);
        return card;
    }

    // Build once per fresh database response; allow multiword matches across indexed fields.
    function rebuildIndexes() {
        categoryById = new Map(categories.map(category => [category.id, category]));
        foodsByCategory = new Map();
        searchIndex = new Map();
        for (const food of foods) {
            const category = categoryById.get(food.category_id);
            if (!category) continue;
            if (!foodsByCategory.has(category.id)) foodsByCategory.set(category.id, []);
            foodsByCategory.get(category.id).push(food);
            searchIndex.set(food.id, [
                food.name_en, food.name_ru, food.name_zh,
                food.description_en, food.description_ru, food.description_zh,
                category.name_en, category.name_ru, category.name_zh
            ].map(normalize));
        }
    }

    function matchesSearch(food, query) {
        if (!query) return true;
        const fields = searchIndex.get(food.id) || [];
        return query.split(/\s+/u).every(word => fields.some(value => value.includes(word)));
    }

    function cancelSearch() {
        clearTimeout(searchTimer);
        searchTimer = null;
    }

    function flushSearch() {
        cancelSearch();
        if (composing || normalize($("searchInput").value) === renderedQuery) return;
        renderFoods();
        returnToMenuIfScrolled();
    }

    function scheduleSearch() {
        cancelSearch();
        if (composing) return;
        searchTimer = setTimeout(flushSearch, SEARCH_DELAY);
    }

    function renderSignature(query) {
        const section = $("signatureSection");
        const grid = $("signatureGrid");
        grid.replaceChildren();
        section.hidden = true;
        // Recommendations never bypass the current menu or public visibility.
        // Hide the extra row during search or category filtering.
        if (state !== "ready" || query || selectedCategory !== "all") return;
        const featured = foods.filter(food => food.is_featured === true && food.is_visible === true &&
            (categoryById.get(food.category_id)?.menu_section || "main") === selectedSection)
            .slice(0, SIGNATURE_LIMIT);
        if (!featured.length) return;
        $("signatureEyebrow").textContent = t().signatureEyebrow;
        $("signatureTitle").textContent = t().signatureTitle;
        $("signatureHint").textContent = t().signatureHint;
        const fragment = document.createDocumentFragment();
        featured.forEach(food => fragment.append(makeFoodCard(food)));
        grid.append(fragment);
        section.hidden = false;
        grid.scrollLeft = 0;
    }

    function renderFoods() {
        cancelSearch();
        renderedQuery = normalize($("searchInput").value);
        const grid = $("foodGrid");
        const status = $("status");
        closeFoodDetails();
        grid.replaceChildren();
        renderSignature(renderedQuery);
        $("categoryInformation").hidden = true;
        $("categoryDescription").hidden = true;
        status.classList.toggle("is-error", state === "error");
        grid.setAttribute("aria-busy", String(state === "loading"));
        $("currencyNote").hidden = true;
        $("menuCount").hidden = true;
        $("cnResetSearch").hidden = true;

        if (state !== "ready") {
            status.textContent = state === "loading" ? t().loading :
                state === "unavailable" ? t().unavailable : t().failed;
            return;
        }

        const available = getSectionCategories();
        const query = renderedQuery;
        const selected = available.filter(category =>
            selectedCategory === "all" || category.id === selectedCategory
        );
        let shown = 0;
        const fragment = document.createDocumentFragment();

        selected.forEach(category => {
            const matching = (foodsByCategory.get(category.id) || []).filter(food => matchesSearch(food, query));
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
                fragment.append(group);
            } else {
                $("selectedCategoryName").textContent = localized(category);
                $("categoryInformation").hidden = false;
                matching.forEach(food => fragment.append(makeFoodCard(food)));
            }
            shown += matching.length;
        });

        grid.append(fragment);
        status.textContent = shown ? "" : query ? t().noResults : t().empty;
        $("currencyNote").hidden = shown === 0;
        $("menuCount").textContent = language === "zh" ? `${shown} ${t().itemCount}` :
            language === "ru" ? `Позиций: ${shown}` : `${shown} ${shown === 1 ? "item" : "items"}`;
        $("menuCount").hidden = shown === 0;
        $("cnResetSearch").hidden = shown !== 0 || (!query && selectedCategory === "all");
    }

    function renderAll() {
        renderLanguage();
        renderRestaurantInfo();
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
            // Share this public restaurant lookup with reviews for this page load only.
            const restaurantRequest = Promise.resolve(db.from("restaurants")
                .select("id,name,location,logo_url,cover_url,google_review_url,google_profile_url,tripadvisor_url,whatsapp_url,opening_hours,contact_phone,directions_url")
                .eq("slug", RESTAURANT_SLUG)
                .eq("is_published", true)
                .maybeSingle());
            window.tapexPublicRestaurantRequest = { slug: RESTAURANT_SLUG, promise: restaurantRequest };
            const { data, error } = await restaurantRequest;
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
                    .select("id,category_id,name_en,name_ru,name_zh,description_en,description_ru,description_zh,price,image_url,is_visible,sort_order,is_featured,ingredients_note,allergen_note,dietary_note,dietary_confirmed")
                    .eq("restaurant_id", restaurant.id)
                    .eq("is_visible", true)
                    .order("sort_order").order("name_en").order("id"))
            ]);

            categories = categoryRows;
            const categoryIds = new Set(categories.map(category => category.id));
            foods = foodRows.filter(food => food.is_visible === true && categoryIds.has(food.category_id));
            rebuildIndexes();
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
        initializeFoodDetails();
        document.querySelectorAll(".languages [data-lang]").forEach(button => {
            button.addEventListener("click", () => {
                const next = button.dataset.lang;
                if (!["en", "ru", "zh"].includes(next)) return;
                if (language === next) { flushSearch(); return; }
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
                returnToMenuIfScrolled();
            });
        });

        const search = $("searchInput");
        $("cnResetSearch").addEventListener("click", () => {
            composing = false;
            search.value = "";
            selectedCategory = "all";
            updateCategoryButtons();
            renderFoods();
            search.dispatchEvent(new Event("input", {bubbles:true}));
            $("menuStart").focus({preventScroll:true});
            returnToMenuIfScrolled();
        });
        search.addEventListener("compositionstart", () => { composing = true; cancelSearch(); });
        search.addEventListener("compositionend", () => { composing = false; scheduleSearch(); });
        search.addEventListener("input", event => { if (!event.isComposing) scheduleSearch(); });
        search.addEventListener("keydown", event => {
            if (event.key === "Enter" && !event.isComposing) flushSearch();
        });
        window.addEventListener("pagehide", cancelSearch);
        loadMenu();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeMenu, { once: true });
    } else {
        initializeMenu();
    }
})();
