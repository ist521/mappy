// account page: name, user/helper, email, password, delete
import {
  watchUser, getProfile, usesPassword, friendlyError,
  changeName, changeRole, changeEmail, changePassword, deleteAccount,
} from "../firebase/firebase.js";

const signedOut = document.getElementById("signed-out");
const area = document.getElementById("account-area");

// shows a message under a form (green for done, red for a problem)
function say(form, text, isError = false) {
  const msg = form.querySelector(".message");
  msg.textContent = text;
  msg.className = "message " + (isError ? "error" : "info");
  msg.hidden = false;
}

// runs a change: disables the button while it works, then shows the result
function handle(form, action, doneText) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    form.querySelector(".message").hidden = true;
    try {
      await action();
      say(form, doneText);
    } catch (err) {
      console.error(err);
      say(form, friendlyError(err), true);
    }
    btn.disabled = false;
  };
}

watchUser(async user => {
  signedOut.hidden = !!user;
  area.hidden = !user;
  if (!user) return;

  document.getElementById("account-email").textContent = user.email || "";

  // Google accounts change email and password through Google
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
  }, "Saved. The menu at the top will update next time you open a page.");

  // email
  const emailForm = document.getElementById("email-form");
  handle(emailForm, async () => {
    await changeEmail(document.getElementById("new-email").value.trim(),
                      document.getElementById("email-password").value);
    emailForm.reset();
  }, "Check your new email for a link. Your email changes when you click it.");

  // password
  const passwordForm = document.getElementById("password-form");
  handle(passwordForm, async () => {
    await changePassword(document.getElementById("old-password").value,
                         document.getElementById("new-password").value);
    passwordForm.reset();
  }, "Password changed.");

  // delete (asks first)
  const deleteForm = document.getElementById("delete-form");
  deleteForm.onsubmit = async (e) => {
    e.preventDefault();
    if (password && !document.getElementById("delete-password").value) {
      say(deleteForm, "Type your password first.", true);
      return;
    }
    if (!confirm("Delete your account and all your maps? This can't be undone.")) return;
    const btn = deleteForm.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      await deleteAccount(document.getElementById("delete-password").value);
      location.href = "index.html";
    } catch (err) {
      console.error(err);
      say(deleteForm, friendlyError(err), true);
      btn.disabled = false;
    }
  };
});
