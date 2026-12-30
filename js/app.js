/* ============================================================================
   BRAHMIN EKTA (ब्राह्मण एकता) — Main Application Controller
   Wires: 28 User Screens + QR Verify + 28 Admin Modules + Real PWA Install
   + All India Location Cascade + Canvas QR/PDF Engine + Web Crypto Auth
   ============================================================================ */

import { esc, uid, cleanMobile } from "./utils/crypto.js";
import { uploadImageWithGuard, parseYouTubeId, parseFacebookVideoUrl, formatBytes } from "./utils/media.js";
import {
  renderIdCardCanvas,
  renderAppointmentLetterCanvas,
  renderSharePosterCanvas,
  downloadCanvasPng,
  downloadCanvasPdf,
} from "./utils/docs.js";
import { getDistrictsForState, getBlocksForDistrict, formatLocation } from "./data/india-locations.js";
import {
  initStore,
  subscribe,
  getDb,
  getSession,
  navigate,
  setView,
  setAdminMod,
  currentUser,
  isMember,
  approvedLeaderApp,
  canAccessAdmin,
  hasAdminMod,
  lookupMobile,
  loginWithPin,
  registerUser,
  changeOwnPin,
  submitPinResetRequest,
  adminResetUserPin,
  setupFirstSuperAdmin,
  logout,
  updateProfile,
  applyMembership,
  adminUpdateMembership,
  submitLeaderApp,
  adminUpdateLeaderApp,
  submitLeaderRequest,
  createPost,
  toggleLike,
  addComment,
  reportPost,
  deletePost,
  submitReport,
  adminUpdateReport,
  markAllNotifsRead,
  mutate,
  resetDemoDatabase,
  exportFullBackupJson,
  exportUsersCsv,
  setOnlineStatus,
  isCloudMode,
  verifyByCodeCloud,
  subscribePostComments,
  updateBanner,
  updateDesignation,
  updatePostFields,
  updateCommentStatus,
  syncCloudDoc,
  deleteCloudDoc,
  syncPublicSettings,
  importBackupJson,
  migrateLocalToCloud,
} from "./services/store.js";

import {
  modeStripHtml,
  headerHtml,
  bottomNavHtml,
  installGuideModalHtml,
  bannerModalHtml,
} from "./components/ui.js";
import { renderSplash, renderLogin, renderPin, renderNewPin, renderRegister, renderUpdatePin, renderAdminLogin } from "./screens/auth.js";
import { renderHome, renderNotifications, renderPostDetail, renderCreatePost, renderMyList } from "./screens/home.js";
import { renderProfile, renderAccount, renderMembership, renderEditProfile, renderSettings, renderHelp } from "./screens/profile.js";
import { renderIdCard, renderOfficerCard, renderAppointment, renderRoleHelp, renderVerify } from "./screens/cards.js";
import { renderLeaders, renderLeaderApply, renderLeaderReview, renderLeaderSuccess, renderLeaderContact } from "./screens/leaders.js";
import { renderReports, renderReportForm } from "./screens/reports.js";
import { renderAdminPanel } from "./admin/admin.js";

// Runtime UI state (ephemeral)
let ui = {
  slideIdx: 0,
  playingVideoId: "",
  adminDrawerOpen: false,
  leaderDraft: null,
  modal: null, // { type: 'install' | 'banner' | 'share', data? }
  deferredPrompt: null,
  isInstalled: false,
  isIos: /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream,
  lastTimer: null,
};

// Detect standalone installed PWA mode
function checkInstalled() {
  ui.isInstalled =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true ||
    document.referrer.includes("android-app://");
}

function toast(msg, ms = 3200) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = "be-toast";
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 220);
  }, ms);
}

function downloadText(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function readLocationFromForm(form, prefix) {
  const fd = new FormData(form);
  return {
    state: String(fd.get(`${prefix}_state`) || "").trim(),
    district: String(fd.get(`${prefix}_district`) || "").trim(),
    block: String(fd.get(`${prefix}_block`) || "").trim(),
    localArea: String(fd.get(`${prefix}_localArea`) || "").trim(),
  };
}

// ============================================================================
// REAL PWA REGISTRATION & INSTALL PROMPT HANDLING
// ============================================================================
function setupPwa() {
  checkInstalled();
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js")
        .then(() => {
          console.log("[BRAHMIN EKTA] Service Worker registered.");
        })
        .catch((err) => {
          console.warn("[BRAHMIN EKTA] Service Worker note:", err?.message || err);
        });
    });
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    ui.deferredPrompt = e;
    console.log("[BRAHMIN EKTA] Real PWA beforeinstallprompt captured!");
    renderApp();
  });

  window.addEventListener("appinstalled", () => {
    ui.deferredPrompt = null;
    ui.isInstalled = true;
    ui.modal = null;
    toast("🎉 बधाई! ब्राह्मण एकता ऐप सफलतापूर्वक इंस्टॉल हो गया।");
    renderApp();
  });

  window.matchMedia("(display-mode: standalone)").addEventListener("change", () => {
    checkInstalled();
    renderApp();
  });
}

