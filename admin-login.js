/* TAPEX — Step 09.7.3
   Presentation only. Existing admin.js owns authentication, validation,
   server responses, sign-in button state, and session management. */
(() => {
    "use strict";
    const section = document.getElementById("loginSection");
    const form = document.getElementById("loginForm");
    const password = document.getElementById("password");
    const toggle = document.getElementById("toggleLoginPassword");
    const submit = document.getElementById("loginButton");
    const dashboard = document.getElementById("dashboardSection");
    if (!section || !form || !password || !toggle || !submit || !dashboard) return;

    let submitting = false;

    function setVisibility(visible) {
        password.type = visible ? "text" : "password";
        toggle.textContent = visible ? "Hide" : "Show";
        toggle.setAttribute("aria-pressed", String(visible));
        toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    }

    function syncUI() {
        const loginVisible = !section.hidden && dashboard.hidden;
        if (!loginVisible || !submit.disabled) submitting = false;
        const busy = loginVisible && submitting && submit.disabled;
        form.setAttribute("aria-busy", String(busy));
        toggle.disabled = !loginVisible || submit.disabled;
        if (!loginVisible || submit.disabled) setVisibility(false);
    }

    toggle.addEventListener("click", () => {
        if (toggle.disabled || section.hidden || !dashboard.hidden) return;
        setVisibility(password.type === "password");
    });

    // Capture the attempt before admin.js handles it. Never call Auth here.
    form.addEventListener("submit", event => {
        if (section.hidden || !dashboard.hidden || submit.disabled) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        submitting = true;
        setVisibility(false);
        // admin.js changes button.disabled during its async sign-in handler.
        setTimeout(syncUI, 0);
    }, true);

    const observer = new MutationObserver(syncUI);
    observer.observe(submit, {attributes: true, attributeFilter: ["disabled"]});
    observer.observe(section, {attributes: true, attributeFilter: ["hidden"]});
    observer.observe(dashboard, {attributes: true, attributeFilter: ["hidden"]});

    form.addEventListener("reset", () => setVisibility(false));
    window.addEventListener("pagehide", () => setVisibility(false));
    window.addEventListener("pageshow", syncUI);
    // Re-mask an exposed password when leaving the page/tab.
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) setVisibility(false);
    });

    setVisibility(false);
    toggle.hidden = false;
    syncUI();
})();
