/* TAPEX Step 09.7.6 — read-only reports and database-recorded food activity. */
(() => {
    "use strict";
    const get = id => document.getElementById(id);
    const panel = get("reportsPanel"), dashboard = get("dashboardSection");
    if (!panel || !dashboard) return;
    const PAGE_SIZE = 50;
    const actions = new Set(["created", "updated", "shown", "hidden", "deleted"]);
    const fields = {name_en:"English name",name_ru:"Russian name",name_zh:"Chinese name",description_en:"English description",description_ru:"Russian description",description_zh:"Chinese description",category_id:"Category",price:"Price",image_url:"Photo",is_visible:"Visibility",sort_order:"Display order",restaurant_id:"Restaurant"};
    let running = false, attempted = false, rows = [], hasMore = false, actor = null;
    const visible = () => !dashboard.hidden && !panel.hidden;
    const blocked = () => running || managementBusy || !activeRestaurant || formIsOpen() || !!get("accountDialog")?.open || !!get("logoutButton")?.disabled;
    function refreshControls() {
        const disabled = !visible() || blocked();
        ["exportMenuSection","exportVisibility","exportMenuButton","activityActionFilter","refreshActivityButton","olderActivityButton"].forEach(id => { get(id).disabled = disabled; });
        get("olderActivityButton").hidden = !hasMore;
    }
    function status(id, message, success=false) { statusMessage(id,message,success); }
    function elem(tag, text, cls="") {
        const e = document.createElement(tag); e.textContent = text; if (cls) e.className=cls; return e;
    }
    async function verifyAccess(ctx) {
        const {data,error} = await db.auth.getUser();
        ensureCurrentManagement(ctx);
        if (error || !data?.user) throw new Error("Please sign in again.");
        const userId = data.user.id;
        const membership = await db.from("restaurant_admins").select("restaurant_id")
            .eq("restaurant_id",ctx.restaurantId).eq("user_id",userId).maybeSingle();
        ensureCurrentManagement(ctx);
        if (membership.error || !membership.data) throw new Error("Restaurant admin access could not be verified.");
        return userId;
    }
    async function operate(messageId, action) {
        if (!visible() || blocked()) return;
        running = true; refreshControls();
        try {
            await runManagementAction(async ctx => {
                const userId = await verifyAccess(ctx);
                ensureCurrentManagement(ctx);
                await action(ctx,userId);
            },messageId);
        } finally { running=false; refreshControls(); }
    }
    // CSV cells containing formulas or leading control characters are escaped
    // as text for spreadsheet safety. Numeric prices/orders are kept numeric.
    function csvText(value) {
        let s=String(value ?? "");
        if (/^[\s\uFEFF\u200B]*[=+\-@＝＋－＠]/u.test(s) || /^[\t\r\n]/.test(s)) s="'"+s;
        return '"'+s.replace(/"/g,'""')+'"';
    }
    function csvNumber(value, decimals=0) {
        if (value === null || value === undefined || value === "") return "";
        const n=Number(value); return Number.isFinite(n)?n.toFixed(decimals):"";
    }
    function menuCSV(foods,categories,section,visibility) {
        const cats = new Map(categories.map(c=>[c.id,c]));
        if (foods.some(f=>!cats.has(f.category_id))) throw new Error("A category is missing. Refresh and try again.");
        const filtered=foods.filter(f=>{
            const c=cats.get(f.category_id);
            return (section==="all" || c.menu_section===section) && (visibility==="all" || (visibility==="visible" ? f.is_visible===true : f.is_visible===false));
        });
        const compare=(a,b)=>Number(a.sort_order||0)-Number(b.sort_order||0)||String(a.name_en).localeCompare(String(b.name_en))||String(a.id).localeCompare(String(b.id));
        const rank=c=>c.menu_section==="breakfast"?1:0;
        filtered.sort((a,b)=>{const ca=cats.get(a.category_id),cb=cats.get(b.category_id);return rank(ca)-rank(cb)||compare(ca,cb)||compare(a,b);});
        const header=["Menu section","Category EN","Category RU","Category ZH","Food name EN","Food name RU","Food name ZH","Description EN","Description RU","Description ZH","Price LKR","Visible","Photo URL","Category order","Food order","Food ID"];
        const lines=[header.map(csvText).join(",")];
        for(const f of filtered) {
            const c=cats.get(f.category_id);
            lines.push([...([c.menu_section==="breakfast"?"Breakfast Menu":"Main Menu",c.name_en,c.name_ru,c.name_zh,f.name_en,f.name_ru,f.name_zh,f.description_en,f.description_ru,f.description_zh].map(csvText)),csvNumber(f.price,2),csvText(f.is_visible?"Yes":"No"),csvText(f.image_url),csvNumber(c.sort_order),csvNumber(f.sort_order),csvText(f.id)].join(","));
        }
        return {csv:"\uFEFF"+lines.join("\r\n")+"\r\n",count:filtered.length};
    }
    function downloadCSV(csv, filename) {
        const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
        const a=document.createElement("a"); a.href=url; a.download=filename;
        document.body.append(a); a.click(); a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
    }
    get("exportMenuButton").addEventListener("click",()=>{
        const section=get("exportMenuSection").value, visibility=get("exportVisibility").value;
        void operate("exportMessage",async ctx=>{
            status("exportMessage","Preparing menu export…",true);
            const [categories,foods]=await Promise.all([fetchManagementRows("categories",ctx),fetchManagementRows("menu_items",ctx)]);
            ensureCurrentManagement(ctx);
            const {csv,count}=menuCSV(foods,categories,section,visibility);
            if(!count) {status("exportMessage","No food items match these options.");return;}
            if(!visible()) return;
            const date=new Date().toISOString().slice(0,10);
            downloadCSV(csv,`tapex-menu-${section}-${visibility}-${date}.csv`);
            status("exportMessage",`CSV download requested for ${count} food item(s).`,true);
        });
    });
    const price=v=>v==null?"—":"LKR "+Number(v).toLocaleString("en-LK",{maximumFractionDigits:2});
    const visibilityText=v=>v==null?"—":v?"Visible":"Hidden";
    function renderActivity() {
        const list=get("activityList"); list.replaceChildren();
        for(const row of rows) {
            const card=elem("article","","activity-row"), heading=elem("div","","activity-heading");
            const kind=elem("span",row.action,"activity-kind"); kind.dataset.kind=row.action;
            const date=new Date(row.created_at);
            heading.append(kind,elem("time",Number.isNaN(date.getTime())?"Unknown time":date.toLocaleString(),"activity-meta"));
            const details=[];
            if(row.previous_name && row.previous_name!==row.food_name) details.push(`Previous name: ${row.previous_name}`);
            if(row.action==="created") details.push(`${price(row.new_price)} · ${visibilityText(row.new_visible)}`);
            else if(row.action==="deleted") details.push(`${price(row.old_price)} · ${visibilityText(row.old_visible)} before deletion`);
            else {
                if(row.old_price!==row.new_price) details.push(`Price: ${price(row.old_price)} → ${price(row.new_price)}`);
                if(row.old_visible!==row.new_visible) details.push(`Visibility: ${visibilityText(row.old_visible)} → ${visibilityText(row.new_visible)}`);
            }
            if(row.changed_fields?.length) details.push("Changed: "+row.changed_fields.map(k=>fields[k]||k).join(", "));
            const by=row.actor_id===null?"Database / system operation":row.actor_id===actor?"Your account":"Admin account · "+String(row.actor_id).slice(-8);
            card.append(heading,elem("p",row.food_name,"activity-name"),elem("p",by,"activity-meta"));
            for(const detail of details) card.append(elem("p",detail,"activity-details"));
            list.append(card);
        }
        get("activityCount").textContent=rows.length?`Showing ${rows.length} recorded change(s)${hasMore?" · More available":""}`:"No recorded changes match this view yet.";
        refreshControls();
    }
    async function loadActivity(append=false) {
        if(!visible()||blocked()) return;
        attempted=true;
        const filter=get("activityActionFilter").value;
        if(!append) {rows=[];hasMore=false;get("activityList").replaceChildren();get("activityCount").textContent="";}
        await operate("activityMessage",async (ctx,userId)=>{
            status("activityMessage","Loading activity…",true);
            let q=db.from("tapex_food_activity").select("id,actor_id,action,food_name,previous_name,old_price,new_price,old_visible,new_visible,changed_fields,created_at")
                .eq("restaurant_id",ctx.restaurantId).order("id",{ascending:false}).limit(PAGE_SIZE+1);
            if(actions.has(filter)) q=q.eq("action",filter);
            if(append && rows.length) q=q.lt("id",rows[rows.length-1].id);
            const {data,error}=await q;
            ensureCurrentManagement(ctx);
            if(error) throw new Error(error.code==="42P01"||error.code==="PGRST205"?"Install the food activity SQL migration first, then refresh.":"Could not load activity. Check your connection and database permissions.");
            if(!visible()) return;
            actor=userId;
            hasMore=data.length>PAGE_SIZE;
            rows.push(...data.slice(0,PAGE_SIZE));
            renderActivity(); status("activityMessage","",true);
        });
    }
    get("refreshActivityButton").addEventListener("click",()=>void loadActivity());
    get("activityActionFilter").addEventListener("change",()=>void loadActivity());
    get("olderActivityButton").addEventListener("click",()=>void loadActivity(true));
    function sync() {
        if(!visible()) attempted=false;
        if(dashboard.hidden) {
            rows=[];hasMore=false;actor=null;
            get("activityList").replaceChildren();get("activityCount").textContent="";
            get("activityActionFilter").value="all";get("exportVisibility").value="visible";get("exportMenuSection").value="all";
            status("activityMessage","");status("exportMessage","");
        }
        refreshControls();
        if(visible()&&!attempted&&!blocked()) void loadActivity();
    }
    const observer=new MutationObserver(sync);
    [dashboard,panel].forEach(el=>observer.observe(el,{attributes:true,attributeFilter:["hidden"]}));
    observer.observe(get("logoutButton"),{attributes:true,attributeFilter:["disabled"]});
    ["categoryFormSection","foodFormSection","settingsForm","reviewFormSection"].map(get).filter(Boolean).forEach(el=>observer.observe(el,{attributes:true,attributeFilter:["hidden"]}));
    if(get("accountDialog")) observer.observe(get("accountDialog"),{attributes:true,attributeFilter:["open"]});
    sync();
})();