async function triggerRealInstall() {
  if (ui.deferredPrompt) {
    ui.deferredPrompt.prompt();
    const { outcome } = await ui.deferredPrompt.userChoice;
    if (outcome === "accepted") {
      toast("इंस्टॉलेशन प्रारंभ हुआ...");
    } else {
      toast("आप कभी भी हेडर के Install बटन से इंस्टॉल कर सकते हैं।");
    }
    ui.deferredPrompt = null;
    ui.modal = null;
    renderApp();
  } else {
    ui.modal = { type: "install" };
    renderModal();
  }
}

// ============================================================================
// RENDER ENGINE
// ============================================================================
function renderScreen(screen, params) {
  switch (screen) {
    case "splash": return renderSplash();
    case "login": return renderLogin();
    case "pin": return renderPin(params);
    case "newpin": return renderNewPin(params);
    case "register": return renderRegister(params);
    case "upin": return renderUpdatePin();
    case "adminlogin": return renderAdminLogin();
    case "home": return renderHome({ slideIdx: ui.slideIdx, playingVideoId: ui.playingVideoId });
    case "notifications": return renderNotifications();
    case "post": return renderPostDetail(params, ui.playingVideoId);
    case "create": return renderCreatePost();
    case "mylist": return renderMyList();
    case "profile": return renderProfile();
    case "account": return renderAccount();
    case "membership": return renderMembership();
    case "editprofile": return renderEditProfile(params);
    case "settings": return renderSettings();
    case "help": return renderHelp();
    case "idcard": return renderIdCard();
    case "officercard": return renderOfficerCard();
    case "appointment": return renderAppointment();
    case "rolehelp": return renderRoleHelp(params.kind || "member");
    case "verify": return renderVerify(params);
    case "leaders": return renderLeaders(params);
    case "lapply": return renderLeaderApply({ ...params, draft: ui.leaderDraft || {} });
    case "lreview": return renderLeaderReview({ draft: ui.leaderDraft });
    case "lsuccess": return renderLeaderSuccess(params);
    case "lcontact": return renderLeaderContact();
    case "reports": return renderReports();
    case "report": return renderReportForm();
    default: return renderHome({ slideIdx: ui.slideIdx, playingVideoId: ui.playingVideoId });
  }
}

function renderModal() {
  const root = document.getElementById("modal-root");
  if (!root) return;
  if (!ui.modal) {
    root.innerHTML = "";
    return;
  }
  if (ui.modal.type === "install") {
    root.innerHTML = installGuideModalHtml({
      canPrompt: Boolean(ui.deferredPrompt),
      isIos: ui.isIos,
      isInstalled: ui.isInstalled,
    });
  } else if (ui.modal.type === "banner") {
    root.innerHTML = bannerModalHtml(ui.modal.data);
  } else if (ui.modal.type === "share") {
    const db = getDb();
    const shareUrl = db.settings.appDownloadUrl || window.location.origin + window.location.pathname;
    const msg = `${db.settings.shareMessage}\n${shareUrl}`;
    root.innerHTML = `
      <div class="be-modal-backdrop" data-act="close-modal">
        <div class="be-modal" role="dialog" aria-modal="true" data-stop-prop>
          <div class="be-modal__head">
            <h3>📤 ब्राह्मण एकता शेयर पोस्टर</h3>
            <button type="button" class="be-modal__close" data-act="close-modal">×</button>
          </div>
          <div class="be-modal__body be-card-preview">
            <canvas id="canvas-share-poster" width="720" height="960" style="max-width:300px;width:100%"></canvas>
            <p class="be-hint" style="text-align:center">${esc(db.settings.shareMessage)}</p>
          </div>
          <div class="be-modal__foot">
            <button type="button" class="be-btn be-btn--primary be-btn--sm" data-act="dl-poster">पोस्टर डाउनलोड (PNG)</button>
            <a class="be-btn be-btn--green be-btn--sm" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp पर भेजें</a>
            <button type="button" class="be-btn be-btn--sm" data-act="copy-share-link">लिंक कॉपी करें</button>
          </div>
        </div>
      </div>
    `;
    const c = document.getElementById("canvas-share-poster");
    if (c) renderSharePosterCanvas(c, { message: db.settings.shareMessage, url: shareUrl });
  }
}

async function hydrateCanvases(screen) {
  const u = currentUser();
  const verifyBase = window.location.origin && window.location.origin !== "null" ? window.location.origin : "https://brahminekta.app";
  if (screen === "idcard" && u && isMember(u)) {
    const c = document.getElementById("canvas-member-card");
    if (c) await renderIdCardCanvas(c, u, { isOfficer: false, verifyBaseUrl: verifyBase });
  } else if (screen === "officercard" && u) {
    const la = approvedLeaderApp(u);
    const c = document.getElementById("canvas-officer-card");
    if (c && la) await renderIdCardCanvas(c, u, { isOfficer: true, leaderApp: la, verifyBaseUrl: verifyBase });
  } else if (screen === "appointment" && u) {
    const la = approvedLeaderApp(u);
    const c = document.getElementById("canvas-appt-letter");
    if (c && la) await renderAppointmentLetterCanvas(c, u, la, verifyBase);
  }
}

