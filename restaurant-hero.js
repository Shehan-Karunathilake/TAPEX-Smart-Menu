// TAPEX — Abey's Beach Restaurant actual-photo slideshow
// Load after reviews.js. Cover URL is supplied by script.js.
(() => {
    const INTERVAL = 6000;
    const originalPhotos = [
        'assets/abeys/hero/beach-seating.jpg',
        'assets/abeys/hero/sunset.jpg',
        'assets/abeys/hero/evening-restaurant.jpg',
        'assets/abeys/hero/beachside-dining.jpg'
    ];
    const labels = {
        en: ['Pause photos', 'Play photos'],
        ru: ['Пауза фото', 'Показ фото'],
        zh: ['暂停照片', '播放照片']
    };
    function initialize() {
        const hero = document.querySelector('.hero');
        if (!hero || hero.classList.contains('tapex-photo-hero')) return;
        const layers = document.createElement('div');
        layers.className = 'tapex-hero-slides';
        layers.setAttribute('aria-hidden', 'true');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tapex-hero-pause';
        button.hidden = true;
        hero.prepend(layers);
        hero.classList.add('tapex-photo-hero');
        // reviews.js initially positions this section above the reviews.
        // Move the same DOM elements, preserving IDs and existing listeners.
        const languages = hero.querySelector('.languages');
        const brand = hero.querySelector('.brand');
        if (languages && brand) hero.insertBefore(languages, brand);
        const links = document.getElementById('reviewsSection');
        if (links) hero.append(links);
        hero.append(button);

        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        let paused = motion.matches;
        let timer = null;
        let index = 0;
        let slides = [];
        let generation = 0;
        function updateLabel() {
            const lang = document.documentElement.lang.toLowerCase().split('-')[0];
            button.textContent = (labels[lang] || labels.en)[paused ? 1 : 0];
        }
        function show(i) {
            if (!slides.length) return;
            slides.forEach((slide, j) => slide.classList.toggle('is-active', j === i));
        }
        function restart() {
            clearInterval(timer);
            timer = null;
            if (paused || document.hidden || slides.length < 2) return;
            timer = setInterval(() => {
                index = (index + 1) % slides.length;
                show(index);
            }, INTERVAL);
        }
        button.addEventListener('click', () => {
            paused = !paused;
            updateLabel();
            restart();
        });
        motion.addEventListener('change', event => {
            if (event.matches) paused = true;
            updateLabel();
            restart();
        });
        document.addEventListener('visibilitychange', restart);
        new MutationObserver(updateLabel).observe(document.documentElement, {
            attributes: true, attributeFilter: ['lang']
        });
        updateLabel();
        // Reload the slideshow when the published restaurant cover arrives.
        // Keep the original photos, and never activate failed images.
        function loadPhotos() {
            const current = ++generation;
            clearInterval(timer);
            timer = null;
            const cover = hero.dataset.restaurantCover;
            const photos = [...new Set([...(cover ? [cover] : []), ...originalPhotos])];
            const pending = photos.map((path, i) => new Promise(resolve => {
                const img = document.createElement('img');
                img.alt = '';
                img.decoding = 'async';
                if (i === 0) img.fetchPriority = 'high';
                img.onload = () => resolve(img);
                img.onerror = () => resolve(null);
                img.src = path;
            }));
            Promise.all(pending).then(results => {
                if (current !== generation) return;
                slides = results.filter(Boolean);
                layers.replaceChildren(...slides);
                index = 0;
                show(index);
                button.hidden = slides.length < 2;
                restart();
            });
        }
        new MutationObserver(loadPhotos).observe(hero, {
            attributes: true, attributeFilter: ['data-restaurant-cover']
        });
        loadPhotos();
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize, { once: true });
    } else initialize();
})();
