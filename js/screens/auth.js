/* ============================================================================
   BRAHMIN EKTA — Auth Screens (Live Production-Sanitized)
   Screens: splash, login, pin, newpin, register, upin, adminlogin
   Mobile + Secure PBKDF2-SHA256 PIN (Zero hardcoded credentials!)
   ============================================================================ */

import { esc, formatLockRemaining } from "../utils/crypto.js";
import { icon } from "../components/icons.js";
import { locationPickerHtml, backBar } from "../components/ui.js";
import { getDb, currentUser, hasSuperAdmin, isCloudMode } from "../services/store.js";

export function renderSplash() {
  const s = getDb().settings;
  return `
    <section class="be-splash-screen" data-screen="splash">
      <img src="./assets/emblem-round.png" alt="${esc(s.appName)} लोगो" />
      <h1>${esc(s.appName)}</h1>
      <p class="be-sub">${esc(s.appNameEn)} · अखिल भारतीय ब्राह्मण समाज डिजिटल प्लेटफॉर्म</p>
      <p class="be-chip be-chip--gold">${esc(s.tagline)}</p>
      <div class="be-stack-sm" style="width:100%;max-width:300px;margin-top:8px">
        <button type="button" class="be-btn be-btn--gold be-btn--full" data-act="nav" data-screen="login">
          ${icon("sparkles", 18)} शुरू करें / लॉगिन / पंजीकरण
        </button>
        <button type="button" class="be-btn be-btn--full" style="background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.4)" data-act="nav" data-screen="verify">
          ${icon("qr", 18)} ID कार्ड / नियुक्ति पत्र सत्यापित करें
        </button>
        <button type="button" class="be-btn be-btn--full" style="background:rgba(0,0,0,.22);color:#FFE7A8;border-color:rgba(212,175,55,.45)" data-act="nav" data-screen="adminlogin">
          ${icon("shield", 16)} Admin Console (/#admin)
        </button>
      </div>
      <p style="font-size:11.5px;opacity:.78;margin-top:12px">28 राज्य · 8 केंद्र शासित प्रदेश · 712 जिले · 100% निःशुल्क सदस्यता</p>
    </section>
  `;
}

export function renderLogin() {
  const s = getDb().settings;
  return `
    <section class="be-auth-card" data-screen="login">
      <div class="be-auth-hero">
        <img src="./assets/emblem-round.png" alt="${esc(s.appName)}" />
        <h1>${esc(s.appName)} में स्वागत है</h1>
        <p>${esc(s.tagline)} · अखिल भारतीय डिजिटल मंच</p>
      </div>
      <div class="be-auth-body">
        <form class="be-stack-sm" data-form="mobile-lookup">
          <div class="be-field">
            <label for="login-mobile">10 अंकों का मोबाइल नंबर *</label>
            <input id="login-mobile" name="mobile" type="tel" inputmode="numeric" maxlength="10" placeholder="उदा. 9XXXXXXXXX" required />
          </div>
          <button type="submit" class="be-btn be-btn--primary be-btn--full">
            आगे बढ़ें ${icon("check", 18)}
          </button>
        </form>

        <div class="be-alert be-alert--info">
          <b>🔒 सुरक्षित Zero-Cost Login</b>
          <span>${isCloudMode() ? "Firebase Auth (Spark Free) सक्रिय है। SMS OTP शुल्क से बचने हेतु बंद है।" : "पंजीकृत नंबर पर <b>PBKDF2-SHA256 Hashed PIN</b> सत्यापन होता है। नए नंबर सीधे निःशुल्क पंजीकरण पर जाते हैं। SMS OTP शुल्क से बचने हेतु बंद है।"}</span>
        </div>

        <div class="be-row-between">
          <button type="button" class="be-btn be-btn--sm" data-act="nav" data-screen="register">${icon("plus", 14)} नया पंजीकरण</button>
          <button type="button" class="be-btn be-btn--sm" data-act="nav" data-screen="verify">${icon("qr", 14)} QR सत्यापन</button>
          <button type="button" class="be-btn be-btn--sm" data-act="nav" data-screen="adminlogin">${icon("shield", 14)} Admin Login</button>
        </div>
      </div>
    </section>
  `;
}

