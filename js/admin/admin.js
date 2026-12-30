/* ============================================================================
   BRAHMIN EKTA — Complete Responsive Admin Panel (All 28 Modules)
   Desktop Sidebar + Mobile Drawer · Full RBAC · CRUD · ON/OFF · Audit Log
   Zero-Cost Spark Quota Monitor · Cloudinary Free Credit Guard
   ============================================================================ */

import { esc, safeUrl } from "../utils/crypto.js";
import { icon } from "../components/icons.js";
import { barChartSvg } from "../components/charts.js";
import { ADMIN_ROLES, ADMIN_MODULES_META } from "../data/seed.js";
import { INDIA_STATES, ORG_LEVELS, formatLocation } from "../data/india-locations.js";
import {
  getDb,
  currentUser,
  hasAdminMod,
  estimateStorageUsage,
  getCloudStatus,
  isCloudMode,
  SPARK_QUOTA_LIMITS,
} from "../services/store.js";
import { APP_CONFIG } from "../config.js";

function modCount(id) {
  const db = getDb();
  switch (id) {
    case "membership": return db.users.filter((u) => u.memberStatus === "pending").length;
    case "leaders": return db.leaderApps.filter((a) => a.status === "pending").length;
    case "leaderreq": return db.leaderRequests.filter((r) => r.status === "open").length;
    case "problems": return db.reports.filter((r) => r.status === "pending").length;
    case "moderation": return db.posts.filter((p) => p.status === "pending" || (p.reports || []).length > 0).length;
    case "security": return db.pinRequests.filter((r) => r.status === "pending").length;
    default: return 0;
  }
}

export function renderAdminPanel({ activeMod = "dashboard", drawerOpen = false, params = {} } = {}) {
  const u = currentUser();
  const allowedMods = ADMIN_MODULES_META.filter((m) => hasAdminMod(u, m.id));
  const current = allowedMods.some((m) => m.id === activeMod) ? activeMod : (allowedMods[0]?.id || "dashboard");

  const groups = {};
  for (const m of allowedMods) {
    if (!groups[m.group]) groups[m.group] = [];
    groups[m.group].push(m);
  }

  return `
    <div class="be-admin-shell" data-admin-mod="${esc(current)}">
      <div class="be-row-between" style="grid-column:1/-1">
        <div class="be-row">
          <button type="button" class="be-btn be-btn--maroon be-btn--sm be-admin-menu-toggle" data-act="toggle-admin-drawer">
            ${icon("menu", 16)} Admin मेनू (28 मॉड्यूल)
          </button>
          <div>
            <b style="color:#4A0B13;font-size:17px">🛡️ BRAHMIN EKTA Admin Console</b>
            <div class="be-hint">${esc(u?.name)} · रोल: <b>${esc(ADMIN_ROLES[u?.adminRole]?.label || u?.adminRole)}</b></div>
          </div>
        </div>
        <button type="button" class="be-btn be-btn--sm" data-act="set-view" data-view="user">${icon("back", 14)} User App पर जाएँ</button>
      </div>

      <aside class="be-admin-side ${drawerOpen ? "is-open" : ""}" aria-label="Admin Navigation">
        <div class="be-admin-side__title">
          <b>⚙️ सभी नियंत्रण (${allowedMods.length})</b>
          <span class="be-chip be-chip--gold" style="font-size:10px">${esc(u?.adminRole?.toUpperCase())}</span>
        </div>
        ${Object.entries(groups)
          .map(
            ([grp, mods]) => `
            <div class="be-admin-group">
              <div class="be-admin-group__lbl">${esc(grp)}</div>
              ${mods
                .map((m) => {
                  const cnt = modCount(m.id);
                  return `<button type="button" class="be-admin-navbtn ${current === m.id ? "is-active" : ""}" data-act="admin-mod" data-mod="${m.id}">
                    <span>${esc(m.hi)}</span>
                    ${cnt ? `<span class="be-cnt">${cnt}</span>` : ""}
                  </button>`;
                })
                .join("")}
            </div>`
          )
          .join("")}
      </aside>

      <section class="be-admin-content">
        ${renderAdminModule(current, params)}
      </section>
    </div>
  `;
}

function renderAdminModule(mod, params) {
  const db = getDb();
  switch (mod) {
    case "dashboard": return modDashboard(db);
    case "analytics": return modAnalytics(db);
    case "users": return modUsers(db, params);
    case "membership": return modMembership(db);
    case "directory": return modDirectory(db, params);
    case "idcards": return modIdCards(db);
    case "leaders": return modLeaders(db, params);
    case "officers": return modOfficers(db);
    case "leaderreq": return modLeaderRequests(db);
    case "designations": return modDesignations(db, params);
    case "hierarchy": return modHierarchy(db);
    case "banners": return modBanners(db, params);
    case "listing": return modListing(db);
    case "posts": return modPosts(db, params);
    case "content": return modContent(db);
    case "sposter": return modSharePoster(db);
    case "moderation": return modModeration(db);
    case "comments": return modComments(db);
    case "notify": return modNotify(db);
    case "problems": return modProblems(db);
    case "activity": return modActivity(db);
    case "help": return modHelp(db);
    case "roles": return modRoles(db);
    case "subadmins": return modSubAdmins(db);
    case "security": return modSecurity(db);
    case "settings": return modSettings(db);
    case "audit": return modAudit(db);
    case "backup": return modBackup(db);
    default: return modDashboard(db);
  }
}

