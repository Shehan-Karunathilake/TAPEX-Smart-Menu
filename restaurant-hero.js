// TAPEX — STEP 09.10.7: responsive photo variants and network-aware slideshow.
// No database changes. Compatible with Step 09.8.1 index.html and Step 08.12 script.js.
(() => {
    'use strict';
    const INTERVAL = 6500;
    const FADE = 720;
    const IMAGE_TIMEOUT = 25000;
    const SLOW_IMAGE_TIMEOUT = 45000;
    const folder = 'assets/abeys/hero-enhanced/';
    // Keep logical original paths; phones request smaller matching WebP variants.
    const originals = [
        'beach-seating', 'sunset', 'evening-restaurant', 'restaurant-interior',
        'beachside-dining', 'grilled-fish-plate', 'crab-plate', 'lobster-and-prawns',
        'rice-with-sauced-dish', 'beachside-meal', 'drinks-on-table',
        'guests-at-table', 'guests-at-restaurant', 'restaurant-group'
    ].map(name => folder + name + '.webp');
    const copy = {
        en: {tagline:'Discover our seaside dining experience.', pause:'Pause photos', play:'Play photos', prev:'Previous photo', next:'Next photo', group:'Restaurant photos', photo:'Photo', of:'of', reviews:'Guest reviews', contact:'Contact & review links', both:'Reviews & contact'},
        ru: {tagline:'Откройте для себя наш ресторан у моря.', pause:'Пауза фото', play:'Показ фото', prev:'Предыдущее фото', next:'Следующее фото', group:'Фото ресторана', photo:'Фото', of:'из', reviews:'Отзывы гостей', contact:'Контакты и отзывы', both:'Отзывы и контакты'},
        zh: {tagline:'探索我们的海滨用餐体验。', pause:'暂停照片', play:'播放照片', prev:'上一张照片', next:'下一张照片', group:'餐厅照片', photo:'照片', of:'/', reviews:'宾客评价', contact:'联系与评价', both:'评价与联系'}
    };
    function safeCover(value) {
        try {
            const u = new URL(value);
            return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
        } catch { return ''; }
    }
    function initialize() {
        const hero = document.querySelector('.hero');
        const brand = hero?.querySelector('.brand');
        if (!hero || !brand || hero.classList.contains('tapex-photo-hero')) return;
        const stage = document.createElement('div');
        stage.className = 'tapex-hero-slides'; stage.hidden = true;
        stage.setAttribute('aria-hidden','true');
        const tagline = document.createElement('p'); tagline.className = 'tapex-hero-tagline';
        const viewMenu = document.getElementById('viewMenuLink');
        brand.insertBefore(tagline, viewMenu?.parentNode === brand ? viewMenu : null);
        const controls = document.createElement('div');
        controls.className = 'tapex-hero-controls'; controls.hidden = true; controls.setAttribute('role','group');
        function button(className, text) {
            const b = document.createElement('button'); b.type = 'button'; b.className = className; b.textContent = text; return b;
        }
        const prev = button('tapex-hero-arrow','‹');
        const next = button('tapex-hero-arrow','›');
        const pause = button('tapex-hero-pause','');
        const counter = document.createElement('span'); counter.className = 'tapex-hero-counter';
        // Avoid repeatedly announcing automatic background changes.
        counter.setAttribute('aria-live','off');
        controls.append(prev,counter,next,pause);
        hero.prepend(stage); hero.classList.add('tapex-photo-hero');
        const languages = hero.querySelector('.languages');
        if (languages) hero.insertBefore(languages,brand);
        const links = document.getElementById('reviewsSection');
        if (links) hero.append(links);
        hero.append(controls);

        // On phones, put the full menu before the review carousel and contact links.
        // Reuse the existing nodes and restore their original desktop positions.
        const guestReviews = document.getElementById('guestReviews');
        const menuStart = document.getElementById('menuStart');
        const mobile = matchMedia('(max-width: 767px)');
        const reviewShortcut = document.createElement('a');
        reviewShortcut.className = 'tapex-hero-review-shortcut';
        reviewShortcut.hidden = true;
        hero.append(reviewShortcut);
        const guestMarker = document.createComment('TAPEX desktop guest reviews position');
        if (guestReviews) guestReviews.before(guestMarker);
        if (links) links.tabIndex = -1;

        function updateReviewShortcut() {
            const t = labels();
            const hasReviews = !!guestReviews && !guestReviews.hidden;
            const hasLinks = !!links && !links.hidden;
            const target = hasReviews ? guestReviews : hasLinks ? links : null;
            reviewShortcut.hidden = !mobile.matches || !target;
            if (target) {
                reviewShortcut.href = '#' + target.id;
                reviewShortcut.textContent = hasReviews && hasLinks ? t.both : hasReviews ? t.reviews : t.contact;
            } else {
                reviewShortcut.removeAttribute('href');
            }
        }
        function arrangeSections() {
            if (mobile.matches && menuStart) {
                // Insert in actual reading order, not just visual CSS order.
                if (guestReviews) menuStart.after(guestReviews);
                if (links) (guestReviews || menuStart).after(links);
            } else {
                if (guestReviews && guestMarker.parentNode) guestMarker.after(guestReviews);
                if (links) hero.insertBefore(links, controls);
            }
            updateReviewShortcut();
        }

        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        const dataSaving = () => connection?.saveData === true;
        const constrained = () => dataSaving() || ['slow-2g','2g','3g'].includes(connection?.effectiveType);
        const preferredPhoto = path => mobile.matches && originals.includes(path)
            ? path.replace(/\.webp$/, '-mobile.webp') : path;
        const verySlow = () => ['slow-2g','2g'].includes(connection?.effectiveType);
        const allowPrefetch = () => !dataSaving() && !verySlow() && connection?.effectiveType !== '3g';
        let paused = motion.matches || constrained();
        let inView = true, keyboardFocus = false, loading = false;
        let photos = [], failed = new Set(), cache = new Map();
        let index = -1, generation = 0, timer = null, fadeTimer = null, warmTimer = null, current = null;
        let currentPath = '';
        const labels = () => copy[document.documentElement.lang.toLowerCase().split('-')[0]] || copy.en;
        function available() { return photos.filter(p => !failed.has(p)); }
        function updateControls() {
            const t = labels(), usable = available();
            tagline.textContent = t.tagline;
            updateReviewShortcut();
            controls.setAttribute('aria-label',t.group);
            prev.setAttribute('aria-label',t.prev); next.setAttribute('aria-label',t.next);
            pause.textContent = paused ? t.play : t.pause;
            const position = usable.indexOf(currentPath)+1;
            counter.textContent = `${position || '–'} / ${usable.length}`;
            counter.setAttribute('aria-label',`${t.photo} ${position || '–'} ${t.of} ${usable.length}`);
            controls.hidden = !current || usable.length < 2;
            [prev,next].forEach(b => b.setAttribute('aria-disabled',String(loading || usable.length < 2)));
        }
        function clearTimer() { clearTimeout(timer); timer = null; clearTimeout(warmTimer); warmTimer = null; }
        function canPlay() { return !paused && !document.hidden && inView && !keyboardFocus && !loading && document.getElementById('foodGrid')?.getAttribute('aria-busy') !== 'true' && available().length > 1 && !!current; }
        function schedule() { clearTimer(); if (canPlay()) timer = setTimeout(() => navigate(1),INTERVAL); }
        function loadImage(path, priority) {
            return new Promise(resolve => {
                const img = new Image(); img.alt = ''; img.decoding = 'async';
                img.fetchPriority = priority;
                let done = false;
                const finish = value => {
                    if (done) return; done = true; clearTimeout(timeout);
                    img.onload = img.onerror = null;
                    if (!value) img.removeAttribute('src');
                    resolve(value);
                };
                // Allow larger images to finish downloading and decoding on mobile networks.
                const timeout = setTimeout(() => finish(null),
                    dataSaving() || verySlow() || connection?.effectiveType === '3g'
                        ? SLOW_IMAGE_TIMEOUT : IMAGE_TIMEOUT);
                img.onerror = () => finish(null);
                img.onload = async () => {
                    try { if (img.decode) await img.decode(); } catch { /* Loaded image can still be displayed. */ }
                    finish(img.naturalWidth > 0 ? img : null);
                };
                img.src = path;
            });
        }
        function load(path, priority = "auto") {
            if (cache.has(path)) return cache.get(path);
            const preferred = preferredPhoto(path);
            const promise = (async () => {
                let img = await loadImage(preferred, priority);
                // If a variant is missing, preserve access to the original photo.
                if (!img && preferred !== path) img = await loadImage(path, priority);
                if (img) img.dataset.heroVariant = preferred;
                return img;
            })();
            cache.set(path,promise);
            // A failed speculative download must not poison the next manual request.
            void promise.then(img => {
                if (!img && cache.get(path) === promise) cache.delete(path);
            });
            return promise;
        }
        function display(img, i) {
            index = i; currentPath = photos[i];
            if (current === img) return;
            const old = current;
            clearTimeout(fadeTimer);
            // Retain the outgoing image at full opacity until incoming fade completes.
            for (const child of [...stage.children]) if (child !== old) child.remove();
            if (old) { old.classList.add('is-active'); old.style.zIndex = '0'; }
            img.className = ''; img.style.zIndex = '1';
            stage.hidden = false; stage.append(img);
            current = img;
            if (!old || motion.matches) {
                img.classList.add('is-active'); if (old) old.remove();
            } else {
                void img.offsetWidth;
                img.classList.add('is-active');
                fadeTimer = setTimeout(() => { if (old !== current) old.remove(); },FADE + 60);
            }
        }
        function warmNext() {
            clearTimeout(warmTimer); warmTimer = null;
            const menu = document.getElementById('foodGrid');
            // Do not compete with the initial menu request or use speculative
            // image downloads on constrained connections.
            if (!canPlay() || !allowPrefetch() || menu?.getAttribute('aria-busy') !== 'false') return;
            warmTimer = setTimeout(() => {
                warmTimer = null;
                if (!canPlay() || !allowPrefetch()) return;
                const nextPath = Array.from({length:photos.length-1},(_,n)=>photos[(index+n+1)%photos.length]).find(p=>!failed.has(p));
                if (!nextPath) return;
                for (const key of cache.keys()) if (key !== currentPath && key !== nextPath) cache.delete(key);
                void load(nextPath, 'low');
            }, 1800);
        }
        async function navigate(direction, start = null) {
            if (loading || !photos.length) return;
            const run = generation, total = photos.length;
            clearTimer(); loading = true; updateControls();
            let found = false;
            for (let step=0; step<total; step++) {
                const i = ((start === null ? index+direction : start)+direction*step+total*2)%total;
                const path = photos[i];
                if (failed.has(path)) continue;
                // Returning to the current photo need not decode it again.
                const img = path === currentPath && current?.dataset.heroVariant === preferredPhoto(path)
                    ? current : await load(path,index===-1 && step===0 ? "high" : "auto");
                if (run !== generation) return;
                if (!img) { failed.add(path); cache.delete(path); continue; }
                display(img,i); found = true; break;
            }
            if (run !== generation) return;
            if (!found) {
                clearTimeout(fadeTimer); stage.replaceChildren(); stage.hidden = true;
                current = null; currentPath = ''; index = -1;
            }
            loading = false;
            // Bound retained decoded images even when manual controls are used.
            for (const key of cache.keys()) if (key !== currentPath) cache.delete(key);
            updateControls(); schedule(); warmNext();
        }
        function reload(preferredPath = "") {
            generation++; clearTimer(); loading = false;
            const cover = safeCover(hero.dataset.restaurantCover || '');
            photos = [...new Set([...(cover ? [cover] : []),...originals])];
            failed = new Set();
            // Preserve an in-flight default image when the server supplies a cover.
            // Retain at most the currently displayed and first candidate entries.
            for (const key of cache.keys()) if (key !== currentPath && key !== photos[0]) cache.delete(key);
            index = -1;
            void navigate(1, Math.max(0, photos.indexOf(preferredPath)));
        }
        function manual(direction) {
            if (loading || available().length < 2) return;
            void navigate(direction);
        }
        prev.addEventListener('click',()=>manual(-1));
        next.addEventListener('click',()=>manual(1));
        pause.addEventListener('click',()=> { paused = !paused; keyboardFocus = false; updateControls(); schedule(); warmNext(); });
        hero.addEventListener('focusin',e=> { keyboardFocus = e.target.matches(':focus-visible'); schedule(); });
        hero.addEventListener('focusout',e=> { if (!hero.contains(e.relatedTarget)) { keyboardFocus=false; schedule(); warmNext(); } });
        const motionChanged = e=> { if(e.matches) paused=true; updateControls(); schedule(); };
        if (motion.addEventListener) motion.addEventListener('change',motionChanged); else motion.addListener(motionChanged);
        document.addEventListener('visibilitychange',()=> { schedule(); warmNext(); });
        connection?.addEventListener?.('change', () => {
            if (constrained()) paused = true;
            updateControls(); schedule(); warmNext();
        });
        const menu = document.getElementById('foodGrid');
        if (menu) new MutationObserver(() => { schedule(); warmNext(); }).observe(menu,{attributes:true,attributeFilter:['aria-busy']});
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(entries=> {
                inView = entries[0].isIntersecting; schedule(); if(inView) warmNext();
            },{threshold:0}).observe(hero);
        }
        new MutationObserver(updateControls).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
        new MutationObserver(() => reload()).observe(hero,{attributes:true,attributeFilter:['data-restaurant-cover']});
        function responsiveChanged() {
            arrangeSections();
            // Invalidate promises for the previous viewport without changing slide order.
            cache.clear();
            reload(currentPath);
        }
        if (mobile.addEventListener) mobile.addEventListener('change', responsiveChanged);
        else mobile.addListener(responsiveChanged);
        const reviewObserver = new MutationObserver(updateReviewShortcut);
        [guestReviews, links].filter(Boolean).forEach(el => reviewObserver.observe(el, {attributes:true,attributeFilter:['hidden']}));
        arrangeSections();
        reload();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',initialize,{once:true});
    else initialize();
})();