export function renderPin(params = {}) {
  const mobile = params.mobile || "";
  const userName = params.userName || "";
  const lockedUntil = Number(params.lockedUntil || 0);
  const isLocked = lockedUntil > Date.now();
  return `
    <section class="be-auth-card" data-screen="pin">
      <div class="be-auth-hero">
        <img src="./assets/emblem-round.png" alt="ब्राह्मण एकता" />
        <h2>सुरक्षित PIN दर्ज करें</h2>
        <p>${userName ? esc(userName) + " · " : ""}+91 ${esc(mobile)}</p>
      </div>
      <div class="be-auth-body">
        ${
          isLocked
            ? `<div class="be-alert be-alert--danger"><b>⛔ खाता अस्थायी रूप से लॉक है</b><span>लगातार 5 गलत प्रयासों के कारण सुरक्षा लॉक सक्रिय है। कृपया <b>${formatLockRemaining(lockedUntil)}</b> बाद प्रयास करें।</span></div>`
            : `<form class="be-stack-sm" data-form="pin-login">
                <input type="hidden" name="mobile" value="${esc(mobile)}" />
                <div class="be-field">
                  <label for="pin-input">अपना 4 से 6 अंकों का PIN दर्ज करें *</label>
                  <input id="pin-input" name="pin" type="password" inputmode="numeric" maxlength="6" minlength="4" placeholder="••••" required autofocus style="text-align:center;font-size:22px;letter-spacing:0.35em" />
                </div>
                <button type="submit" class="be-btn be-btn--green be-btn--full">${icon("lock", 18)} सुरक्षित लॉगिन</button>
              </form>`
        }

        <div class="be-row-between">
          <button type="button" class="be-btn be-btn--sm" data-act="nav" data-screen="login">${icon("back", 14)} नंबर बदलें</button>
          ${isCloudMode() ? `<button type="button" class="be-btn be-btn--sm" data-act="nav" data-screen="register" data-mobile="${esc(mobile)}">नया खाता?</button>` : ""}
          <button type="button" class="be-btn be-btn--sm" data-act="nav" data-screen="newpin" data-mobile="${esc(mobile)}">PIN भूल गए?</button>
        </div>
      </div>
    </section>
  `;
}

export function renderNewPin(params = {}) {
  const mobile = params.mobile || "";
  return `
    <section class="be-auth-card" data-screen="newpin">
      <div class="be-auth-hero">
        <img src="./assets/emblem-round.png" alt="ब्राह्मण एकता" />
        <h2>PIN रीसेट अनुरोध</h2>
        <p>शून्य शुल्क · सुरक्षित सत्यापन आधारित रीसेट</p>
      </div>
      <div class="be-auth-body">
        <div class="be-alert ${isCloudMode() ? "be-alert--info" : ""}">
          <b>${isCloudMode() ? "ℹ️ Spark Free Cloud नोट:" : "कैसे काम करता है?"}</b>
          <span>${
            isCloudMode()
              ? "आपका रीसेट अनुरोध सुरक्षित रूप से <b>Admin Security Queue</b> (<code>pinRequests</code>) में भेजा जाएगा। Spark Free पर बिना Blaze/Cloud Functions के स्वचालित SMS या Admin पासवर्ड रीसेट उपलब्ध नहीं है (<b>PAID SERVICE REQUIRED – NOT ACTIVATED</b>); Admin पहचान सत्यापन के बाद Firebase Console से सहायता कर सकते हैं।"
              : "SMS OTP पर शुल्क लगता है। आपका रीसेट अनुरोध सुरक्षित रूप से <b>Admin Security Queue</b> में जाएगा। सत्यापन के बाद प्रशासक अस्थायी PIN सेट करेगा (हर रीसेट Audit Log में दर्ज होता है)।"
          }</span>
        </div>
        <form class="be-stack-sm" data-form="pin-reset-req">
          <div class="be-field">
            <label for="rp-mobile">पंजीकृत मोबाइल नंबर *</label>
            <input id="rp-mobile" name="mobile" type="tel" maxlength="10" value="${esc(mobile)}" required />
          </div>
          <div class="be-field">
            <label for="rp-reason">कारण / पहचान विवरण *</label>
            <textarea id="rp-reason" name="reason" minlength="5" placeholder="उदा. मैं अपना PIN भूल गया हूँ, कृपया सत्यापन उपरांत रीसेट करें।" required></textarea>
          </div>
          <button type="submit" class="be-btn be-btn--primary be-btn--full">अनुरोध भेजें</button>
          <button type="button" class="be-btn be-btn--full" data-act="nav" data-screen="login">लॉगिन पर वापस जाएँ</button>
        </form>
      </div>
    </section>
  `;
}