function modDashboard(db) {
  const usage = estimateStorageUsage();
  const cards = [
    ["कुल उपयोगकर्ता", db.users.length, "All India Accounts", "linear-gradient(135deg,#6B141E,#A32433)", "users"],
    ["सक्रिय सदस्य", db.users.filter((u) => u.isMember && u.memberStatus === "approved").length, "Verified QR Cards", "linear-gradient(135deg,#147A46,#22A863)", "membership"],
    ["लंबित सदस्यता", db.users.filter((u) => u.memberStatus === "pending").length, "स्वीकृति प्रतीक्षारत", "linear-gradient(135deg,#D97706,#E86A17)", "membership"],
    ["नियुक्त पदाधिकारी", db.leaderApps.filter((a) => a.status === "approved").length, "Active Office Bearers", "linear-gradient(135deg,#B8860B,#D4AF37)", "officers"],
    ["लंबित नेता आवेदन", db.leaderApps.filter((a) => a.status === "pending").length, "तत्काल समीक्षा", "linear-gradient(135deg,#C24E06,#EA580C)", "leaders"],
    ["प्रकाशित पोस्ट/वीडियो", db.posts.filter((p) => p.status === "published").length, "Feed & Embeds", "linear-gradient(135deg,#0B69A3,#1E8BC3)", "posts"],
    ["खुली शिकायतें", db.reports.filter((r) => r.status !== "resolved").length, "Helpdesk Queue", "linear-gradient(135deg,#991B1B,#DC2626)", "problems"],
    ["PIN रीसेट अनुरोध", db.pinRequests.filter((r) => r.status === "pending").length, "Security Queue", "linear-gradient(135deg,#4A0B13,#6B141E)", "security"],
  ];

  const byState = {};
  for (const u of db.users) {
    const st = u.location?.state || "अन्य";
    byState[st] = (byState[st] || 0) + 1;
  }
  const chartItems = Object.entries(byState).map(([label, value]) => ({ label, value }));

  const cs = getCloudStatus();
  const reads = cs.metrics?.reads || 0;
  const writes = cs.metrics?.writes || 0;
  const rPct = Math.min(100, Math.round((reads / SPARK_QUOTA_LIMITS.firestoreReadsPerDay) * 100));
  const wPct = Math.min(100, Math.round((writes / SPARK_QUOTA_LIMITS.firestoreWritesPerDay) * 100));
  const rWarn = reads >= APP_CONFIG.SPARK_FREE_DAILY_READ_WARN;
  const wWarn = writes >= APP_CONFIG.SPARK_FREE_DAILY_WRITE_WARN;

  return `
    <div class="be-stack">
      <div class="be-row-between">
        <h2>डैशबोर्ड अवलोकन</h2>
        <span class="be-chip ${cs.mode === "cloud" ? "be-chip--green" : "be-chip--saffron"}">
          ${cs.mode === "cloud" ? "☁️ Firebase Spark LIVE" : "💾 Local Standalone Mode"} · ${cs.online ? "Online" : "Offline"}
        </span>
      </div>
      <div class="be-dgrid">
        ${cards
          .map(
            ([lbl, val, sub, grad, mod]) => `
          <button type="button" class="be-dcard" style="background:${grad}" data-act="admin-mod" data-mod="${mod}">
            <span>${esc(lbl)}</span>
            <b>${val}</b>
            <small>${esc(sub)} ›</small>
          </button>`
          )
          .join("")}
      </div>
      <div class="be-grid-2">
        <div class="be-card be-card--warm">
          <h3 class="be-card__title">राज्यवार सदस्य वितरण</h3>
          ${barChartSvg(chartItems, { title: "State distribution" })}
        </div>
        <div class="be-card">
          <h3 class="be-card__title">Zero-Cost Spark Quota मॉनिटर (v${APP_CONFIG.VERSION})</h3>
          <div class="be-stack-sm" style="font-size:13px">
            <div class="be-row-between"><span>बैकएंड मोड</span><b>${cs.mode === "cloud" ? "Cloud Firestore (asia-south1)" : "LocalStorage Only"}</b></div>
            <div>
              <div class="be-row-between"><span>आज की Reads (अनुमानित)</span><b>${reads} / ${SPARK_QUOTA_LIMITS.firestoreReadsPerDay} (${rPct}%)</b></div>
              <div class="be-quota-bar ${rWarn ? "is-warn" : ""}"><i style="width:${rPct}%"></i></div>
            </div>
            <div>
              <div class="be-row-between"><span>आज की Writes (अनुमानित)</span><b>${writes} / ${SPARK_QUOTA_LIMITS.firestoreWritesPerDay} (${wPct}%)</b></div>
              <div class="be-quota-bar ${wWarn ? "is-warn" : ""}"><i style="width:${wPct}%"></i></div>
            </div>
            <div class="be-row-between"><span>लोकल कैश उपयोग</span><b>${usage.kb} KB / 5 MB (${usage.pctLocal}%)</b></div>
            <div class="be-row-between"><span>Cloudinary उपयोग (इस माह)</span><b>${(db.settings.uploadCfg?.usedMbThisMonth || 0).toFixed(2)} / ${db.settings.uploadCfg?.maxMonthlyUploadMb || 500} MB</b></div>
            <div class="be-row-between"><span>SMS OTP / Blaze Storage</span><span class="be-chip be-chip--saffron">PAID REQUIRED — OFF</span></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function modAnalytics(db) {
  const states = {};
  const roles = { public: 0, member: 0, officer: 0, admin: 0 };
  for (const u of db.users) {
    const st = u.location?.state || "अन्य";
    states[st] = (states[st] || 0) + 1;
    roles[u.role] = (roles[u.role] || 0) + 1;
  }
  return `
    <div class="be-stack">
      <h2>रिपोर्ट्स एवं आँकड़े (Analytics)</h2>
      <div class="be-grid-2">
        <div class="be-card"><h3 class="be-card__title">राज्यवार उपयोगकर्ता</h3>${barChartSvg(Object.entries(states).map(([label, value]) => ({ label, value })))}</div>
        <div class="be-card"><h3 class="be-card__title">रोल विभाजन</h3>${barChartSvg(Object.entries(roles).map(([label, value]) => ({ label, value })), { color: "#6B141E" })}</div>
      </div>
      <div class="be-card"><h3 class="be-card__title">एक्सपोर्ट विकल्प</h3>
        <div class="be-row">
          <button type="button" class="be-btn be-btn--primary be-btn--sm" data-act="export-csv">Users CSV डाउनलोड</button>
          <button type="button" class="be-btn be-btn--maroon be-btn--sm" data-act="export-json">Full JSON बैकअप</button>
        </div>
      </div>
    </div>
  `;
}

function modUsers(db, params) {
  const q = String(params.q || "").toLowerCase();
  const fState = String(params.state || "");
  const list = db.users.filter((u) =>
    (!fState || u.location?.state === fState) &&
    (!q || `${u.name} ${u.mobile} ${u.memberNo} ${u.location?.state} ${u.location?.district}`.toLowerCase().includes(q))
  );
  return `
    <div class="be-stack">
      <h2>सभी उपयोगकर्ता (${list.length})</h2>
      <form class="be-row" data-form="adm-user-search" style="flex-wrap:wrap">
        <input name="q" value="${esc(params.q || "")}" placeholder="नाम, मोबाइल, सदस्य सं. या जिला खोजें..." style="flex:1;min-width:180px;min-height:40px;padding:0 12px;border:1px solid var(--be-border-strong);border-radius:10px" />
        <select name="state" style="min-height:40px;padding:0 10px;border:1px solid var(--be-border-strong);border-radius:10px">
          <option value="">सभी राज्य / UT</option>
          ${INDIA_STATES.map((s) => `<option value="${esc(s.name)}" ${fState === s.name ? "selected" : ""}>${esc(s.hi)}</option>`).join("")}
        </select>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm">खोजें / फ़िल्टर</button>
      </form>
      <div class="be-table-wrap">
        <table class="be-table">
          <thead><tr><th>नाम / मोबाइल</th><th>सदस्यता</th><th>लोकेशन</th><th>रोल / स्थिति</th><th>नियंत्रण</th></tr></thead>
          <tbody>
            ${list
              .map(
                (u) => `<tr>
                <td><b>${esc(u.name)}</b><br/><small class="be-muted">+91 ${esc(u.mobile)}</small></td>
                <td>${u.isMember ? `<span class="be-chip be-chip--green">${esc(u.memberNo)}</span>` : `<span class="be-chip">${esc(u.memberStatus)}</span>`}</td>
                <td>${esc(formatLocation(u.location))}</td>
                <td><b>${esc(u.role)}</b> · ${esc(u.status)} ${u.lockedUntil > Date.now() ? `<span class="be-chip be-chip--red">Locked</span>` : ""}</td>
                <td class="be-row">
                  ${!u.isMember ? `<button type="button" class="be-btn be-btn--green be-btn--sm" data-act="adm-mem" data-id="${u.id}" data-status="approve">Approve</button>` : ""}
                  ${
                    u.status === "suspended"
                      ? `<button type="button" class="be-btn be-btn--sm" data-act="adm-mem" data-id="${u.id}" data-status="activate">सक्रिय करें</button>`
                      : u.adminRole !== "super"
                      ? `<button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-mem" data-id="${u.id}" data-status="suspend">निलंबित</button>`
                      : ""
                  }
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function modMembership(db) {
  const pending = db.users.filter((u) => u.memberStatus === "pending");
  const approved = db.users.filter((u) => u.isMember && u.memberStatus === "approved");
  return `
    <div class="be-stack">
      <h2>सदस्यता स्वीकृति प्रबंधन</h2>
      <div class="be-alert be-alert--info"><span>स्वतः स्वीकृति (Auto-Approve) सेटिंग अभी <b>${db.settings.membershipAutoApprove ? "ON" : "OFF"}</b> है। इसे <b>App Settings</b> से बदल सकते हैं।</span></div>
      <div class="be-card">
        <h3 class="be-card__title">लंबित आवेदन (${pending.length})</h3>
        ${
          pending.length
            ? pending
                .map(
                  (u) => `<div class="be-row-between" style="padding:10px 0;border-bottom:1px solid var(--be-border)">
                  <div><b>${esc(u.name)}</b> (+91 ${esc(u.mobile)})<br/><small class="be-hint">${esc(formatLocation(u.location))}</small></div>
                  <div class="be-row">
                    <button type="button" class="be-btn be-btn--green be-btn--sm" data-act="adm-mem" data-id="${u.id}" data-status="approve">स्वीकृत करें</button>
                    <button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-mem" data-id="${u.id}" data-status="reject">अस्वीकृत</button>
                  </div>
                </div>`
                )
                .join("")
            : `<p class="be-hint">कोई लंबित सदस्यता आवेदन नहीं है।</p>`
        }
      </div>
      <div class="be-card">
        <h3 class="be-card__title">स्वीकृत सक्रिय सदस्य (${approved.length})</h3>
        <div class="be-table-wrap"><table class="be-table"><thead><tr><th>सदस्य सं.</th><th>नाम</th><th>राज्य / जिला</th><th>दिनांक</th></tr></thead><tbody>
          ${approved.map((u) => `<tr><td><b>${esc(u.memberNo)}</b></td><td>${esc(u.name)}</td><td>${esc(u.location?.district)}, ${esc(u.location?.state)}</td><td>${esc(u.memberSince)}</td></tr>`).join("")}
        </tbody></table></div>
      </div>
    </div>
  `;
}

function modDirectory(db, params) {
  const fState = params.state || "";
  const list = db.users.filter((u) => !fState || u.location?.state === fState);
  return `
    <div class="be-stack">
      <h2>लोकेशन-वाइज सदस्य निर्देशिका (All India)</h2>
      <form class="be-row" data-form="adm-dir-filter">
        <select name="state" style="min-height:40px;padding:0 12px;border:1px solid var(--be-border-strong);border-radius:10px">
          <option value="">सभी 28 राज्य व 8 UT</option>
          ${INDIA_STATES.map((s) => `<option value="${esc(s.name)}" ${fState === s.name ? "selected" : ""}>${esc(s.hi)} (${esc(s.name)})</option>`).join("")}
        </select>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm">फ़िल्टर करें</button>
      </form>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>नाम</th><th>मोबाइल</th><th>गोत्र</th><th>राज्य</th><th>जिला</th><th>ब्लॉक / स्थानीय</th></tr></thead><tbody>
        ${list.map((u) => `<tr><td><b>${esc(u.name)}</b></td><td>${esc(u.mobile)}</td><td>${esc(u.gotra || "—")}</td><td>${esc(u.location?.state || "—")}</td><td>${esc(u.location?.district || "—")}</td><td>${esc([u.location?.block, u.location?.localArea].filter(Boolean).join(", ") || "—")}</td></tr>`).join("")}
      </tbody></table></div>
    </div>
  `;
}

function modIdCards(db) {
  const members = db.users.filter((u) => u.isMember && u.memberStatus === "approved");
  return `
    <div class="be-stack">
      <h2>डिजिटल QR ID कार्ड सूची (${members.length})</h2>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>पहचान संख्या</th><th>नाम</th><th>पद</th><th>सत्यापन</th></tr></thead><tbody>
        ${members
          .map(
            (u) => `<tr><td><b>${esc(u.memberNo)}</b></td><td>${esc(u.name)}</td><td>${esc(u.role)}</td>
            <td><button type="button" class="be-btn be-btn--sm be-btn--gold" data-act="nav" data-screen="verify" data-code="${esc(u.memberNo)}">QR सत्यापन खोलें</button></td></tr>`
          )
          .join("")}
      </tbody></table></div>
    </div>
  `;
}

function modLeaders(db, params) {
  const tab = params.tab || "pending";
  const tabs = [["pending", "लंबित"], ["approved", "स्वीकृत"], ["info", "जानकारी माँगी"], ["rejected", "अस्वीकृत"], ["suspended", "निलंबित"], ["revoked", "निरस्त"]];
  const list = db.leaderApps.filter((a) => a.status === tab);
  return `
    <div class="be-stack">
      <h2>पदाधिकारी आवेदन प्रबंधन</h2>
      <div class="be-tabs">
        ${tabs.map(([k, l]) => `<button type="button" class="be-tab ${k === tab ? "is-active" : ""}" data-act="adm-ltab" data-tab="${k}">${l} (${db.leaderApps.filter((a) => a.status === k).length})</button>`).join("")}
      </div>
      ${
        list.length
          ? list
              .map(
                (a) => `<div class="be-card">
                <div class="be-row-between">
                  <div><b>${esc(a.userName)}</b> (+91 ${esc(a.mobile)})<br/><span class="be-chip be-chip--gold">${esc(a.designation)}</span> <span class="be-chip">${esc(a.level)}</span></div>
                  <b>${esc(a.officerNo || a.id)}</b>
                </div>
                <p class="be-hint" style="margin:6px 0">📍 ${esc(a.area)} · ${esc(a.bio)}</p>
                <div class="be-row">
                  ${a.status !== "approved" ? `<button type="button" class="be-btn be-btn--green be-btn--sm" data-act="adm-lapp" data-id="${a.id}" data-status="approved">स्वीकृत करें व नियुक्ति पत्र जारी</button>` : ""}
                  ${a.status === "pending" ? `<button type="button" class="be-btn be-btn--sm" data-act="adm-lapp" data-id="${a.id}" data-status="info">जानकारी माँगें</button>` : ""}
                  ${a.status !== "rejected" ? `<button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-lapp" data-id="${a.id}" data-status="rejected">अस्वीकृत</button>` : ""}
                  ${a.status === "approved" ? `<button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-lapp" data-id="${a.id}" data-status="revoked">पद निरस्त</button>` : ""}
                </div>
              </div>`
              )
              .join("")
          : `<p class="be-hint">इस श्रेणी में कोई आवेदन नहीं है।</p>`
      }
    </div>
  `;
}

function modOfficers(db) {
  const officers = db.leaderApps.filter((a) => a.status === "approved");
  return `
    <div class="be-stack">
      <h2>नियुक्त सक्रिय पदाधिकारी (${officers.length})</h2>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>नियुक्ति सं.</th><th>नाम</th><th>पद</th><th>कार्यक्षेत्र</th><th>कार्रवाई</th></tr></thead><tbody>
        ${officers
          .map(
            (a) => `<tr><td><b>${esc(a.officerNo)}</b></td><td>${esc(a.userName)}</td><td>${esc(a.designation)}</td><td>${esc(a.area)}</td>
            <td><button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-lapp" data-id="${a.id}" data-status="suspended">निलंबित</button></td></tr>`
          )
          .join("")}
      </tbody></table></div>
    </div>
  `;
}

function modLeaderRequests(db) {
  return `
    <div class="be-stack">
      <h2>पदाधिकारी सहायता अनुरोध (${db.leaderRequests.length})</h2>
      ${
        db.leaderRequests.length
          ? db.leaderRequests
              .map(
                (r) => `<div class="be-card">
                <div class="be-row-between"><b>${esc(r.userName)} · ${esc(r.type)}</b><span class="be-chip ${r.status === "resolved" ? "be-chip--green" : "be-chip--saffron"}">${esc(r.status)}</span></div>
                <p class="be-hint" style="margin:6px 0">${esc(r.note)}</p>
                ${
                  r.status !== "resolved"
                    ? `<form class="be-row" data-form="adm-lreq-reply"><input type="hidden" name="id" value="${esc(r.id)}" /><input name="reply" placeholder="उत्तर लिखें..." required style="flex:1;min-height:36px;padding:0 10px;border:1px solid var(--be-border-strong);border-radius:8px" /><button type="submit" class="be-btn be-btn--green be-btn--sm">हल चिह्नित करें</button></form>`
                    : `<p style="font-size:12.5px;color:#147A46">उत्तर: ${esc(r.reply)}</p>`
                }
              </div>`
              )
              .join("")
          : `<p class="be-hint">कोई अनुरोध नहीं है।</p>`
      }
    </div>
  `;
}

function modDesignations(db, params = {}) {
  const editId = params.editDesigId || "";
  return `
    <div class="be-stack">
      <h2>पदनाम (Designations) प्रबंधन</h2>
      <form class="be-card be-row" data-form="adm-add-desig" style="flex-wrap:wrap">
        <input name="name" placeholder="नया पदनाम लिखें (उदा. युवा प्रकोष्ठ अध्यक्ष)" required style="flex:1;min-width:180px;min-height:40px;padding:0 12px;border:1px solid var(--be-border-strong);border-radius:10px" />
        <select name="level" style="min-height:40px;padding:0 10px;border:1px solid var(--be-border-strong);border-radius:10px">
          ${ORG_LEVELS.map((l) => `<option value="${l.id}">${esc(l.id)}</option>`).join("")}
        </select>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm">+ जोड़ें</button>
      </form>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>पदनाम</th><th>स्तर</th><th>स्थिति</th><th>नियंत्रण</th></tr></thead><tbody>
        ${db.designations
          .map((d) =>
            editId === d.id
              ? `<tr><td colspan="4">
                  <form class="be-row" data-form="adm-save-desig" style="flex-wrap:wrap">
                    <input type="hidden" name="id" value="${esc(d.id)}" />
                    <input name="name" value="${esc(d.name)}" required style="flex:1;min-width:160px;min-height:36px;padding:0 10px;border:1px solid var(--be-border-strong);border-radius:8px" />
                    <select name="level" style="min-height:36px;padding:0 8px;border:1px solid var(--be-border-strong);border-radius:8px">
                      ${ORG_LEVELS.map((l) => `<option value="${l.id}" ${d.level === l.id ? "selected" : ""}>${esc(l.id)}</option>`).join("")}
                    </select>
                    <button type="submit" class="be-btn be-btn--green be-btn--sm">सेव करें</button>
                    <button type="button" class="be-btn be-btn--sm" data-act="admin-mod" data-mod="designations">रद्द करें</button>
                  </form>
                </td></tr>`
              : `<tr><td><b>${esc(d.name)}</b></td><td>${esc(d.level)}</td>
                <td><span class="be-chip ${d.active ? "be-chip--green" : "be-chip--red"}">${d.active ? "ON" : "OFF"}</span></td>
                <td class="be-row">
                  <button type="button" class="be-btn be-btn--sm" data-act="adm-edit-desig" data-id="${d.id}">Edit</button>
                  <button type="button" class="be-btn be-btn--sm" data-act="adm-toggle-desig" data-id="${d.id}">${d.active ? "बंद करें" : "चालू करें"}</button>
                  <button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-del-desig" data-id="${d.id}">हटाएँ</button>
                </td></tr>`
          )
          .join("")}
      </tbody></table></div>
    </div>
  `;
}

function modHierarchy(db) {
  return `
    <div class="be-stack">
      <h2>संगठन संरचना व कस्टम लोकेशन जोड़ें (All India)</h2>
      <p class="be-hint">मूल डेटाबेस में सभी 28 राज्य व 8 केंद्र शासित प्रदेश पहले से हैं। नीचे से अतिरिक्त जिला/ब्लॉक/पंचायत जोड़ सकते हैं।</p>
      <form class="be-card be-grid-3" data-form="adm-add-loc">
        <div class="be-field"><label>राज्य *</label><select name="state" required>${INDIA_STATES.map((s) => `<option value="${esc(s.name)}">${esc(s.hi)}</option>`).join("")}</select></div>
        <div class="be-field"><label>जिला *</label><input name="district" placeholder="उदा. नया जिला नाम" required /></div>
        <div class="be-field"><label>तहसील / ब्लॉक (वैकल्पिक)</label><input name="block" placeholder="ब्लॉक का नाम" /></div>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm" style="justify-self:start">+ क्षेत्र जोड़ें</button>
      </form>
      <div class="be-card"><h3 class="be-card__title">कस्टम जोड़े गए क्षेत्र (${(db.customLocations || []).length})</h3>
        ${(db.customLocations || []).map((l, i) => `<div class="be-row-between" style="padding:6px 0;border-bottom:1px solid var(--be-border)"><span>${esc(l.state)} → ${esc(l.district)} ${l.block ? "→ " + esc(l.block) : ""}</span><button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-del-loc" data-idx="${i}">हटाएँ</button></div>`).join("") || `<p class="be-hint">कोई कस्टम क्षेत्र नहीं जोड़ा गया।</p>`}
      </div>
    </div>
  `;
}

function modBanners(db, params = {}) {
  const editId = params.editBannerId || "";
  return `
    <div class="be-stack">
      <h2>बैनर स्लाइडर एवं हेडर टिकर प्रबंधन</h2>
      <form class="be-card be-stack-sm" data-form="adm-add-banner">
        <h3 class="be-card__title">+ नया बैनर जोड़ें</h3>
        <div class="be-grid-2">
          <div class="be-field"><label>स्थान</label><select name="placement"><option value="carousel">होम स्लाइडर (Carousel)</option><option value="header">हेडर स्क्रॉलिंग पट्टी (Ticker)</option></select></div>
          <div class="be-field"><label>टैग</label><input name="tag" placeholder="उदा. विशेष सूचना" /></div>
        </div>
        <div class="be-field"><label>शीर्षक *</label><input name="title" required placeholder="बैनर शीर्षक लिखें..." /></div>
        <div class="be-field"><label>उप-शीर्षक / विवरण</label><input name="sub" placeholder="संक्षिप्त विवरण" /></div>
        <div class="be-field"><label>बैकग्राउंड इमेज</label><select name="image"><option value="./assets/banner-hero.jpg">भगवा-मैरून कमल बैनर</option><option value="./assets/banner-education.jpg">शिक्षा व पुस्तक बैनर</option><option value="./assets/banner-unity.jpg">दीपक व एकता बैनर</option></select></div>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm" style="justify-self:start">+ बैनर प्रकाशित करें</button>
      </form>
      ${db.banners
        .map((b) =>
          editId === b.id
            ? `<form class="be-card be-stack-sm" data-form="adm-save-banner" style="border:2px solid var(--be-gold)">
                <h3 class="be-card__title">✏️ बैनर संपादित करें</h3>
                <input type="hidden" name="id" value="${esc(b.id)}" />
                <div class="be-grid-2">
                  <div class="be-field"><label>स्थान</label><select name="placement"><option value="carousel" ${b.placement === "carousel" ? "selected" : ""}>होम स्लाइडर</option><option value="header" ${b.placement === "header" ? "selected" : ""}>हेडर टिकर</option></select></div>
                  <div class="be-field"><label>टैग</label><input name="tag" value="${esc(b.tag || "")}" /></div>
                </div>
                <div class="be-field"><label>शीर्षक *</label><input name="title" value="${esc(b.title)}" required /></div>
                <div class="be-field"><label>उप-शीर्षक / विवरण</label><input name="sub" value="${esc(b.sub || "")}" /></div>
                <div class="be-field"><label>बैकग्राउंड इमेज</label><select name="image">
                  <option value="./assets/banner-hero.jpg" ${b.image === "./assets/banner-hero.jpg" ? "selected" : ""}>भगवा-मैरून कमल बैनर</option>
                  <option value="./assets/banner-education.jpg" ${b.image === "./assets/banner-education.jpg" ? "selected" : ""}>शिक्षा व पुस्तक बैनर</option>
                  <option value="./assets/banner-unity.jpg" ${b.image === "./assets/banner-unity.jpg" ? "selected" : ""}>दीपक व एकता बैनर</option>
                </select></div>
                <div class="be-row">
                  <button type="submit" class="be-btn be-btn--green be-btn--sm">सेव करें</button>
                  <button type="button" class="be-btn be-btn--sm" data-act="admin-mod" data-mod="banners">रद्द करें</button>
                </div>
              </form>`
            : `<div class="be-card be-row-between">
                <div><span class="be-chip be-chip--gold">${esc(b.placement)}</span> <b>${esc(b.title)}</b><br/><small class="be-hint">${esc(b.sub || "")}</small></div>
                <div class="be-row">
                  <button type="button" class="be-btn be-btn--sm" data-act="adm-edit-banner" data-id="${b.id}">Edit</button>
                  <button type="button" class="be-btn be-btn--sm" data-act="adm-toggle-banner" data-id="${b.id}">${b.active ? "ON → OFF" : "OFF → ON"}</button>
                  <button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-del-banner" data-id="${b.id}">हटाएँ</button>
                </div>
              </div>`
        )
        .join("")}
    </div>
  `;
}

function modListing(db) {
  return `
    <div class="be-stack">
      <h2>क्विक लिस्टिंग — पोस्ट / घोषणा / वीडियो जोड़ें</h2>
      <form class="be-card be-stack-sm" data-form="create-post">
        <div class="be-grid-2">
          <div class="be-field"><label>प्रकार</label><select name="kind"><option value="announcement">आधिकारिक घोषणा</option><option value="post">सामान्य पोस्ट</option><option value="video">YouTube / Facebook वीडियो</option></select></div>
          <div class="be-field"><label>शीर्षक *</label><input name="title" required placeholder="शीर्षक लिखें..." /></div>
        </div>
        <div class="be-field"><label>विवरण *</label><textarea name="body" required></textarea></div>
        <div class="be-field"><label>YouTube / Facebook वीडियो लिंक (वैकल्पिक)</label><input name="videoUrl" type="url" placeholder="https://youtu.be/..." /></div>
        <div class="be-field"><label>इमेज अपलोड (स्वतः compress होगी)</label><input name="imageFile" type="file" accept="image/*" /></div>
        <button type="submit" class="be-btn be-btn--primary" style="justify-self:start">प्रकाशित करें</button>
      </form>
    </div>
  `;
}

function modPosts(db, params = {}) {
  const q = String(params.q || "").toLowerCase();
  const status = String(params.status || "");
  const kind = String(params.kind || "");
  const list = db.posts.filter((p) =>
    (!status || p.status === status) &&
    (!kind || p.kind === kind) &&
    (!q || `${p.title} ${p.authorName} ${p.body}`.toLowerCase().includes(q))
  );
  return `
    <div class="be-stack">
      <h2>सभी पोस्ट्स एवं वीडियो (${list.length} / ${db.posts.length})</h2>
      <form class="be-row" data-form="adm-posts-filter" style="flex-wrap:wrap">
        <input name="q" value="${esc(params.q || "")}" placeholder="शीर्षक या लेखक खोजें..." style="flex:1;min-width:160px;min-height:40px;padding:0 12px;border:1px solid var(--be-border-strong);border-radius:10px" />
        <select name="status" style="min-height:40px;padding:0 10px;border:1px solid var(--be-border-strong);border-radius:10px">
          <option value="">सभी स्थिति</option>
          <option value="published" ${status === "published" ? "selected" : ""}>published</option>
          <option value="pending" ${status === "pending" ? "selected" : ""}>pending</option>
          <option value="hidden" ${status === "hidden" ? "selected" : ""}>hidden</option>
        </select>
        <select name="kind" style="min-height:40px;padding:0 10px;border:1px solid var(--be-border-strong);border-radius:10px">
          <option value="">सभी प्रकार</option>
          <option value="announcement" ${kind === "announcement" ? "selected" : ""}>घोषणा</option>
          <option value="post" ${kind === "post" ? "selected" : ""}>पोस्ट</option>
          <option value="video" ${kind === "video" ? "selected" : ""}>वीडियो</option>
        </select>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm">फ़िल्टर</button>
      </form>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>शीर्षक</th><th>लेखक</th><th>स्थिति</th><th>नियंत्रण</th></tr></thead><tbody>
        ${list
          .map(
            (p) => `<tr><td><b>${esc(p.title)}</b><br/><small class="be-muted">${esc(p.kind)} ${p.videoUrl ? "· Video Embed" : ""}</small></td>
            <td>${esc(p.authorName)}</td>
            <td><span class="be-chip ${p.status === "published" ? "be-chip--green" : "be-chip--saffron"}">${esc(p.status)}</span> ${p.pinned ? `<span class="be-chip be-chip--gold">Pinned</span>` : ""}</td>
            <td class="be-row">
              <button type="button" class="be-btn be-btn--sm" data-act="adm-pin-post" data-id="${p.id}">${p.pinned ? "Unpin" : "Pin"}</button>
              <button type="button" class="be-btn be-btn--sm" data-act="adm-toggle-post" data-id="${p.id}">${p.status === "published" ? "Hide" : "Publish"}</button>
              <button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="delete-post" data-id="${p.id}">हटाएँ</button>
            </td></tr>`
          )
          .join("")}
      </tbody></table></div>
    </div>
  `;
}

function modContent(db) {
  const anns = db.posts.filter((p) => p.kind === "announcement");
  return `
    <div class="be-stack">
      <h2>आधिकारिक घोषणाएँ (${anns.length})</h2>
      ${anns.map((p) => `<div class="be-card"><b>${esc(p.title)}</b><p class="be-hint">${esc(p.body)}</p></div>`).join("") || `<p class="be-hint">कोई आधिकारिक घोषणा नहीं।</p>`}
    </div>
  `;
}

function modSharePoster(db) {
  const s = db.settings;
  return `
    <div class="be-stack">
      <h2>शेयर पोस्टर एवं संदेश सेटिंग्स</h2>
      <form class="be-card be-stack-sm" data-form="adm-poster-cfg">
        <div class="be-field"><label>शेयर संदेश (WhatsApp / Social Share)</label><textarea name="shareMessage">${esc(s.shareMessage)}</textarea></div>
        <div class="be-field"><label>ऐप डाउनलोड / लाइव लिंक (Optional)</label><input name="appDownloadUrl" value="${esc(s.appDownloadUrl || "")}" placeholder="https://brahminekta.web.app" /></div>
        <div class="be-row">
          <button type="submit" class="be-btn be-btn--primary be-btn--sm">सेटिंग सेव करें</button>
          <button type="button" class="be-btn be-btn--gold be-btn--sm" data-act="share-app">पोस्टर प्रीव्यू देखें</button>
        </div>
      </form>
    </div>
  `;
}

function modModeration(db) {
  const queue = db.posts.filter((p) => p.status === "pending" || (p.reports || []).length > 0);
  return `
    <div class="be-stack">
      <h2>पोस्ट मॉडरेशन क्यू (${queue.length})</h2>
      ${
        queue.length
          ? queue
              .map(
                (p) => `<div class="be-card">
                <div class="be-row-between"><b>${esc(p.title)}</b><span class="be-chip be-chip--red">रिपोर्ट्स: ${(p.reports || []).length}</span></div>
                <p class="be-hint" style="margin:6px 0">${esc(p.body)}</p>
                <div class="be-row">
                  <button type="button" class="be-btn be-btn--green be-btn--sm" data-act="adm-toggle-post" data-id="${p.id}">Approve / Publish</button>
                  <button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="delete-post" data-id="${p.id}">हटाएँ</button>
                </div>
              </div>`
              )
              .join("")
          : `<p class="be-hint">मॉडरेशन क्यू बिल्कुल साफ़ है!</p>`
      }
    </div>
  `;
}

function modComments(db) {
  const all = [];
  for (const p of db.posts) {
    for (const c of p.comments || []) all.push({ p, c });
  }
  return `
    <div class="be-stack">
      <h2>कमेंट प्रबंधन (${all.length})</h2>
      ${
        all.length
          ? all
              .map(
                ({ p, c }) => `<div class="be-card be-row-between">
                <div><b>${esc(c.name)}</b> <small class="be-muted">(${esc(p.title)})</small><p>${c.removed ? "<i>(हटाया गया)</i>" : esc(c.text)}</p></div>
                <div class="be-row">
                  ${!c.removed ? `<button type="button" class="be-btn be-btn--sm" data-act="adm-toggle-cmt" data-pid="${p.id}" data-cid="${c.id}">${c.hidden ? "Unhide" : "Hide"}</button><button type="button" class="be-btn be-btn--danger be-btn--sm" data-act="adm-rm-cmt" data-pid="${p.id}" data-cid="${c.id}">हटाएँ</button>` : ""}
                </div>
              </div>`
              )
              .join("")
          : `<p class="be-hint">कोई कमेंट नहीं है।</p>`
      }
    </div>
  `;
}

function modNotify(db) {
  return `
    <div class="be-stack">
      <h2>सूचनाएँ एवं लक्षित ब्रॉडकास्ट</h2>
      <form class="be-card be-stack-sm" data-form="adm-send-notif">
        <div class="be-grid-2">
          <div class="be-field"><label>शीर्षक *</label><input name="title" required placeholder="सूचना शीर्षक" /></div>
          <div class="be-field"><label>लक्षित समूह</label>
            <select name="target">
              <option value="all">सभी उपयोगकर्ता (All India)</option>
              <option value="role:member">केवल सक्रिय सदस्य</option>
              <option value="role:officer">केवल पदाधिकारी</option>
              ${INDIA_STATES.slice(0, 12).map((s) => `<option value="state:${esc(s.name)}">राज्य: ${esc(s.hi)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="be-field"><label>संदेश *</label><textarea name="body" required placeholder="घोषणा का विवरण..."></textarea></div>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm" style="justify-self:start">ब्रॉडकास्ट भेजें</button>
      </form>
      ${db.notifications.slice(0, 20).map((n) => `<div class="be-card"><b>${esc(n.title)}</b> <span class="be-chip">${esc(n.target)}</span><p class="be-hint">${esc(n.body)}</p></div>`).join("")}
    </div>
  `;
}

function modProblems(db) {
  return `
    <div class="be-stack">
      <h2>शिकायत / रिपोर्ट प्रबंधन (${db.reports.length})</h2>
      ${db.reports
        .map(
          (r) => `<div class="be-card">
          <div class="be-row-between"><b>${esc(r.id)} · ${esc(r.subject)}</b><span class="be-chip">${esc(r.status)}</span></div>
          <p class="be-hint">${esc(r.userName)} · ${esc(r.category)} · ${esc(r.location)}</p>
          <p style="margin:6px 0;font-size:13.5px">${esc(r.description)}</p>
          <form class="be-row" data-form="adm-rpt-update">
            <input type="hidden" name="id" value="${esc(r.id)}" />
            <select name="status" style="min-height:36px;border-radius:8px;border:1px solid var(--be-border-strong);padding:0 8px">
              <option value="pending" ${r.status === "pending" ? "selected" : ""}>pending</option>
              <option value="in_progress" ${r.status === "in_progress" ? "selected" : ""}>in_progress</option>
              <option value="resolved" ${r.status === "resolved" ? "selected" : ""}>resolved</option>
            </select>
            <input name="adminNote" value="${esc(r.adminNote || "")}" placeholder="कार्यालय टिप्पणी लिखें..." style="flex:1;min-height:36px;border-radius:8px;border:1px solid var(--be-border-strong);padding:0 10px" />
            <button type="submit" class="be-btn be-btn--green be-btn--sm">अपडेट करें</button>
          </form>
        </div>`
        )
        .join("")}
    </div>
  `;
}

function modActivity(db) {
  return `
    <div class="be-stack">
      <h2>गतिविधि सारांश (Activity Reports)</h2>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>समय</th><th>उपयोगकर्ता</th><th>स्थिति</th><th>टिप्पणी</th></tr></thead><tbody>
        ${db.loginLog.slice(0, 30).map((l) => `<tr><td>${new Date(l.at).toLocaleString("en-IN")}</td><td>${esc(l.mobile)}</td><td><span class="be-chip ${l.ok ? "be-chip--green" : "be-chip--red"}">${l.ok ? "OK" : "FAIL"}</span></td><td>${esc(l.note)}</td></tr>`).join("")}
      </tbody></table></div>
    </div>
  `;
}

function modHelp(db) {
  const s = db.settings;
  return `
    <div class="be-stack">
      <h2>सहायता एवं WhatsApp नंबर सेटिंग्स</h2>
      <form class="be-card be-stack-sm" data-form="adm-help-cfg">
        <div class="be-field"><label>सपोर्ट WhatsApp नंबर (country code सहित, उदा. 91XXXXXXXXXX)</label><input name="supportWhatsApp" value="${esc(s.supportWhatsApp)}" required /></div>
        <div class="be-field"><label>सपोर्ट ईमेल</label><input name="supportEmail" type="email" value="${esc(s.supportEmail)}" /></div>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm" style="justify-self:start">अपडेट करें</button>
      </form>
    </div>
  `;
}

function modRoles(db) {
  const u = currentUser();
  const isSuper = u?.adminRole === "super";
  const roles = ["sub", "content", "moderation", "approval"];
  const keyMods = ["dashboard", "users", "membership", "leaders", "officers", "banners", "posts", "moderation", "comments", "notify", "problems", "settings", "security", "audit", "backup"];
  return `
    <div class="be-stack">
      <h2>एडमिन रोल एवं परमिशन मैट्रिक्स (RBAC)</h2>
      <p class="be-hint">Super Admin के पास हमेशा सभी अधिकार रहते हैं। ${isSuper ? "आप अन्य रोल्स के अधिकार नीचे ON/OFF कर सकते हैं।" : "केवल Super Admin बदलाव कर सकते हैं।"}</p>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>मॉड्यूल</th>${roles.map((r) => `<th>${esc(ADMIN_ROLES[r].label)}</th>`).join("")}</tr></thead><tbody>
        ${keyMods
          .map(
            (m) => `<tr><td><b>${esc(ADMIN_MODULES_META.find((x) => x.id === m)?.hi || m)}</b></td>
            ${roles
              .map((r) => {
                const on = (db.rolePerms?.[r] || []).includes(m);
                return `<td><button type="button" class="be-btn be-btn--sm ${on ? "be-btn--green" : ""}" data-act="adm-role-perm" data-role="${r}" data-modid="${m}" ${!isSuper ? "disabled" : ""}>${on ? "✓ ON" : "OFF"}</button></td>`;
              })
              .join("")}</tr>`
          )
          .join("")}
      </tbody></table></div>
    </div>
  `;
}

function modSubAdmins(db) {
  const admins = db.users.filter((u) => u.adminRole);
  return `
    <div class="be-stack">
      <h2>प्रशासक एवं उप-प्रशासक खाते (${admins.length})</h2>
      <form class="be-card be-row" data-form="adm-assign-role">
        <select name="userId" style="flex:1;min-height:40px;border-radius:10px;border:1px solid var(--be-border-strong);padding:0 10px">
          ${db.users.filter((u) => u.adminRole !== "super").map((u) => `<option value="${u.id}">${esc(u.name)} (${esc(u.mobile)})</option>`).join("")}
        </select>
        <select name="adminRole" style="min-height:40px;border-radius:10px;border:1px solid var(--be-border-strong);padding:0 10px">
          <option value="">No Admin Access</option>
          <option value="sub">Sub Admin</option>
          <option value="content">Content Manager</option>
          <option value="moderation">Moderation Manager</option>
          <option value="approval">Approval Manager</option>
        </select>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm">अपडेट रोल</button>
      </form>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>नाम</th><th>मोबाइल</th><th>रोल</th></tr></thead><tbody>
        ${admins.map((a) => `<tr><td><b>${esc(a.name)}</b></td><td>${esc(a.mobile)}</td><td><span class="be-chip be-chip--gold">${esc(ADMIN_ROLES[a.adminRole]?.label || a.adminRole)}</span></td></tr>`).join("")}
      </tbody></table></div>
    </div>
  `;
}

function modSecurity(db) {
  const cloud = isCloudMode();
  return `
    <div class="be-stack">
      <h2>लॉगिन सुरक्षा एवं PIN रीसेट क्यू</h2>
      <div class="be-alert be-alert--info">
        <b>सुरक्षा नियम सक्रिय:</b>
        <span>• किसी भी Admin को User Account में प्रवेश (impersonation) करने की अनुमति नहीं है।<br/>• Admin द्वारा किया गया प्रत्येक PIN रीसेट <b>Audit Log</b> में दर्ज होता है (Plain PIN लॉग में नहीं लिखा जाता)।${cloud ? "<br/>• <b>Cloud Spark Note:</b> Firebase Auth में Admin दूसरे उपयोगकर्ता का पासवर्ड यहाँ से नहीं बदल सकता (Blaze Cloud Functions = <b>PAID SERVICE REQUIRED – NOT ACTIVATED</b>); कृपया Firebase Console → Authentication इस्तेमाल करें।" : ""}</span>
      </div>
      <div class="be-card">
        <h3 class="be-card__title">लंबित PIN रीसेट अनुरोध (${db.pinRequests.filter((r) => r.status === "pending").length})</h3>
        ${
          db.pinRequests.length
            ? db.pinRequests
                .map(
                  (r) => `<div class="be-row-between" style="padding:10px 0;border-bottom:1px solid var(--be-border)">
                  <div><b>${esc(r.userName || "User")}</b> (+91 ${esc(r.mobile)})<br/><small class="be-hint">${esc(r.reason)} · स्थिति: ${esc(r.status)}</small></div>
                  ${
                    r.status === "pending"
                      ? cloud
                        ? `<span class="be-chip be-chip--saffron">Firebase Console में प्रबंधित करें</span>`
                        : `<form class="be-row" data-form="adm-reset-pin">
                            <input type="hidden" name="userId" value="${esc(r.userId)}" />
                            <input type="hidden" name="reqId" value="${esc(r.id)}" />
                            <input name="tempPin" type="text" maxlength="6" minlength="4" placeholder="नया अस्थायी PIN" required style="width:130px;min-height:36px;padding:0 10px;border:1px solid var(--be-border-strong);border-radius:8px" />
                            <button type="submit" class="be-btn be-btn--maroon be-btn--sm">रीसेट करें</button>
                          </form>`
                      : `<span class="be-chip be-chip--green">Resolved</span>`
                  }
                </div>`
                )
                .join("")
            : `<p class="be-hint">अभी कोई PIN रीसेट अनुरोध नहीं है।</p>`
        }
      </div>
    </div>
  `;
}

function modSettings(db) {
  const s = db.settings;
  const toggles = [
    ["membershipEnabled", "निःशुल्क सदस्यता चालू रखें", "बंद करने पर नए सदस्य आवेदन नहीं कर सकेंगे"],
    ["membershipAutoApprove", "सदस्यता स्वतः स्वीकृति (Auto-Approve)", "ON होने पर तुरंत QR ID कार्ड जारी होता है"],
    ["leaderApplyEnabled", "पदाधिकारी आवेदन चालू रखें", "नए Leader आवेदन स्वीकार करें"],
    ["leaderPostReviewRequired", "पदाधिकारी पोस्ट के लिए Admin समीक्षा", "ON होने पर Leader की पोस्ट पहले Pending में जाएगी"],
    ["globalFeedEnabled", "होम सामुदायिक फ़ीड दिखाएँ", "सभी प्रकाशित पोस्ट होम पर दिखें"],
    ["headerTickerEnabled", "हेडर स्क्रॉलिंग सूचना पट्टी", "ब्राह्मण एकता हेडर के नीचे चलती पट्टी"],
    ["installButtonEnabled", "हेडर में चमकदार Install App बटन", "ON/OFF पल्सिंग PWA इंस्टॉल बटन"],
    ["sharePosterEnabled", "पोस्टर शेयरिंग सुविधा", "QR सहित शेयर पोस्टर जनरेट करें"],
  ];
  return `
    <div class="be-stack">
      <h2>ऐप सेटिंग्स (ON/OFF एवं Zero-Cost सीमाएँ)</h2>
      <div class="be-card">
        ${toggles
          .map(
            ([k, lbl, sub]) => `
          <div class="be-switch-row">
            <div><b>${lbl}</b><br/><small class="be-hint">${sub}</small></div>
            <button type="button" class="be-toggle" role="switch" aria-checked="${s[k] ? "true" : "false"}" data-act="adm-toggle-setting" data-key="${k}" aria-label="${lbl}"></button>
          </div>`
          )
          .join("")}
      </div>

      <form class="be-card be-stack-sm" data-form="adm-cloudinary-cfg">
        <h3 class="be-card__title">☁️ Cloudinary Free Plan नियंत्रण (Quota Guard)</h3>
        <p class="be-hint">अपना स्वतंत्र Free Cloudinary खाता जोड़ें (MJKYPPA का कोई खाता नहीं)। Monthly Upload Limit पार होने पर अपलोड स्वतः रुक जाएगा।</p>
        <div class="be-grid-2">
          <div class="be-field"><label>Cloud Name</label><input name="cloudName" value="${esc(s.uploadCfg?.cloudName || "")}" placeholder="आपका cloud name" /></div>
          <div class="be-field"><label>Unsigned Upload Preset</label><input name="uploadPreset" value="${esc(s.uploadCfg?.uploadPreset || "")}" placeholder="preset name" /></div>
          <div class="be-field"><label>Monthly Upload Guard (MB)</label><input name="maxMonthlyUploadMb" type="number" value="${esc(s.uploadCfg?.maxMonthlyUploadMb || 500)}" /></div>
          <div class="be-field"><label>सक्रिय स्थिति</label><select name="cloudinaryEnabled"><option value="false" ${!s.uploadCfg?.cloudinaryEnabled ? "selected" : ""}>OFF (Local Compressed Mode)</option><option value="true" ${s.uploadCfg?.cloudinaryEnabled ? "selected" : ""}>ON (Own Cloudinary Free)</option></select></div>
        </div>
        <button type="submit" class="be-btn be-btn--primary be-btn--sm" style="justify-self:start">Cloudinary गार्ड सेव करें</button>
      </form>
    </div>
  `;
}

function modAudit(db) {
  return `
    <div class="be-stack">
      <h2>एडमिन ऑडिट लॉग (${db.auditLogs.length})</h2>
      <div class="be-table-wrap"><table class="be-table"><thead><tr><th>समय</th><th>कर्ता</th><th>रोल</th><th>कार्य</th><th>लक्ष्य</th></tr></thead><tbody>
        ${db.auditLogs.slice(0, 60).map((a) => `<tr><td>${new Date(a.at).toLocaleString("en-IN")}</td><td><b>${esc(a.actorName)}</b></td><td>${esc(a.actorRole)}</td><td>${esc(a.action)}</td><td>${esc(a.target || "—")}</td></tr>`).join("")}
      </tbody></table></div>
    </div>
  `;
}

function modBackup(db) {
  const u = currentUser();
  const isSuper = u?.adminRole === "super";
  const cs = getCloudStatus();
  const reads = cs.metrics?.reads || 0;
  const writes = cs.metrics?.writes || 0;
  const usage = estimateStorageUsage();
  const rPct = Math.min(100, Math.round((reads / SPARK_QUOTA_LIMITS.firestoreReadsPerDay) * 100));
  const wPct = Math.min(100, Math.round((writes / SPARK_QUOTA_LIMITS.firestoreWritesPerDay) * 100));

  return `
    <div class="be-stack">
      <h2>बैकअप, Restore एवं Local → Cloud माइग्रेशन (v${APP_CONFIG.VERSION})</h2>

      <div class="be-card be-card--warm">
        <h3 class="be-card__title">1. डेटा बैकअप डाउनलोड (Export)</h3>
        <p class="be-hint" style="margin-bottom:12px">सभी PIN केवल <b>PBKDF2-SHA256 Hash</b> के रूप में एक्सपोर्ट होते हैं। कोई Plain-Text Password एक्सपोर्ट नहीं होता।</p>
        <div class="be-row">
          <button type="button" class="be-btn be-btn--primary" data-act="export-json">${icon("download", 18)} पूर्ण JSON बैकअप डाउनलोड</button>
          <button type="button" class="be-btn be-btn--green" data-act="export-csv">${icon("file", 18)} सदस्य सूची CSV डाउनलोड</button>
        </div>
      </div>

      <form class="be-card be-stack-sm" data-form="adm-restore-json">
        <h3 class="be-card__title">2. JSON बैकअप Restore / Import (केवल Super Admin)</h3>
        <p class="be-hint">बैकअप फ़ाइल से plain PIN / password पाए जाने पर सुरक्षा ब्लॉक स्वतः रोक देगा। ${cs.mode === "cloud" ? "Cloud Mode में केवल public content (banners/designations/posts/settings) restore होता है; Auth व Super Admin सुरक्षित रहते हैं।" : "Local Mode में पूर्ण डेटाबेस restore होगा।"}</p>
        <div class="be-row" style="flex-wrap:wrap">
          <input type="file" name="backupFile" accept=".json,application/json" required ${!isSuper ? "disabled" : ""} />
          <button type="submit" class="be-btn be-btn--maroon be-btn--sm" ${!isSuper ? "disabled" : ""}>Restore करें</button>
        </div>
      </form>

      <div class="be-card be-stack-sm">
        <h3 class="be-card__title">3. Local → Firebase Spark Cloud माइग्रेशन</h3>
        <p class="be-hint">${
          cs.mode === "cloud"
            ? "Firebase Spark कॉन्फ़िग सक्रिय है! नीचे क्लिक करके स्थानीय बैनर, पदनाम, पोस्ट, कमेंट्स, लोकेशन व पब्लिक सेटिंग्स Firestore में सुरक्षित रूप से माइग्रेट करें (PIN hashes स्किप होते हैं)।"
            : "अभी <code>js/firebase-config.js</code> खाली है, इसलिए साइट honest <b>Standalone Local Mode</b> में है। अपना स्वतंत्र Firebase Spark प्रोजेक्ट जोड़ते ही यह बटन सक्रिय हो जाएगा।"
        }</p>
        <div>
          <button type="button" class="be-btn be-btn--gold be-btn--sm" data-act="adm-migrate-cloud" ${!(isSuper && cs.mode === "cloud") ? "disabled" : ""}>
            ☁️ Local → Firestore Cloud माइग्रेट करें
          </button>
        </div>
      </div>

      <div class="be-card be-stack-sm">
        <h3 class="be-card__title">4. Cloud Status एवं Spark Free Quota मीटर</h3>
        <div class="be-row-between"><span>वर्तमान मोड</span><span class="be-chip ${cs.mode === "cloud" ? "be-chip--green" : "be-chip--saffron"}">${cs.mode === "cloud" ? "Cloud Firestore Spark" : "LocalStorage Only"} · ${cs.online ? "Online" : "Offline"}</span></div>
        <div class="be-row-between"><span>आज की अनुमानित Reads</span><b>${reads} / ${SPARK_QUOTA_LIMITS.firestoreReadsPerDay} (${rPct}%)</b></div>
        <div class="be-quota-bar ${reads >= APP_CONFIG.SPARK_FREE_DAILY_READ_WARN ? "is-warn" : ""}"><i style="width:${rPct}%"></i></div>
        <div class="be-row-between"><span>आज की अनुमानित Writes</span><b>${writes} / ${SPARK_QUOTA_LIMITS.firestoreWritesPerDay} (${wPct}%)</b></div>
        <div class="be-quota-bar ${writes >= APP_CONFIG.SPARK_FREE_DAILY_WRITE_WARN ? "is-warn" : ""}"><i style="width:${wPct}%"></i></div>
        <div class="be-row-between"><span>लोकल कैश आकार</span><b>${usage.kb} KB / 5 MB (${usage.docsApprox} docs)</b></div>
        <div class="be-row-between"><span>लक्ष्य क्षेत्र (Firestore Region)</span><b>${APP_CONFIG.FIRESTORE_REGION_TARGET} (Mumbai)</b></div>
      </div>
    </div>
  `;
}
