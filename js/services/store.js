/* ============================================================================
   BRAHMIN EKTA — Central Reactive Store (Local-First Backend Adapter)
   - Zero external calls by default (strict Zero-Cost & no unapproved connect)
   - Real Web Crypto PBKDF2-SHA256 PIN hashing (NO plain-text PINs)
   - 5-attempt lockout with 15-min timer
   - Duplicate mobile prevention via SHA-256 mobileIndex
   - Full Admin RBAC + Audit Log + CSV/JSON Backup + Spark Quota Estimator
   ============================================================================ */

import {
  hashPin,
  verifyPinHash,
  hashMobileIndex,
  cleanMobile,
  isValidMobile,
  validatePin,
  uid,
  MAX_PIN_ATTEMPTS,
  LOCKOUT_MS,
} from "../utils/crypto.js";
import {
  ADMIN_ROLES,
  SEED_DESIGNATIONS,
  SEED_BANNERS,
  SEED_POSTS,
  SEED_NOTIFICATIONS,
  SEED_SETTINGS,
} from "../data/seed.js";
import { formatLocation } from "../data/india-locations.js";

const STORAGE_KEY = "brahmin_ekta_db_v2";
const SESSION_KEY = "brahmin_ekta_session_v2";

let listeners = new Set();
let db = null;
let session = { userId: null, view: "user", screen: "home", adminMod: "dashboard", params: {} };

function emit() {
  save();
  for (const fn of listeners) fn(db, session);
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getDb() { return db; }
export function getSession() { return session; }

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (e) {
    console.warn("LocalStorage quota warning:", e);
  }
}

export function estimateStorageUsage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || "";
    const bytes = new Blob([raw]).size;
    return {
      bytes,
      kb: (bytes / 1024).toFixed(1),
      mb: (bytes / (1024 * 1024)).toFixed(2),
      maxMbLocal: 5.0,
      pctLocal: Math.min(100, Math.round((bytes / (5 * 1024 * 1024)) * 100)),
      docsApprox:
        (db.users?.length || 0) +
        (db.posts?.length || 0) +
        (db.banners?.length || 0) +
        (db.leaderApps?.length || 0) +
        (db.reports?.length || 0) +
        (db.notifications?.length || 0),
    };
  } catch {
    return { bytes: 0, kb: "0", mb: "0.00", maxMbLocal: 5.0, pctLocal: 0, docsApprox: 0 };
  }
}

async function buildInitialDb() {
  return {
    version: 2,
    nextMemberSeq: 1,
    nextOfficerSeq: 1,
    nextReportSeq: 1,
    users: [],
    mobileIndex: {},
    designations: structuredClone(SEED_DESIGNATIONS),
    customLocations: [],
    leaderApps: [],
    leaderRequests: [],
    banners: structuredClone(SEED_BANNERS),
    posts: structuredClone(SEED_POSTS),
    notifications: structuredClone(SEED_NOTIFICATIONS),
    reports: [],
    pinRequests: [],
    loginLog: [],
    auditLogs: [
      { id: uid("au"), actorName: "System", actorRole: "system", action: "ब्राह्मण एकता लाइव वेब ऐप प्रारंभ हुआ (Zero Hardcoded Credentials)", target: "Database", at: Date.now() },
    ],
    rolePerms: Object.fromEntries(
      Object.entries(ADMIN_ROLES).map(([k, v]) => [k, v.mods ? [...v.mods] : ["*"]])
    ),
    settings: structuredClone(SEED_SETTINGS),
  };
}

export function hasSuperAdmin() {
  return Boolean(db && Array.isArray(db.users) && db.users.some((u) => u.adminRole === "super"));
}