export function renderRegister(params = {}) {
  const mobile = params.mobile || "";
  const s = getDb().settings;
  const draftLoc = params.location || {};
  return `
    <section class="be-auth-card" data-screen="register" style="max-width:620px;margin:14px auto">
      <div class="be-auth-hero">
        <img src="./assets/emblem-round.png" alt="ब्राह्मण एकता" />
        <h2>नया पंजीकरण (निःशुल्क)</h2>
        <p>अखिल भारतीय ब्राह्मण एकता मंच से जुड़ें · 1 मिनट में पंजीकरण</p>
      </div>
      <div class="be-auth-body">
        <form class="be-stack-sm" data-form="register">
          <div class="be-grid-2">
            <div class="be-field">
              <label for="reg-mobile">मोबाइल नंबर *</label>
              <input id="reg-mobile" name="mobile" type="tel" maxlength="10" value="${esc(mobile)}" required />
            </div>
            <div class="be-field">
              <label for="reg-name">पूरा नाम *</label>
              <input id="reg-name" name="name" placeholder="अपना पूरा नाम लिखें" required />
            </div>
            <div class="be-field">
              <label for="reg-gotra">गोत्र (वैकल्पिक)</label>
              <input id="reg-gotra" name="gotra" placeholder="उदा. भारद्वाज, कश्यप, वशिष्ठ" />
            </div>
            <div class="be-field">
              <label for="reg-blood">रक्त समूह (Blood Group)</label>
              <select id="reg-blood" name="bloodGroup">
                <option value="">— चुनें —</option>
                ${["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((g) => `<option value="${g}">${g}</option>`).join("")}
              </select>
            </div>
          </div>

          <hr style="border:0;border-top:1px solid var(--be-border);margin:4px 0" />
          <b style="font-size:13.5px;color:#6B141E">📍 आपका अखिल भारतीय पता (All India Location)</b>
          ${locationPickerHtml({ prefix: "regloc", value: draftLoc, required: true })}

          <hr style="border:0;border-top:1px solid var(--be-border);margin:4px 0" />
          <div class="be-grid-2">
            <div class="be-field">
              <label for="reg-pin">नया सुरक्षा PIN बनाएँ (4–6 अंक) *</label>
              <input id="reg-pin" name="pin" type="password" inputmode="numeric" maxlength="6" minlength="4" placeholder="कमजोर PIN न रखें" required />
            </div>
            <div class="be-field">
              <label for="reg-pin2">PIN पुनः दर्ज करें *</label>
              <input id="reg-pin2" name="confirmPin" type="password" inputmode="numeric" maxlength="6" minlength="4" placeholder="दोबारा वही PIN लिखें" required />
            </div>
          </div>

          ${
            s.membershipEnabled
              ? `<label class="be-card be-card--warm" style="display:flex;align-items:center;gap:10px;padding:12px;cursor:pointer">
                  <input type="checkbox" name="joinMembership" checked style="width:20px;height:20px;accent-color:#147A46" />
                  <span><b style="color:#0F6037">निःशुल्क सदस्यता से अभी जुड़ें</b><br/><small class="be-hint">${s.membershipAutoApprove ? "तुरंत डिजिटल QR सदस्यता ID कार्ड प्राप्त करें।" : "प्रशासक की स्वीकृति उपरांत कार्ड जारी होगा।"}</small></span>
                </label>`
              : ""
          }

          <button type="submit" class="be-btn be-btn--primary be-btn--full">पंजीकरण पूरा करें</button>
          <button type="button" class="be-btn be-btn--full" data-act="nav" data-screen="login">पहले से खाता है? लॉगिन करें</button>
        </form>
      </div>
    </section>
  `;
}

