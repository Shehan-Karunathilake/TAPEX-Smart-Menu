// TAPEX — Step 09.7.1. Server-verified password change.
// Loaded after admin.js. Requires Supabase JS >= 2.102.0 and
// "Require current password when changing password" enabled in Supabase Auth.
(() => {
    "use strict";
    const $ = id => document.getElementById(id);
    const dialog = $("accountDialog");
    const form = $("accountForm");
    const fields = $("accountFields");
    const dashboard = $("dashboardSection");
    const current = $("accountCurrentPassword");
    const next = $("accountNewPassword");
    const confirm = $("accountConfirmPassword");
    const save = $("saveAccountButton");
    const close = $("closeAccountButton");
    const retry = $("retryAccountSignOut");
    let context = null, userId = null, pending = false, changed = false;
    const toggles = Array.from(dialog.querySelectorAll(".account-toggle"));
    function message(text, ok = false) {
        $("accountMessage").textContent = text;
        $("accountMessage").style.color = ok ? "#32d6a1" : "#ffb5b5";
    }
    function clearPasswords() {
        form.reset();
        for (const button of toggles) {
            const input = $(button.dataset.password);
            input.type = "password";
            button.textContent = "Show";
            button.setAttribute("aria-pressed", "false");
            button.setAttribute("aria-label", `Show ${input.labels[0].textContent.toLowerCase()}`);
        }
        $("accountMatch").textContent = "";
    }
    function validContext(ctx = context) {
        return !!ctx && !dashboard.hidden && isCurrentManagement(ctx);
    }
    function setPending(value) {
        pending = value;
        fields.disabled = value || changed || !userId;
        close.disabled = value || changed;
        retry.disabled = value;
        save.textContent = value ? "Please wait…" : "Update Password";
    }
    function resetDialog() {
        clearPasswords();
        $("accountEmail").textContent = "";
        context = null; userId = null; changed = false;
        retry.hidden = true;
        setPending(false);
        message("");
    }
    function closeDialog() {
        if (dialog.open) dialog.close();
        resetDialog();
    }
    async function verifiedUser(ctx) {
        const {data, error} = await db.auth.getUser();
        if (error || !data?.user?.id || !data.user.email || !validContext(ctx)) {
            throw new Error("Session could not be verified. Sign out and sign in again.");
        }
        const {data: membership, error: membershipError} = await db.from("restaurant_admins")
            .select("user_id").eq("user_id", data.user.id)
            .eq("restaurant_id", ctx.restaurantId).maybeSingle();
        if (membershipError || !membership || !validContext(ctx)) {
            throw new Error("Restaurant access could not be verified. Sign in again.");
        }
        return data.user;
    }
    $("openAccountButton").addEventListener("click", async () => {
        if (dashboard.hidden || dialog.open || !mayOpenEditor("managementMessage")) return;
        resetDialog();
        const ctx = {restaurantId: activeRestaurant.id, session: managementSession};
        context = ctx;
        dialog.showModal();
        setPending(true);
        message("Checking account…", true);
        try {
            const user = await verifiedUser(ctx);
            if (context !== ctx || !validContext(ctx)) return;
            userId = user.id;
            $("accountEmail").textContent = user.email;
            message("");
        } catch (error) {
            if (context === ctx) message(error.message);
        } finally {
            if (context === ctx) { setPending(false); if (userId) current.focus(); }
        }
    });
    close.addEventListener("click", () => { if (!pending && !changed) closeDialog(); });
    dialog.addEventListener("cancel", event => {
        event.preventDefault();
        if (!pending && !changed) closeDialog();
    });
    for (const button of toggles) button.addEventListener("click", () => {
        const input = $(button.dataset.password);
        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        button.textContent = visible ? "Hide" : "Show";
        button.setAttribute("aria-pressed", String(visible));
        button.setAttribute("aria-label", `${visible ? "Hide" : "Show"} ${input.labels[0].textContent.toLowerCase()}`);
    });
    function matchHint() {
        $("accountMatch").textContent = confirm.value ? (next.value === confirm.value ? "Passwords match." : "Passwords do not match.") : "";
    }
    next.addEventListener("input", matchHint);
    confirm.addEventListener("input", matchHint);
    function safeError(error) {
        switch (error?.code) {
            case "invalid_credentials":
            case "invalid_current_password": return "Current password is incorrect.";
            case "weak_password": return "The new password does not meet the project's password rules.";
            case "same_password": return "Choose a different password.";
            case "reauthentication_needed":
            case "reauthentication_not_valid": return "Sign out and sign in again with your current password, then retry.";
            case "over_request_rate_limit":
            case "over_email_send_rate_limit": return "Too many attempts. Please try again later.";
            case "session_not_found":
            case "refresh_token_not_found": return "Your session has expired. Sign in again.";
            default: return "The update was not confirmed. Check the new password in a separate private browser window before retrying if the connection was interrupted.";
        }
    }
    async function finishSignOut(ctx, expectedUser) {
        // Do not sign out another account if the session switched in another tab.
        if (!validContext(ctx)) return;
        const {data} = await db.auth.getSession();
        if (!validContext(ctx) || (data?.session && data.session.user.id !== expectedUser)) return;
        let globalOk = false;
        try { const {error} = await db.auth.signOut({scope: "global"}); globalOk = !error; } catch {}
        if (!globalOk && validContext(ctx)) {
            try { await db.auth.signOut({scope: "local"}); } catch {}
        }
        const sessionResult = await db.auth.getSession();
        if (sessionResult.error || sessionResult.data?.session) {
            if (context === ctx) {
                message("Password changed. Sign-out could not be confirmed. Retry sign out; do not submit another password change.");
                retry.hidden = false;
                setPending(false);
            }
            return;
        }
        const notice = globalOk
            ? "Password updated. Please sign in with your new password."
            : "Password updated. Signed out on this browser; all-device sign-out could not be confirmed. Sign in with your new password.";
        closeDialog();
        // Existing admin.js handles SIGNED_OUT and clears management state.
        $("message").textContent = notice;
        $("message").style.color = "#32d6a1";
    }
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (pending || changed || !userId || managementBusy || !validContext()) return;
        if (!form.reportValidity()) return;
        if (next.value.length < 12 || new TextEncoder().encode(next.value).length > 72) {
            message("Choose at least 12 characters and at most 72 UTF-8 bytes."); return;
        }
        if (next.value !== confirm.value) { message("The new passwords do not match."); return; }
        if (next.value === current.value) { message("Choose a password different from your current one."); return; }
        const ctx = context, expectedUser = userId;
        setPending(true);
        setManagementBusy(true);
        message("Verifying and updating password…", true);
        try {
            const user = await verifiedUser(ctx);
            if (context !== ctx || !validContext(ctx) || user.id !== expectedUser) {
                throw new Error("Account changed. Close this dialog and sign in again.");
            }
            const {data, error} = await db.auth.updateUser({
                current_password: current.value,
                password: next.value
            });
            if (error) { if (context === ctx) message(safeError(error)); return; }
            if (!data?.user || data.user.id !== expectedUser) {
                if (context === ctx) message("Password update could not be confirmed. Check your login in a separate private window.");
                return;
            }
            changed = true;
            clearPasswords();
            message("Password updated. Signing out…", true);
            await finishSignOut(ctx, expectedUser);
        } catch {
            if (context === ctx) {
                message(changed ? "Password changed. Sign-out could not be confirmed. Retry sign out." : "Password update could not be confirmed. Check your login in a separate private window before retrying.");
                retry.hidden = !changed;
            }
        } finally {
            if (context === ctx) { clearPasswords(); setPending(false); }
            if (validContext(ctx)) setManagementBusy(false);
        }
    });
    retry.addEventListener("click", async () => {
        if (!changed || pending || managementBusy || !validContext()) return;
        const ctx = context, expectedUser = userId;
        setPending(true); setManagementBusy(true);
        try { await finishSignOut(ctx, expectedUser); }
        catch { if (context === ctx) message("Sign-out could not be confirmed. Try again when connected."); }
        finally { if (context === ctx) setPending(false); if (validContext(ctx)) setManagementBusy(false); }
    });
    new MutationObserver(() => {
        if (dashboard.hidden && dialog.open) closeDialog();
    }).observe(dashboard, {attributes: true, attributeFilter: ["hidden"]});
})();
