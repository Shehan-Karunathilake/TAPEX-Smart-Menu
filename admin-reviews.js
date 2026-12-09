// TAPEX — Guest review administration (Step 08.10)
// Load after management.js and settings.js, before admin.js.
(() => {
    "use strict";
    const fields = "id,author_name,review_text,rating,review_url,consent_confirmed,is_visible,sort_order,created_at";
    const msg = (text, ok=false) => statusMessage("reviewAdminMessage",text,ok);
    let reviews = [], loadedFor = null, editing = null;
    const eligible = r => r.is_visible === true && r.consent_confirmed === true;
    const belongs = (host, domain) => host === domain || host.endsWith("." + domain);
    function googleUrl(value) {
        const url = validImageUrl(value);
        if (!url) return null;
        const host = new URL(url).hostname.toLowerCase();
        return ["google.com","google.lk","g.page","maps.app.goo.gl"].some(d=>belongs(host,d)) ? url : null;
    }
    function renderReviews() {
        const list = mg("adminReviewList"); list.replaceChildren();
        const visible = reviews.filter(eligible).length;
        mg("totalReviews").textContent = loadedFor ? reviews.length : "—";
        mg("visibleReviews").textContent = loadedFor ? visible : "—";
        mg("hiddenReviews").textContent = loadedFor ? reviews.length-visible : "—";
        if (!loadedFor) {
            mg("reviewResultCount").textContent = "Reviews not loaded. Use Refresh Reviews to retry.";
            return;
        }
        const q = normalizeAdmin(mg("reviewSearch").value), filter = mg("reviewFilter").value;
        const rows = reviews.filter(r => {
            if (filter === "visible" && !eligible(r)) return false;
            if (filter === "hidden" && eligible(r)) return false;
            if (filter === "pending" && r.consent_confirmed === true) return false;
            return !q || [r.author_name,r.review_text].some(v=>normalizeAdmin(v).includes(q));
        });
        mg("reviewResultCount").textContent = `${rows.length} matching review(s) (${reviews.length} total)`;
        for (const r of rows) {
            const card = node("article","admin-review-card");
            const header = node("div","admin-review-header");
            const rating = Math.max(1,Math.min(5,Number(r.rating)||1));
            const stars = node("span","admin-review-stars","★".repeat(rating)+"☆".repeat(5-rating));
            stars.setAttribute("aria-label",`${rating} out of 5 stars`); stars.setAttribute("role","img");
            header.append(node("h3","",r.author_name),stars);
            card.append(header,node("p","admin-review-meta",`Display order: ${r.sort_order} · ${r.consent_confirmed ? "Permission confirmed" : "Permission not confirmed"}`));
            card.append(node("p","admin-review-text",r.review_text));
            card.append(node("p","admin-review-state"+(eligible(r)?" eligible":""),eligible(r)?"Eligible to display":r.is_visible?"Not eligible — missing consent":"Hidden"));
            const url = googleUrl(r.review_url);
            if (url) {
                const link = node("a","admin-review-link","Open original Google review");
                link.href=url; link.target="_blank"; link.rel="noopener noreferrer"; card.append(link);
            }
            const actions=node("div","admin-review-actions");
            actions.append(createActionButton("Edit","secondary-btn",()=>openEditor(r)),createActionButton(r.is_visible?"Hide":"Show","secondary-btn",()=>toggleVisibility(r)),createActionButton("Delete","delete-btn",()=>deleteReview(r)));
            card.append(actions); list.append(card);
        }
        if (!rows.length) list.append(node("p","helper-text","No matching reviews."));
    }
    async function fetchReviews(ctx) {
        ensureCurrentManagement(ctx);
        const result=[], size=100;
        for(let offset=0;;offset+=size) {
            const {data,error}=await db.from("guest_reviews").select(fields).eq("restaurant_id",ctx.restaurantId)
                .order("sort_order").order("created_at",{ascending:false}).order("id").range(offset,offset+size-1);
            ensureCurrentManagement(ctx); if(error) throw error;
            const page=data||[]; result.push(...page);
            if(page.length<size) break;
        }
        reviews=result; loadedFor=ctx.restaurantId; renderReviews();
    }
    // Called on initial menu load; a review failure must not prevent food/category management.
    async function loadReviewManagement(ctx) {
        if(loadedFor===ctx.restaurantId) return;
        try { await fetchReviews(ctx); msg(""); }
        catch(error) { if(isCurrentManagement(ctx)) { loadedFor=null; reviews=[]; renderReviews(); msg("Unable to load reviews: "+(error?.message||"Please retry.")); } }
    }
    function setReviewManagementBusy(busy) {
        for(const id of ["reviewFields","reloadReviewsButton","reviewSearch","reviewFilter"]) mg(id).disabled=busy;
        mg("addReviewButton").disabled=busy||!loadedFor;
        mg("adminReviewList").querySelectorAll("button").forEach(b=>b.disabled=busy);
    }
    function syncConsent() {
        const consent=mg("reviewConsentInput").checked, visible=mg("reviewVisibleInput");
        if(!consent) visible.checked=false;
        visible.disabled=!consent;
        mg("reviewVisibilityHelp").textContent=consent?"New reviews remain hidden until you choose to show them.":"Confirm permission before enabling visibility.";
    }
    function closeEditor() {
        editing=null; mg("reviewForm").reset(); mg("reviewId").value=""; mg("reviewFormSection").hidden=true;
        mg("saveReviewButton").textContent="Save Review"; syncConsent();
    }
    function openEditor(r=null) {
        if(!loadedFor||!mayOpenEditor("reviewAdminMessage")) return;
        closeEditor(); editing=r;
        mg("reviewFormTitle").textContent=r?"Edit Review":"Add Review";
        mg("reviewId").value=r?.id||"";
        mg("reviewAuthorInput").value=r?.author_name||"";
        mg("reviewTextInput").value=r?.review_text||"";
        mg("reviewRatingInput").value=r?String(r.rating):"";
        mg("reviewUrlInput").value=r?.review_url||"";
        mg("reviewOrderInput").value=r?.sort_order??Math.min(2147483647,Math.max(0,...reviews.map(v=>Number(v.sort_order)||0))+1);
        mg("reviewConsentInput").checked=r?.consent_confirmed===true;
        mg("reviewVisibleInput").checked=!!r&&eligible(r);
        syncConsent(); msg(""); mg("reviewFormSection").hidden=false;
        mg("reviewFormSection").scrollIntoView({block:"start"}); mg("reviewAuthorInput").focus({preventScroll:true});
    }
    // Changing the copied author, text, rating or source requires confirming permission again.
    function contentChanged() {
        if(mg("reviewConsentInput").checked) {
            mg("reviewConsentInput").checked=false; syncConsent();
        }
    }
    async function refresh(ctx,text) {
        try { await fetchReviews(ctx); ensureCurrentManagement(ctx); msg(text,true); }
        catch(error) { if(isCurrentManagement(ctx)) { loadedFor=null; reviews=[]; renderReviews(); msg("Change saved, but review refresh failed. Use Refresh Reviews."); } }
    }
    function saveReview(event) {
        event.preventDefault();
        if(mg("reviewFormSection").hidden||!loadedFor) return;
        runManagementAction(async ctx=>{
            const id=mg("reviewId").value;
            if(id&&(!editing||editing.id!==id||!reviews.some(r=>r.id===id))) throw new Error("Review no longer available. Refresh reviews.");
            const author_name=mg("reviewAuthorInput").value.trim(), review_text=mg("reviewTextInput").value.trim();
            const rating=Number(mg("reviewRatingInput").value), rawOrder=mg("reviewOrderInput").value, sort_order=Number(rawOrder);
            if(!author_name||author_name.length>200||!review_text||review_text.length>10000) throw new Error("Enter a valid reviewer name and original review text.");
            if(!Number.isInteger(rating)||rating<1||rating>5) throw new Error("Select the original rating between 1 and 5.");
            if(!rawOrder||!Number.isInteger(sort_order)||sort_order< -2147483648||sort_order>2147483647) throw new Error("Enter a valid display order.");
            const rawUrl=mg("reviewUrlInput").value.trim(), review_url=rawUrl?googleUrl(rawUrl):null;
            if(rawUrl&&(!review_url||rawUrl.length>2048)) throw new Error("Enter a valid HTTPS Google review link, or leave it blank.");
            const consent_confirmed=mg("reviewConsentInput").checked;
            const is_visible=consent_confirmed&&mg("reviewVisibleInput").checked;
            if(is_visible&&!eligible(editing||{})&&!window.confirm("Show this genuine review on the TAPEX website? Confirm you have permission to republish it.")) return;
            const payload={author_name,review_text,rating,review_url,sort_order,consent_confirmed,is_visible};
            mg("saveReviewButton").textContent="Saving...";
            try {
                const result=id?await db.from("guest_reviews").update(payload).eq("id",id).eq("restaurant_id",ctx.restaurantId).select("id").single():await db.from("guest_reviews").insert({...payload,restaurant_id:ctx.restaurantId}).select("id").single();
                ensureCurrentManagement(ctx); if(result.error) throw result.error;
                closeEditor(); await refresh(ctx,"Review saved.");
            } finally { if(isCurrentManagement(ctx)) mg("saveReviewButton").textContent="Save Review"; }
        },"reviewAdminMessage");
    }
    function toggleVisibility(r) {
        if(!loadedFor||!mayOpenEditor("reviewAdminMessage")) return;
        const show=!r.is_visible;
        if(show&&!r.consent_confirmed) { msg("Permission is not confirmed. Edit the review and confirm permission before showing it."); return; }
        if(show&&!window.confirm("Show this review on the TAPEX website?")) return;
        runManagementAction(async ctx=>{
            let query=db.from("guest_reviews").update({is_visible:show}).eq("id",r.id).eq("restaurant_id",ctx.restaurantId);
            if(show) query=query.eq("consent_confirmed",true);
            const {error}=await query.select("id").single();
            ensureCurrentManagement(ctx); if(error) throw error;
            await refresh(ctx,show?"Review set to visible.":"Review hidden.");
        },"reviewAdminMessage");
    }
    function deleteReview(r) {
        if(!loadedFor||!mayOpenEditor("reviewAdminMessage")||!window.confirm(`Remove the saved copy of ${r.author_name}'s review from TAPEX? This does not delete the original Google review.`)) return;
        runManagementAction(async ctx=>{
            const {error}=await db.from("guest_reviews").delete().eq("id",r.id).eq("restaurant_id",ctx.restaurantId).select("id").single();
            ensureCurrentManagement(ctx); if(error) throw error;
            await refresh(ctx,"Saved review deleted.");
        },"reviewAdminMessage");
    }
    function resetReviewManagement() {
        reviews=[]; loadedFor=null; closeEditor(); mg("reviewSearch").value=""; mg("reviewFilter").value="all";
        renderReviews(); msg(""); setReviewManagementBusy(false);
    }
    mg("addReviewButton").addEventListener("click",()=>openEditor());
    mg("reloadReviewsButton").addEventListener("click",()=>{
        if(!mayOpenEditor("reviewAdminMessage")) return;
        runManagementAction(async ctx=>{ await fetchReviews(ctx); msg("Reviews refreshed.",true); },"reviewAdminMessage");
    });
    mg("cancelReviewButton").addEventListener("click",()=>{if(!managementBusy){closeEditor();msg("");}});
    mg("reviewConsentInput").addEventListener("change",syncConsent);
    for(const id of ["reviewAuthorInput","reviewTextInput","reviewRatingInput","reviewUrlInput"]) mg(id).addEventListener("input",contentChanged);
    mg("reviewSearch").addEventListener("input",renderReviews);
    mg("reviewFilter").addEventListener("change",renderReviews);
    mg("reviewForm").addEventListener("submit",saveReview);
    window.loadReviewManagement=loadReviewManagement;
    window.setReviewManagementBusy=setReviewManagementBusy;
    window.resetReviewManagement=resetReviewManagement;
    syncConsent();
    console.info("TAPEX Guest Review Management initialized.");
})();
