// LM

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
     getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
     GoogleAuthProvider, signInWithPopup, signOut, sendPasswordResetEmail, updateProfile,
     EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup,
     updatePassword, verifyBeforeUpdateEmail, deleteUser,
 } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    getFirestore, collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, setDoc, getDoc,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAkgrGr-KodjXacHtxGGeXDBXht5J-NW8o",
    authDomain: "mappy-b805b.firebaseapp.com",
    projectId: "mappy-b805b",
    storageBucket: "mappy-b805b.firebasestorage.app",
    messagingSenderId: "374648749097",
    appId: "1:374648749097:web:76ab9a0b7eaf9ae9de7038"
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
const db = getFirestore(app);

export function currentUser() {
    return new Promise(resolve => {
        const stop = onAuthStateChanged(auth, user => { stop(); resolve(user); });       
    });
}

export function watchUser(callback) {
    return onAuthStateChanged(auth, callback);
}

export function signInWithEmail(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
}

export async function createAccount(name, email, password, role) { 
    const result = await createUserWithEmailAndPassword(auth, email, password);
    if (name) await updateProfile(result.user, { displayName: name });
    await saveProfile(result.user, role, name);
    return result;
}
export async function saveProfile(user, role, name) {
  const profile = { name: name || user.displayName || "", role };
  if (role === "user") {
    profile.code = makeCode();
    await setDoc(doc(db, "codes", profile.code), { uid: user.uid, name: profile.name });
  }
  await setDoc(doc(db, "users", user.uid), profile, { merge: true });
}

export async function getProfile(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() ? snap.data() : null;
}

function makeCode() {
    const chars = "ABCDEFGHJKMNPQRSTUVWXYZ123456789";
    let code = "";
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
}

export function signInWithGoogle() {
    return signInWithPopup(auth, new GoogleAuthProvider());
}

export function resetPassword(email) {
    return sendPasswordResetEmail(auth, email);
}

export function signOutUser() {
    return signOut(auth);
}   

export function friendlyError(err) {
    const message = {
        "auth/invalid-credential": "That email and password don't match. Please try again.",
        "auth/wrong-password": "The password is incorrect. Please try again.",
        "auth/user-not-found": "No user found with that email.",
        "auth/invalid-email": "This doesn't look like an email address.",
        "auth/email-already-in-use": "An account with that email already exists.",
        "auth/weak-password": "Your password needs at least 6 characters.",
        "auth/missing-password": "Please type a password.",
        "auth/too-many-requests": "Too many attempts. Please try again in a few minutes.",
        "auth/network-request-failed": "Can't connect. Please check your internet connection.",
        "auth/unauthorized-domain": "This website isn't allowed to sign in yet.",
        "auth/requires-recent-login": "Please type your password again to make this change.",
    }
    return message [err && err.code] || "Something went wrong. Please try again.";
}

const LIBRARY_KEY = "mappy-library";

function localMaps() {
    try {
        return JSON.parse(localStorage.getItem(LIBRARY_KEY)) || []; 
    }
        catch (err) {return []; }
}

export async function saveMap(map, forUid) {
  const user = await currentUser();
  if (user) {
    const helping = getHelping();
    const target = forUid || (helping && helping.helper === user.uid ? helping.uid : user.uid);
    if (target !== user.uid) map = { ...map, by: user.displayName || user.email };
    await addDoc(collection(db, "users", target, "maps"), map);
    return target === user.uid ? "account" : "person";
  }
  const list = localMaps();
  list.push({ ...map, id: String(Date.now()) });
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(list));
  return "browser";
}

export async function loadMaps(forUid) {
  const user = await currentUser();
  if (user) {
    const uid = forUid || user.uid;
    const snap = await getDocs(query(collection(db, "users", uid, "maps"), orderBy("date", "desc")));
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  }
  return localMaps().reverse();
}

export async function deleteMap(id, forUid) {
  const user = await currentUser();
  if (user) {
    await deleteDoc(doc(db, "users", forUid || user.uid, "maps", id));
  } else {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(localMaps().filter(m => String(m.id) !== String(id))));
  }
}

export async function ensureCode(user) {
  const profile = (await getProfile(user.uid)) || {};
  if (profile.code) return profile.code;
  const code = makeCode();
  const name = profile.name || user.displayName || "";
  await setDoc(doc(db, "codes", code), { uid: user.uid, name });
  await setDoc(doc(db, "users", user.uid), { code, role: profile.role || "user" }, { merge: true });
  return code;
}

