// TAPEX — restored full-width photo background (14 photos + optional admin cover).
// Compatible with Step 08.9 script.js and the existing customer review system.
(() => {
    'use strict';
    const INTERVAL = 6000;
    const folder = 'assets/abeys/hero-enhanced/';
    const originalPhotos = [
        'beach-seating', 'sunset', 'evening-restaurant', 'restaurant-interior',
        'beachside-dining', 'grilled-fish-plate', 'crab-plate', 'lobster-and-prawns',
        'rice-with-sauced-dish', 'beachside-meal', 'drinks-on-table',
        'guests-at-table', 'guests-at-restaurant', 'restaurant-group'
    ].map(name => folder + name + '.webp');

    const translations = {
        en: ['Pause photos', 'Play photos', 'Previous photo', 'Next photo', 'Restaurant photos', 'Photo'],
        ru: ['Пауза фото', 'Показ фото', 'Предыдущее фото', 'Следующее фото', 'Фото ресторана', 'Фото'],
        zh: ['暂停照片', '播放照片', '上一张照片', '下一张照片', '餐厅照片', '照片']
    };

    function initialize() {
        const hero = document.querySelector('.hero');
        if (!hero || hero.classList.contains('tapex-photo-hero')) return;

        const stage = document.createElement('div');
        stage.className = 'tapex-hero-slides';
        stage.setAttribute('aria-hidden', 'true');
        stage.hidden = true;

        const pause = document.createElement('button');
        pause.type = 'button';
        pause.className = 'tapex-hero-pause';
        pause.hidden = true;

        hero.prepend(stage);
        hero.classList.add('tapex-photo-hero');
        const languages = hero.querySelector('.languages');
        const brand = hero.querySelector('.brand');
        if (languages && brand) hero.insertBefore(languages, brand);
        const links = document.getElementById('reviewsSection');
        if (links) hero.append(links);
        hero.append(pause);

        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        let paused = motion.matches;
        let timer = null;
        let generation = 0;
        let index = -1;
        let photos = [];
        let loading = false;
        let currentImage = null;
        let cache = new Map();
        let failed = new Set();

        const labels = () => translations[document.documentElement.lang.toLowerCase().split('-')[0]] || translations.en;
        function updateControls() {
            const t = labels();
            pause.textContent = t[paused ? 1 : 0];
            const multiple = photos.length - failed.size > 1;
            pause.hidden = !currentImage || !multiple;
            pause.disabled = !multiple;
        }
        function clearTimer() { clearTimeout(timer); timer = null; }
        function schedule() {
            clearTimer();
            if (!paused && !document.hidden && !loading && photos.length - failed.size > 1) {
                timer = setTimeout(() => navigate(1), INTERVAL);
            }
        }
        function safeCover(value) {
            try {
                const u = new URL(value);
                return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
            } catch { return ''; }
        }
        function loadImage(path, high = false) {
            if (cache.has(path)) return cache.get(path);
            const promise = new Promise(resolve => {
                const img = new Image();
                img.alt = ''; img.decoding = 'async';
                if (high) img.fetchPriority = 'high';
                let complete = false;
                const finish = value => {
                    if (complete) return;
                    complete = true; clearTimeout(timeout);
                    img.onload = img.onerror = null;
                    resolve(value);
                };
                const timeout = setTimeout(() => finish(null), 10000);
                img.onload = () => finish(img);
                img.onerror = () => finish(null);
                img.src = path;
            });
            cache.set(path, promise);
            return promise;
        }
        function display(img, i) {
            if (currentImage !== img) {
                const old = currentImage;
                // Keep just the outgoing and incoming layers in the DOM.
                for (const child of [...stage.children]) if (child !== old) child.remove();
                img.className = '';
                stage.append(img);
                // Establish the starting opacity before beginning the transition.
                void img.offsetWidth;
                img.classList.add('is-active');
                if (old) {
                    old.classList.remove('is-active');
                    setTimeout(() => { if (old !== currentImage && !old.classList.contains('is-active')) old.remove(); }, 800);
                }
                currentImage = img;
            }
            index = i;
            stage.hidden = false;
            hero.classList.remove('tapex-gallery-empty');
        }
        async function navigate(direction, start = null) {
            if (loading || !photos.length) return;
            const run = generation;
            const total = photos.length;
            clearTimer(); loading = true; updateControls();
            let found = false;
            for (let step = 0; step < total; step++) {
                const i = ((start === null ? index + direction : start) + direction * step + total * 2) % total;
                const path = photos[i];
                if (failed.has(path)) continue;
                const img = await loadImage(path, index === -1 && step === 0);
                if (run !== generation) return;
                if (!img) { failed.add(path); continue; }
                display(img, i); found = true; break;
            }
            if (run !== generation) return;
            if (!found) {
                stage.replaceChildren(); currentImage = null; index = -1;
                stage.hidden = true; hero.classList.add('tapex-gallery-empty');
            }
            loading = false; updateControls(); schedule();
            // Fetch the next photo only after the current one is displayed.
            if (found && photos.length > 1) {
                for (let step = 1; step < photos.length; step++) {
                    const path = photos[(index + step) % photos.length];
                    if (!failed.has(path)) { void loadImage(path); break; }
                }
            }
        }
        function reload() {
            generation++; clearTimer(); loading = false;
            const cover = safeCover(hero.dataset.restaurantCover || '');
            photos = [...new Set([...(cover ? [cover] : []), ...originalPhotos])];
            index = -1; cache = new Map(); failed = new Set();
            void navigate(1, 0);
        }
        pause.addEventListener('click', () => { paused = !paused; updateControls(); schedule(); });
        const motionChanged = e => { if (e.matches) paused = true; updateControls(); schedule(); };
        if (motion.addEventListener) motion.addEventListener('change', motionChanged);
        else motion.addListener(motionChanged);
        document.addEventListener('visibilitychange', schedule);
        new MutationObserver(updateControls).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
        new MutationObserver(reload).observe(hero, { attributes: true, attributeFilter: ['data-restaurant-cover'] });
        reload();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
    else initialize();
})();