export function renderUpdatePin() {
  const u = currentUser();
  return `
    <div class="be-stack" data-screen="upin">
      ${backBar("account", "खाता सेटिंग्स पर वापस")}
      <div class="be-card">
        <h2 class="be-card__title">${icon("lock", 20)} सुरक्षा PIN बदलें</h2>
        <p class="be-hint" style="margin-bottom:12px">आपका नया PIN <b>PBKDF2-SHA256</b> (100,000 iterations + random salt) से एन्क्रिप्ट होकर सेव होगा।</p>
        <form class="be-stack-sm" data-form="change-pin">
          <div class="be-field">
            <label for="old-pin">वर्तमान PIN *</label>
            <input id="old-pin" name="oldPin" type="password" inputmode="numeric" maxlength="6" required />
          </div>
          <div class="be-field">
            <label for="new-pin">नया PIN (4–6 अंक) *</label>
            <input id="new-pin" name="newPin" type="password" inputmode="numeric" maxlength="6" minlength="4" required />
          </div>
          <div class="be-field">
            <label for="new-pin2">नए PIN की पुष्टि करें *</label>
            <input id="new-pin2" name="confirmPin" type="password" inputmode="numeric" maxlength="6" minlength="4" required />
          </div>
          <div class="be-alert be-alert--info">
            <span>खाता: <b>${esc(u?.name || "")}</b> · कमजोर PIN स्वतः अस्वीकार हो जाते हैं।</span>
          </div>
          <button type="submit" class="be-btn be-btn--primary">PIN अपडेट करें</button>
        </form>
      </div>
    </div>
  `;
}