// users: the helpers linked to them
export async function listHelpers(uid) {
  const snap = await getDocs(collection(db, "users", uid, "helpers"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// users: take away a helper's access
export async function removeHelper(userUid, helperUid) {
  await deleteDoc(doc(db, "users", userUid, "helpers", helperUid));
}

// helpers: link to a person by typing their code
// throws "no-code" if the code doesn't exist, "own-code" if it's their own
export async function linkWithCode(rawCode) {
  const me = await currentUser();
  const code = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const snap = await getDoc(doc(db, "codes", code));
  if (!snap.exists()) throw new Error("no-code");
  const { uid, name } = snap.data();
  if (uid === me.uid) throw new Error("own-code");
  await setDoc(doc(db, "users", uid, "helpers", me.uid), { name: me.displayName || me.email, code });
  await setDoc(doc(db, "users", me.uid, "helping", uid), { name });
  return { uid, name };
}

// helpers: the people they help
export async function listHelping(helperUid) {
  const snap = await getDocs(collection(db, "users", helperUid, "helping"));
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
}

// helpers: stop helping someone (removes the link on both sides)
export async function stopHelping(helperUid, userUid) {
  await deleteDoc(doc(db, "users", userUid, "helpers", helperUid));
  await deleteDoc(doc(db, "users", helperUid, "helping", userUid));
}

// which person a helper is making maps for right now (kept in this browser)
const HELPING_KEY = "mappy-helping";
export function getHelping() {
  try { return JSON.parse(localStorage.getItem(HELPING_KEY)); } catch (err) { return null; }
}
export function setHelping(helperUid, person) {
  localStorage.setItem(HELPING_KEY, JSON.stringify({ helper: helperUid, uid: person.uid, name: person.name }));
}
export function clearHelping() {
  localStorage.removeItem(HELPING_KEY);
}

export function usesPassword(user) {
  return user.providerData.some(p => p.providerId === "password");
}

// Firebase asks people to confirm who they are before big changes
async function confirmIdentity(user, password) {
  if (usesPassword(user)) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } else {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  }
}

// new name: updates the account, the profile, the helper code, and what helpers' people see
export async function changeName(name) {
  const user = await currentUser();
  await updateProfile(user, { displayName: name });
  await setDoc(doc(db, "users", user.uid), { name }, { merge: true });
  const profile = await getProfile(user.uid);
  if (profile?.code) await setDoc(doc(db, "codes", profile.code), { uid: user.uid, name });
  // if this account helps people, update the name they see in "My helpers"
  const helping = await getDocs(collection(db, "users", user.uid, "helping"));
  for (const d of helping.docs) {
    await setDoc(doc(db, "users", d.id, "helpers", user.uid), { name }, { merge: true });
  }
}

// "user" or "helper"
export async function changeRole(role) {
  const user = await currentUser();
  await setDoc(doc(db, "users", user.uid), { role }, { merge: true });
}

export async function changePassword(currentPassword, newPassword) {
  const user = await currentUser();
  await confirmIdentity(user, currentPassword);
  await updatePassword(user, newPassword);
}

// sends a link to the new address; the email only changes once they click it
export async function changeEmail(newEmail, currentPassword) {
  const user = await currentUser();
  await confirmIdentity(user, currentPassword);
  await verifyBeforeUpdateEmail(user, newEmail);
}

// deletes the account and everything saved with it: maps, helper links, and code
export async function deleteAccount(currentPassword) {
  const user = await currentUser();
  await confirmIdentity(user, currentPassword);
  const uid = user.uid;
  const profile = await getProfile(uid);

  const maps = await getDocs(collection(db, "users", uid, "maps"));
  for (const d of maps.docs) await deleteDoc(d.ref);

  const helpers = await getDocs(collection(db, "users", uid, "helpers"));
  for (const d of helpers.docs) await deleteDoc(d.ref);

  // if this account helps people, take it off their helper lists too
  const helping = await getDocs(collection(db, "users", uid, "helping"));
  for (const d of helping.docs) {
    await deleteDoc(doc(db, "users", d.id, "helpers", uid));
    await deleteDoc(d.ref);
  }

  if (profile?.code) await deleteDoc(doc(db, "codes", profile.code));
  await deleteDoc(doc(db, "users", uid));
  clearHelping();
  await deleteUser(user);
}