function renderApp() {
  const root = document.getElementById("app");
  if (!root) return;
  const s = getSession();
  const u = currentUser();
  const isPublicScreen = ["splash", "login", "pin", "newpin", "register", "adminlogin", "verify"].includes(s.screen);
  if (!u && !isPublicScreen) {
    s.screen = "login";
  }
  const isAuthScreen = !u && ["splash", "login", "pin", "newpin", "register", "adminlogin"].includes(s.screen);
  const view = canAccessAdmin(u) && s.view === "admin" ? "admin" : "user";

  root.innerHTML = `
    ${modeStripHtml(view)}
    ${headerHtml({ screen: s.screen, view, isInstalled: ui.isInstalled })}
    <main class="be-main ${view === "admin" ? "is-admin" : isAuthScreen ? "is-auth" : ""}">
      ${
        view === "admin"
          ? renderAdminPanel({ activeMod: s.adminMod, drawerOpen: ui.adminDrawerOpen, params: s.params })
          : renderScreen(s.screen, s.params)
      }
    </main>
    ${view === "user" && u && !isAuthScreen ? bottomNavHtml(s.screen) : ""}
  `;

  renderModal();
  if (view === "user") {
    hydrateCanvases(s.screen);
  }
}

// ============================================================================
// GLOBAL CLICK DELEGATION
// ============================================================================
document.addEventListener("click", async (e) => {
  const stopEl = e.target.closest("[data-stop-prop]");
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  if (btn.classList.contains("be-modal-backdrop") && stopEl) return;

  const act = btn.dataset.act;
  const db = getDb();

  try {
    switch (act) {
      case "nav": {
        const scr = btn.dataset.screen;
        const p = {};
        if (btn.dataset.mobile) p.mobile = btn.dataset.mobile;
        if (btn.dataset.code) p.code = btn.dataset.code;
        if (btn.dataset.keepDraft) p.draft = ui.leaderDraft;
        ui.playingVideoId = "";
        navigate(scr, p, "user");
        break;
      }
      case "set-view":
        setView(btn.dataset.view);
        break;
      case "admin-mod":
        ui.adminDrawerOpen = false;
        setAdminMod(btn.dataset.mod);
        break;
      case "toggle-admin-drawer":
        ui.adminDrawerOpen = !ui.adminDrawerOpen;
        renderApp();
        break;
      case "pwa-install":
        if (ui.deferredPrompt && !ui.isInstalled) {
          await triggerRealInstall();
        } else {
          ui.modal = { type: "install" };
          renderModal();
        }
        break;
      case "pwa-prompt-now":
        await triggerRealInstall();
        break;
      case "close-modal":
        ui.modal = null;
        renderModal();
        break;
      case "fill-demo": {
        const m = btn.dataset.mobile;
        const info = await lookupMobile(m);
        navigate("pin", { mobile: m, userName: info.user?.name || "", lockedUntil: info.user?.lockedUntil || 0 });
        setTimeout(() => {
          const inp = document.getElementById("pin-input");
          if (inp) inp.value = btn.dataset.pin || "";
        }, 60);
        break;
      }
      case "fill-admin-demo": {
        const mEl = document.getElementById("adm-mobile");
        const pEl = document.getElementById("adm-pin");
        if (mEl) mEl.value = btn.dataset.mobile || "";
        if (pEl) pEl.value = btn.dataset.pin || "";
        break;
      }
      case "logout":
        logout();
        toast("आप सफलतापूर्वक लॉगआउट हो गए।");
        break;
      case "slide-prev": {
        const len = Math.max(1, db.banners.filter((b) => b.placement === "carousel" && b.active).length);
        ui.slideIdx = (ui.slideIdx - 1 + len) % len;
        renderApp();
        break;
      }
      case "slide-next": {
        const len = Math.max(1, db.banners.filter((b) => b.placement === "carousel" && b.active).length);
        ui.slideIdx = (ui.slideIdx + 1) % len;
        renderApp();
        break;
      }
      case "slide-go":
        ui.slideIdx = Number(btn.dataset.idx) || 0;
        renderApp();
        break;
      case "open-banner": {
        const b = db.banners.find((x) => x.id === btn.dataset.id);
        if (b) { ui.modal = { type: "banner", data: b }; renderModal(); }
        break;
      }
      case "join-membership":
        applyMembership();
        toast(db.settings.membershipAutoApprove ? "🎉 बधाई! आपकी निःशुल्क सदस्यता सक्रिय हो गई!" : "आपका सदस्यता आवेदन जमा हुआ।");
        break;
      case "mark-all-read":
        markAllNotifsRead();
        toast("सभी सूचनाएँ पढ़ी हुई चिह्नित की गईं।");
        break;
      case "play-video":
        ui.playingVideoId = btn.dataset.id;
        renderApp();
        break;
      case "like-post":
        toggleLike(btn.dataset.id);
        break;
      case "open-post":
        subscribePostComments(btn.dataset.id);
        navigate("post", { postId: btn.dataset.id });
        break;
      case "reply-comment":
        subscribePostComments(btn.dataset.post);
        navigate("post", { postId: btn.dataset.post, replyTo: btn.dataset.cid });
        break;
      case "cancel-reply":
        navigate("post", { postId: getSession().params.postId });
        break;
      case "report-post":
        reportPost(btn.dataset.id);
        toast("पोस्ट समीक्षा के लिए एडमिन मॉडरेशन क्यू में भेजी गई।");
        break;
      case "delete-post":
        if (confirm("क्या आप यह पोस्ट हमेशा के लिए हटाना चाहते हैं?")) {
          deletePost(btn.dataset.id);
          toast("पोस्ट हटाई गई।");
        }
        break;
      case "share-post": {
        const p = db.posts.find((x) => x.id === btn.dataset.id);
        if (p) {
          const text = `🚩 ${p.title}\n${p.body.slice(0, 140)}...\n— ब्राह्मण एकता`;
          if (navigator.share) {
            navigator.share({ title: p.title, text }).catch(() => {});
          } else {
            navigator.clipboard?.writeText(text);
            toast("पोस्ट संदेश क्लिपबोर्ड पर कॉपी हुआ!");
          }
        }
        break;
      }
      case "share-app":
        ui.modal = { type: "share" };
        renderModal();
        break;
      case "dl-poster": {
        const c = document.getElementById("canvas-share-poster");
        if (c) downloadCanvasPng(c, "Brahmin-Ekta-Share-Poster.png");
        toast("पोस्टर डाउनलोड हुआ!");
        break;
      }
      case "copy-share-link": {
        const url = db.settings.appDownloadUrl || window.location.href;
        await navigator.clipboard?.writeText(`${db.settings.shareMessage}\n${url}`);
        toast("ऐप लिंक और संदेश कॉपी हो गया!");
        break;
      }
      case "dl-card-png": {
        const k = btn.dataset.kind;
        const map = { member: ["canvas-member-card", "Brahmin-Ekta-Member-ID.png"], officer: ["canvas-officer-card", "Brahmin-Ekta-Officer-ID.png"], appointment: ["canvas-appt-letter", "Brahmin-Ekta-Appointment-Letter.png"] };
        const [cid, fname] = map[k];
        const c = document.getElementById(cid);
        if (c) { downloadCanvasPng(c, fname); toast(`${fname} डाउनलोड शुरू हुआ!`); }
        break;
      }
      case "dl-card-pdf": {
        const k = btn.dataset.kind;
        const map = { member: ["canvas-member-card", "Brahmin-Ekta-Member-ID.pdf", true], officer: ["canvas-officer-card", "Brahmin-Ekta-Officer-ID.pdf", true], appointment: ["canvas-appt-letter", "Brahmin-Ekta-Appointment-Letter.pdf", false] };
        const [cid, fname, land] = map[k];
        const c = document.getElementById(cid);
        if (c) { downloadCanvasPdf(c, fname, land); toast(`${fname} PDF डाउनलोड हुआ!`); }
        break;
      }
      case "confirm-leader-app": {
        if (!ui.leaderDraft) break;
        const app = submitLeaderApp(ui.leaderDraft);
        ui.leaderDraft = null;
        navigate("lsuccess", { app });
        toast("🎉 पदाधिकारी आवेदन जमा हुआ!");
        break;
      }
      case "reset-demo":
        if (confirm("क्या आप लोकल डेमो डेटाबेस को प्रारंभिक स्थिति में रीसेट करना चाहते हैं?")) {
          await resetDemoDatabase();
          toast("लोकल डेटाबेस रीसेट हो गया।");
        }
        break;
      // ---- ADMIN ACTIONS ----
      case "adm-mem":
        adminUpdateMembership(btn.dataset.id, btn.dataset.status);
        toast("उपयोगकर्ता स्थिति अपडेट हुई।");
        break;
      case "adm-ltab":
        setAdminMod("leaders", { tab: btn.dataset.tab });
        break;
      case "adm-lapp": {
        const note = btn.dataset.status === "info" ? (prompt("आवेदक से क्या जानकारी माँगनी है?") || "कृपया अतिरिक्त विवरण साझा करें।") : "";
        adminUpdateLeaderApp(btn.dataset.id, btn.dataset.status, note);
        toast("पदाधिकारी आवेदन अपडेट हुआ।");
        break;
      }
      case "adm-edit-desig":
        setAdminMod("designations", { editDesigId: btn.dataset.id });
        break;
      case "adm-toggle-desig": {
        const x = db.designations.find((z) => z.id === btn.dataset.id);
        if (x) updateDesignation(x.id, { active: !x.active });
        break;
      }
      case "adm-del-desig":
        mutate((d) => { d.designations = d.designations.filter((z) => z.id !== btn.dataset.id); }, "पदनाम हटाया", btn.dataset.id);
        deleteCloudDoc("designations", btn.dataset.id);
        toast("पदनाम हटाया गया।");
        break;
      case "adm-del-loc": {
        const removed = db.customLocations?.[Number(btn.dataset.idx)];
        mutate((d) => { d.customLocations.splice(Number(btn.dataset.idx), 1); }, "कस्टम क्षेत्र हटाया");
        if (removed) {
          const id = `${removed.state}_${removed.district}_${removed.block || "all"}`.replace(/\W+/g, "_").toLowerCase();
          deleteCloudDoc("customLocations", id);
        }
        toast("कस्टम क्षेत्र हटाया गया।");
        break;
      }
      case "adm-edit-banner":
        setAdminMod("banners", { editBannerId: btn.dataset.id });
        break;
      case "adm-toggle-banner": {
        const b = db.banners.find((x) => x.id === btn.dataset.id);
        if (b) updateBanner(b.id, { active: !b.active });
        break;
      }
      case "adm-del-banner":
        mutate((d) => { d.banners = d.banners.filter((x) => x.id !== btn.dataset.id); }, "बैनर हटाया", btn.dataset.id);
        deleteCloudDoc("banners", btn.dataset.id);
        toast("बैनर हटाया गया।");
        break;
      case "adm-pin-post": {
        const p = db.posts.find((x) => x.id === btn.dataset.id);
        if (p) updatePostFields(p.id, { pinned: !p.pinned });
        break;
      }
      case "adm-toggle-post": {
        const p = db.posts.find((x) => x.id === btn.dataset.id);
        if (p) updatePostFields(p.id, { status: p.status === "published" ? "hidden" : "published" });
        break;
      }
      case "adm-toggle-cmt":
        updateCommentStatus(btn.dataset.pid, btn.dataset.cid, "toggle");
        break;
      case "adm-rm-cmt":
        updateCommentStatus(btn.dataset.pid, btn.dataset.cid, "remove");
        break;
      case "adm-toggle-setting": {
        const key = btn.dataset.key;
        mutate((d) => { d.settings[key] = !d.settings[key]; }, `सेटिंग ${key} बदली`);
        syncPublicSettings();
        toast("सेटिंग अपडेट हुई।");
        break;
      }
      case "adm-role-perm": {
        const role = btn.dataset.role;
        const modid = btn.dataset.modid;
        mutate((d) => {
          d.rolePerms[role] = d.rolePerms[role] || [];
          const idx = d.rolePerms[role].indexOf(modid);
          if (idx >= 0) d.rolePerms[role].splice(idx, 1);
          else d.rolePerms[role].push(modid);
        }, `RBAC बदला: ${role} → ${modid}`);
        syncCloudDoc("rolePerms", role, { mods: db.rolePerms[role] });
        break;
      }
      case "adm-migrate-cloud": {
        if (!confirm("क्या आप स्थानीय बैनर, पदनाम, पोस्ट, कमेंट्स व पब्लिक सेटिंग्स Firebase Spark Firestore में माइग्रेट करना चाहते हैं?")) break;
        btn.disabled = true;
        try {
          const count = await migrateLocalToCloud();
          toast(`✅ सफलतापूर्वक ${count} डॉक्यूमेंट्स Firestore में माइग्रेट हुए!`);
        } finally {
          btn.disabled = false;
        }
        break;
      }
      case "export-json":
        downloadText("brahmin-ekta-backup.json", exportFullBackupJson(), "application/json");
        toast("पूर्ण JSON बैकअप डाउनलोड हुआ!");
        break;
      case "export-csv":
        downloadText("brahmin-ekta-members.csv", exportUsersCsv(), "text/csv;charset=utf-8");
        toast("सदस्य सूची CSV डाउनलोड हुई!");
        break;
    }
  } catch (err) {
    toast(err?.message || "त्रुटि आई, कृपया पुनः प्रयास करें।");
  }
});

