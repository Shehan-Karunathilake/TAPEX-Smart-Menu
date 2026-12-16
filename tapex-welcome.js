/* TAPEX Smart Menu Pro — Step 09.8.1. No dependency on Supabase or menu scripts. */
(() => {
    "use strict";
    const overlay = document.getElementById("tapexWelcome");
    if (!overlay) return;
    const SESSION_KEY = "tapex-welcome-seen-v1";
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const labels = { en: "Welcome to", ru: "Добро пожаловать в", zh: "欢迎来到" };
    const mobile = window.matchMedia("(max-width: 767px)");
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const MAX_VISIBLE_MS = mobile.matches ? 500 : 1050;
    const MAX_START_MS = 650;
    let observer = null;
    let deadline = null;
    let cleanupTimer = null;
    let finished = false;

    function alreadyReady() {
        const grid = document.getElementById("foodGrid");
        return grid?.getAttribute("aria-busy") === "false";
    }
    // Do not interrupt direct menu links, restored scroll positions or late loads.
    if (motion.matches || connection?.saveData ||
        ['slow-2g','2g','3g'].includes(connection?.effectiveType) ||
        location.hash || document.hidden || window.scrollY > 0 ||
        performance.now() > MAX_START_MS || alreadyReady() ||
        performance.getEntriesByType("navigation")[0]?.type === "back_forward") return;
    try { if (sessionStorage.getItem(SESSION_KEY)) return; } catch {}
    // If the stylesheet failed, never show an unstyled overlay.
    if (getComputedStyle(overlay).animationName === "none") {
        // [hidden] does not suppress computed animation-name; this is a CSS check.
        return;
    }
    let language = "en";
    try { language = localStorage.getItem("tapex-language") || "en"; } catch {}
    const label = document.getElementById("tapexWelcomeLabel");
    if (label) label.textContent = labels[language] || labels.en;

    function cleanup() {
        clearTimeout(deadline);
        clearTimeout(cleanupTimer);
        observer?.disconnect();
        document.removeEventListener("DOMContentLoaded", watchMenu);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointerdown", skip, true);
        window.removeEventListener("keydown", skip, true);
        window.removeEventListener("scroll", skip, true);
        window.removeEventListener("pagehide", skip);
        motion.removeEventListener?.("change", onMotion);
        overlay.hidden = true;
        overlay.classList.remove("tw-leaving");
    }
    function finish(immediate = false) {
        if (finished) { if (immediate) cleanup(); return; }
        finished = true;
        observer?.disconnect();
        clearTimeout(deadline);
        if (immediate || motion.matches) { cleanup(); return; }
        overlay.classList.add("tw-leaving");
        cleanupTimer = setTimeout(cleanup, 180);
    }
    function skip() { finish(true); }
    function onVisibility() { if (document.hidden) skip(); }
    function onMotion(event) { if (event.matches) skip(); }
    function watchMenu() {
        if (finished) return;
        const grid = document.getElementById("foodGrid");
        if (!grid) return;
        if (alreadyReady()) { finish(); return; }
        observer = new MutationObserver(() => { if (alreadyReady()) finish(); });
        observer.observe(grid, { attributes: true, attributeFilter: ["aria-busy"] });
    }

    // The menu is never hidden, made inert, or prevented from loading.
    // The overlay ignores pointer events and disappears on user interaction.
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointerdown", skip, true);
    window.addEventListener("keydown", skip, true);
    window.addEventListener("scroll", skip, { capture: true, passive: true });
    window.addEventListener("pagehide", skip);
    motion.addEventListener?.("change", onMotion);
    overlay.hidden = false;
    try { sessionStorage.setItem(SESSION_KEY, "1"); } catch {}
    deadline = setTimeout(skip, MAX_VISIBLE_MS);
    if (document.getElementById("foodGrid")) watchMenu();
    else document.addEventListener("DOMContentLoaded", watchMenu, { once: true });
})();