export async function setupFirstSuperAdmin({ name, mobile, pin, confirmPin, location }) {
  if (hasSuperAdmin()) {
    throw new Error("Super Admin पहले से स्थापित है। कृपया सामान्य Admin Login करें।");
  }
  const m = cleanMobile(mobile);
  if (!isValidMobile(m)) throw new Error("वैध 10-अंकीय मोबाइल नंबर दर्ज करें।");
  if (!String(name || "").trim() || name.trim().length < 2) throw new Error("कृपया पूरा नाम दर्ज करें।");
  if (!location?.state || !location?.district) throw new Error("कृपया राज्य और जिला चुनें।");
  const pinErr = validatePin(pin, confirmPin, m);
  if (pinErr) throw new Error(pinErr);

  const mHash = await hashMobileIndex(m);
  const pHash = await hashPin(pin);
  const id = uid("adm");
  const adminUser = {
    id,
    name: name.trim(),
    mobile: m,
    mobileHash: mHash,
    pinHash: pHash,
    role: "admin",
    adminRole: "super",
    status: "active",
    isMember: true,
    memberNo: `BE-IND-${String(db.nextMemberSeq++).padStart(4, "0")}`,
    memberStatus: "approved",
    memberSince: new Date().toLocaleDateString("en-IN"),
    gotra: "",
    bloodGroup: "",
    bio: "प्रथम मुख्य प्रशासक, ब्राह्मण एकता",
    photo: "",
    location: {
      state: location.state,
      district: location.district,
      block: String(location.block || "").trim(),
      localArea: String(location.localArea || "").trim(),
    },
    pinAttempts: 0,
    lockedUntil: 0,
    createdAt: Date.now(),
  };
  db.users.push(adminUser);
  db.mobileIndex[mHash] = id;
  addAudit("प्रथम Super Admin खाता स्थापित किया गया", adminUser.name);
  session.userId = id;
  session.view = "admin";
  session.adminMod = "dashboard";
  emit();
  return adminUser;
}

export async function initStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      db = JSON.parse(raw);
    }
    const rawSes = localStorage.getItem(SESSION_KEY);
    if (rawSes) {
      session = { ...session, ...JSON.parse(rawSes) };
    }
  } catch (e) {
    console.warn("Failed reading saved local state:", e);
  }
  if (!db || !Array.isArray(db.users) || !db.users.length) {
    db = await buildInitialDb();
    save();
  }
  // Ensure user session still points to valid user
  if (session.userId && !db.users.some((u) => u.id === session.userId)) {
    session.userId = null;
    session.view = "user";
    session.screen = "login";
  }
  if (!session.userId && session.screen !== "splash" && session.screen !== "login" && session.screen !== "verify") {
    session.screen = "splash";
  }
  return { db, session };
}

export function resetDemoDatabase() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SESSION_KEY);
  return initStore().then(() => {
    session = { userId: null, view: "user", screen: "login", adminMod: "dashboard", params: {} };
    emit();
  });
}

