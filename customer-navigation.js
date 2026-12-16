/* TAPEX — Step 09.10.4. Use existing menu events rather than duplicating database state. */
(() => {
    "use strict";
    const $ = id => document.getElementById(id);
    const nav = $("cnBottomNav"), dialog = $("cnDialog"), categoryButton = $("cnCategories");
    const categoryNav = $("categories"), search = $("searchInput"), options = $("cnOptions");
    const clearSearch = $("cnClearSearch"), scope = $("cnSearchScope"), resetSearch = $("cnResetSearch");
    const pickerRow = $("cnPickerSearchRow"), pickerSearch = $("cnPickerSearch"), pickerEmpty = $("cnPickerEmpty");
    const home = $("customerHome"), menu = $("menuStart"), reviews = $("guestReviews"), contact = $("reviewsSection");
    if (![nav,dialog,categoryButton,categoryNav,search,options,home,menu,reviews,clearSearch,scope,resetSearch,pickerRow,pickerSearch,pickerEmpty].every(Boolean) || typeof dialog.showModal !== "function") return;
    // Avoid unstyled controls if the stylesheet did not load.
    if (getComputedStyle(nav).getPropertyValue("--cn-ready").trim() !== "1") return;
    const root = document.documentElement;
    const labels = {
        en: {home:"Home", menu:"Menu", reviews:"Reviews", language:"Language", navigation:"Quick navigation", categories:"Categories", chooseCategory:"Choose a category", chooseLanguage:"Select language", close:"Close", clear:"Clear search", reset:"Clear search & category", find:"Find a category...", none:"No matching categories.", scope:"Searching in"},
        ru: {home:"Главная", menu:"Меню", reviews:"Отзывы", language:"Язык", navigation:"Быстрая навигация", categories:"Категории", chooseCategory:"Выберите категорию", chooseLanguage:"Выберите язык", close:"Закрыть", clear:"Очистить поиск", reset:"Сбросить поиск и категорию", find:"Найти категорию...", none:"Категории не найдены.", scope:"Поиск в"},
        zh: {home:"首页", menu:"菜单", reviews:"评价", language:"语言", navigation:"快捷导航", categories:"分类", chooseCategory:"选择菜品分类", chooseLanguage:"选择语言", close:"关闭", clear:"清除搜索", reset:"清除搜索和分类", find:"查找分类...", none:"未找到匹配的分类。", scope:"搜索范围"}
    };
    const language = () => root.lang.toLowerCase().split("-")[0];
    const t = () => labels[language()] || labels.en;
    const items = Array.from(nav.querySelectorAll("[data-cn-target]"));
    const reviewLink = items.find(x => x.dataset.cnTarget === "reviews");
    let mode = null, opener = null, frame = 0, pendingAction = null, backdropDown = false;
    const visible = el => !el.hidden && el.getClientRects().length > 0;
    const reviewTarget = () => visible(reviews) ? reviews : contact && visible(contact) ? contact : null;
    const categoryButtons = () => Array.from(categoryNav.querySelectorAll("button[data-category]"));
    const languageButtons = () => Array.from(document.querySelectorAll(".languages button[data-lang]"));
    const normalize = value => String(value || "").normalize("NFKC").toLowerCase().trim();
    let chipKey = null;
    function syncSearch() {
        clearSearch.hidden = !search.value;
        const current = categoryButtons().find(b => b.getAttribute("aria-pressed") === "true");
        const section = document.querySelector('[data-menu-section][aria-pressed="true"] .menu-section-label');
        scope.hidden = !current || !search.value.trim();
        scope.textContent = current && section ? `${t().scope}: ${section.textContent.trim()} · ${current.textContent.trim()}` : "";
        const key = current ? `${current.dataset.category}:${current.textContent}:${section?.textContent}` : null;
        if (current && key !== chipKey) {
            // Scroll the chip strip horizontally only; never move the page vertically.
            const rect = current.getBoundingClientRect(), strip = categoryNav.getBoundingClientRect();
            if (rect.left < strip.left) categoryNav.scrollLeft += rect.left - strip.left - 4;
            else if (rect.right > strip.right) categoryNav.scrollLeft += rect.right - strip.right + 4;
        }
        chipKey = key;
    }
    function updateLabels() {
        for (const item of items) item.querySelector("span").textContent = t()[item.dataset.cnTarget];
        nav.setAttribute("aria-label", t().navigation);
        $("cnCategoriesLabel").textContent = t().categories;
        $("cnClose").setAttribute("aria-label", t().close);
        categoryButton.setAttribute("aria-label", t().categories);
        clearSearch.setAttribute("aria-label", t().clear);
        clearSearch.title = t().clear;
        resetSearch.textContent = t().reset;
        pickerSearch.placeholder = t().find;
        pickerSearch.setAttribute("aria-label", t().find);
        pickerEmpty.textContent = t().none;
        syncSearch();
    }
    function updateActive() {
        frame = 0;
        const threshold = Math.min(160, window.innerHeight * .24);
        let active = "home";
        const target = reviewTarget();
        // Reviews can be before the menu on desktop or after it on mobile.
        const sections = [{key:"menu", el:menu}];
        if (target && !home.contains(target)) sections.push({key:"reviews", el:target});
        sections.sort((a,b) => a.el.getBoundingClientRect().top - b.el.getBoundingClientRect().top);
        for (const section of sections) {
            if (section.el.getBoundingClientRect().top <= threshold) active = section.key;
        }
        // A short review section may not reach the top of the screen at page end.
        const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
        if (atEnd && target && !home.contains(target) && target.getBoundingClientRect().top > menu.getBoundingClientRect().top) active = "reviews";
        for (const item of items) {
            if (item.dataset.cnTarget === active) item.setAttribute("aria-current", "location");
            else item.removeAttribute("aria-current");
        }
    }
    function scheduleActive() { if (!frame) frame = requestAnimationFrame(updateActive); }
    function refreshAvailability() {
        const target = reviewTarget();
        reviewLink.hidden = !target;
        if (target) reviewLink.href = "#" + target.id;
        categoryButton.hidden = categoryButtons().length === 0;
        syncSearch();
        scheduleActive();
        if (dialog.open && mode === "categories" && !categoryButtons().length) dialog.close();
    }
    function goTo(target) {
        if (!visible(target)) return;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
        scheduleActive();
    }
    function renderOptions() {
        $("cnDialogTitle").textContent = mode === "language" ? t().chooseLanguage : t().chooseCategory;
        options.replaceChildren();
        pickerRow.hidden = mode !== "categories";
        const query = mode === "categories" ? normalize(pickerSearch.value) : "";
        const source = mode === "language" ? languageButtons() : categoryButtons().filter(b => normalize(b.textContent).includes(query));
        pickerEmpty.hidden = mode !== "categories" || source.length !== 0;
        const names = {en:"English",ru:"Русский",zh:"简体中文"};
        source.forEach(original => {
            const key = mode === "language" ? original.dataset.lang : original.dataset.category;
            const selected = original.getAttribute("aria-pressed") === "true";
            const button = document.createElement("button");
            button.type = "button";
            button.className = "cn-option";
            button.setAttribute("aria-pressed", String(selected));
            const name = document.createElement("span");
            name.textContent = mode === "language" ? (names[key] || original.textContent.trim()) : original.textContent.trim();
            if (mode === "language") name.lang = key === "zh" ? "zh-CN" : key;
            const mark = document.createElement("span");
            mark.className = "cn-option-mark";
            mark.setAttribute("aria-hidden", "true");
            mark.textContent = selected ? "✓" : "›";
            button.append(name, mark);
            button.addEventListener("click", () => {
                const choiceMode = mode;
                pendingAction = () => {
                    const latest = (choiceMode === "language" ? languageButtons() : categoryButtons()).find(b => (choiceMode === "language" ? b.dataset.lang : b.dataset.category) === key);
                    if (latest) latest.click();
                    if (choiceMode === "categories") goTo(menu);
                    updateLabels(); refreshAvailability();
                };
                dialog.close();
            });
            options.append(button);
        });
    }
    function openPicker(kind, trigger) {
        if (dialog.open || document.querySelector("dialog[open]")) return;
        mode = kind; opener = trigger; pendingAction = null; backdropDown = false;
        pickerSearch.value = "";
        renderOptions();
        if (!options.children.length) { mode = null; opener = null; return; }
        trigger.setAttribute("aria-expanded", "true");
        dialog.showModal();
        root.classList.add("cn-modal-open");
        dialog.scrollTop = 0;
    }
    for (const item of items) item.addEventListener("click", event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const target = item.dataset.cnTarget;
        if (target === "language") openPicker("language",item);
        else if (target === "reviews") { const destination = reviewTarget(); if (destination) goTo(destination); }
        else goTo({home,menu}[target]);
    });
    categoryButton.addEventListener("click", () => openPicker("categories", categoryButton));
    $("cnClose").addEventListener("click", () => dialog.close());
    dialog.addEventListener("pointerdown", e => { backdropDown = e.target === dialog; });
    dialog.addEventListener("pointercancel", () => { backdropDown = false; });
    dialog.addEventListener("click", e => { if (backdropDown && e.target === dialog) dialog.close(); backdropDown = false; });
    dialog.addEventListener("close", () => {
        if (dialog.open) return;
        root.classList.remove("cn-modal-open");
        const previous = opener, action = pendingAction;
        mode = null; opener = null; pendingAction = null; backdropDown = false;
        options.replaceChildren();
        previous?.setAttribute("aria-expanded", "false");
        pickerSearch.value = "";
        pickerRow.hidden = true; pickerEmpty.hidden = true;
        if (previous?.isConnected && visible(previous)) previous.focus({preventScroll:true});
        action?.();
    });
    pickerSearch.addEventListener("input", () => { if (dialog.open && mode === "categories") renderOptions(); });
    clearSearch.addEventListener("click", () => {
        search.focus({preventScroll:true});
        search.value = "";
        search.dispatchEvent(new Event("input", {bubbles:true}));
    });
    search.addEventListener("input", syncSearch);
    search.addEventListener("keydown", e => {
        if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229 && matchMedia("(max-width: 767px)").matches) search.blur();
    });
    search.addEventListener("focus", () => root.classList.add("cn-search-active"));
    search.addEventListener("blur", () => root.classList.remove("cn-search-active"));
    new MutationObserver(() => { updateLabels(); if (dialog.open) renderOptions(); }).observe(root,{attributes:true,attributeFilter:["lang"]});
    new MutationObserver(() => { refreshAvailability(); if (dialog.open && mode === "categories") renderOptions(); }).observe(categoryNav,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-pressed"]});
    const reviewObserver = new MutationObserver(refreshAvailability);
    [reviews,contact].filter(Boolean).forEach(el => reviewObserver.observe(el,{attributes:true,attributeFilter:["hidden"]}));
    if (typeof ResizeObserver === "function") {
        const observer = new ResizeObserver(scheduleActive);
        [home,menu,reviews,contact].filter(Boolean).forEach(el => observer.observe(el));
    }
    categoryButton.setAttribute("aria-expanded", "false");
    items.find(item => item.dataset.cnTarget === "language")?.setAttribute("aria-expanded", "false");
    window.addEventListener("scroll",scheduleActive,{passive:true});
    window.addEventListener("resize",refreshAvailability,{passive:true});
    window.addEventListener("pageshow",refreshAvailability);
    window.addEventListener("pagehide",() => { pendingAction = null; if (dialog.open) dialog.close(); root.classList.remove("cn-modal-open","cn-search-active"); });
    root.classList.add("cn-enabled");
    nav.hidden = false;
    updateLabels(); refreshAvailability();
})();
