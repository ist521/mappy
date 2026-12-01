// "My maps": your saved maps, or (for a helper) the maps of someone you help
// library.html                 -> your own maps
// library.html?user=ID&name=X  -> X's maps (opened from "People I help")
import { watchUser, loadMaps, deleteMap, setHelping } from "../firebase/firebase.js";

const params = new URLSearchParams(location.search);
const forUid = params.get("user");          // null = my own maps
const forName = params.get("name") || "";

const title = document.getElementById("library-title");
const newMapLink = document.getElementById("new-map");
const libraryList = document.getElementById("library-list");
const emptyMessage = document.getElementById("library-empty");
const signedOut = document.getElementById("library-signed-out");

if (forUid) {
  title.textContent = forName ? `${forName}'s maps` : "Their maps";
  document.title = title.textContent + " · Mappy";
}

watchUser(user => {
  signedOut.hidden = !!user;
  newMapLink.hidden = !user;
  if (!user) { libraryList.innerHTML = ""; emptyMessage.hidden = true; return; }
  // a helper's "New map" here makes the map for this person
  if (forUid) newMapLink.onclick = () => setHelping(user.uid, { uid: forUid, name: forName });
  showLibrary();
});

async function showLibrary() {
  let library = [];
  try {
    library = await loadMaps(forUid);          // newest first
  } catch (err) {
    console.error(err);
    emptyMessage.textContent = "Couldn't load these maps. Please check your connection and try again.";
  }
  emptyMessage.hidden = library.length > 0;
  libraryList.innerHTML = "";

  library.forEach(map => {
    const card = document.createElement("div");
    card.className = "card map-card";

    const link = document.createElement("a");
    link.className = "map-link";
    link.href = `map.html?word=${encodeURIComponent(map.word)}#map=${map.code}`;
    if (map.thumb) {
      const img = document.createElement("img");
      img.src = map.thumb;
      img.alt = "";
      link.appendChild(img);
    }
    const word = document.createElement("span");
    word.className = "map-word";
    word.textContent = map.word;
    link.appendChild(word);
    card.appendChild(link);

    const info = document.createElement("p");
    info.className = "map-date";
    info.textContent = new Date(map.date).toLocaleDateString(undefined,
      { month: "short", day: "numeric", year: "numeric" });
    card.appendChild(info);

    if (map.by) {
      const by = document.createElement("p");
      by.className = "map-by";
      by.textContent = `Made by ${map.by}`;
      card.appendChild(by);
    }

    const del = document.createElement("button");
    del.type = "button";
    del.className = "button remove";
    del.textContent = "Delete";
    del.onclick = async () => {
      if (!confirm(`Delete the map for "${map.word}"?`)) return;
      await deleteMap(map.id, forUid);
      showLibrary();
    };
    card.appendChild(del);

    libraryList.appendChild(card);
  });
}