// ============================================================================
// CASCADING ALL INDIA LOCATION DROPDOWN HANDLER
// ============================================================================
document.addEventListener("change", (e) => {
  const sel = e.target.closest("[data-loc-change]");
  if (!sel) return;
  const prefix = sel.dataset.prefix;
  const db = getDb();
  const stateEl = document.getElementById(`${prefix}-state`);
  const distEl = document.getElementById(`${prefix}-district`);
  const blockEl = document.getElementById(`${prefix}-block`);
  const areaEl = document.getElementById(`${prefix}-area`);
  const blockListEl = document.getElementById(`${prefix}-blocks-list`);
  if (!stateEl || !distEl) return;

  if (sel.dataset.locChange === "state") {
    const st = stateEl.value;
    const districts = st ? getDistrictsForState(st, db.customLocations || []) : [];
    distEl.disabled = !st;
    distEl.value = "";
    distEl.innerHTML = `<option value="">${st ? "— जिला चुनें —" : "पहले राज्य चुनें"}</option>` +
      districts.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
    if (blockEl) blockEl.value = "";
    if (areaEl) areaEl.value = "";
    if (blockListEl) blockListEl.innerHTML = "";
  } else if (sel.dataset.locChange === "district") {
    if (blockEl) blockEl.value = "";
    if (areaEl) areaEl.value = "";
    if (blockListEl) {
      const blocks = getBlocksForDistrict(stateEl.value, distEl.value, db.customLocations || []);
      blockListEl.innerHTML = blocks.map((b) => `<option value="${esc(b)}"></option>`).join("");
    }
  }
});

