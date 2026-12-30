/* ============================================================================
   BRAHMIN EKTA — Shared UI Components
   Header (with Shining ON/OFF Pulsing Install Button), Bottom Nav, Location
   Picker (All India), Carousel, Post Card, Install Guide Modal, Share Sheet
   ============================================================================ */

import { esc, safeUrl } from "../utils/crypto.js";
import { icon } from "./icons.js";
import { INDIA_STATES, getDistrictsForState, getBlocksForDistrict } from "../data/india-locations.js";
import { parseYouTubeId, parseFacebookVideoUrl, youtubeEmbedUrl, facebookEmbedUrl } from "../utils/media.js";
import {
  getDb,
  currentUser,
  isMember,
  canCreatePost,
  canAccessAdmin,
  unreadNotifCount,
  getCloudStatus,
} from "../services/store.js";
import { APP_CONFIG } from "../config.js";

export function avatarHtml(user, lg = false) {
  const cls = lg ? "be-avatar be-avatar--lg" : "be-avatar";
  const p = safeUrl(user?.photo);
  if (p) return `<div class="${cls}"><img src="${esc(p)}" alt="${esc(user?.name || "")}" /></div>`;
  const ini = String(user?.name || "BE")
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0] || "")
    .join("")
    .toUpperCase();
  return `<div class="${cls}">${esc(ini || "BE")}</div>`;
}

export function backBar(targetScreen = "home", label = "वापस जाएँ") {
  return `
    <div class="be-backbar">
      <button type="button" class="be-backbtn" data-act="nav" data-screen="${targetScreen}">
        ${icon("back", 16)} ${esc(label)}
      </button>
    </div>
  `;
}

export function installButtonHtml(isInstalled) {
  const s = getDb().settings;
  if (!s.installButtonEnabled) return "";
  if (isInstalled) {
    return `
      <button type="button" class="be-install-btn is-installed" data-act="pwa-install" id="header-install-btn" aria-label="App Installed — OPEN APP">
        ${icon("check", 15)} <span>INSTALLED</span>
      </button>
    `;
  }
  return `
    <button type="button" class="be-install-btn" data-act="pwa-install" id="header-install-btn" aria-label="ब्राह्मण एकता ऐप इंस्टॉल करें (INSTALL NOW)">
      ${icon("download", 17)}
      <span class="be-install-txt-long">INSTALL NOW</span>
      <span class="be-install-txt-short">INSTALL</span>
    </button>
  `;
}

export function modeStripHtml(view) {
  const u = currentUser();
  const isAdm = canAccessAdmin(u);
  const cs = getCloudStatus();
  const reads = cs.metrics?.reads || 0;
  const writes = cs.metrics?.writes || 0;
  const nearQuota = cs.mode === "cloud" && (reads >= APP_CONFIG.SPARK_FREE_DAILY_READ_WARN || writes >= APP_CONFIG.SPARK_FREE_DAILY_WRITE_WARN);
  const dotColor = !cs.online ? "#EF4444" : cs.mode === "cloud" ? (cs.state === "error" ? "#F59E0B" : "#38D39F") : "#F59E0B";
  const label = !cs.online
    ? "ऑफ़लाइन मोड — इंटरनेट उपलब्ध होते ही सिंक होगा"
    : cs.mode === "cloud"
    ? cs.state === "error"
      ? `Cloud Sync त्रुटि · ${cs.error.slice(0, 48)}`
      : `v${APP_CONFIG.VERSION} · Firebase Spark Cloud LIVE (${APP_CONFIG.FIRESTORE_REGION_TARGET})`
    : `v${APP_CONFIG.VERSION} · Standalone Local Mode (Cross-Device Sync हेतु Firebase Spark कॉन्फ़िग जोड़ें)`;

  return `
    <div class="be-mode-strip" data-cloud-mode="${cs.mode}" data-online="${cs.online}">
      <span class="be-mode-strip__tag">
        <span class="be-mode-strip__dot" style="background:${dotColor};box-shadow:0 0 8px ${dotColor}"></span>
        <span>${esc(label)}</span>
        ${nearQuota ? `<span class="be-chip be-chip--red" style="font-size:10px;padding:1px 6px">⚠️ Spark 80%+ Quota</span>` : ""}
      </span>
      <div class="be-mode-strip__actions">
        ${
          isAdm
            ? `
          <button type="button" class="be-mini-btn ${view === "user" ? "is-active" : ""}" data-act="set-view" data-view="user">User App</button>
          <button type="button" class="be-mini-btn ${view === "admin" ? "is-active" : ""}" data-act="set-view" data-view="admin">Admin Panel</button>
        `
            : `<button type="button" class="be-mini-btn" data-act="nav" data-screen="verify">${icon("qr", 12)} QR सत्यापन</button>`
        }
      </div>
    </div>
    ${
      !cs.online
        ? `<div class="be-offline-banner" role="status">📴 आप अभी ऑफ़लाइन हैं — कैश्ड स्क्रीन उपलब्ध हैं। नया डेटा ऑनलाइन होने पर सेव/सिंक करें।</div>`
        : ""
    }
  `;
}

