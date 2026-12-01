// "People I help" (for helpers): link with a code, open or make maps for each person
import { watchUser, linkWithCode, listHelping, stopHelping, setHelping } from "../firebase/firebase.js";

const signedOut = document.getElementById("signed-out");
const area = document.getElementById("people-area");
const list = document.getElementById("people-list");
const form = document.getElementById("code-form");
const codeInput = document.getElementById("code-input");
const message = document.getElementById("code-message");

let me = null;

watchUser(user => {
  me = user;
  signedOut.hidden = !!user;
  area.hidden = !user;
  if (user) showPeople();
});

async function showPeople() {
  const people = await listHelping(me.uid);
  list.innerHTML = "";

  people.forEach(person => {
    const card = document.createElement("div");
    card.className = "card person-card";

    const top = document.createElement("div");
    top.className = "person";
    const initial = document.createElement("span");
    initial.className = "avatar";
    initial.setAttribute("aria-hidden", "true");
    initial.textContent = (person.name || "?").charAt(0).toUpperCase();
    const name = document.createElement("span");
    name.className = "person-name";
    name.textContent = person.name || "Someone";
    top.append(initial, name);

    const buttons = document.createElement("div");
    buttons.className = "two-buttons";

    const open = document.createElement("a");
    open.className = "button";
    open.textContent = "Open maps";
    open.href = `library.html?user=${encodeURIComponent(person.uid)}&name=${encodeURIComponent(person.name || "")}`;

    // remembers who the new map is for, so "Save" puts it in their maps
    const make = document.createElement("a");
    make.className = "button button-primary";
    make.textContent = "New map";
    make.href = "homepage.html";
    make.onclick = () => setHelping(me.uid, person);

    buttons.append(open, make);

    const stop = document.createElement("button");
    stop.type = "button";
    stop.className = "link-button";
    stop.textContent = "Stop helping";
    stop.onclick = async () => {
      if (!confirm(`Stop helping ${person.name || "this person"}?`)) return;
      await stopHelping(me.uid, person.uid);
      showPeople();
    };

    card.append(top, buttons, stop);
    list.appendChild(card);
  });
}

form.onsubmit = async (e) => {
  e.preventDefault();
  message.hidden = true;
  try {
    const person = await linkWithCode(codeInput.value);
    codeInput.value = "";
    showMessage(`Added ${person.name || "them"}.`, false);
    showPeople();
  } catch (err) {
    console.error(err);
    if (err.message === "no-code") showMessage("We can't find that code. Check it and try again.");
    else if (err.message === "own-code") showMessage("That's your own code.");
    else showMessage("Something went wrong. Please try again.");
  }
};

function showMessage(text, isError = true) {
  message.textContent = text;
  message.className = isError ? "error" : "info";
  message.hidden = false;
}
