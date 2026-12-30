/* ============================================================================
   BRAHMIN EKTA — Home, Notifications, Post Detail, Create Post & My Posts
   Screens: home, notifications, post, create, mylist
   ============================================================================ */

import { esc } from "../utils/crypto.js";
import { icon } from "../components/icons.js";
import { carouselHtml, postCardHtml, backBar } from "../components/ui.js";
import { formatLocation } from "../data/india-locations.js";
import {
  getDb,
  currentUser,
  isMember,
  canCreatePost,
  unreadNotifCount,
  isNotifForUser,
  approvedLeaderApp,
} from "../services/store.js";

export function renderHome({ slideIdx = 0, playingVideoId = "" } = {}) {
  const db = getDb();
  const u = currentUser();
  const mem = isMember(u);
  const unread = unreadNotifCount(u);
  const publishedPosts = db.posts.filter((p) => p.status === "published");
  const sortedPosts = [...publishedPosts].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt);

  const memberCount = db.users.filter((x) => x.isMember && x.memberStatus === "approved").length;
  const officerCount = db.leaderApps.filter((a) => a.status === "approved").length;
  const stateCount = new Set(db.users.map((x) => x.location?.state).filter(Boolean)).size;

  const la = approvedLeaderApp(u);
  return `
    <div class="be-stack" data-screen="home">
      <div class="be-greet">
        <div>
          <div class="be-greet__hi">नमस्ते, ${esc((u?.name || "मित्र").split(" ")[0])} 🙏</div>
          <div class="be-greet__loc">📍 ${esc(formatLocation(u?.location))}</div>
        </div>
        <div class="be-row">
          ${
            la
              ? `<span class="be-chip be-chip--gold">★ ${esc(la.designation.split("(")[0].trim())}</span>`
              : mem
              ? `<span class="be-chip be-chip--green">✓ सदस्य · ${esc(u.memberNo)}</span>`
              : u?.memberStatus === "pending"
              ? `<span class="be-chip be-chip--saffron">सदस्यता लंबित</span>`
              : `<span class="be-chip">सार्वजनिक सदस्य</span>`
          }
        </div>
      </div>

      ${carouselHtml(db.banners, slideIdx)}

      ${
        !mem && u?.memberStatus !== "pending" && db.settings.membershipEnabled
          ? `<button type="button" class="be-join-cta" data-act="join-membership">
              <span class="be-join-cta__ic">★</span>
              <span>
                <b>JOIN FREE MEMBERSHIP · निःशुल्क सदस्यता लें</b>
                <span>एक टैप में जुड़ें और तुरंत QR सत्यापित डिजिटल ID कार्ड प्राप्त करें!</span>
              </span>
            </button>`
          : ""
      }

      <div class="be-qa-grid">
        <button type="button" class="be-qa-tile ${mem ? "be-qa-tile--green" : "be-qa-tile--saffron"}" data-act="nav" data-screen="${mem ? "idcard" : "membership"}">
          <span class="be-qa-tile__go">›</span>
          <span class="be-qa-tile__ic">${icon(mem ? "id" : "star", 22)}</span>
          <span>
            <span class="be-qa-tile__lbl">${mem ? "ID कार्ड" : "सदस्यता लें"}</span>
            <span class="be-qa-tile__sub">${mem ? "QR डिजिटल कार्ड" : "निःशुल्क · 1 टैप"}</span>
          </span>
        </button>

        <button type="button" class="be-qa-tile be-qa-tile--maroon" data-act="nav" data-screen="notifications">
          <span class="be-qa-tile__go">›</span>
          <span class="be-qa-tile__ic">${icon("bell", 22)}</span>
          <span>
            <span class="be-qa-tile__lbl">सूचनाएँ</span>
            <span class="be-qa-tile__sub">${unread ? `${unread} नई सूचना` : "सभी घोषणाएँ"}</span>
          </span>
        </button>

        <button type="button" class="be-qa-tile be-qa-tile--sky" data-act="nav" data-screen="help">
          <span class="be-qa-tile__go">›</span>
          <span class="be-qa-tile__ic">${icon("chat", 22)}</span>
          <span>
            <span class="be-qa-tile__lbl">सहायता</span>
            <span class="be-qa-tile__sub">WhatsApp · शिकायत</span>
          </span>
        </button>

        <button type="button" class="be-qa-tile be-qa-tile--gold" data-act="share-app">
          <span class="be-qa-tile__go">›</span>
          <span class="be-qa-tile__ic">${icon("share", 22)}</span>
          <span>
            <span class="be-qa-tile__lbl">शेयर करें</span>
            <span class="be-qa-tile__sub">पोस्टर + ऐप लिंक</span>
          </span>
        </button>
      </div>

      ${
        canCreatePost(u)
          ? `<div class="be-row">
              <button type="button" class="be-btn be-btn--primary" data-act="nav" data-screen="create">${icon("plus", 18)} नई पोस्ट / वीडियो जोड़ें</button>
              <button type="button" class="be-btn" data-act="nav" data-screen="mylist">${icon("file", 18)} मेरी पोस्ट्स</button>
            </div>`
          : ""
      }

      <div class="be-home-layout">
        <section class="be-stack">
          <div class="be-section-head">
            <h2>${icon("sparkles", 20)} सामुदायिक संदेश एवं वीडियो फ़ीड</h2>
            <span class="be-chip be-chip--saffron">${sortedPosts.length} पोस्ट</span>
          </div>
          ${
            db.settings.globalFeedEnabled
              ? sortedPosts.length
                ? sortedPosts.map((p) => postCardHtml(p, false, playingVideoId)).join("")
                : `<div class="be-card"><p class="be-hint">अभी कोई प्रकाशित पोस्ट नहीं है।</p></div>`
              : `<div class="be-card"><p class="be-hint">प्रशासक द्वारा सामुदायिक फ़ीड अस्थायी रूप से बंद है।</p></div>`
          }
        </section>

        <aside class="be-stack">
          <div class="be-card be-card--warm">
            <h3 class="be-card__title">${icon("globe", 18)} अखिल भारतीय संगठन झलक</h3>
            <div class="be-stats-grid">
              <div class="be-stat"><b>${memberCount}</b><span>सक्रिय सदस्य</span></div>
              <div class="be-stat"><b>${officerCount}</b><span>पदाधिकारी</span></div>
              <div class="be-stat"><b>${stateCount}</b><span>जुड़े राज्य</span></div>
            </div>
          </div>

          <div class="be-card">
            <h3 class="be-card__title">${icon("award", 18)} त्वरित सेवाएँ</h3>
            <div class="be-tile-list">
              <button type="button" class="be-menu-tile" data-act="nav" data-screen="leaders">
                <span class="be-menu-tile__ic">${icon("users", 18)}</span>
                <span class="be-menu-tile__txt"><b>पदाधिकारी निर्देशिका</b><small>राज्य व जिलावार सूची देखें</small></span>
              </button>
              <button type="button" class="be-menu-tile" data-act="nav" data-screen="${la ? "appointment" : "lapply"}">
                <span class="be-menu-tile__ic">${icon("file", 18)}</span>
                <span class="be-menu-tile__txt"><b>${la ? "नियुक्ति पत्र डाउनलोड" : "पदाधिकारी आवेदन"}</b><small>${la ? "PDF / PNG QR सत्यापित" : "संगठन का नेतृत्व करें"}</small></span>
              </button>
              <button type="button" class="be-menu-tile" data-act="nav" data-screen="verify">
                <span class="be-menu-tile__ic">${icon("qr", 18)}</span>
                <span class="be-menu-tile__txt"><b>QR सत्यापन केंद्र</b><small>ID कार्ड व नियुक्ति पत्र जाँचें</small></span>
              </button>
              <button type="button" class="be-menu-tile" data-act="nav" data-screen="reports">
                <span class="be-menu-tile__ic">${icon("flag", 18)}</span>
                <span class="be-menu-tile__txt"><b>शिकायत / सुझाव</b><small>सीधे कार्यालय को भेजें</small></span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  `;
}