// Navigation helpers
export function navigate(screen, params = {}, view = null) {
  if (view) session.view = view;
  session.screen = screen;
  session.params = params;
  emit();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function setView(view) {
  session.view = view;
  if (view === "admin" && !canAccessAdmin(currentUser())) {
    session.view = "user";
  }
  if (session.view === "user" && typeof window !== "undefined" && window.location?.hash?.startsWith("#admin")) {
    try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (_) {}
  }
  emit();
}

export function setAdminMod(mod, params = {}) {
  session.adminMod = mod;
  session.view = "admin";
  session.params = params;
  emit();
}

export function currentUser() {
  return db.users.find((u) => u.id === session.userId) || null;
}

export function userById(id) {
  return db.users.find((u) => u.id === id) || null;
}

export function isMember(u) {
  return Boolean(u && u.isMember && u.memberStatus === "approved");
}

export function approvedLeaderApp(u) {
  if (!u) return null;
  return db.leaderApps.find((a) => a.userId === u.id && a.status === "approved") || null;
}

export function isOfficer(u) {
  return Boolean(u && (u.role === "officer" || u.role === "admin") && approvedLeaderApp(u));
}

export function canCreatePost(u) {
  if (!u) return false;
  return u.role === "admin" || Boolean(approvedLeaderApp(u));
}

export function canAccessAdmin(u) {
  return Boolean(u && u.adminRole && ADMIN_ROLES[u.adminRole]);
}

export function hasAdminMod(u, modId) {
  if (!canAccessAdmin(u)) return false;
  if (u.adminRole === "super") return true;
  const list = db.rolePerms?.[u.adminRole] || ADMIN_ROLES[u.adminRole]?.mods || [];
  return list.includes("*") || list.includes(modId);
}

export function addAudit(action, target = "") {
  const actor = currentUser();
  db.auditLogs.unshift({
    id: uid("au"),
    actorId: actor?.id || "system",
    actorName: actor?.name || "System",
    actorRole: actor?.adminRole || actor?.role || "system",
    action,
    target,
    at: Date.now(),
  });
  if (db.auditLogs.length > 300) db.auditLogs.length = 300;
}

export function addNotification(title, body, target = "all", kind = "info") {
  db.notifications.unshift({
    id: uid("nt"),
    title,
    body,
    target,
    kind,
    createdAt: Date.now(),
    readBy: [],
  });
}

export function unreadNotifCount(u) {
  if (!u) return 0;
  return db.notifications.filter((n) => isNotifForUser(n, u) && !(n.readBy || []).includes(u.id)).length;
}

export function isNotifForUser(n, u) {
  if (!u) return false;
  const t = n.target || "all";
  if (t === "all") return true;
  if (t === `user:${u.id}`) return true;
  if (t.startsWith("state:")) return u.location?.state === t.slice(6);
  if (t.startsWith("district:")) return u.location?.district === t.slice(9);
  if (t.startsWith("role:")) {
    const r = t.slice(5);
    return r === "member" ? isMember(u) : r === "officer" ? isOfficer(u) : u.role === r;
  }
  return false;
}

export function markAllNotifsRead() {
  const u = currentUser();
  if (!u) return;
  for (const n of db.notifications) {
    if (isNotifForUser(n, u) && !n.readBy.includes(u.id)) n.readBy.push(u.id);
  }
  emit();
}

// ============================================================================
// AUTHENTICATION (PBKDF2-SHA256 + Duplicate Index + 5-Attempt Lockout)
// ============================================================================
export async function lookupMobile(mobile) {
  const m = cleanMobile(mobile);
  if (!isValidMobile(m)) throw new Error("कृपया 10 अंकों का वैध भारतीय मोबाइल नंबर दर्ज करें।");
  const mHash = await hashMobileIndex(m);
  const existingId = db.mobileIndex?.[mHash];
  const user = existingId ? userById(existingId) : db.users.find((u) => cleanMobile(u.mobile) === m);
  return { mobile: m, exists: Boolean(user), user: user || null };
}

export async function loginWithPin(mobile, pin) {
  const m = cleanMobile(mobile);
  const info = await lookupMobile(m);
  if (!info.user) throw new Error("यह मोबाइल नंबर पंजीकृत नहीं है। कृपया नया पंजीकरण करें।");
  const u = info.user;
  if (u.status === "suspended") throw new Error("आपका खाता अस्थायी रूप से निलंबित है। कृपया सहायता केंद्र से संपर्क करें।");
  if (u.lockedUntil && u.lockedUntil > Date.now()) {
    throw new Error("सुरक्षा कारणों से खाता लॉक है। कृपया कुछ समय बाद प्रयास करें।");
  }

  const ok = await verifyPinHash(pin, u.pinHash);
  if (!ok) {
    u.pinAttempts = (u.pinAttempts || 0) + 1;
    let note = `गलत PIN प्रयास (${u.pinAttempts}/${MAX_PIN_ATTEMPTS})`;
    if (u.pinAttempts >= MAX_PIN_ATTEMPTS) {
      u.lockedUntil = Date.now() + LOCKOUT_MS;
      u.pinAttempts = 0;
      note = "5 गलत प्रयास — 15 मिनट के लिए लॉक";
    }
    db.loginLog.unshift({ id: uid("lg"), userId: u.id, mobile: m, ok: false, note, at: Date.now() });
    emit();
    if (u.lockedUntil > Date.now()) {
      throw new Error("लगातार 5 गलत प्रयास। सुरक्षा के लिए आपका खाता 15 मिनट के लिए लॉक कर दिया गया है।");
    }
    throw new Error(`गलत PIN! शेष प्रयास: ${MAX_PIN_ATTEMPTS - u.pinAttempts}`);
  }

  u.pinAttempts = 0;
  u.lockedUntil = 0;
  db.loginLog.unshift({ id: uid("lg"), userId: u.id, mobile: m, ok: true, note: "सफल लॉगिन (PBKDF2-SHA256)", at: Date.now() });
  session.userId = u.id;
  session.view = "user";
  session.screen = "home";
  emit();
  return u;
}

export async function registerUser({ mobile, name, gotra, bloodGroup, location, pin, confirmPin, joinMembership }) {
  const m = cleanMobile(mobile);
  if (!isValidMobile(m)) throw new Error("वैध 10-अंकीय मोबाइल नंबर दर्ज करें।");
  if (!String(name || "").trim() || name.trim().length < 2) throw new Error("कृपया अपना पूरा नाम दर्ज करें।");
  if (!location?.state || !location?.district) throw new Error("कृपया राज्य और जिला अवश्य चुनें।");
  const pinErr = validatePin(pin, confirmPin, m);
  if (pinErr) throw new Error(pinErr);

  const mHash = await hashMobileIndex(m);
  if (db.mobileIndex[mHash] || db.users.some((u) => cleanMobile(u.mobile) === m)) {
    throw new Error("यह मोबाइल नंबर पहले से पंजीकृत है। डुप्लिकेट खाता बनाने की अनुमति नहीं है।");
  }

  const pHash = await hashPin(pin);
  const id = uid("usr");
  const wantsJoin = Boolean(joinMembership && db.settings.membershipEnabled);
  const autoApprove = Boolean(db.settings.membershipAutoApprove);
  const memberNo = wantsJoin && autoApprove ? `BE-IND-${String(db.nextMemberSeq++).padStart(4, "0")}` : "";

  const newUser = {
    id,
    name: name.trim(),
    mobile: m,
    mobileHash: mHash,
    pinHash: pHash,
    role: wantsJoin && autoApprove ? "member" : "public",
    adminRole: "",
    status: "active",
    isMember: wantsJoin && autoApprove,
    memberNo,
    memberStatus: wantsJoin ? (autoApprove ? "approved" : "pending") : "none",
    memberSince: wantsJoin && autoApprove ? new Date().toLocaleDateString("en-IN") : "",
    gotra: String(gotra || "").trim(),
    bloodGroup: String(bloodGroup || "").trim(),
    bio: "",
    photo: "",
    location: {
      state: location.state,
      district: location.district,
      block: String(location.block || "").trim(),
      localArea: String(location.localArea || "").trim(),
    },
    pinAttempts: 0,
    lockedUntil: 0,
    createdAt: Date.now(),
  };

  db.users.push(newUser);
  db.mobileIndex[mHash] = id;
  db.loginLog.unshift({ id: uid("lg"), userId: id, mobile: m, ok: true, note: "नया पंजीकरण (Hashed PIN)", at: Date.now() });
  addNotification(
    "स्वागत है!",
    wantsJoin && autoApprove
      ? `बधाई ${newUser.name}! आपकी निःशुल्क सदस्यता स्वीकृत हो गई है। सदस्य संख्या: ${memberNo}`
      : `नमस्ते ${newUser.name}, ब्राह्मण एकता में आपका स्वागत है।`,
    `user:${id}`,
    "welcome"
  );
  session.userId = id;
  session.view = "user";
  session.screen = "home";
  emit();
  return newUser;
}

export async function changeOwnPin(oldPin, newPin, confirmPin) {
  const u = currentUser();
  if (!u) throw new Error("कृपया पहले लॉगिन करें।");
  const ok = await verifyPinHash(oldPin, u.pinHash);
  if (!ok) throw new Error("वर्तमान PIN गलत है।");
  const err = validatePin(newPin, confirmPin, u.mobile);
  if (err) throw new Error(err);
  u.pinHash = await hashPin(newPin);
  addAudit("उपयोगकर्ता ने अपना PIN बदला", u.name);
  emit();
}

export async function submitPinResetRequest(mobile, reason) {
  const info = await lookupMobile(mobile);
  if (!info.user) throw new Error("यह मोबाइल नंबर हमारे रिकॉर्ड में नहीं मिला।");
  db.pinRequests.unshift({
    id: uid("pr"),
    userId: info.user.id,
    userName: info.user.name,
    mobile: info.mobile,
    reason: String(reason || "PIN भूल गए").trim(),
    status: "pending",
    tempCodeHint: "",
    createdAt: Date.now(),
  });
  emit();
}

export async function adminResetUserPin(userId, newTempPin, reqId = "") {
  const actor = currentUser();
  if (!hasAdminMod(actor, "security") && !hasAdminMod(actor, "users")) {
    throw new Error("आपको PIN रीसेट करने की अनुमति नहीं है।");
  }
  const target = userById(userId);
  if (!target) throw new Error("उपयोगकर्ता नहीं मिला।");
  const err = validatePin(newTempPin, null, target.mobile);
  if (err) throw new Error(err);
  target.pinHash = await hashPin(newTempPin);
  target.pinAttempts = 0;
  target.lockedUntil = 0;
  if (reqId) {
    const req = db.pinRequests.find((r) => r.id === reqId);
    if (req) req.status = "resolved";
  }
  // MANDATORY AUDIT LOG for every Admin PIN reset
  addAudit(`ADMIN PIN RESET — केवल अस्थायी PIN सेट किया गया (Plain PIN लॉग में नहीं रखा गया)`, `${target.name} (${target.mobile})`);
  addNotification("PIN सुरक्षा सूचना", "प्रशासक द्वारा आपका PIN रीसेट किया गया है। लॉगिन के बाद कृपया नया PIN बदल लें।", `user:${target.id}`, "security");
  emit();
}

export function logout() {
  session.userId = null;
  session.view = "user";
  session.screen = "login";
  session.params = {};
  emit();
}

// ============================================================================
// USER & MEMBERSHIP ACTIONS
// ============================================================================
export function updateProfile(patch) {
  const u = currentUser();
  if (!u) return;
  if (patch.name) u.name = patch.name.trim();
  if (patch.gotra !== undefined) u.gotra = String(patch.gotra).trim();
  if (patch.bloodGroup !== undefined) u.bloodGroup = String(patch.bloodGroup).trim();
  if (patch.bio !== undefined) u.bio = String(patch.bio).trim();
  if (patch.photo !== undefined) u.photo = patch.photo;
  if (patch.location) u.location = { ...u.location, ...patch.location };
  emit();
}

export function applyMembership() {
  const u = currentUser();
  if (!u) return;
  if (!db.settings.membershipEnabled) throw new Error("वर्तमान में नई सदस्यता अस्थायी रूप से बंद है।");
  if (isMember(u)) return;
  if (db.settings.membershipAutoApprove) {
    u.isMember = true;
    u.memberStatus = "approved";
    u.memberNo = u.memberNo || `BE-IND-${String(db.nextMemberSeq++).padStart(4, "0")}`;
    u.memberSince = new Date().toLocaleDateString("en-IN");
    if (u.role === "public") u.role = "member";
    addNotification("सदस्यता स्वीकृत 🎉", `आपकी निःशुल्क सदस्यता स्वीकृत! कार्ड संख्या: ${u.memberNo}`, `user:${u.id}`, "success");
  } else {
    u.memberStatus = "pending";
    addNotification("सदस्यता आवेदन प्राप्त", "आपका आवेदन प्रशासक की स्वीकृति हेतु भेजा गया है।", `user:${u.id}`, "info");
  }
  emit();
}

export function adminUpdateMembership(userId, action) {
  const u = userById(userId);
  if (!u) return;
  if (action === "approve") {
    u.isMember = true;
    u.memberStatus = "approved";
    u.memberNo = u.memberNo || `BE-IND-${String(db.nextMemberSeq++).padStart(4, "0")}`;
    u.memberSince = u.memberSince || new Date().toLocaleDateString("en-IN");
    if (u.role === "public") u.role = "member";
    addAudit("सदस्यता स्वीकृत", `${u.name} (${u.memberNo})`);
    addNotification("सदस्यता स्वीकृत 🎉", `आपकी डिजिटल सदस्यता स्वीकृत हो गई है। संख्या: ${u.memberNo}`, `user:${u.id}`, "success");
  } else if (action === "reject") {
    u.isMember = false;
    u.memberStatus = "rejected";
    addAudit("सदस्यता अस्वीकृत", u.name);
  } else if (action === "suspend") {
    u.status = "suspended";
    addAudit("खाता निलंबित", u.name);
  } else if (action === "activate") {
    u.status = "active";
    u.lockedUntil = 0;
    u.pinAttempts = 0;
    addAudit("खाता पुनः सक्रिय", u.name);
  }
  emit();
}

// ============================================================================
// LEADER / OFFICE BEARER ACTIONS
// ============================================================================
export function submitLeaderApp(data) {
  const u = currentUser();
  if (!u) throw new Error("कृपया पहले लॉगिन करें।");
  if (!isMember(u)) throw new Error("पदाधिकारी आवेदन के लिए पहले निःशुल्क सदस्यता लें।");
  const existing = db.leaderApps.find((a) => a.userId === u.id && (a.status === "pending" || a.status === "info"));
  if (existing) {
    Object.assign(existing, data, { status: "pending", updatedAt: Date.now() });
    emit();
    return existing;
  }
  const app = {
    id: uid("la"),
    userId: u.id,
    userName: u.name,
    mobile: u.mobile,
    designation: data.designation,
    level: data.level,
    location: data.location,
    area: formatLocation(data.location),
    bio: data.bio || "",
    status: "pending",
    officerNo: "",
    adminNote: "",
    createdAt: Date.now(),
    approvedAt: 0,
  };
  db.leaderApps.unshift(app);
  addNotification("पदाधिकारी आवेदन प्राप्त", `${app.designation} पद के लिए आपका आवेदन (${app.id}) समीक्षाधीन है।`, `user:${u.id}`, "info");
  emit();
  return app;
}

export function adminUpdateLeaderApp(appId, status, note = "") {
  const app = db.leaderApps.find((a) => a.id === appId);
  if (!app) return;
  const u = userById(app.userId);
  app.status = status;
  app.adminNote = note;
  if (status === "approved") {
    app.officerNo = app.officerNo || `BE-OFF-${(app.location?.state || "IN").slice(0, 2).toUpperCase()}-${String(db.nextOfficerSeq++).padStart(4, "0")}`;
    app.approvedAt = Date.now();
    if (u) {
      if (u.role !== "admin") u.role = "officer";
      u.officerNo = app.officerNo;
      addNotification("पदाधिकारी नियुक्ति स्वीकृत 🎉", `बधाई! आपको ${app.designation} (${app.area}) नियुक्त किया गया है। नियुक्ति पत्र उपलब्ध है।`, `user:${u.id}`, "success");
    }
  } else if (["rejected", "suspended", "revoked"].includes(status)) {
    if (u && u.role === "officer") u.role = "member";
    if (u) addNotification("पदाधिकारी आवेदन अद्यतन", `आपके आवेदन (${app.designation}) की स्थिति: ${status}। ${note}`, `user:${u.id}`, "warning");
  } else if (status === "info" && u) {
    addNotification("अतिरिक्त जानकारी अपेक्षित", `${app.designation} आवेदन: ${note}`, `user:${u.id}`, "info");
  }
  addAudit(`पदाधिकारी आवेदन → ${status}`, `${app.userName} (${app.designation})`);
  emit();
}

export function submitLeaderRequest(type, note) {
  const u = currentUser();
  if (!u) return;
  db.leaderRequests.unshift({
    id: uid("lr"),
    userId: u.id,
    userName: u.name,
    type,
    note,
    status: "open",
    reply: "",
    createdAt: Date.now(),
  });
  emit();
}

// ============================================================================
// POSTS, LIKES, COMMENTS & REPLIES
// ============================================================================
export function createPost({ title, body, image, videoUrl, videoType, kind = "post" }) {
  const u = currentUser();
  if (!canCreatePost(u)) throw new Error("पोस्ट बनाने के लिए स्वीकृत पदाधिकारी होना आवश्यक है।");
  const la = approvedLeaderApp(u);
  const needsReview = u.role !== "admin" && db.settings.leaderPostReviewRequired;
  const post = {
    id: uid("pst"),
    authorId: u.id,
    authorName: u.name,
    authorRole: u.role === "admin" ? "केंद्रीय कार्यालय" : `${la?.designation || "पदाधिकारी"} · ${u.location?.district || ""}`,
    kind,
    title: String(title || "").trim(),
    body: String(body || "").trim(),
    image: image || "",
    videoUrl: videoUrl || "",
    videoType: videoType || "",
    status: needsReview ? "pending" : "published",
    pinned: false,
    likes: [],
    comments: [],
    reports: [],
    createdAt: Date.now(),
  };
  db.posts.unshift(post);
  addAudit("नई पोस्ट बनाई", post.title || post.id);
  emit();
  return post;
}

export function toggleLike(postId) {
  const u = currentUser();
  if (!u) return;
  const p = db.posts.find((x) => x.id === postId);
  if (!p) return;
  const idx = p.likes.indexOf(u.id);
  if (idx >= 0) p.likes.splice(idx, 1);
  else p.likes.push(u.id);
  emit();
}

export function addComment(postId, text, parentId = "") {
  const u = currentUser();
  if (!u) return;
  const p = db.posts.find((x) => x.id === postId);
  if (!p || !String(text || "").trim()) return;
  p.comments.push({
    id: uid("cm"),
    userId: u.id,
    name: u.name,
    text: String(text).trim(),
    parentId,
    hidden: false,
    removed: false,
    createdAt: Date.now(),
  });
  emit();
}

export function reportPost(postId, reason = "अनुचित सामग्री") {
  const u = currentUser();
  const p = db.posts.find((x) => x.id === postId);
  if (!p || !u) return;
  p.reports = p.reports || [];
  if (!p.reports.some((r) => r.userId === u.id)) {
    p.reports.push({ userId: u.id, reason, at: Date.now() });
  }
  emit();
}

export function deletePost(postId) {
  const p = db.posts.find((x) => x.id === postId);
  if (!p) return;
  const u = currentUser();
  if (p.authorId !== u?.id && !hasAdminMod(u, "posts") && !hasAdminMod(u, "moderation")) return;
  db.posts = db.posts.filter((x) => x.id !== postId);
  addAudit("पोस्ट हटाई", p.title || p.id);
  emit();
}

// ============================================================================
// COMPLAINTS / REPORTS
// ============================================================================
export function submitReport({ category, subject, description }) {
  const u = currentUser();
  if (!u) throw new Error("कृपया पहले लॉगिन करें।");
  const rpt = {
    id: `BE-RPT-${db.nextReportSeq++}`,
    userId: u.id,
    userName: u.name,
    category,
    subject: String(subject || "").trim(),
    description: String(description || "").trim(),
    location: formatLocation(u.location),
    status: "pending",
    adminNote: "",
    createdAt: Date.now(),
  };
  db.reports.unshift(rpt);
  addNotification("शिकायत दर्ज", `आपकी शिकायत (${rpt.id}) प्राप्त हो गई है।`, `user:${u.id}`, "info");
  emit();
  return rpt;
}

export function adminUpdateReport(id, status, adminNote) {
  const r = db.reports.find((x) => x.id === id);
  if (!r) return;
  r.status = status;
  r.adminNote = adminNote;
  addNotification("शिकायत अद्यतन", `${r.id}: स्थिति अब "${status}" है। ${adminNote}`, `user:${r.userId}`, "info");
  addAudit(`शिकायत → ${status}`, r.id);
  emit();
}

// ============================================================================
// MUTATE HELPER FOR ADMIN CRUD & SETTINGS
// ============================================================================
export function mutate(fn, auditMsg = "", auditTarget = "") {
  fn(db);
  if (auditMsg) addAudit(auditMsg, auditTarget);
  emit();
}

export function verifyByCode(code) {
  const q = String(code || "").trim().toUpperCase();
  if (!q) return null;
  const la = db.leaderApps.find((a) => (a.officerNo || "").toUpperCase() === q && a.status === "approved");
  if (la) {
    const u = userById(la.userId);
    return { valid: true, type: "पदाधिकारी / नियुक्ति पत्र", code: la.officerNo, name: la.userName, designation: la.designation, area: la.area, since: la.approvedAt ? new Date(la.approvedAt).toLocaleDateString("en-IN") : "", memberNo: u?.memberNo || "" };
  }
  const u = db.users.find((x) => (x.memberNo || "").toUpperCase() === q && x.isMember && x.memberStatus === "approved");
  if (u) {
    return { valid: true, type: "निःशुल्क सदस्यता कार्ड", code: u.memberNo, name: u.name, designation: "सक्रिय सदस्य", area: formatLocation(u.location), since: u.memberSince, memberNo: u.memberNo };
  }
  return { valid: false, code: q };
}

export function exportFullBackupJson() {
  return JSON.stringify(
    {
      app: "BRAHMIN EKTA",
      version: 2,
      exportedAt: new Date().toISOString(),
      note: "All PINs are stored as PBKDF2-SHA256 salted hashes — zero plain-text credentials.",
      data: db,
    },
    null,
    2
  );
}

export function exportUsersCsv() {
  const head = ["MemberNo", "Name", "Mobile", "Role", "Status", "Gotra", "State", "District", "Block", "LocalArea"];
  const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = db.users.map((u) =>
    [u.memberNo, u.name, u.mobile, u.role, u.status, u.gotra, u.location?.state, u.location?.district, u.location?.block, u.location?.localArea]
      .map(escCsv)
      .join(",")
  );
  return [head.join(","), ...rows].join("\n");
}