// ============================================================================
// FORM SUBMISSIONS
// ============================================================================
document.addEventListener("submit", async (e) => {
  const form = e.target.closest("form[data-form]");
  if (!form) return;
  e.preventDefault();
  const type = form.dataset.form;
  const fd = new FormData(form);
  const db = getDb();

  try {
    switch (type) {
      case "mobile-lookup": {
        const res = await lookupMobile(fd.get("mobile"));
        if (res.exists) {
          navigate("pin", { mobile: res.mobile, userName: res.user.name, lockedUntil: res.user.lockedUntil || 0 });
        } else {
          navigate("register", { mobile: res.mobile });
        }
        break;
      }
      case "pin-login": {
        await loginWithPin(fd.get("mobile"), fd.get("pin"));
        toast("🙏 स्वागत है! सफलतापूर्वक लॉगिन हुआ।");
        break;
      }
      case "admin-first-setup": {
        const location = readLocationFromForm(form, "saloc");
        await setupFirstSuperAdmin({
          name: fd.get("name"),
          mobile: fd.get("mobile"),
          pin: fd.get("pin"),
          confirmPin: fd.get("confirmPin"),
          location,
        });
        toast("🎉 प्रथम Super Admin खाता बन गया! Admin Console खुला।");
        break;
      }
      case "admin-login": {
        const adm = await loginWithPin(fd.get("mobile"), fd.get("pin"));
        if (!canAccessAdmin(adm)) {
          logout();
          throw new Error("⛔ इस खाते को Admin Panel की अनुमति नहीं है।");
        }
        setAdminMod("dashboard");
        toast("🛡️ Admin Console में स्वागत है!");
        break;
      }
      case "register": {
        const location = readLocationFromForm(form, "regloc");
        await registerUser({
          mobile: fd.get("mobile"),
          name: fd.get("name"),
          gotra: fd.get("gotra"),
          bloodGroup: fd.get("bloodGroup"),
          location,
          pin: fd.get("pin"),
          confirmPin: fd.get("confirmPin"),
          joinMembership: form.querySelector('[name="joinMembership"]')?.checked,
        });
        toast("🎉 पंजीकरण सफल! ब्राह्मण एकता में आपका स्वागत है।");
        break;
      }
      case "pin-reset-req":
        await submitPinResetRequest(fd.get("mobile"), fd.get("reason"));
        toast("PIN रीसेट अनुरोध Admin Security Queue में भेज दिया गया।");
        navigate("login");
        break;
      case "change-pin":
        await changeOwnPin(fd.get("oldPin"), fd.get("newPin"), fd.get("confirmPin"));
        toast("✅ आपका सुरक्षा PIN सफलतापूर्वक अपडेट हुआ।");
        navigate("account");
        break;
      case "edit-profile": {
        const location = readLocationFromForm(form, "eploc");
        let photo = undefined;
        const f = form.querySelector('[name="photoFile"]')?.files?.[0];
        if (f) {
          const up = await uploadImageWithGuard(f, db.settings.uploadCfg, (used) => {
            mutate((d) => { d.settings.uploadCfg.usedMbThisMonth = used; });
          });
          photo = up.url;
          toast(`फ़ोटो तैयार (${formatBytes(up.compressedBytes)} — ${up.provider})`);
        }
        updateProfile({
          name: fd.get("name"),
          gotra: fd.get("gotra"),
          bloodGroup: fd.get("bloodGroup"),
          bio: fd.get("bio"),
          location,
          ...(photo !== undefined ? { photo } : {}),
        });
        toast("प्रोफ़ाइल सुरक्षित हो गया!");
        navigate("profile");
        break;
      }
      case "verify-code": {
        const code = String(fd.get("code") || "").trim();
        const cloudResult = await verifyByCodeCloud(code);
        navigate("verify", { code, cloudResult });
        break;
      }
      case "filter-leaders":
        navigate("leaders", { q: fd.get("q"), state: fd.get("state"), level: fd.get("level") });
        break;
      case "leader-apply": {
        const location = readLocationFromForm(form, "laloc");
        ui.leaderDraft = {
          designation: String(fd.get("designation") || ""),
          level: String(fd.get("level") || "District"),
          location,
          area: formatLocation(location),
          bio: String(fd.get("bio") || "").trim(),
        };
        navigate("lreview");
        break;
      }
      case "leader-request":
        submitLeaderRequest(fd.get("type"), fd.get("note"));
        toast("आपका अनुरोध केंद्रीय कार्यालय को भेजा गया।");
        form.reset();
        break;
      case "submit-report": {
        const r = submitReport({
          category: fd.get("category"),
          subject: fd.get("subject"),
          description: fd.get("description"),
        });
        toast(`शिकायत दर्ज हुई: ${r.id}`);
        navigate("reports");
        break;
      }
      case "add-comment":
        addComment(fd.get("postId"), fd.get("text"), fd.get("parentId") || "");
        navigate("post", { postId: fd.get("postId") });
        toast("कमेंट जोड़ा गया!");
        break;
      case "create-post": {
        let image = "";
        const f = form.querySelector('[name="imageFile"]')?.files?.[0];
        if (f) {
          const up = await uploadImageWithGuard(f, db.settings.uploadCfg, (used) => {
            mutate((d) => { d.settings.uploadCfg.usedMbThisMonth = used; });
          });
          image = up.url;
        }
        const vUrl = String(fd.get("videoUrl") || "").trim();
        const yt = parseYouTubeId(vUrl);
        const fb = !yt ? parseFacebookVideoUrl(vUrl) : "";
        if (vUrl && !yt && !fb) throw new Error("कृपया वैध YouTube या Facebook वीडियो लिंक दर्ज करें।");
        const p = createPost({
          kind: fd.get("kind"),
          title: fd.get("title"),
          body: fd.get("body"),
          image,
          videoUrl: vUrl,
          videoType: yt ? "youtube" : fb ? "facebook" : "",
        });
        toast(p.status === "pending" ? "पोस्ट समीक्षा हेतु Admin को भेजी गई।" : "पोस्ट सफलतापूर्वक प्रकाशित हुई!");
        if (getSession().view === "admin") setAdminMod("posts");
        else navigate("home");
        break;
      }
      // ---- ADMIN FORMS ----
      case "adm-user-search":
        setAdminMod("users", { q: fd.get("q"), state: fd.get("state") || "" });
        break;
      case "adm-dir-filter":
        setAdminMod("directory", { state: fd.get("state") });
        break;
      case "adm-posts-filter":
        setAdminMod("posts", { q: fd.get("q"), status: fd.get("status") || "", kind: fd.get("kind") || "" });
        break;
      case "adm-add-desig": {
        const desig = { id: uid("des"), name: String(fd.get("name")).trim(), level: fd.get("level"), rank: db.designations.length + 1, active: true };
        mutate((d) => { d.designations.push(desig); }, "नया पदनाम जोड़ा", desig.name);
        syncCloudDoc("designations", desig.id, desig);
        toast("पदनाम जोड़ा गया!");
        break;
      }
      case "adm-save-desig": {
        updateDesignation(String(fd.get("id")), { name: String(fd.get("name")).trim(), level: String(fd.get("level")) });
        setAdminMod("designations");
        toast("पदनाम अपडेट किया गया!");
        break;
      }
      case "adm-add-loc": {
        const cl = { state: fd.get("state"), district: String(fd.get("district")).trim(), block: String(fd.get("block") || "").trim() };
        mutate((d) => {
          d.customLocations = d.customLocations || [];
          d.customLocations.push(cl);
        }, "कस्टम लोकेशन जोड़ी", `${cl.state} / ${cl.district}`);
        const id = `${cl.state}_${cl.district}_${cl.block || "all"}`.replace(/\W+/g, "_").toLowerCase();
        syncCloudDoc("customLocations", id, cl);
        toast("नया क्षेत्र जोड़ा गया!");
        break;
      }
      case "adm-add-banner": {
        const bn = { id: uid("bn"), placement: fd.get("placement"), tag: fd.get("tag") || "सूचना", title: String(fd.get("title")).trim(), sub: String(fd.get("sub") || "").trim(), detail: String(fd.get("sub") || "").trim(), image: fd.get("image"), active: true, order: 0 };
        mutate((d) => { d.banners.unshift(bn); }, "नया बैनर जोड़ा", bn.title);
        syncCloudDoc("banners", bn.id, bn);
        toast("बैनर प्रकाशित हुआ!");
        break;
      }
      case "adm-save-banner": {
        updateBanner(String(fd.get("id")), {
          placement: String(fd.get("placement")),
          tag: String(fd.get("tag") || "सूचना").trim(),
          title: String(fd.get("title")).trim(),
          sub: String(fd.get("sub") || "").trim(),
          detail: String(fd.get("sub") || "").trim(),
          image: String(fd.get("image")),
        });
        setAdminMod("banners");
        toast("बैनर अपडेट किया गया!");
        break;
      }
      case "adm-send-notif": {
        const n = { id: uid("nt"), title: String(fd.get("title")).trim(), body: String(fd.get("body")).trim(), target: fd.get("target"), kind: "broadcast", createdAt: Date.now(), readBy: [] };
        mutate((d) => { d.notifications.unshift(n); }, "ब्रॉडकास्ट सूचना भेजी", n.title);
        syncCloudDoc("notifications", n.id, n);
        toast("ब्रॉडकास्ट सूचना सभी लक्षित उपयोगकर्ताओं को भेज दी गई!");
        break;
      }
      case "adm-rpt-update":
        adminUpdateReport(fd.get("id"), fd.get("status"), fd.get("adminNote"));
        toast("शिकायत स्थिति अपडेट हुई!");
        break;
      case "adm-lreq-reply": {
        const rid = String(fd.get("id"));
        const reply = String(fd.get("reply")).trim();
        mutate((d) => {
          const r = d.leaderRequests.find((x) => x.id === rid);
          if (r) { r.status = "resolved"; r.reply = reply; }
        }, "पदाधिकारी अनुरोध हल किया", rid);
        syncCloudDoc("leaderRequests", rid, { status: "resolved", reply });
        toast("अनुरोध हल चिह्नित किया गया!");
        break;
      }
      case "adm-poster-cfg":
        mutate((d) => {
          d.settings.shareMessage = String(fd.get("shareMessage")).trim();
          d.settings.appDownloadUrl = String(fd.get("appDownloadUrl") || "").trim();
        }, "शेयर पोस्टर सेटिंग अपडेट");
        syncPublicSettings();
        toast("शेयर पोस्टर सेटिंग सेव हुई!");
        break;
      case "adm-help-cfg":
        mutate((d) => {
          d.settings.supportWhatsApp = cleanMobile(fd.get("supportWhatsApp")) ? `91${cleanMobile(fd.get("supportWhatsApp"))}` : String(fd.get("supportWhatsApp")).replace(/\D/g, "");
          d.settings.supportEmail = String(fd.get("supportEmail") || "").trim();
        }, "सपोर्ट नंबर अपडेट");
        syncPublicSettings();
        toast("सहायता सेटिंग सेव हुई!");
        break;
      case "adm-assign-role": {
        const targetId = String(fd.get("userId"));
        const newRole = String(fd.get("adminRole") || "");
        mutate((d) => {
          const target = d.users.find((u) => u.id === targetId);
          if (target && target.adminRole !== "super") target.adminRole = newRole;
        }, "एडमिन रोल अपडेट", targetId);
        const tgt = db.users.find((u) => u.id === targetId);
        if (tgt && tgt.adminRole !== "super") syncCloudDoc("users", targetId, { adminRole: newRole });
        toast("प्रशासक रोल अपडेट हुआ!");
        break;
      }
      case "adm-reset-pin":
        await adminResetUserPin(fd.get("userId"), fd.get("tempPin"), fd.get("reqId"));
        toast("✅ अस्थायी PIN सेट किया गया और Audit Log में दर्ज हुआ।");
        break;
      case "adm-restore-json": {
        const file = form.querySelector('[name="backupFile"]')?.files?.[0];
        if (!file) throw new Error("कृपया JSON बैकअप फ़ाइल चुनें।");
        const txt = await file.text();
        const res = importBackupJson(txt);
        toast(`✅ बैकअप Restore हुआ (${res.banners} बैनर, ${res.designations} पदनाम, ${res.posts} पोस्ट — ${res.mode})`);
        break;
      }
      case "adm-cloudinary-cfg":
        mutate((d) => {
          d.settings.uploadCfg.cloudName = String(fd.get("cloudName") || "").trim();
          d.settings.uploadCfg.uploadPreset = String(fd.get("uploadPreset") || "").trim();
          d.settings.uploadCfg.maxMonthlyUploadMb = Math.max(10, Number(fd.get("maxMonthlyUploadMb") || 500));
          d.settings.uploadCfg.cloudinaryEnabled = fd.get("cloudinaryEnabled") === "true";
        }, "Cloudinary Free Guard सेटिंग अपडेट");
        toast("Cloudinary सीमाएँ सुरक्षित की गईं!");
        break;
    }
  } catch (err) {
    toast(err?.message || "प्रक्रिया विफल हुई।");
  }
});

