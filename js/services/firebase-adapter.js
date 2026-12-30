/* ============================================================================
   BRAHMIN EKTA — Complete Firebase Spark Free Backend Adapter (Phase 3 Ready)
   STRICT ZERO-COST GUARANTEE:
   - Lazy-loads Firebase Web SDK v11 ONLY when FIREBASE_WEB_CONFIG is filled.
   - Uses ONLY Spark Free services:
       * Firebase Authentication (Email/Password synthetic alias, 50K MAU free)
       * Cloud Firestore (50K reads / 20K writes / 1 GiB free)
       * Firebase Hosting (10 GB storage / ~360 MB/day free HTTPS)
   - NEVER uses: SMS OTP (Blaze), Cloud Storage (Blaze), Cloud Functions (Blaze),
     App Hosting, Cloud Run, or any MJKYPPA config/keys/data.
   ============================================================================ */

import { FIREBASE_WEB_CONFIG } from "../firebase-config.js";
import { hashMobileIndex } from "../utils/crypto.js";

let _ctx = null;

export function isFirebaseConfigured(cfg = FIREBASE_WEB_CONFIG) {
  return Boolean(cfg && cfg.apiKey && cfg.projectId && cfg.authDomain && cfg.appId);
}

/**
 * Synthetic email identifier for Mobile + PIN login over Spark Free Email/Password Auth.
 * Firebase Auth itself enforces global uniqueness (auth/email-already-in-use).
 */
export function mobileToAuthEmail(mobile) {
  const digits = String(mobile || "").replace(/\D/g, "").slice(-10);
  if (!/^[6-9]\d{9}$/.test(digits)) {
    throw new Error("कृपया 10 अंकों का वैध भारतीय मोबाइल नंबर दर्ज करें।");
  }
  return `m${digits}@auth.brahminekta.local`;
}

/**
 * Derives a strong Auth password from PIN + mobile salt using Web Crypto PBKDF2-SHA256.
 * Plain-text PIN is NEVER transmitted to or stored in Firestore or logs.
 */
export async function deriveFirebaseAuthPassword(pin, mobile) {
  const enc = new TextEncoder();
  const digits = String(mobile || "").replace(/\D/g, "").slice(-10);
  const norm = `BE-AUTH-V2:${digits}`;
  const key = await crypto.subtle.importKey("raw", enc.encode(String(pin)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(norm), iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  const hex = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
  return `Be!${hex.slice(0, 48)}`;
}

/**
 * Initializes Firebase Spark SDK lazily with IndexedDB offline persistence
 * to minimize Firestore reads and stay well inside Spark Free quotas.
 */
export async function initFirebaseSpark(config = FIREBASE_WEB_CONFIG) {
  if (_ctx) return _ctx;
  if (!isFirebaseConfigured(config)) {
    throw new Error("Firebase Spark कॉन्फ़िग अभी खाली है। कृपया js/firebase-config.js में अपना नया प्रोजेक्ट कॉन्फ़िग भरें।");
  }
  const [appMod, authMod, fsMod] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js"),
  ]);
  const app = appMod.initializeApp(config);
  const auth = authMod.getAuth(app);
  let db;
  try {
    db = fsMod.initializeFirestore(app, {
      localCache: fsMod.persistentLocalCache({
        tabManager: fsMod.persistentMultipleTabManager(),
      }),
    });
  } catch (_) {
    db = fsMod.getFirestore(app);
  }
  _ctx = { app, auth, db, authMod, fsMod };
  return _ctx;
}