export function renderNotifications() {
  const u = currentUser();
  const list = getDb().notifications.filter((n) => isNotifForUser(n, u));
  return `
    <div class="be-stack" data-screen="notifications">
      <div class="be-row-between">
        <h2>${icon("bell", 22)} सूचनाएँ एवं घोषणाएँ</h2>
        ${list.length ? `<button type="button" class="be-btn be-btn--sm" data-act="mark-all-read">${icon("check", 14)} सभी पढ़ा हुआ चिह्नित करें</button>` : ""}
      </div>
      ${
        list.length
          ? list
              .map((n) => {
                const unread = !(n.readBy || []).includes(u?.id);
                return `
                  <article class="be-card ${unread ? "be-card--warm" : ""}">
                    <div class="be-row-between">
                      <b style="color:#4A0B13">${esc(n.title)}</b>
                      <span class="be-chip ${unread ? "be-chip--saffron" : ""}">${unread ? "नई" : "पढ़ी हुई"}</span>
                    </div>
                    <p style="font-size:13.5px;margin-top:6px">${esc(n.body)}</p>
                    <small class="be-muted" style="display:block;margin-top:8px">
                      लक्ष्य: ${esc(n.target === "all" ? "अखिल भारतीय" : n.target)} · ${new Date(n.createdAt).toLocaleString("en-IN")}
                    </small>
                  </article>`;
              })
              .join("")
          : `<div class="be-card"><p class="be-hint">अभी कोई सूचना उपलब्ध नहीं है।</p></div>`
      }
    </div>
  `;
}