export function headerHtml({ screen, view, isInstalled }) {
  const u = currentUser();
  const db = getDb();
  const unread = unreadNotifCount(u);
  const ticker = db.banners.find((b) => b.placement === "header" && b.active);

  const navItems = [
    ["home", "Home", "home"],
    ["leaders", "पदाधिकारी", "award"],
    ["idcard", "ID कार्ड", "id"],
    ...(canCreatePost(u) ? [["create", "पोस्ट बनाएँ", "plus"]] : []),
    ["notifications", "सूचनाएँ", "bell"],
    ["profile", "प्रोफ़ाइल", "user"],
  ];

  return `
    <header class="be-header">
      <div class="be-header__inner">
        <button type="button" class="be-brand" data-act="nav" data-screen="${u ? "home" : "login"}">
          <img class="be-brand__logo" src="./assets/emblem-round.png" alt="ब्राह्मण एकता लोगो" />
          <span class="be-brand__txt">
            <span class="be-brand__title">${esc(db.settings.appName)}</span>
            <span class="be-brand__sub">${esc(db.settings.tagline)}</span>
          </span>
        </button>

        ${
          u && view === "user"
            ? `<nav class="be-desktop-nav" aria-label="मुख्य नेविगेशन">
                ${navItems
                  .map(
                    ([id, lbl, ic]) => `
                  <button type="button" data-act="nav" data-screen="${id}" ${screen === id ? 'aria-current="page"' : ""}>
                    ${icon(ic, 16)} <span>${lbl}</span>
                    ${id === "notifications" && unread ? `<span class="be-badge-dot">${unread}</span>` : ""}
                  </button>`
                  )
                  .join("")}
              </nav>`
            : ""
        }

        <div class="be-header__right">
          ${installButtonHtml(isInstalled)}
          ${
            u
              ? `
            <button type="button" class="be-hdr-icon-btn" data-act="nav" data-screen="notifications" aria-label="सूचनाएँ">
              ${icon("bell", 18)}
              ${unread ? `<span class="be-badge-dot">${unread}</span>` : ""}
            </button>
            <button type="button" class="be-hdr-avatar" data-act="nav" data-screen="profile" aria-label="मेरा प्रोफ़ाइल">
              ${safeUrl(u.photo) ? `<img src="${esc(safeUrl(u.photo))}" alt="${esc(u.name)}" />` : esc((u.name || "B").slice(0, 1))}
            </button>
          `
              : ""
          }
        </div>
      </div>
      ${
        db.settings.headerTickerEnabled && ticker && view === "user"
          ? `<div class="be-ticker" role="marquee" aria-label="घोषणा"><div class="be-ticker__track">${esc(ticker.title)}</div></div>`
          : ""
      }
    </header>
  `;
}

export function bottomNavHtml(screen) {
  const u = currentUser();
  if (!u) return "";
  const unread = unreadNotifCount(u);
  const tabs = [
    ["home", "होम", "home"],
    ["leaders", "पदाधिकारी", "award"],
    ...(canCreatePost(u) ? [["create", "पोस्ट", "plus"]] : []),
    ["idcard", "ID कार्ड", "id"],
    ["notifications", "सूचनाएँ", "bell"],
    ["profile", "प्रोफ़ाइल", "user"],
  ].slice(0, 6);
  return `
    <nav class="be-bnav" aria-label="मोबाइल नेविगेशन" style="--ntabs:${tabs.length}">
      ${tabs
        .map(
          ([id, lbl, ic]) => `
        <button type="button" data-act="nav" data-screen="${id}" ${screen === id ? 'aria-current="page"' : ""}>
          ${icon(ic, 22)}
          <span>${lbl}</span>
          ${id === "notifications" && unread ? `<span class="be-badge-dot">${unread}</span>` : ""}
        </button>`
        )
        .join("")}
    </nav>
  `;
}

