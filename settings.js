// TAPEX — Restaurant settings. Uses existing auth, RLS and shared busy state.
// Load after management.js and categories.js, before admin.js.
(() => {
    "use strict";
    const fields = "id,name,location,logo_url,cover_url,google_review_url,google_profile_url,tripadvisor_url,whatsapp_url,is_published,opening_hours,contact_phone,directions_url";
    const msg = (text, ok=false) => statusMessage("settingsMessage",text,ok);
    let current = null;
    const form = mg("settingsForm");
    const mobile = window.matchMedia("(max-width:850px)");
    const feedback = mg("settingsMessage");
    const feedbackHome = feedback.parentNode;
    const feedbackNext = feedback.nextSibling;
    const groups = [...form.querySelectorAll(".settings-group")];
    let editorOpener = null;
    function resetGroups() {
        groups.forEach(group => { group.open = !mobile.matches || ["info","publication"].includes(group.dataset.settingsGroup); });
    }
    // Reveal collapsed controls before the browser tries to focus an invalid field.
    form.addEventListener("invalid", event => {
        const group = event.target.closest(".settings-group");
        if (group) group.open = true;
    }, true);
    const media = [
        {key:"logo_url",prefix:"settingsLogo",folder:"logo",objectUrl:null},
        {key:"cover_url",prefix:"settingsCover",folder:"cover",objectUrl:null}
    ];
    const el = (m,suffix) => mg(m.prefix+suffix);
    const linkFields = [
        ["settingsGoogleReview","google_review_url","Google review URL","google"],
        ["settingsGoogleProfile","google_profile_url","Google profile URL","google"],
        ["settingsTripadvisor","tripadvisor_url","Tripadvisor URL","tripadvisor"],
        ["settingsWhatsapp","whatsapp_url","WhatsApp URL","whatsapp"]
    ];
    const googleHosts = ["google.com","google.lk","g.page","maps.app.goo.gl","goo.gl"];
    const tripadvisorHosts = ["tripadvisor.com","tripadvisor.co.uk","tripadvisor.lk","tripadvisor.com.au","tripadvisor.ru","tripadvisor.cn","tripadvisor.de","tripadvisor.fr","tripadvisor.in"];
    const belongs = (host,domain) => host===domain || host.endsWith("."+domain);
    function validatedLink(raw,label,kind) {
        const value=raw.trim();
        if (!value) return null;
        if (value.length>2048) throw new Error(label+" is too long.");
        const valid=validImageUrl(value);
        if (!valid) throw new Error(label+" must be a valid HTTPS URL without credentials.");
        const host=new URL(valid).hostname.toLowerCase();
        const domains=kind==="google"?googleHosts:kind==="tripadvisor"?tripadvisorHosts:["wa.me","whatsapp.com"];
        if (!domains.some(domain=>belongs(host,domain))) throw new Error(label+" must use an official supported service domain.");
        return valid;
    }
    function validatedDirections(raw) {
        const url = validImageUrl(raw.trim());
        if (!raw.trim()) return null;
        if (!url || raw.length>2048) throw new Error("Directions must use a valid HTTPS Google Maps URL.");
        const u = new URL(url);
        if (!(u.hostname === "maps.app.goo.gl" || u.hostname === "maps.google.com" ||
            (["google.com","www.google.com","google.lk","www.google.lk"].includes(u.hostname) && /^\/maps(?:\/|$)/.test(u.pathname)))) {
            throw new Error("Use a Google Maps share or directions link.");
        }
        return url;
    }
    function revoke(m) {
        if (m.objectUrl) URL.revokeObjectURL(m.objectUrl);
        m.objectUrl=null;
    }
    function preview(m) {
        revoke(m);
        const img=el(m,"Preview"), file=el(m,"File").files[0], remove=el(m,"Remove").checked;
        let src=null;
        if (file && !remove) {
            validatePhoto(file);
            m.objectUrl=URL.createObjectURL(file); src=m.objectUrl;
        } else if (!remove) src=validImageUrl(current?.[m.key]);
        if (src) img.src=src; else img.removeAttribute("src");
        img.hidden=!src;
        el(m,"Discard").hidden=!file;
        el(m,"Status").textContent=remove?"Current image will be removed on save.":file?"New image selected. Save to upload.":src?"Current saved image.":"No saved image.";
    }
    function publicationText(record) {
        mg("settingsPublicationSummary").textContent=record?`Public menu: ${record.is_published?"Published":"Unpublished"}`:"Open settings to check publication status.";
    }
    function closeEditor() {
        const wasOpen = !form.hidden;
        media.forEach(m=>{revoke(m);el(m,"Preview").removeAttribute("src");el(m,"Preview").hidden=true;el(m,"Discard").hidden=true;el(m,"Status").textContent="";});
        mg("settingsForm").reset(); mg("settingsForm").hidden=true;
        mg("saveSettingsButton").textContent="Save Settings";
        current=null;
        feedbackHome.insertBefore(feedback,feedbackNext);
        resetGroups();
        const opener = editorOpener; editorOpener = null;
        if (wasOpen && opener?.isConnected && !mg("dashboardSection").hidden && !mg("settingsPanel").hidden) opener.focus({preventScroll:true});
    }
    function resetRestaurantSettings() {
        closeEditor(); msg(""); publicationText(null);
    }
    window.resetRestaurantSettings=resetRestaurantSettings;
    async function openEditor() {
        if (!mayOpenEditor("settingsMessage")) return;
        const opener = document.activeElement;
        await runManagementAction(async ctx=>{
            const {data,error}=await db.from("restaurants").select(fields).eq("id",ctx.restaurantId).single();
            ensureCurrentManagement(ctx); if(error) throw error;
            if(!data) throw new Error("Restaurant settings not found.");
            closeEditor(); current=data; editorOpener=opener;
            mg("settingsName").value=data.name||"";
            mg("settingsLocation").value=data.location||"";
            mg("settingsOpeningHours").value=data.opening_hours||"";
            mg("settingsContactPhone").value=data.contact_phone||"";
            mg("settingsDirections").value=data.directions_url||"";
            linkFields.forEach(([id,key])=>mg(id).value=data[key]||"");
            mg("settingsPublished").checked=data.is_published===true;
            publicationText(data);
            media.forEach(preview);
            resetGroups();
            mg("settingsEditorFeedback").append(feedback);
            form.hidden=false;
            form.scrollIntoView({block:"start"});
            mg("settingsEditorTitle").focus({preventScroll:true});
        },"settingsMessage");
    }
    async function uploadBranding(file,m,ctx) {
        ensureCurrentManagement(ctx); validatePhoto(file);
        const path=`${ctx.restaurantId}/branding/${m.folder}/${crypto.randomUUID()}.${imageTypes[file.type]}`;
        const bucket=db.storage.from("menu-images");
        const {error}=await bucket.upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});
        ensureCurrentManagement(ctx); if(error) throw error;
        const {data}=bucket.getPublicUrl(path);
        if(!validImageUrl(data?.publicUrl)) throw new Error("Invalid uploaded image URL.");
        return data.publicUrl;
    }
    function saveSettings(event) {
        event.preventDefault();
        if(!current || managementBusy) return;
        const snapshot=current;
        runManagementAction(async ctx=>{
            if(snapshot.id!==ctx.restaurantId) throw new Error("Settings session changed. Reopen the editor.");
            const name=mg("settingsName").value.trim(), location=mg("settingsLocation").value.trim();
            if(!name || name.length>150 || location.length>250) throw new Error("Enter a valid restaurant name and location.");
            const hours=mg("settingsOpeningHours").value.trim(), phone=mg("settingsContactPhone").value.trim();
            if (hours.length>500 || (phone && !/^\+[1-9][0-9]{6,14}$/.test(phone))) {
                mg("settingsOpeningHours").closest(".settings-group").open=true;
                throw new Error("Use up to 500 characters for hours and an international phone number starting with +, without spaces.");
            }
            let directions;
            try { directions=validatedDirections(mg("settingsDirections").value); }
            catch(error) { mg("settingsDirections").closest(".settings-group").open=true; throw error; }
            const payload={name,location:location||null,is_published:mg("settingsPublished").checked,
                opening_hours:hours||null,contact_phone:phone||null,directions_url:directions};
            linkFields.forEach(([id,key,label,kind])=>{
                const value=mg(id).value.trim();
                // Preserve unchanged legacy links, including links from other supported regional domains.
                if(value!==String(snapshot[key]||"")) {
                    try { payload[key]=validatedLink(value,label,kind); }
                    catch (error) { mg(id).closest(".settings-group").open=true; throw error; }
                }
            });
            for(const m of media) {
                const file=el(m,"File").files[0];
                if(file) validatePhoto(file);
                if(file && el(m,"Remove").checked) throw new Error("Choose either a replacement or removal for each image.");
            }
            if(payload.is_published!==snapshot.is_published) {
                const question=payload.is_published?"Publish the restaurant? Only individually visible items will be shown, including any remaining demo items.":"Unpublish the restaurant menu? Customers will lose access to menu data after refresh.";
                if(!window.confirm(question)) return;
            }
            mg("saveSettingsButton").textContent="Saving...";
            try {
                for(const m of media) {
                    const file=el(m,"File").files[0];
                    if(file) { msg("Uploading restaurant image…",true); payload[m.key]=await uploadBranding(file,m,ctx); }
                    else if(el(m,"Remove").checked) payload[m.key]=null;
                }
                ensureCurrentManagement(ctx);
                // Only update the logged-in restaurant. Existing RLS remains authoritative.
                const {data,error}=await db.from("restaurants").update(payload).eq("id",ctx.restaurantId).select(fields).single();
                ensureCurrentManagement(ctx); if(error) throw error;
                activeRestaurant.name=data.name;
                mg("restaurantName").textContent=data.name;
                closeEditor(); publicationText(data);
                msg("Restaurant settings saved. Refresh the customer website to view changes.",true);
            } finally {
                if(isCurrentManagement(ctx)) mg("saveSettingsButton").textContent="Save Settings";
            }
        },"settingsMessage");
    }
    media.forEach(m=>{
        el(m,"File").addEventListener("change",()=>{
            if(el(m,"File").files[0]) el(m,"Remove").checked=false;
            try { preview(m); msg(""); }
            catch(error) { el(m,"File").value=""; preview(m); msg(error.message); }
        });
        el(m,"Discard").addEventListener("click",()=>{el(m,"File").value="";preview(m);});
        el(m,"Remove").addEventListener("change",()=>{if(el(m,"Remove").checked) el(m,"File").value="";preview(m);});
        el(m,"Preview").addEventListener("error",()=>{el(m,"Preview").hidden=true;el(m,"Status").textContent="Image preview unavailable.";});
    });
    mg("openSettingsButton").addEventListener("click",openEditor);
    mg("cancelSettingsButton").addEventListener("click",()=>{if(!managementBusy){closeEditor();msg("");}});
    mg("settingsForm").addEventListener("submit",saveSettings);
    console.info("TAPEX Restaurant Settings initialized.");
})();
