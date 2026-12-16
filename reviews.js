
// ==========================================
// TAPEX SMART MENU PRO
// Professional Google Review Carousel
// Version 2.0
// ==========================================

(() => {

    const REVIEW_INTERVAL = 6000;

    const RESTAURANT = "abeys-beach";

    const $ = id => document.getElementById(id);

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    let reviews = [];

    let currentIndex = 0;

    let timer = null;

    let isPaused = reducedMotion.matches;

    let isHovered = false;

    let keyboardFocus = false;

    let readMoreButton = null;

    let reviewDialog = null;

    let resizeObserver = null;


    // ======================================
    // MULTILINGUAL INTERFACE
    // ======================================

    const translations = {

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
            review: "Review",
            more: "Read More",
            full: "Full Guest Review",
            close: "Close Review"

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
            review: "Отзыв",
            more: "Читать далее",
            full: "Полный отзыв гостя",
            close: "Закрыть отзыв"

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
            review: "评价",
            more: "阅读更多",
            full: "完整顾客评价",
            close: "关闭评价"

        }

    };


    // ======================================
    // DETECT CUSTOMER LANGUAGE
    // ======================================

    function getLanguage() {

        const language =
            document.documentElement.lang
                .toLowerCase();

        if (language.startsWith("ru")) {

            return "ru";
        }

        if (language.startsWith("zh")) {

            return "zh";
        }

        return "en";
    }


    function getTranslations() {

        return translations[getLanguage()];
    }


    // ======================================
    // VALIDATE GOOGLE REVIEW LINKS
    // ======================================

    function validGoogleUrl(value) {

        if (!value) return null;

        try {

            const url = new URL(value);

            if (
                url.protocol !== "https:" ||
                url.username ||
                url.password
            ) {

                return null;
            }

            const host =
                url.hostname.toLowerCase();

            const allowed =

                host === "google.com" ||

                host.endsWith(".google.com") ||

                host === "google.lk" ||

                host.endsWith(".google.lk") ||

                host === "maps.app.goo.gl" ||

                host === "g.page";

            return allowed ? url.href : null;

        } catch {

            return null;
        }
    }


    // ======================================
    // CONFIGURE REVIEW LINKS
    // ======================================

    function setReviewLink(element, value) {

        const url = validGoogleUrl(value);

        if (url) {

            element.href = url;

            element.hidden = false;

        } else {

            element.removeAttribute("href");

            element.hidden = true;
        }
    }


    // ======================================
    // MOVE CUSTOMER ENGAGEMENT BUTTONS
    // ======================================

    function moveContactButtons() {

        const contactSection =
            $("reviewsSection");

        const guestSection =
            $("guestReviews");

        if (!contactSection || !guestSection) {

            return;
        }

        guestSection.before(contactSection);

        const whatsapp = $("whatsappLink");

        const google = $("googleLink");

        const tripadvisor = $("tripadvisorLink");

        if (

            whatsapp &&

            google &&

            tripadvisor &&

            whatsapp.parentElement ===
                google.parentElement &&

            google.parentElement ===
                tripadvisor.parentElement

        ) {

            google.parentElement.append(

                whatsapp,

                google,

                tripadvisor

            );
        }
    }


    // ======================================
    // CREATE READ MORE BUTTON
    // ======================================

    function createReadMoreButton() {

        const actionRow =
            document.createElement("div");

        actionRow.className =
            "review-action-row";

        readMoreButton =
            document.createElement("button");

        readMoreButton.type = "button";

        readMoreButton.id =
            "readMoreReview";

        readMoreButton.hidden = true;

        readMoreButton.setAttribute(
            "aria-haspopup",
            "dialog"
        );

        readMoreButton.setAttribute(
            "aria-controls",
            "fullReviewDialog"
        );

        readMoreButton.addEventListener(

            "click",

            openFullReview

        );

        const originalLink =
            $("originalReviewLink");

        originalLink.before(actionRow);

        actionRow.append(

            readMoreButton,

            originalLink

        );
    }


    // ======================================
    // CREATE FULL REVIEW POPUP
    // ======================================

    function createReviewDialog() {

        reviewDialog =
            document.createElement("dialog");

        reviewDialog.id =
            "fullReviewDialog";

        reviewDialog.className =
            "review-dialog";

        reviewDialog.setAttribute(

            "aria-labelledby",

            "fullReviewTitle"

        );


        // Static popup structure.
        // Customer review data is added using textContent.

        reviewDialog.innerHTML = `

            <div class="review-dialog-header">

                <h2 id="fullReviewTitle">
                    Full Guest Review
                </h2>

                <button type="button"
                        id="closeReviewTop"
                        class="review-dialog-close"
                        aria-label="Close Review">

                    &times;

                </button>

            </div>

            <div id="fullReviewStars"
                 class="review-dialog-stars"
                 role="img">
            </div>

            <p id="fullReviewText"
               class="review-dialog-text">
            </p>

            <p id="fullReviewAuthor"
               class="review-dialog-author">
            </p>

            <a id="fullReviewOriginal"
               class="review-dialog-link"
               target="_blank"
               rel="noopener noreferrer"
               hidden>

                View original review

            </a>

            <button type="button"
                    id="closeReviewBottom"
                    class="review-dialog-bottom">

                Close Review

            </button>

        `;


        document.body.appendChild(
            reviewDialog
        );


        $("closeReviewTop").addEventListener(

            "click",

            () => reviewDialog.close()

        );


        $("closeReviewBottom").addEventListener(

            "click",

            () => reviewDialog.close()

        );


        // Resume the carousel when the popup closes.
        // Native dialog also supports the Escape key.

        reviewDialog.addEventListener(

            "close",

            () => {

                startCarousel();

            }
        );
    }


    // ======================================
    // OPEN FULL REVIEW
    // ======================================

    function openFullReview() {

        if (

            !reviews.length ||

            !reviewDialog ||

            reviewDialog.open

        ) {

            return;
        }

        const review =
            reviews[currentIndex];

        const t = getTranslations();

        stopCarousel();


        $("fullReviewTitle").textContent =
            t.full;


        $("fullReviewStars").textContent =

            "★".repeat(review.rating) +

            "☆".repeat(5 - review.rating);


        $("fullReviewStars").setAttribute(

            "aria-label",

            t.rating + ": " + review.rating + "/5"

        );


        $("fullReviewText").textContent =
            review.review_text;


        $("fullReviewAuthor").textContent =

            review.author_name +

            " · " +

            t.source;


        $("fullReviewOriginal").textContent =
            t.original;


        setReviewLink(

            $("fullReviewOriginal"),

            review.review_url

        );


        $("closeReviewTop").setAttribute(

            "aria-label",

            t.close

        );


        $("closeReviewBottom").textContent =
            t.close;


        reviewDialog.showModal();

        reviewDialog.scrollTop = 0;

        $("closeReviewTop").focus();
    }


    // ======================================
    // CHECK WHETHER READ MORE IS REQUIRED
    // ======================================

    function updateReadMore() {

        if (!reviews.length || !readMoreButton) {

            return;
        }

        const text = $("reviewText");

        const author = $("reviewAuthor");

        const textOverflow =

            text.scrollHeight >

            text.clientHeight + 1;


        const authorOverflow =

            author.scrollHeight >

            author.clientHeight + 1;


        readMoreButton.hidden =

            !textOverflow && !authorOverflow;


        text.classList.toggle(

            "is-truncated",

            textOverflow

        );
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

        readMoreButton.textContent =
            t.more;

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

            renderReview(false);
        }
    }


    // ======================================
    // SMOOTH FADE ANIMATION
    // ======================================

    function animateReview() {

        if (reducedMotion.matches) {

            return;
        }

        const elements = [

            $("reviewStars"),

            $("reviewText"),

            $("reviewAuthor")

        ];

        elements.forEach(element => {

            if (!element.animate) return;


            // Cancel previous animations.

            element.getAnimations()
                .forEach(animation => {

                    animation.cancel();

                });


            // Smooth entrance animation.

            element.animate(

                [

                    {
                        opacity: 0.15,
                        transform: "translateY(5px)"
                    },

                    {
                        opacity: 1,
                        transform: "translateY(0)"
                    }

                ],

                {

                    duration: 450,

                    easing: "ease-out"

                }

            );
        });
    }


    // ======================================
    // LOAD REVIEWS FROM SUPABASE
    // ======================================

    async function loadReviews() {

        try {


            // Load the published restaurant.

            const shared = window.tapexPublicRestaurantRequest;
            let response;
            if (shared?.slug === RESTAURANT) {
                try { response = await shared.promise; } catch { /* Use independent lookup below. */ }
            }
            if (!response || response.error || (response.data && !("google_profile_url" in response.data))) {
                response = await db.from("restaurants")
                    .select("id, google_profile_url")
                    .eq("slug", RESTAURANT)
                    .eq("is_published", true)
                    .maybeSingle();
            }
            const { data: restaurant, error: restaurantError } = response;


            if (restaurantError) {

                throw restaurantError;
            }


            if (!restaurant) return;


            // Connect the Google profile link.

            setReviewLink(

                $("readGoogleReviews"),

                restaurant.google_profile_url

            );


            if (!$("readGoogleReviews").hidden) {

                $("guestReviews").hidden = false;
            }


            // Load approved customer reviews.

            const {

                data,

                error

            } = await db

                .from("guest_reviews")

                .select(

                    "id, author_name, review_text, " +

                    "rating, review_url"

                )

                .eq(

                    "restaurant_id",

                    restaurant.id

                )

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


            // Validate database results.

            reviews = (data || []).filter(

                review =>

                    review.review_text?.trim() &&

                    review.author_name?.trim() &&

                    Number.isInteger(review.rating) &&

                    review.rating >= 1 &&

                    review.rating <= 5

            );


            // No reviews available.

            if (!reviews.length) {

                $("reviewCard").hidden = true;

                stopCarousel();

                return;
            }


            // Display the review carousel.

            $("guestReviews").hidden = false;

            $("reviewCard").hidden = false;

            $("reviewControls").hidden =
                reviews.length < 2;


            currentIndex = 0;


            createReviewDots();

            renderReview(false);


            // Check if the mouse is already
            // hovering over the carousel.

            isHovered =

                window.matchMedia(
                    "(hover: hover)"
                ).matches &&

                $("reviewCard").matches(":hover");


            startCarousel();


            console.info(

                "TAPEX Google Reviews loaded:",

                reviews.length

            );


        } catch (error) {

            stopCarousel();

            console.error(

                "TAPEX review loading error:",

                error.message || error

            );
        }
    }


    // ======================================
    // RENDER CURRENT REVIEW
    // ======================================

    function renderReview(animated = true) {

        if (!reviews.length) return;

        const review =
            reviews[currentIndex];

        const t =
            getTranslations();


        // Actual star rating.

        $("reviewStars").textContent =

            "★".repeat(review.rating) +

            "☆".repeat(5 - review.rating);


        $("reviewStars").setAttribute(

            "role",

            "img"

        );


        $("reviewStars").setAttribute(

            "aria-label",

            t.rating + ": " + review.rating + "/5"

        );


        // Original customer review.

        $("reviewText").textContent =

            "“" + review.review_text + "”";


        // Reviewer name.

        $("reviewAuthor").textContent =

            review.author_name +

            " · " +

            t.source;


        $("reviewAuthor").title =
            review.author_name;


        // Original Google review link.

        setReviewLink(

            $("originalReviewLink"),

            review.review_url

        );


        // Check long review text.

        updateReadMore();


        // Update navigation dots.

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


        // Apply smooth transition.

        if (animated) {

            animateReview();
        }
    }


    // ======================================
    // CREATE CAROUSEL NAVIGATION DOTS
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

            button.addEventListener(

                "click",

                () => {

                    currentIndex = index;

                    renderReview(true);

                    startCarousel();

                }

            );

            container.appendChild(button);
        });
    }


    // ======================================
    // NEXT REVIEW
    // ======================================

    function nextReview() {

        if (!reviews.length) return;

        currentIndex =

            (currentIndex + 1) %

            reviews.length;

        renderReview(true);
    }


    // ======================================
    // PREVIOUS REVIEW
    // ======================================

    function previousReview() {

        if (!reviews.length) return;

        currentIndex =

            (currentIndex - 1 + reviews.length) %

            reviews.length;

        renderReview(true);
    }


    // ======================================
    // STOP AUTOMATIC ROTATION
    // ======================================

    function stopCarousel() {

        if (timer !== null) {

            clearInterval(timer);

            timer = null;
        }
    }


    // ======================================
    // START AUTOMATIC ROTATION
    // ======================================

    function startCarousel() {

        stopCarousel();


        if (

            reviews.length < 2 ||

            isPaused ||

            isHovered ||

            keyboardFocus ||

            document.hidden ||

            reviewDialog?.open

        ) {

            return;
        }


        timer = setInterval(

            nextReview,

            REVIEW_INTERVAL

        );
    }


    // ======================================
    // INITIALIZE PROFESSIONAL CAROUSEL
    // ======================================

    function initializeReviews() {


        // Check required HTML elements.

        const requiredElements = [

            "guestReviews",

            "guestReviewsTitle",

            "readGoogleReviews",

            "reviewCard",

            "reviewStars",

            "reviewText",

            "reviewAuthor",

            "originalReviewLink",

            "reviewControls",

            "previousReview",

            "nextReview",

            "reviewDots",

            "pauseReviews"

        ];


        const missingElements =

            requiredElements.filter(

                id => !$(id)

            );


        if (missingElements.length) {

            console.error(

                "Missing review HTML elements:",

                missingElements

            );

            return;
        }


        // Create enhanced review interface.

        moveContactButtons();

        createReadMoreButton();

        createReviewDialog();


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


        // Manual Pause / Play button.

        $("pauseReviews").addEventListener(

            "click",

            () => {

                isPaused = !isPaused;

                updateReviewLanguage();

                startCarousel();

            }
        );


        // Pause when mouse enters the review card.
        // Touch interactions do not activate hover pause.

        $("reviewCard").addEventListener(

            "pointerenter",

            event => {

                if (event.pointerType === "mouse") {

                    isHovered = true;

                    stopCarousel();
                }
            }
        );


        // Resume when mouse leaves the review card.

        $("reviewCard").addEventListener(

            "pointerleave",

            event => {

                if (event.pointerType === "mouse") {

                    isHovered = false;

                    startCarousel();
                }
            }
        );


        // Mouse clicks must not cause
        // permanent keyboard focus pause.

        $("reviewCard").addEventListener(

            "pointerdown",

            () => {

                keyboardFocus = false;

                startCarousel();

            }
        );


        // Pause for keyboard navigation.

        $("reviewCard").addEventListener(

            "focusin",

            event => {

                keyboardFocus =

                    event.target.matches(

                        ":focus-visible"

                    );

                startCarousel();

            }
        );


        // Resume when keyboard focus leaves.

        $("reviewCard").addEventListener(

            "focusout",

            event => {

                const next =
                    event.relatedTarget;

                keyboardFocus =

                    next instanceof Element &&

                    $("reviewCard").contains(next) &&

                    next.matches(":focus-visible");


                startCarousel();

            }
        );


        // Pause while browser tab is inactive.

        document.addEventListener(

            "visibilitychange",

            startCarousel

        );


        // Respect reduced-motion preference changes.

        reducedMotion.addEventListener(

            "change",

            event => {

                if (event.matches) {

                    isPaused = true;
                }

                updateReviewLanguage();

                startCarousel();

            }
        );


        // Recheck Read More on screen resize.

        if (typeof ResizeObserver !== "undefined") {

            resizeObserver = new ResizeObserver(

                updateReadMore

            );

            resizeObserver.observe(
                $("reviewText")
            );

            resizeObserver.observe(
                $("reviewAuthor")
            );

        } else {

            window.addEventListener(

                "resize",

                updateReadMore

            );
        }


        // Recheck text after fonts load.

        if (document.fonts) {

            document.fonts.ready.then(

                updateReadMore

            );
        }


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


        // Start review system.

        updateReviewLanguage();

        loadReviews();

    }


    // ======================================
    // START TAPEX REVIEW SYSTEM
    // ======================================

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
// END OF TAPEX GOOGLE REVIEW SYSTEM V2.0
// ==========================================
