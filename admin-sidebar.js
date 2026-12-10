/* TAPEX — STEP 09.7.4. Presentation only; never handles authentication or writes data. */
(() => {
    "use strict";
    const get = id => document.getElementById(id);
    const dashboard = get("dashboardSection");
    const notice = get("workspaceNotice");
    const views = ["overviewPanel", "categoryPanel", "foodPanel", "settingsPanel", "reviewPanel", "reportsPanel"];
    if (!dashboard || !notice || views.some(id => !get(id))) return;
    const nav = [...dashboard.querySelectorAll(".workspace-nav [data-admin-view]")];
    const links = [...dashboard.querySelectorAll("[data-admin-view]")];
    const editors = ["categoryFormSection", "foodFormSection", "settingsForm", "reviewFormSection"];
    let current = "overviewPanel";
    let wasVisible = false;
    let firstOpen = true;

    function setNotice(text = "") {
        notice.textContent = text;
        notice.hidden = !text;
    }
    function openEditor() {
        return editors.map(get).find(el => el && !el.hidden);
    }
    function render(id, focus = false) {
        current = id;
        views.forEach(key => { get(key).hidden = key !== id; });
        nav.forEach(link => {
            if (link.dataset.adminView === id) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });
        if (focus) {
            const heading = get(id).querySelector("h2");
            if (heading) {
                heading.tabIndex = -1;
                heading.focus({preventScroll:true});
            }
            // No animation: quick and accessible navigation on slow devices.
            get(id).scrollIntoView({block:"start", behavior:"instant"});
        }
    }
    function choose(id) {
        if (dashboard.hidden || !views.includes(id) || id === current) return;
        const busy = typeof managementBusy !== "undefined" && managementBusy;
        if (busy || get("logoutButton")?.disabled || get("accountDialog")?.open) {
            setNotice("Please finish the current operation before changing sections.");
            return;
        }
        const editor = openEditor();
        if (editor) {
            setNotice("Please save or cancel the open editor before changing sections.");
            // The existing form remains open and no edits are discarded.
            const panel = views.find(key => get(key).contains(editor));
            if (panel && panel !== current) render(panel);
            // Keep the notice in view; the owner can scroll to the editor.
            notice.scrollIntoView({block:"nearest"});
            return;
        }
        setNotice();
        render(id, true);
    }
    links.forEach(link => link.addEventListener("click", event => {
        // Keep the actual href for a no-script fallback; use in-page routing when active.
        event.preventDefault();
        choose(link.dataset.adminView);
    }));
    function syncSession() {
        const visible = !dashboard.hidden;
        if (visible === wasVisible) return;
        wasVisible = visible;
        setNotice();
        if (!visible) {
            render("overviewPanel");
            return;
        }
        const requested = location.hash.slice(1);
        render(firstOpen && views.includes(requested) ? requested : "overviewPanel");
        firstOpen = false;
    }
    new MutationObserver(syncSession).observe(dashboard, {attributes:true, attributeFilter:["hidden"]});
    // Clear obsolete navigation warnings once the active editor is closed.
    const observer = new MutationObserver(() => {
        if (!openEditor() && !(typeof managementBusy !== "undefined" && managementBusy) && !get("logoutButton")?.disabled) setNotice();
    });
    editors.map(get).filter(Boolean).forEach(el => observer.observe(el, {attributes:true, attributeFilter:["hidden"]}));
    const logout = get("logoutButton");
    if (logout) observer.observe(logout, {attributes:true, attributeFilter:["disabled"]});
    const jump = get("workspaceJump");
    if (jump) {
        jump.hidden = false;
        jump.addEventListener("click", () => {
            if (dashboard.hidden) return;
            const active = nav.find(link => link.dataset.adminView === current);
            active?.focus({preventScroll:true});
            dashboard.querySelector(".workspace-sidebar")?.scrollIntoView({block:"start", behavior:"instant"});
        });
    }
    render("overviewPanel");
    syncSession();
})();