/**
 * Reusable All India Cascading Location Picker
 * State/UT (28 + 8) -> District -> Tehsil/Block -> Panchayat/Municipality/City
 */
export function locationPickerHtml({ prefix = "loc", value = {}, required = true } = {}) {
  const db = getDb();
  const selState = value.state || "";
  const selDistrict = value.district || "";
  const selBlock = value.block || "";
  const localArea = value.localArea || "";

  const districts = selState ? getDistrictsForState(selState, db.customLocations || []) : [];
  const blocks = selState && selDistrict ? getBlocksForDistrict(selState, selDistrict, db.customLocations || []) : [];

  return `
    <div class="be-grid-2" data-loc-group="${prefix}">
      <div class="be-field">
        <label for="${prefix}-state">राज्य / केंद्र शासित प्रदेश ${required ? "*" : ""}</label>
        <select id="${prefix}-state" name="${prefix}_state" data-loc-change="state" data-prefix="${prefix}" ${required ? "required" : ""}>
          <option value="">— राज्य चुनें (28 राज्य / 8 UT) —</option>
          ${INDIA_STATES.map(
            (s) =>
              `<option value="${esc(s.name)}" ${selState === s.name ? "selected" : ""}>${esc(s.hi)} (${esc(s.name)})</option>`
          ).join("")}
        </select>
      </div>
      <div class="be-field">
        <label for="${prefix}-district">जिला (District) ${required ? "*" : ""}</label>
        <select id="${prefix}-district" name="${prefix}_district" data-loc-change="district" data-prefix="${prefix}" ${required ? "required" : ""} ${!selState ? "disabled" : ""}>
          <option value="">${selState ? "— जिला चुनें —" : "पहले राज्य चुनें"}</option>
          ${districts.map((d) => `<option value="${esc(d)}" ${selDistrict === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
        </select>
      </div>
      <div class="be-field">
        <label for="${prefix}-block">तहसील / ब्लॉक (Tehsil / Block)</label>
        <input id="${prefix}-block" name="${prefix}_block" list="${prefix}-blocks-list" value="${esc(selBlock)}" placeholder="तहसील या ब्लॉक लिखें / चुनें" />
        <datalist id="${prefix}-blocks-list">
          ${blocks.map((b) => `<option value="${esc(b)}"></option>`).join("")}
        </datalist>
      </div>
      <div class="be-field">
        <label for="${prefix}-area">पंचायत / नगर पालिका / शहर / वार्ड</label>
        <input id="${prefix}-area" name="${prefix}_localArea" value="${esc(localArea)}" placeholder="उदा. सिविल लाइन्स / ग्राम का नाम" />
      </div>
    </div>
  `;
}

export function carouselHtml(banners, activeIdx = 0) {
  const list = banners.filter((b) => b.placement === "carousel" && b.active).sort((a, b) => (a.order || 0) - (b.order || 0));
  if (!list.length) return "";
  const idx = activeIdx % list.length;
  return `
    <section class="be-carousel" aria-label="मुख्य बैनर स्लाइडर">
      <div class="be-carousel__track" style="transform:translateX(-${idx * 100}%)">
        ${list
          .map(
            (b) => `
          <div class="be-slide" style="background-image:url('${esc(safeUrl(b.image) || "./assets/banner-hero.jpg")}')" data-act="open-banner" data-id="${esc(b.id)}">
            ${b.tag ? `<span class="be-slide__tag">${esc(b.tag)}</span>` : ""}
            <h3>${esc(b.title)}</h3>
            ${b.sub ? `<p>${esc(b.sub)}</p>` : ""}
          </div>`
          )
          .join("")}
      </div>
      ${
        list.length > 1
          ? `
        <button type="button" class="be-carousel__arrow be-carousel__arrow--prev" data-act="slide-prev" aria-label="पिछला बैनर">‹</button>
        <button type="button" class="be-carousel__arrow be-carousel__arrow--next" data-act="slide-next" aria-label="अगला बैनर">›</button>
        <div class="be-carousel__dots">
          ${list.map((_, i) => `<button type="button" class="${i === idx ? "is-active" : ""}" data-act="slide-go" data-idx="${i}" aria-label="बैनर ${i + 1}"></button>`).join("")}
        </div>`
          : ""
      }
    </section>
  `;
}

export function postCardHtml(p, detail = false, playingVideoId = "") {
  const u = currentUser();
  const liked = u && (p.likes || []).includes(u.id);
  const ytId = p.videoUrl ? parseYouTubeId(p.videoUrl) : "";
  const fbUrl = p.videoUrl && !ytId ? parseFacebookVideoUrl(p.videoUrl) : "";
  const visibleComments = (p.comments || []).filter((c) => !c.hidden);

  let videoBlock = "";
  if (ytId) {
    if (playingVideoId === p.id) {
      videoBlock = `<div class="be-video-wrap"><iframe src="${youtubeEmbedUrl(ytId)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="${esc(p.title)}"></iframe></div>`;
    } else {
      videoBlock = `
        <div class="be-video-wrap">
          <button type="button" class="be-yt-thumb" style="background-image:linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.35)),url('https://i.ytimg.com/vi/${esc(ytId)}/hqdefault.jpg')" data-act="play-video" data-id="${esc(p.id)}" aria-label="वीडियो चलाएँ">
            <span class="be-yt-play">▶</span>
          </button>
        </div>
        <p class="be-hint">YouTube Embed (Zero Hosting Cost) — <a href="https://www.youtube.com/watch?v=${esc(ytId)}" target="_blank" rel="noopener">YouTube पर खोलें</a></p>`;
    }
  } else if (fbUrl) {
    videoBlock = `
      <div class="be-video-wrap">
        <iframe src="${facebookEmbedUrl(fbUrl)}" allowfullscreen allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" title="${esc(p.title)}"></iframe>
      </div>
      <p class="be-hint">Facebook Embed — <a href="${esc(fbUrl)}" target="_blank" rel="noopener">Facebook पर देखें</a></p>`;
  }

  return `
    <article class="be-post" data-post="${esc(p.id)}">
      <div class="be-post__head">
        ${avatarHtml({ name: p.authorName })}
        <div class="be-post__meta">
          <b>${esc(p.authorName)} ${p.pinned ? `<span class="be-chip be-chip--gold">पिन किया गया</span>` : ""}</b>
          <small>${esc(p.authorRole || "ब्राह्मण एकता")} · ${new Date(p.createdAt).toLocaleDateString("en-IN")}</small>
        </div>
        ${p.status === "pending" ? `<span class="be-chip be-chip--saffron">समीक्षाधीन</span>` : ""}
      </div>
      <div class="be-post__body">
        ${p.title ? `<h3>${esc(p.title)}</h3>` : ""}
        <p>${esc(p.body)}</p>
        ${safeUrl(p.image) ? `<img class="be-post__img" src="${esc(safeUrl(p.image))}" alt="${esc(p.title || "पोस्ट इमेज")}" loading="lazy" />` : ""}
        ${videoBlock}
      </div>
      <div class="be-post__actions">
        <button type="button" class="${liked ? "is-liked" : ""}" data-act="like-post" data-id="${esc(p.id)}">
          ${icon("heart", 18, liked)} <span>${(p.likes || []).length}</span>
        </button>
        <button type="button" data-act="open-post" data-id="${esc(p.id)}">
          ${icon("chat", 18)} <span>${visibleComments.length} कमेंट</span>
        </button>
        <button type="button" data-act="share-post" data-id="${esc(p.id)}">
          ${icon("share", 18)} <span>शेयर</span>
        </button>
        ${
          !detail
            ? `<button type="button" data-act="report-post" data-id="${esc(p.id)}" title="रिपोर्ट करें">${icon("flag", 16)}</button>`
            : ""
        }
      </div>
    </article>
  `;
}