export function renderAdminLogin() {
  const s = getDb().settings;
  const cloud = isCloudMode();
  const needsFirstSetup = !cloud && !hasSuperAdmin();

  if (needsFirstSetup) {
    return `
      <section class="be-auth-card" data-screen="adminlogin" style="max-width:560px;margin:20px auto;border:2px solid var(--be-gold)">
        <div class="be-auth-hero" style="background:linear-gradient(145deg,#2E060B 0%,#4A0B13 60%,#6B141E 100%)">
          <img src="./assets/emblem-round.png" alt="${esc(s.appName)} Admin" />
          <span class="be-chip be-chip--gold" style="margin-top:4px">🛡️ FIRST-TIME SUPER ADMIN SETUP</span>
          <h1>प्रथम मुख्य प्रशासक सेटअप</h1>
          <p>इस साइट में कोई Hardcoded पासवर्ड नहीं है — नीचे अपना असली Super Admin खाता बनाएँ</p>
        </div>
        <div class="be-auth-body">
          <div class="be-alert be-alert--info">
            <b>एक बार का सुरक्षित सेटअप (केवल Local Mode):</b>
            <span>यह फ़ॉर्म केवल तब तक दिखता है जब तक कोई Super Admin खाता नहीं बना है। खाता बनते ही यह स्थायी रूप से बंद हो जाएगा। (Cloud Mode में यह स्वतः HARD-BLOCK रहता है।)</span>
          </div>
          <form class="be-stack-sm" data-form="admin-first-setup">
            <div class="be-grid-2">
              <div class="be-field">
                <label for="sa-name">मुख्य प्रशासक का नाम *</label>
                <input id="sa-name" name="name" placeholder="अपना पूरा नाम" required />
              </div>
              <div class="be-field">
                <label for="sa-mobile">Admin मोबाइल नंबर (Login ID) *</label>
                <input id="sa-mobile" name="mobile" type="tel" inputmode="numeric" maxlength="10" placeholder="10 अंकों का मोबाइल नंबर" required />
              </div>
            </div>
            ${locationPickerHtml({ prefix: "saloc", value: {}, required: true })}
            <div class="be-grid-2">
              <div class="be-field">
                <label for="sa-pin">मजबूत सुरक्षा PIN (4–6 अंक) *</label>
                <input id="sa-pin" name="pin" type="password" inputmode="numeric" maxlength="6" minlength="4" placeholder="••••" required />
              </div>
              <div class="be-field">
                <label for="sa-pin2">PIN पुष्टि *</label>
                <input id="sa-pin2" name="confirmPin" type="password" inputmode="numeric" maxlength="6" minlength="4" placeholder="••••" required />
              </div>
            </div>
            <button type="submit" class="be-btn be-btn--maroon be-btn--full">${icon("shield", 18)} Super Admin बनाएँ और Console खोलें</button>
          </form>
          <button type="button" class="be-btn be-btn--full" data-act="nav" data-screen="login">${icon("back", 16)} मुख्य वेबसाइट पर वापस जाएँ</button>
        </div>
      </section>
    `;
  }

  return `
    <section class="be-auth-card" data-screen="adminlogin" style="max-width:480px;margin:20px auto;border:2px solid var(--be-gold)">
      <div class="be-auth-hero" style="background:linear-gradient(145deg,#2E060B 0%,#4A0B13 60%,#6B141E 100%)">
        <img src="./assets/emblem-round.png" alt="${esc(s.appName)} Admin" />
        <span class="be-chip be-chip--gold" style="margin-top:4px">🛡️ RESTRICTED ADMIN CONSOLE</span>
        <h1>${esc(s.appName)} Admin Login</h1>
        <p>केवल अधिकृत प्रशासकों (Super / Sub / Content / Moderation / Approval) हेतु</p>
      </div>
      <div class="be-auth-body">
        ${
          cloud
            ? `<div class="be-alert be-alert--info">
                <b>🔒 Cloud Security Active (Zero Frontend Elevation):</b>
                <span>प्रथम Super Admin को वेब फ़ॉर्म से नहीं बनाया जा सकता। पहले सामान्य रूप से Register करें, फिर <b>Firebase Console → Firestore → users/{uid}</b> में <code>adminRole: "super"</code> और <code>role: "admin"</code> सेट करें।</span>
              </div>`
            : ""
        }
        <form class="be-stack-sm" data-form="admin-login">
          <div class="be-field">
            <label for="adm-mobile">Admin मोबाइल नंबर (Login ID) *</label>
            <input id="adm-mobile" name="mobile" type="tel" inputmode="numeric" maxlength="10" placeholder="10 अंकों का Admin ID" required />
          </div>
          <div class="be-field">
            <label for="adm-pin">सुरक्षा PIN *</label>
            <input id="adm-pin" name="pin" type="password" inputmode="numeric" maxlength="6" minlength="4" placeholder="••••" required />
          </div>
          <button type="submit" class="be-btn be-btn--maroon be-btn--full">${icon("shield", 18)} Admin Console खोलें</button>
        </form>

        <div class="be-alert be-alert--info">
          <b>सुरक्षा नीति:</b>
          <span>इस अलग URL (<code>/#admin</code>) से केवल वैध <b>Admin Role</b> वाले खाते ही प्रवेश कर सकते हैं। सभी संवेदनशील कार्य <b>Audit Log</b> में दर्ज होते हैं।</span>
        </div>

        <button type="button" class="be-btn be-btn--full" data-act="nav" data-screen="login">${icon("back", 16)} मुख्य वेबसाइट पर वापस जाएँ</button>
      </div>
    </section>
  `;
}
