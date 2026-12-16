/* TAPEX — STEP 09.9A.7. Presentation only; no authentication or database writes. */
(() => {
    "use strict";
    const get = id => document.getElementById(id);
    const dashboard = get("dashboardSection");
    const notice = get("workspaceNotice");
    const views = ["overviewPanel", "categoryPanel", "foodPanel", "settingsPanel", "reviewPanel", "reportsPanel"];
    if (!dashboard || !notice || views.some(id => !get(id))) return;
    const sidebar = dashboard.querySelector(".workspace-sidebar");
    const shell = dashboard.querySelector(".workspace-shell");
    const nav = [...dashboard.querySelectorAll(".workspace-nav [data-admin-view]")];
    const editors = ["categoryFormSection", "foodFormSection", "settingsForm", "reviewFormSection"];
    const names = {
        overviewPanel:"Overview", categoryPanel:"Categories", foodPanel:"Food Items",
        settingsPanel:"Restaurant Settings", reviewPanel:"Guest Reviews", reportsPanel:"Reports & Activity"
    };
    const mobile = window.matchMedia("(max-width:850px)");
    const logout = get("logoutButton");
    const account = get("openAccountButton");
    const accountDialog = get("accountDialog");
    let current = "overviewPanel", wasVisible = false, firstOpen = true;
    let drawer = null, mobileHeader = null, bottom = null, sectionLabel = null;
    let menuButton = null, moreButton = null, accountButton = null;
    let drawerOpener = null, sidebarMarker = null;

    function setNotice(text = "") {
        notice.textContent = text;
        notice.hidden = !text;
    }
    function showNotice(text) {
        setNotice(text);
        notice.tabIndex = -1;
        notice.focus({preventScroll:true});
        notice.scrollIntoView({block:"nearest"});
    }
    function openEditor() {
        return editors.map(get).find(el => el && !el.hidden);
    }
    function busy() {
        return (typeof managementBusy !== "undefined" && managementBusy) ||
            !!logout?.disabled || !!accountDialog?.open;
    }
    function focusCurrentSection() {
        // When an editor is open, skip directly to its heading rather than its list.
        const panel = get(current);
        const editor = openEditor();
        const target = editor && panel.contains(editor) ? editor : panel;
        const heading = target.querySelector("h2, h3") || target;
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:"start", behavior:"instant"});
    }
    const skip = get("workspaceSkip");
    if (skip) {
        skip.hidden = false;
        skip.addEventListener("click", () => {
            if (!dashboard.hidden && !accountDialog?.open && !drawer?.open) focusCurrentSection();
        });
    }
    function render(id, focus = false) {
        current = id;
        views.forEach(key => { get(key).hidden = key !== id; });
        [...nav, ...(bottom ? bottom.querySelectorAll("[data-admin-view]") : [])].forEach(link => {
            if (link.dataset.adminView === id) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });
        if (sectionLabel) sectionLabel.textContent = names[id];
        if (moreButton) {
            const moreActive = !["overviewPanel", "foodPanel", "categoryPanel"].includes(id);
            moreButton.classList.toggle("is-active", moreActive);
            moreButton.setAttribute("aria-label", moreActive ? `More sections, current section: ${names[id]}` : "More sections");
        }
        if (focus) focusCurrentSection();
    }
    function choose(id) {
        if (dashboard.hidden || !views.includes(id) || id === current) return;
        if (busy()) {
            showNotice("Please finish the current operation before changing sections.");
            return;
        }
        const editor = openEditor();
        if (editor) {
            const panel = views.find(key => get(key).contains(editor));
            if (panel && panel !== current) render(panel);
            showNotice("Please save or cancel the open editor before changing sections.");
            return;
        }
        setNotice();
        render(id, true);
    }

    // Reuse the actual sidebar nodes: no duplicate account/logout IDs or handlers.
    function restoreSidebar() {
        if (sidebarMarker && sidebar.parentNode !== shell) sidebarMarker.after(sidebar);
    }
    function setExpanded(value) {
        [menuButton, moreButton].forEach(button => button?.setAttribute("aria-expanded", String(value)));
    }
    function closeDrawer(restoreFocus = true) {
        if (!drawer?.open) return;
        const opener = drawerOpener;
        drawerOpener = null;
        drawer.close();
        restoreSidebar();
        setExpanded(false);
        if (restoreFocus && !dashboard.hidden && mobile.matches) opener?.focus({preventScroll:true});
    }
    function openDrawer(opener) {
        if (!drawer || !mobile.matches || dashboard.hidden || drawer.open || accountDialog?.open) return;
        drawerOpener = opener;
        drawer.append(sidebar);
        try {
            drawer.showModal();
            setExpanded(true);
            get("workspaceMobileClose").focus();
        } catch {
            restoreSidebar();
            setExpanded(false);
            drawerOpener = null;
            // Fall back to the existing in-page sidebar if native dialog cannot open.
            dashboard.classList.remove("workspace-mobile-ready");
            sidebar.scrollIntoView({block:"start"});
        }
    }
    function makeMobileNavigation() {
        if (!sidebar || !shell || typeof HTMLDialogElement === "undefined" ||
            typeof HTMLDialogElement.prototype.showModal !== "function") return;
        // The markup below is fixed application markup, not user or database input.
        const icons = {
            menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
            home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
            food:'<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M20 3c-4 2-5 6-5 10h5M20 3v18"/>',
            categories:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
            account:'<circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
            close:'<path d="m6 6 12 12M18 6 6 18"/>'
        };
        const svg = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
        sidebarMarker = document.createComment("TAPEX desktop sidebar position");
        sidebar.before(sidebarMarker);
        mobileHeader = document.createElement("header");
        mobileHeader.className = "workspace-mobile-header";
        mobileHeader.innerHTML = `
            <button type="button" id="workspaceMobileMenu" class="workspace-mobile-icon" aria-label="Open navigation" aria-haspopup="dialog" aria-controls="workspaceMobileDrawer" aria-expanded="false">${svg("menu")}</button>
            <div class="workspace-mobile-brand"><strong>TAPEX<span>.</span></strong><small>SMART MENU PRO</small><p class="workspace-mobile-section" id="workspaceMobileSection">Overview</p></div>
            <button type="button" id="workspaceMobileAccount" class="workspace-mobile-icon" aria-label="Account and security" aria-haspopup="dialog" aria-controls="accountDialog">${svg("account")}</button>`;
        bottom = document.createElement("nav");
        bottom.className = "workspace-mobile-bottom";
        bottom.setAttribute("aria-label", "Quick admin navigation");
        bottom.innerHTML = `
            <a href="#overviewPanel" data-admin-view="overviewPanel">${svg("home")}<span>Home</span></a>
            <a href="#foodPanel" data-admin-view="foodPanel">${svg("food")}<span>Foods</span></a>
            <a href="#categoryPanel" data-admin-view="categoryPanel">${svg("categories")}<span>Categories</span></a>
            <button type="button" id="workspaceMobileMore" aria-haspopup="dialog" aria-controls="workspaceMobileDrawer" aria-expanded="false">${svg("menu")}<span>More</span></button>`;
        drawer = document.createElement("dialog");
        drawer.id = "workspaceMobileDrawer";
        drawer.className = "workspace-mobile-drawer";
        drawer.setAttribute("aria-labelledby", "workspaceMobileDrawerTitle");
        drawer.innerHTML = `<div class="workspace-mobile-drawer-head"><h2 id="workspaceMobileDrawerTitle">Workspace navigation</h2><button type="button" id="workspaceMobileClose" class="workspace-mobile-icon" aria-label="Close navigation">${svg("close")}</button></div>`;
        if (skip) skip.after(mobileHeader);
        else dashboard.prepend(mobileHeader);
        dashboard.append(bottom, drawer);
        menuButton = get("workspaceMobileMenu");
        moreButton = get("workspaceMobileMore");
        accountButton = get("workspaceMobileAccount");
        sectionLabel = get("workspaceMobileSection");
        [menuButton, moreButton].forEach(button => button.addEventListener("click", () => openDrawer(button)));
        get("workspaceMobileClose").addEventListener("click", () => closeDrawer());
        drawer.addEventListener("cancel", event => { event.preventDefault(); closeDrawer(); });
        drawer.addEventListener("click", event => {
            if (event.target !== drawer) return;
            const r = drawer.getBoundingClientRect();
            if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeDrawer();
        });
        drawer.addEventListener("close", () => {
            if (drawer.open) return;
            restoreSidebar();
            setExpanded(false);
        });
        function openAccount(event) {
            if (dashboard.hidden || !mobile.matches) return;
            closeDrawer();
            if (busy() || openEditor()) {
                event.preventDefault();
                event.stopImmediatePropagation();
                showNotice(busy() ? "Please finish the current operation first." : "Please save or cancel the open editor before opening account settings.");
                return;
            }
            if (event.currentTarget === accountButton && account && !account.disabled) account.click();
        }
        accountButton.addEventListener("click", openAccount);
        account?.addEventListener("click", openAccount, true);
        logout?.addEventListener("click", event => {
            if (!drawer.open) return;
            closeDrawer();
            if (busy() || openEditor()) {
                event.preventDefault();
                event.stopImmediatePropagation();
                showNotice(busy() ? "Please finish the current operation first." : "Please save or cancel the open editor before signing out.");
            }
        }, true);
        const viewportChanged = () => {
            if (!mobile.matches) {
                const focusedMobileNav = drawer.open || mobileHeader.contains(document.activeElement) || bottom.contains(document.activeElement);
                closeDrawer(false);
                restoreSidebar();
                if (focusedMobileNav && !dashboard.hidden && !accountDialog?.open) {
                    nav.find(link => link.dataset.adminView === current)?.focus({preventScroll:true});
                }
            }
        };
        if (mobile.addEventListener) mobile.addEventListener("change", viewportChanged);
        else mobile.addListener(viewportChanged);
        dashboard.classList.add("workspace-mobile-ready");
    }

    makeMobileNavigation();
    const links = [...dashboard.querySelectorAll("[data-admin-view]")];
    links.forEach(link => link.addEventListener("click", event => {
        event.preventDefault();
        if (drawer?.open) closeDrawer();
        choose(link.dataset.adminView);
    }));
    // Mobile Overview: derive progress from the existing management statistics.
    // No extra database requests, no duplicated food editor or authentication logic.
    const quickAdd = get("workspaceAddFood");
    const originalAdd = get("addFoodButton");
    const countNodes = ["totalItems", "visibleItems", "hiddenItems"].map(get);
    function syncOverview() {
        const progress = get("workspaceVisibilityProgress");
        const percent = get("workspaceVisibilityPercent");
        const summary = get("workspaceVisibilitySummary");
        if (progress && percent && summary && countNodes.every(Boolean)) {
            const counts = countNodes.map(el => Number(el.textContent.trim()));
            const [total, visible, hidden] = counts;
            const valid = counts.every(n => Number.isSafeInteger(n) && n >= 0) && visible + hidden === total;
            const ratio = valid && total > 0 ? visible / total * 100 : 0;
            progress.value = ratio;
            percent.textContent = valid && total > 0 ? `${ratio.toFixed(1)}%` : "—";
            summary.textContent = valid ? `${visible} visible · ${hidden} hidden` : "Menu item counts unavailable";
        }
        if (quickAdd) quickAdd.disabled = dashboard.hidden || !originalAdd || originalAdd.disabled || busy() || !!openEditor();
    }
    quickAdd?.addEventListener("click", () => {
        if (dashboard.hidden || busy() || openEditor() || !originalAdd || originalAdd.disabled) {
            showNotice("Please finish the current operation or save or cancel the open editor first.");
            return;
        }
        choose("foodPanel");
        if (current === "foodPanel" && !dashboard.hidden && !busy() && !openEditor() && !originalAdd.disabled) originalAdd.click();
    });
    const overviewObserver = new MutationObserver(syncOverview);
    countNodes.filter(Boolean).forEach(el => overviewObserver.observe(el, {childList:true, characterData:true, subtree:true}));
    [dashboard, ...editors.map(get)].filter(Boolean).forEach(el => overviewObserver.observe(el, {attributes:true, attributeFilter:["hidden"]}));
    [originalAdd, logout].filter(Boolean).forEach(el => overviewObserver.observe(el, {attributes:true, attributeFilter:["disabled"]}));
    if (accountDialog) overviewObserver.observe(accountDialog, {attributes:true, attributeFilter:["open"]});
    syncOverview();
    function syncSession() {
        const visible = !dashboard.hidden;
        if (visible === wasVisible) return;
        wasVisible = visible;
        setNotice();
        if (!visible) {
            closeDrawer(false);
            render("overviewPanel");
            return;
        }
        const requested = location.hash.slice(1);
        render(firstOpen && views.includes(requested) ? requested : "overviewPanel");
        firstOpen = false;
    }
    new MutationObserver(syncSession).observe(dashboard, {attributes:true, attributeFilter:["hidden"]});
    const observer = new MutationObserver(() => {
        if (!openEditor() && !busy()) setNotice();
    });
    editors.map(get).filter(Boolean).forEach(el => observer.observe(el, {attributes:true, attributeFilter:["hidden"]}));
    if (logout) observer.observe(logout, {attributes:true, attributeFilter:["disabled"]});
    const jump = get("workspaceJump");
    if (jump) {
        jump.hidden = false;
        jump.addEventListener("click", () => {
            if (dashboard.hidden) return;
            nav.find(link => link.dataset.adminView === current)?.focus({preventScroll:true});
            sidebar?.scrollIntoView({block:"start", behavior:"instant"});
        });
    }
    render("overviewPanel");
    syncSession();
})();
