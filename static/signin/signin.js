import {
    signInWithEmail, createAccount, signInWithGoogle, resetPassword, friendlyError, saveProfile, getProfile,
} from "../firebase/firebase.js";

const params = new URLSearchParams(location.search);
const creating = params.get("mode") === "create";

const form = document.getElementById("signin-form");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const message = document.getElementById("message");
const submitButton = document.getElementById("submit-button");

function showMessage(text, isError = true) {
  message.textContent = text;
  message.className = isError ? "error" : "info";
  message.hidden = false;
}

const chosenRole = () => document.querySelector('input[name="role"]:checked')?.value;

async function goHome(user) {
  let profile = null;
  try {
    profile = user ? await getProfile(user.uid) : null;
  } catch (err) {
    console.error("Couldn't get profile:", err);
  }
  location.href = profile?.role === "helper" ? "people.html" : "homepage.html";
}

// "create an account" uses the same page with a name field and different wording
if (creating) {
  document.getElementById("role-row").hidden = false;
  document.title = "Create an account · Mappy";
  document.getElementById("signin-title").textContent = "Create an account";
  document.getElementById("name-row").hidden = false;
  document.getElementById("google-button").lastChild.textContent = "Sign up with Google";
  submitButton.textContent = "Create account";
  passwordInput.autocomplete = "new-password";
  document.getElementById("forgot-button").hidden = true;
  document.getElementById("switch-text").textContent = "Already have an account?";
  const link = document.getElementById("switch-link");
  link.textContent = "Sign in";
  link.href = "signin.html";
}

document.getElementById("show-password").onchange = (e) => {
  passwordInput.type = e.target.checked ? "text" : "password";
};

form.onsubmit = async (e) => {
  e.preventDefault();
  submitButton.disabled = true;
  message.hidden = true;
  try {
    let result;
    if (creating) {
      if (!chosenRole()) {
        showMessage("Choose who will use this account");
        submitButton.disabled = false;
        return;
      }
      result = await createAccount(nameInput.value.trim(), emailInput.value.trim(), passwordInput.value, chosenRole());
    } else {
      result = await signInWithEmail(emailInput.value.trim(), passwordInput.value);
    }
    await goHome(result.user);
  } catch (err) {
    console.error(err);
    showMessage(friendlyError(err));
    submitButton.disabled = false;
  }
};

document.getElementById("google-button").onclick = async () => {
  message.hidden = true;
  if (creating && !chosenRole()) {
    showMessage("Choose who will use this account");
    return;
  }
  try {
    const result = await signInWithGoogle();
    const profile = await getProfile(result.user.uid);
    if (!profile) {
      if (!creating) {
        location.href = "signin.html?mode=create";
        return;
      }
      await saveProfile(result.user, chosenRole ());
    }
    await goHome(result.user);
  } catch (err) {
    if (err.code === "auth/popup-closed-by-user" || err.code === "auth/cancelled-popup-request") return;
    console.error(err);
    showMessage(friendlyError(err));
  }
};

document.getElementById("forgot-button").onclick = async () => {
  const email = emailInput.value.trim();
  if (!email) {
    showMessage("Type your email above first, then press \"Forgot password?\" again.");
    emailInput.focus();
    return;
  }
  try {
    await resetPassword(email);
    showMessage("If there's an account with that email, we sent a link to reset the password.", false);
  } catch (err) {
    showMessage(friendlyError(err));
  }
};
