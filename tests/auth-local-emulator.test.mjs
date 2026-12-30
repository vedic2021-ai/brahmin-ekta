import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import {
  getAuth, connectAuthEmulator,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  EmailAuthProvider, reauthenticateWithCredential, updatePassword, signOut,
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc } from "firebase/firestore";
import { mobileToAuthEmail, deriveFirebaseAuthPassword } from "../js/services/firebase-adapter.js";

const app = initializeApp({ apiKey: "demo-api-key", authDomain: "demo-brahmin-ekta-rules-test.firebaseapp.com", projectId: "demo-brahmin-ekta-rules-test" });
const auth = getAuth(app);
const db = getFirestore(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
connectFirestoreEmulator(db, "127.0.0.1", 8085);

const mobile = "9200000001";
const pin1 = "4829";
const pin2 = "7391";
const email = mobileToAuthEmail(mobile);
const pw1 = await deriveFirebaseAuthPassword(pin1, mobile);
const pw2 = await deriveFirebaseAuthPassword(pin2, mobile);

let passed = 0;
async function run(name, fn) {
  await fn();
  passed++;
  console.log("AUTH_PASS:", name);
}

let uid = "";
await run("Synthetic .local email format check", () => {
  assert.equal(email, "m9200000001@auth.brahminekta.local");
  assert.ok(pw1.startsWith("Be!") && pw1.length === 51);
});

await run("Real Firebase Auth Register with .local email + derived PBKDF2 password", async () => {
  const cred = await createUserWithEmailAndPassword(auth, email, pw1);
  uid = cred.user.uid;
  assert.ok(uid.length > 5);
  await setDoc(doc(db, "users", uid), {
    name: "Auth Test User", mobile, mobileHash: "h1", role: "public", adminRole: "",
    status: "active", isMember: false, memberStatus: "none", memberNo: "", officerNo: "",
  });
  const snap = await getDoc(doc(db, "users", uid));
  assert.equal(snap.exists(), true);
});

await run("Real Firebase Auth Duplicate registration blocked (email-already-in-use)", async () => {
  await assert.rejects(() => createUserWithEmailAndPassword(auth, email, pw1), (e) => e.code === "auth/email-already-in-use");
});

await run("Real Firebase Auth Logout", async () => {
  await signOut(auth);
  assert.equal(auth.currentUser, null);
});

await run("Real Firebase Auth Wrong PIN rejected", async () => {
  const wrongPw = await deriveFirebaseAuthPassword("9999", mobile);
  await assert.rejects(() => signInWithEmailAndPassword(auth, email, wrongPw), (e) =>
    ["auth/wrong-password", "auth/invalid-credential"].includes(e.code)
  );
});

await run("Real Firebase Auth Login with .local email", async () => {
  const cred = await signInWithEmailAndPassword(auth, email, pw1);
  assert.equal(cred.user.uid, uid);
});

await run("Real Firebase Auth Reauth + PIN Change (updatePassword)", async () => {
  const cred = EmailAuthProvider.credential(email, pw1);
  await reauthenticateWithCredential(auth.currentUser, cred);
  await updatePassword(auth.currentUser, pw2);
  await signOut(auth);
  const c2 = await signInWithEmailAndPassword(auth, email, pw2);
  assert.equal(c2.user.uid, uid);
});

console.log(`AUTH_TOTAL: ${passed} | PASS: ${passed} | FAIL: 0`);