export function renderPostDetail(params = {}, playingVideoId = "") {
  const p = getDb().posts.find((x) => x.id === params.postId);
  if (!p) {
    return `${backBar("home")}<div class="be-card"><p>यह पोस्ट उपलब्ध नहीं है या हटाई जा चुकी है।</p></div>`;
  }
  const visible = (p.comments || []).filter((c) => !c.hidden);
  const roots = visible.filter((c) => !c.parentId);
  const repliesOf = (id) => visible.filter((c) => c.parentId === id);

  return `
    <div class="be-stack" data-screen="post">
      ${backBar("home", "फ़ीड पर वापस")}
      ${postCardHtml(p, true, playingVideoId)}

      <div class="be-card">
        <h3 class="be-card__title">${icon("chat", 18)} कमेंट्स एवं उत्तर (${visible.length})</h3>
        <form class="be-stack-sm" data-form="add-comment" style="margin-bottom:14px">
          <input type="hidden" name="postId" value="${esc(p.id)}" />
          <input type="hidden" name="parentId" value="${esc(params.replyTo || "")}" />
          ${params.replyTo ? `<div class="be-row-between be-chip be-chip--gold"><span>उत्तर लिख रहे हैं...</span><button type="button" data-act="cancel-reply" style="border:0;background:none;font-weight:800">×</button></div>` : ""}
          <div class="be-field">
            <textarea name="text" placeholder="अपना विचार या सम्मानजनक टिप्पणी लिखें..." required style="min-height:66px"></textarea>
          </div>
          <button type="submit" class="be-btn be-btn--primary be-btn--sm" style="justify-self:start">कमेंट भेजें</button>
        </form>

        <div class="be-comments">
          ${
            roots.length
              ? roots
                  .map(
                    (c) => `
                  <div class="be-comment">
                    <div class="be-comment__head">
                      <b>${esc(c.name)}</b>
                      <span>${new Date(c.createdAt).toLocaleString("en-IN")}</span>
                    </div>
                    <p style="font-size:13.5px">${c.removed ? "<i>(प्रशासक द्वारा हटाया गया)</i>" : esc(c.text)}</p>
                    ${!c.removed ? `<button type="button" class="be-btn be-btn--sm" style="margin-top:6px;min-height:28px;font-size:11.5px" data-act="reply-comment" data-post="${esc(p.id)}" data-cid="${esc(c.id)}">उत्तर दें (Reply)</button>` : ""}
                  </div>
                  ${repliesOf(c.id)
                    .map(
                      (r) => `
                    <div class="be-comment is-reply">
                      <div class="be-comment__head"><b>↳ ${esc(r.name)}</b><span>${new Date(r.createdAt).toLocaleString("en-IN")}</span></div>
                      <p style="font-size:13px">${r.removed ? "<i>(हटाया गया)</i>" : esc(r.text)}</p>
                    </div>`
                    )
                    .join("")}
                `
                  )
                  .join("")
              : `<p class="be-hint">अभी कोई कमेंट नहीं है — पहले टिप्पणी करें!</p>`
          }
        </div>
      </div>
    </div>
  `;
}

