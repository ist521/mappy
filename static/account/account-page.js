// LM

import {
    watchUser, getProfile, usesPassword, friendlyError,
    changeName, changeRole, changeEmail, changePassword, deleteAccount,     
} from "../firebase/firebase.js";

const signedOut = document.getElementById("signed-out");
const area = document.getElementById("account-area");

// tells user whether change worked (green) or failed (red)
function say(form, text, isError = false) {
    const msg = form.querySelector(".message");
    msg.textContent = text;
    msg.className = "message " + (isError ? "error" : "info");
    msg.hidden = false;
}

// disables button while changing
function handle(form, action, doneText) {
    form.onsubmit = async (e) => {
        e.preventDefault();
        const button = form.querySelector("button[type=submit]");
        button.disabled = true;
        form.querySelector(".message").hidden = true;
        try {
            await action();
            say(form, doneText);
        } catch (err) {
            console.error(err);
            say(form, friendlyError(err), true);
        }
        button.disabled = false;
    };
}

watchUser(async user => {
    signedOut.hidden = !!user;
    area.hidden = !user;
    if (!user) return;

    document.getElementById("account-email").textContent = user.email || "";

    // tell user to change thru google
    const password = usesPassword(user);
    document.querySelectorAll(".password-only").forEach(el => { el.hidden = !password; });
    document.querySelectorAll(".google-only").forEach(el => { el.hidden = password; });

    let profile = null;
    try { profile = await getProfile(user.uid); } catch (err) { console.error(err); }

    // name
    const nameForm = document.getElementById("name-form");
    const nameInput = document.getElementById("name-input");
    nameInput.value = profile?.name || user.displayName || "";
    handle(nameForm, () => changeName(nameInput.value.trim()), "Name saved.");

    // user or helper
    const roleForm = document.getElementById("role-form");
    const current = profile?.role || "user";
    roleForm.querySelector(`input[value="${current}"]`).checked = true;
    handle(roleForm, async () => {
        const role = roleForm.querySelector('input[name="role"]:checked').value;
        await changeRole(role);
    }, "Saved. The menu at the top will upate next time you open a page.");

    // email
    const emailForm = document.getElementById("email-form");
    handle(emailForm, async () => {
        await changeEmail(document.getElementById("new-email").value.trim(),
                            document.getElementById("email-password").value);
        emailForm.reset();
    }, "Check your new email for a link. Your email changes when you click it");

    // password
    const passwordForm = document.getElementById("password-form");
    handle(passwordForm, async () => {
        await changePassword(document.getElementById("old-password").value,
                            document.getElementById("new-password").value);
        passwordForm.reset();
    }, "Password changed.");

    // delete account
    const deleteForm = document.getElementById("delete-form");
    deleteForm.onsubmit = async (e) => {
        e.preventDefault();
        if (password && !document.getElementById("delete-password").value) {
            say(deleteForm, "Please enter your password first to delete your account.", true);
            return;
        }
        if (!confirm("Are you sure you want to delete your account and all you maps? This can't be undone.")) return;
        const button = deletelForm.querySelector("button[type=submit]");
        button.disabled = true;
        try {
            await deleteAccount(document.getElementById("delete-password").value);
            location.href = "index.html";
        } catch (err) {
            console.error(err);
            say(deleteForm, friendlyError(err), true);
            button.disabled
        }
    };
});