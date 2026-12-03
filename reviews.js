
// ==========================================
// TAPEX SMART MENU PRO
// Google Reviews Carousel
// ==========================================

(() => {

    const REVIEW_INTERVAL = 6000;

    const RESTAURANT = "abeys-beach";

    const $ = id => document.getElementById(id);

    let reviews = [];

    let currentIndex = 0;

    let timer = null;

    let isPaused = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    let isHovered = false;

    let hasFocus = false;


    // ======================================
    // MULTILINGUAL INTERFACE
    // ======================================

    const reviewTranslations = {

        en: {
            title: "Google Reviews",
            read: "Read all reviews",
            original: "View original review",
            source: "Google review",
            previous: "Previous review",
            next: "Next review",
            pause: "Pause",
            play: "Play",
            rating: "Rating",
            review: "Review"
        },

        ru: {
            title: "Отзывы Google",
            read: "Читать все отзывы",
            original: "Оригинал отзыва",
            source: "Отзыв Google",
            previous: "Предыдущий отзыв",
            next: "Следующий отзыв",
            pause: "Пауза",
            play: "Продолжить",
            rating: "Оценка",
            review: "Отзыв"
        },

        zh: {
            title: "Google 评价",
            read: "阅读全部评价",
            original: "查看原始评价",
            source: "Google 评价",
            previous: "上一条评价",
            next: "下一条评价",
            pause: "暂停",
            play: "播放",
            rating: "评分",
            review: "评价"
        }

    };


    // ======================================
    // DETECT CURRENT WEBSITE LANGUAGE
    // ======================================

    function getLanguage() {

        const current =
            document.documentElement.lang
                .toLowerCase();

        if (current.startsWith("ru")) {
            return "ru";
        }

        if (current.startsWith("zh")) {
            return "zh";
        }

        return "en";
    }


    function getTranslations() {

        return reviewTranslations[getLanguage()];
    }


    // ======================================
    // VALIDATE GOOGLE LINKS
    // ======================================

    function validGoogleUrl(value) {

        if (!value) return null;

        try {

            const url = new URL(value);

            if (url.protocol !== "https:") {
                return null;
            }

            const host = url.hostname.toLowerCase();

            const allowed =

                host === "google.com" ||

                host.endsWith(".google.com") ||

                host === "maps.app.goo.gl" ||

                host === "g.page";

            return allowed ? url.href : null;

        } catch {

            return null;
        }
    }


    // ======================================
    // MOVE EXISTING CONTACT BUTTONS
    // ABOVE THE FOOD MENU
    // ======================================

    function moveContactButtons() {

        const contactSection =
            $("reviewsSection");

        const guestSection =
            $("guestReviews");

        if (contactSection && guestSection) {

            guestSection.before(contactSection);

            const whatsapp = $("whatsappLink");
            const google = $("googleLink");
            const tripadvisor = $("tripadvisorLink");

            if (
                whatsapp &&
                google &&
                tripadvisor &&
                whatsapp.parentElement === google.parentElement &&
                google.parentElement === tripadvisor.parentElement
            ) {

                google.parentElement.append(
                    whatsapp,
                    google,
                    tripadvisor
                );
            }
        }
    }


    // ======================================
    // UPDATE REVIEW INTERFACE LANGUAGE
    // ======================================

    function updateReviewLanguage() {

        const t = getTranslations();

        $("guestReviewsTitle").textContent =
            t.title;

        $("readGoogleReviews").textContent =
            t.read;

        $("originalReviewLink").textContent =
            t.original;

        $("previousReview").setAttribute(
            "aria-label",
            t.previous
        );

        $("nextReview").setAttribute(
            "aria-label",
            t.next
        );

        $("pauseReviews").textContent =
            isPaused ? t.play : t.pause;

        $("pauseReviews").setAttribute(
            "aria-label",
            isPaused ? t.play : t.pause
        );

        if (reviews.length) {
            renderReview();
        }
    }


    // ======================================
    // LOAD REVIEWS FROM SUPABASE
    // ======================================

    async function loadReviews() {

        try {

            // Find the published restaurant.

            const {
                data: restaurant,
                error: restaurantError

            } = await db

                .from("restaurants")

                .select("id, google_profile_url")

                .eq("slug", RESTAURANT)

                .eq("is_published", true)

                .maybeSingle();


            if (restaurantError) {
                throw restaurantError;
            }

            if (!restaurant) return;


            // Connect Read All Reviews link.

            const profileUrl = validGoogleUrl(
                restaurant.google_profile_url
            );

            const readLink =
                $("readGoogleReviews");

            if (profileUrl) {

                readLink.href = profileUrl;

                readLink.hidden = false;

                $("guestReviews").hidden = false;

            } else {

                readLink.hidden = true;
            }


            // Load only approved and visible reviews.

            const {
                data,
                error

            } = await db

                .from("guest_reviews")

                .select(
                    "id, author_name, review_text, " +
                    "rating, review_url"
                )

                .eq("restaurant_id", restaurant.id)

                .eq("is_visible", true)

                .eq("consent_confirmed", true)

                .order("sort_order", {
                    ascending: true
                })

                .order("created_at", {
                    ascending: false
                })

                .limit(12);


            if (error) throw error;


            reviews = (data || []).filter(review =>

                review.review_text?.trim() &&

                review.author_name?.trim() &&

                Number.isInteger(review.rating) &&

                review.rating >= 1 &&

                review.rating <= 5

            );


            if (!reviews.length) {

                $("reviewCard").hidden = true;

                return;
            }


            // Display the carousel.

            $("guestReviews").hidden = false;

            $("reviewCard").hidden = false;

            $("reviewControls").hidden =
                reviews.length < 2;

            currentIndex = 0;

            createReviewDots();

            renderReview();

            startCarousel();


        } catch (error) {

            // Review failures must not stop the food menu.

            console.error(
                "TAPEX review loading error:",
                error.message
            );
        }
    }


    // ======================================
    // RENDER CURRENT REVIEW
    // ======================================

    function renderReview() {

        if (!reviews.length) return;

        const review = reviews[currentIndex];

        const t = getTranslations();


        // Actual star rating from the database.

        const stars =

            "★".repeat(review.rating) +

            "☆".repeat(5 - review.rating);

        $("reviewStars").textContent = stars;

        $("reviewStars").setAttribute(

            "aria-label",

            t.rating + ": " + review.rating + "/5"
        );


        // Preserve original customer review text.

        $("reviewText").textContent =
            "“" + review.review_text + "”";


        // Reviewer name and review source.

        $("reviewAuthor").textContent =

            review.author_name +

            " · " +

            t.source;


        // Link to the original Google review.

        const link =
            $("originalReviewLink");

        const url =
            validGoogleUrl(review.review_url);

        link.textContent = t.original;

        if (url) {

            link.href = url;

            link.hidden = false;

        } else {

            link.removeAttribute("href");

            link.hidden = true;
        }


        // Update active carousel dot.

        $("reviewDots")
            .querySelectorAll("button")
            .forEach((dot, index) => {

                const active =
                    index === currentIndex;

                dot.classList.toggle(
                    "active",
                    active
                );

                dot.setAttribute(
                    "aria-current",
                    active ? "true" : "false"
                );

                dot.setAttribute(
                    "aria-label",
                    t.review + " " + (index + 1)
                );
            });
    }


    // ======================================
    // CREATE CAROUSEL DOTS
    // ======================================

    function createReviewDots() {

        const container =
            $("reviewDots");

        container.replaceChildren();

        reviews.forEach((review, index) => {

            const button =
                document.createElement("button");

            button.type = "button";

            button.className = "review-dot";

            button.addEventListener("click", () => {

                currentIndex = index;

                renderReview();

                startCarousel();
            });

            container.appendChild(button);
        });
    }


    // ======================================
    // NEXT REVIEW
    // ======================================

    function nextReview() {

        if (!reviews.length) return;

        currentIndex =

            (currentIndex + 1) % reviews.length;

        renderReview();
    }


    // ======================================
    // PREVIOUS REVIEW
    // ======================================

    function previousReview() {

        if (!reviews.length) return;

        currentIndex =

            (currentIndex - 1 + reviews.length)

            % reviews.length;

        renderReview();
    }


    // ======================================
    // AUTOMATIC REVIEW CAROUSEL
    // ======================================

    function stopCarousel() {

        if (timer !== null) {

            clearInterval(timer);

            timer = null;
        }
    }


    function startCarousel() {

        stopCarousel();

        if (

            reviews.length < 2 ||

            isPaused ||

            isHovered ||

            hasFocus ||

            document.hidden

        ) {

            return;
        }


        timer = setInterval(

            nextReview,

            REVIEW_INTERVAL

        );
    }


    // ======================================
    // INITIALIZE REVIEW SYSTEM
    // ======================================

    function initializeReviews() {

        if (!$("guestReviews")) return;


        // Move contact buttons above the menu.

        moveContactButtons();


        // Previous review button.

        $("previousReview").addEventListener(
            "click",
            () => {

                previousReview();

                startCarousel();
            }
        );


        // Next review button.

        $("nextReview").addEventListener(
            "click",
            () => {

                nextReview();

                startCarousel();
            }
        );


        // Pause and play button.

        $("pauseReviews").addEventListener(
            "click",
            () => {

                isPaused = !isPaused;

                updateReviewLanguage();

                startCarousel();
            }
        );


        // Pause autoplay while reading.

        $("reviewCard").addEventListener(
            "mouseenter",
            () => {

                isHovered = true;

                stopCarousel();
            }
        );

        $("reviewCard").addEventListener(
            "mouseleave",
            () => {

                isHovered = false;

                startCarousel();
            }
        );


        // Pause for keyboard users.

        $("reviewCard").addEventListener(
            "focusin",
            () => {

                hasFocus = true;

                stopCarousel();
            }
        );

        $("reviewCard").addEventListener(
            "focusout",
            event => {

                hasFocus = $("reviewCard").contains(
                    event.relatedTarget
                );

                startCarousel();
            }
        );


        // Stop autoplay when the browser tab is hidden.

        document.addEventListener(

            "visibilitychange",

            startCarousel

        );


        // Detect customer language changes.

        const languageObserver =
            new MutationObserver(() => {

                updateReviewLanguage();

            });

        languageObserver.observe(
            document.documentElement,
            {
                attributes: true,
                attributeFilter: ["lang"]
            }
        );


        // Load review interface and database data.

        updateReviewLanguage();

        loadReviews();
    }


    // Start review system.

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            initializeReviews

        );

    } else {

        initializeReviews();
    }

})();

// ==========================================
// END OF TAPEX GOOGLE REVIEW SYSTEM
// ==========================================
