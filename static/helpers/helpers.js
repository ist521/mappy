// "My helpers" (for users): show my code, list my helpers, remove a helper
import { watchUser, ensureCode, listHelpers, removeHelper } from "../firebase/firebase.js";

const signedOut = document.getElementById("signed-out");
const area = document.getElementById("helper-area");
const codeBox = document.getElementById("my-code");
const list = document.getElementById("helper-list");
const noHelpers = document.getElementById("no-helpers");

watchUser(async user => {
  signedOut.hidden = !!user;
  area.hidden = !user;
  if (!user) return;

  // the code, shown as "K7P 4QX" so it's easier to read out loud
  const code = await ensureCode(user);
  codeBox.textContent = code.slice(0, 3) + " " + code.slice(3);

  document.getElementById("copy-code").onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      document.getElementById("copy-note").hidden = false;
    } catch (err) {
      prompt("Copy this code:", code);
    }
  };
  document.getElementById("email-code").href =
    "mailto:?subject=" + encodeURIComponent("My Mappy code") +
    "&body=" + encodeURIComponent(
      `Here is my Mappy code: ${code}\n\nSign in to Mappy as a helper, go to "People I help", and type this code.`);

  showHelpers(user);
});

async function showHelpers(user) {
  const helpers = await listHelpers(user.uid);
  list.innerHTML = "";
  noHelpers.hidden = helpers.length > 0;

  helpers.forEach(h => {
    const li = document.createElement("li");
    li.className = "person";

    const initial = document.createElement("span");
    initial.className = "avatar";
    initial.setAttribute("aria-hidden", "true");
    initial.textContent = (h.name || "?").charAt(0).toUpperCase();

    const name = document.createElement("span");
    name.className = "person-name";
    name.textContent = h.name || "Helper";

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button remove";
    remove.textContent = "Remove";
    remove.onclick = async () => {
      if (!confirm(`Remove ${h.name || "this helper"}? They won't see your maps anymore.`)) return;
      await removeHelper(user.uid, h.id);
      showHelpers(user);
    };

    li.append(initial, name, remove);
    list.appendChild(li);
  });
}