export function installGuideModalHtml({ canPrompt, isIos, isInstalled }) {
  return `
    <div class="be-modal-backdrop" data-act="close-modal">
      <div class="be-modal" role="dialog" aria-modal="true" aria-label="ब्राह्मण एकता ऐप इंस्टॉल करें" data-stop-prop>
        <div class="be-modal__head">
          <h3>📲 ब्राह्मण एकता ऐप इंस्टॉल करें</h3>
          <button type="button" class="be-modal__close" data-act="close-modal" aria-label="बंद करें">×</button>
        </div>
        <div class="be-modal__body">
          <div class="be-row" style="justify-content:center;text-align:center;flex-direction:column">
            <img src="./assets/emblem-round.png" width="76" height="76" alt="ब्राह्मण एकता" style="border-radius:50%;border:3px solid #D4AF37" />
            <b style="color:#4A0B13;font-size:17px">ब्राह्मण एकता — असली वेब ऐप (PWA)</b>
            <p class="be-hint">एक बार इंस्टॉल करने पर यह सीधे आपके मोबाइल की होम स्क्रीन पर ऐप की तरह खुलता है — बिना Play Store के, बिल्कुल निःशुल्क!</p>
          </div>

          ${
            isInstalled
              ? `<div class="be-alert be-alert--green"><b>✅ यह ऐप पहले से इंस्टॉल है!</b><span>आप इसे अपनी होम स्क्रीन से स्टैंडअलोन ऐप की तरह इस्तेमाल कर सकते हैं।</span></div>`
              : canPrompt
              ? `<button type="button" class="be-btn be-btn--primary be-btn--full" data-act="pwa-prompt-now">${icon("download", 18)} अभी 1-क्लिक में इंस्टॉल करें</button>`
              : isIos
              ? `<div class="be-alert be-alert--info">
                  <b>iPhone / iPad (Safari) में इंस्टॉल करने के 3 आसान चरण:</b>
                  <ol style="margin-top:6px;display:grid;gap:4px">
                    <li>नीचे Safari टूलबार में <b>Share (↑)</b> बटन दबाएँ।</li>
                    <li>थोड़ा नीचे स्क्रॉल कर <b>“Add to Home Screen”</b> चुनें।</li>
                    <li>ऊपर दाएँ <b>“Add”</b> दबाएँ — ऐप तैयार!</li>
                  </ol>
                </div>`
              : `<div class="be-alert be-alert--info">
                  <b>Android Chrome / Desktop Browser में इंस्टॉल करने के तरीके:</b>
                  <ol style="margin-top:6px;display:grid;gap:4px">
                    <li><b>Android Chrome:</b> ऊपर दाएँ <b>⋮ (मेनू)</b> दबाएँ → <b>“Add to Home screen” / “Install app”</b> चुनें।</li>
                    <li><b>Desktop Chrome / Edge:</b> Address bar के दाएँ कोने में <b>Install (⊕)</b> आइकन दबाएँ।</li>
                    <li><i>नोट: रियल 1-टैप इंस्टॉल प्रॉम्प्ट HTTPS लाइव लिंक पर (जैसे Firebase Hosting Spark / Cloudflare Pages) स्वतः सक्रिय होता है।</i></li>
                  </ol>
                </div>`
          }

          <div class="be-card be-card--warm" style="padding:12px">
            <b style="font-size:13px;color:#4A0B13">PWA स्टेटस जाँच:</b>
            <div class="be-row" style="margin-top:6px">
              <span class="be-chip be-chip--green">✓ Manifest सक्रिय</span>
              <span class="be-chip be-chip--green">✓ Service Worker</span>
              <span class="be-chip ${canPrompt ? "be-chip--green" : "be-chip--saffron"}">${canPrompt ? "✓ 1-Tap Ready" : "Manual / HTTPS Ready"}</span>
            </div>
          </div>
        </div>
        <div class="be-modal__foot">
          <button type="button" class="be-btn" data-act="close-modal">बंद करें</button>
        </div>
      </div>
    </div>
  `;
}

export function bannerModalHtml(b) {
  return `
    <div class="be-modal-backdrop" data-act="close-modal">
      <div class="be-modal" role="dialog" aria-modal="true" data-stop-prop>
        <div class="be-modal__head">
          <h3>${esc(b.tag || "ब्राह्मण एकता")}</h3>
          <button type="button" class="be-modal__close" data-act="close-modal">×</button>
        </div>
        <div class="be-modal__body">
          ${safeUrl(b.image) ? `<img src="${esc(safeUrl(b.image))}" alt="${esc(b.title)}" style="border-radius:12px;width:100%" />` : ""}
          <h3 style="color:#4A0B13">${esc(b.title)}</h3>
          <p class="be-hint">${esc(b.sub || "")}</p>
          <p style="font-size:14px">${esc(b.detail || "")}</p>
        </div>
        <div class="be-modal__foot">
          <button type="button" class="be-btn be-btn--green" data-act="share-app">${icon("share", 16)} शेयर करें</button>
          <button type="button" class="be-btn be-btn--maroon" data-act="close-modal">बंद करें</button>
        </div>
      </div>
    </div>
  `;
}