export function renderCreatePost() {
  const u = currentUser();
  if (!canCreatePost(u)) {
    return `
      ${backBar("home")}
      <div class="be-card">
        <div class="be-alert"><b>पदाधिकारी अधिकार आवश्यक</b><span>केवल स्वीकृत पदाधिकारी एवं प्रशासक ही नई पोस्ट या वीडियो प्रकाशित कर सकते हैं।</span></div>
        <button type="button" class="be-btn be-btn--primary" style="margin-top:12px" data-act="nav" data-screen="lapply">पदाधिकारी आवेदन करें</button>
      </div>`;
  }
  return `
    <div class="be-stack" data-screen="create">
      ${backBar("home")}
      <div class="be-card">
        <h2 class="be-card__title">${icon("plus", 20)} नई पोस्ट / वीडियो प्रकाशित करें</h2>
        <p class="be-hint" style="margin-bottom:12px">YouTube / Facebook वीडियो लिंक सीधे Embed होते हैं (शून्य होस्टिंग शुल्क)। इमेज स्वतः compress होकर सेव होती है।</p>
        <form class="be-stack-sm" data-form="create-post">
          <div class="be-field">
            <label for="cp-kind">पोस्ट प्रकार</label>
            <select id="cp-kind" name="kind">
              <option value="post">सामान्य संदेश / गतिविधि</option>
              <option value="announcement">आधिकारिक घोषणा</option>
              <option value="video">YouTube / Facebook वीडियो</option>
            </select>
          </div>
          <div class="be-field">
            <label for="cp-title">शीर्षक (Title) *</label>
            <input id="cp-title" name="title" placeholder="उदा. जिला कार्यकारिणी बैठक सम्पन्न" required maxlength="120" />
          </div>
          <div class="be-field">
            <label for="cp-body">विवरण / संदेश *</label>
            <textarea id="cp-body" name="body" placeholder="पूरा विवरण लिखें..." required></textarea>
          </div>
          <div class="be-field">
            <label for="cp-video">YouTube या Facebook वीडियो लिंक (वैकल्पिक)</label>
            <input id="cp-video" name="videoUrl" type="url" placeholder="https://youtu.be/... या https://www.facebook.com/..." />
          </div>
          <div class="be-field">
            <label for="cp-img">फ़ोटो अपलोड करें (Client-side WebP Compression)</label>
            <input id="cp-img" name="imageFile" type="file" accept="image/*" />
          </div>
          <div class="be-row">
            <button type="submit" class="be-btn be-btn--primary">${icon("check", 18)} प्रकाशित करें</button>
            <button type="button" class="be-btn" data-act="nav" data-screen="mylist">मेरी पोस्ट्स देखें</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderMyList() {
  const u = currentUser();
  const mine = getDb().posts.filter((p) => p.authorId === u?.id);
  return `
    <div class="be-stack" data-screen="mylist">
      <div class="be-row-between">
        <h2>${icon("file", 22)} मेरी पोस्ट्स (${mine.length})</h2>
        <button type="button" class="be-btn be-btn--primary be-btn--sm" data-act="nav" data-screen="create">${icon("plus", 14)} नई पोस्ट</button>
      </div>
      ${
        mine.length
          ? mine
              .map(
                (p) => `
              <div class="be-card">
                <div class="be-row-between">
                  <b>${esc(p.title)}</b>
                  <span class="be-chip ${p.status === "published" ? "be-chip--green" : "be-chip--saffron"}">${esc(p.status)}</span>
                </div>
                <p class="be-hint" style="margin:6px 0">${esc(p.body.slice(0, 140))}${p.body.length > 140 ? "..." : ""}</p>
                <div class="be-row">
                  <button type="button" class="be-btn be-btn--sm" data-act="open-post" data-id="${esc(p.id)}">देखें</button>
                  <button type="button" class="be-btn be-btn--sm be-btn--danger" data-act="delete-post" data-id="${esc(p.id)}">${icon("trash", 14)} हटाएँ</button>
                </div>
              </div>`
              )
              .join("")
          : `<div class="be-card"><p class="be-hint">आपने अभी तक कोई पोस्ट नहीं बनाई है।</p></div>`
      }
    </div>
  `;
}