// ============================================================================
// BOOTSTRAP
// ============================================================================
async function boot() {
  setupPwa();
  await initStore();
  subscribe(renderApp);

  window.addEventListener("online", () => {
    setOnlineStatus(true);
    toast(isCloudMode() ? "🟢 ऑनलाइन — Firebase Cloud सिंक सक्रिय।" : "🟢 इंटरनेट वापस आया।");
  });
  window.addEventListener("offline", () => {
    setOnlineStatus(false);
    toast("📴 आप ऑफ़लाइन हैं — कैश्ड डेटा उपलब्ध है।");
  });

  function handleHashRoute() {
    const h = window.location.hash || "";
    if (h.startsWith("#verify")) {
      const qs = new URLSearchParams(h.split("?")[1] || "");
      const code = qs.get("code") || "";
      if (code && isCloudMode()) {
        verifyByCodeCloud(code).then((cloudResult) => navigate("verify", { code, cloudResult }));
      } else {
        navigate("verify", { code });
      }
    } else if (h === "#admin" || h.startsWith("#admin/")) {
      const u = currentUser();
      if (canAccessAdmin(u)) setAdminMod("dashboard");
      else navigate("adminlogin", {}, "user");
    } else {
      renderApp();
    }
  }
  handleHashRoute();
  window.addEventListener("hashchange", handleHashRoute);

  // Gentle auto-rotation for home carousel (every 6s)
  ui.lastTimer = setInterval(() => {
    const s = getSession();
    if (s.view === "user" && s.screen === "home" && !ui.modal) {
      const len = getDb().banners.filter((b) => b.placement === "carousel" && b.active).length;
      if (len > 1) {
        ui.slideIdx = (ui.slideIdx + 1) % len;
        const track = document.querySelector(".be-carousel__track");
        if (track) track.style.transform = `translateX(-${ui.slideIdx * 100}%)`;
        document.querySelectorAll(".be-carousel__dots button").forEach((dot, i) => {
          dot.classList.toggle("is-active", i === ui.slideIdx);
        });
      }
    }
  }, 6000);
}

boot();
