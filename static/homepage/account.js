// header account area: links that depend on the role, plus Sign out (or a Sign in link)
import { watchUser, signOutUser, getProfile, getHelping, clearHelping } from "../firebase/firebase.js";

const bar = document.getElementById("account-bar");

watchUser(async user => {
    bar.innerHTML = "";
    if (user) {
        // users get "My maps" and "My helpers"; helpers get "People I help"
        let profile = null;
        try { profile = await getProfile(user.uid); } catch (err) { console.error(err); }

        const links = profile?.role === "helper"
            ? [["people.html", "People I help"]]
            : [["library.html", "My maps"], ["helpers.html", "My helpers"]];
        links.forEach(([href, text]) => {
            if (location.pathname.endsWith(href)) return;   // skip the page you're on
            const a = document.createElement("a");
            a.href = href;
            a.textContent = text;
            bar.append(a);
        });

        // a helper making maps for someone sees who, with a way to stop
        const helping = getHelping();
        if (helping && helping.helper === user.uid) {
            const tag = document.createElement("span");
            tag.className = "helping-tag";
            tag.textContent = `Helping: ${helping.name}`;
            const done = document.createElement("button");
            done.type = "button";
            done.className = "link-button";
            done.textContent = "Done";
            done.onclick = () => { clearHelping(); location.href = "people.html"; };
            tag.append(" ", done);
            bar.append(tag);
        }

        const out = document.createElement("button");
        out.className = "button";
        out.textContent = "Sign out";
        out.onclick = async () => { clearHelping(); await signOutUser(); location.href = "index.html"; };
        bar.append(out);
    } else {
        const link = document.createElement("a");
        link.href = "signin.html";
        link.textContent = "Sign in to save your maps";
        bar.append(link);
    }
});