export async function fbRegisterWithMobilePin({ mobile, pin, name, gotra, bloodGroup, location }) {
  const { auth, db, authMod, fsMod } = await initFirebaseSpark();
  const email = mobileToAuthEmail(mobile);
  const secret = await deriveFirebaseAuthPassword(pin, mobile);
  const cred = await authMod.createUserWithEmailAndPassword(auth, email, secret);
  const uid = cred.user.uid;
  const mobileHash = await hashMobileIndex(mobile);

  // Strict Spark rules compliant create: always role='public', adminRole='', isMember=false
  const profileDoc = {
    name: String(name || "").trim(),
    mobile: String(mobile).replace(/\D/g, "").slice(-10),
    mobileHash,
    role: "public",
    adminRole: "",
    status: "active",
    isMember: false,
    memberNo: "",
    memberStatus: "none",
    officerNo: "",
    gotra: String(gotra || "").trim(),
    bloodGroup: String(bloodGroup || "").trim(),
    bio: "",
    photo: "",
    location: {
      state: location?.state || "",
      district: location?.district || "",
      block: location?.block || "",
      localArea: location?.localArea || "",
    },
    createdAt: Date.now(),
  };

  await fsMod.setDoc(fsMod.doc(db, "users", uid), profileDoc);
  await fsMod.setDoc(fsMod.doc(db, "memberIndex", mobileHash), {
    userId: uid,
    createdAt: Date.now(),
  });
  return { uid, profile: profileDoc };
}

export async function fbSignInWithMobilePin(mobile, pin) {
  const { auth, db, authMod, fsMod } = await initFirebaseSpark();
  const email = mobileToAuthEmail(mobile);
  const secret = await deriveFirebaseAuthPassword(pin, mobile);
  const cred = await authMod.signInWithEmailAndPassword(auth, email, secret);
  const snap = await fsMod.getDoc(fsMod.doc(db, "users", cred.user.uid));
  return { uid: cred.user.uid, profile: snap.exists() ? snap.data() : null };
}

export async function fbSignOut() {
  if (!_ctx) return;
  await _ctx.authMod.signOut(_ctx.auth);
}

export async function fbFetchPublishedPosts(pageSize = 15, lastDoc = null) {
  const { db, fsMod } = await initFirebaseSpark();
  const parts = [
    fsMod.collection(db, "posts"),
    fsMod.where("status", "==", "published"),
    fsMod.orderBy("pinned", "desc"),
    fsMod.orderBy("createdAt", "desc"),
    fsMod.limit(pageSize),
  ];
  if (lastDoc) parts.push(fsMod.startAfter(lastDoc));
  const snap = await fsMod.getDocs(fsMod.query(...parts));
  return {
    items: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
    lastDoc: snap.docs[snap.docs.length - 1] || null,
  };
}

export async function fbFetchActiveBanners() {
  const { db, fsMod } = await initFirebaseSpark();
  const snap = await fsMod.getDocs(
    fsMod.query(fsMod.collection(db, "banners"), fsMod.where("active", "==", true))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fbVerifyPublicCode(code) {
  const { db, fsMod } = await initFirebaseSpark();
  const clean = String(code || "").trim().toUpperCase();
  if (!clean) return { valid: false, code: "" };
  const snap = await fsMod.getDoc(fsMod.doc(db, "publicVerification", clean));
  if (!snap.exists()) return { valid: false, code: clean };
  return { valid: true, code: clean, ...snap.data() };
}

export async function fbWriteAuditLog({ actorId, actorName, actorRole, action, target = "" }) {
  const { db, fsMod } = await initFirebaseSpark();
  await fsMod.addDoc(fsMod.collection(db, "auditLogs"), {
    actorId,
    actorName,
    actorRole,
    action,
    target,
    at: Date.now(),
  });
}

export async function fbSubmitPinResetRequest(mobile, reason) {
  const { db, fsMod } = await initFirebaseSpark();
  await fsMod.addDoc(fsMod.collection(db, "pinRequests"), {
    mobile: String(mobile).replace(/\D/g, "").slice(-10),
    reason: String(reason || "").trim().slice(0, 500),
    status: "pending",
    createdAt: Date.now(),
  });
}

export const SPARK_QUOTA_LIMITS = {
  firestoreStorageGib: 1,
  firestoreReadsPerDay: 50000,
  firestoreWritesPerDay: 20000,
  firestoreDeletesPerDay: 20000,
  hostingStorageGb: 10,
  hostingTransferMbPerDay: 360,
  authMauEmailPassword: 50000,
  smsOtpOnSpark: 0, // Requires Blaze!
  firebaseStorageOnSpark: 0, // Requires Blaze (Feb 2026)!
  cloudFunctionsOnSpark: 0, // Requires Blaze!
};
