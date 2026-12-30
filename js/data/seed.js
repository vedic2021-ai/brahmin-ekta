/* ============================================================================
   BRAHMIN EKTA — Clean Initial Seed Data (ZERO MJKYPPA Data)
   Used ONLY for local development & demo testing.
   ============================================================================ */

export const DEMO_ACCOUNTS_HINT = [];

export const ADMIN_ROLES = {
  super: {
    label: "Super Admin",
    hi: "मुख्य प्रशासक (सभी अधिकार)",
    mods: null, // All modules
  },
  sub: {
    label: "Sub Admin",
    hi: "उप-प्रशासक (कस्टम अधिकार)",
    mods: ["dashboard", "users", "membership", "directory", "leaders", "posts", "comments", "notify", "problems", "help"],
  },
  content: {
    label: "Content Manager",
    hi: "कंटेंट एवं बैनर प्रबंधक",
    mods: ["dashboard", "banners", "listing", "posts", "content", "comments", "sposter", "notify", "help"],
  },
  moderation: {
    label: "Moderation Manager",
    hi: "मॉडरेशन एवं शिकायत प्रबंधक",
    mods: ["dashboard", "users", "posts", "moderation", "comments", "problems", "activity", "help"],
  },
  approval: {
    label: "Approval Manager",
    hi: "सदस्यता एवं पदाधिकारी स्वीकृति प्रबंधक",
    mods: ["dashboard", "membership", "leaders", "leaderreq", "officers", "directory", "idcards", "help"],
  },
};

export const ADMIN_MODULES_META = [
  { id: "dashboard", label: "Dashboard", hi: "डैशबोर्ड", group: "मुख्य" },
  { id: "analytics", label: "Reports & Analytics", hi: "रिपोर्ट्स एवं आँकड़े", group: "मुख्य" },
  { id: "users", label: "Users", hi: "सभी उपयोगकर्ता", group: "सदस्यता" },
  { id: "membership", label: "Membership Approval", hi: "सदस्यता स्वीकृति", group: "सदस्यता" },
  { id: "directory", label: "Members Directory", hi: "लोकेशन-वाइज डायरेक्टरी", group: "सदस्यता" },
  { id: "idcards", label: "ID Cards", hi: "डिजिटल ID कार्ड", group: "सदस्यता" },
  { id: "leaders", label: "Leader Applications", hi: "पदाधिकारी आवेदन", group: "संगठन" },
  { id: "officers", label: "Officer Management", hi: "नियुक्त पदाधिकारी", group: "संगठन" },
  { id: "leaderreq", label: "Leader Requests", hi: "पदाधिकारी अनुरोध", group: "संगठन" },
  { id: "designations", label: "Designations", hi: "पदनाम प्रबंधन", group: "संगठन" },
  { id: "hierarchy", label: "Hierarchy & Locations", hi: "संगठन संरचना व क्षेत्र", group: "संगठन" },
  { id: "banners", label: "Banners", hi: "बैनर स्लाइडर व हेडर", group: "कंटेंट" },
  { id: "listing", label: "Listing & Quick Add", hi: "लिस्टिंग व पोस्ट जोड़ें", group: "कंटेंट" },
  { id: "posts", label: "Posts & Videos", hi: "पोस्ट व वीडियो", group: "कंटेंट" },
  { id: "content", label: "Announcements", hi: "आधिकारिक घोषणाएँ", group: "कंटेंट" },
  { id: "sposter", label: "Share Poster", hi: "शेयर पोस्टर", group: "कंटेंट" },
  { id: "moderation", label: "Post Moderation", hi: "पोस्ट समीक्षा", group: "मॉडरेशन" },
  { id: "comments", label: "Comments Management", hi: "कमेंट प्रबंधन", group: "मॉडरेशन" },
  { id: "notify", label: "Notifications & Broadcast", hi: "सूचनाएँ व ब्रॉडकास्ट", group: "कम्युनिकेशन" },
  { id: "problems", label: "Complaints", hi: "शिकायत / रिपोर्ट", group: "कम्युनिकेशन" },
  { id: "activity", label: "Activity Reports", hi: "गतिविधि रिपोर्ट", group: "कम्युनिकेशन" },
  { id: "help", label: "Help & Support", hi: "सहायता व WhatsApp", group: "कम्युनिकेशन" },
  { id: "roles", label: "Admin Roles", hi: "रोल एवं परमिशन मैट्रिक्स", group: "सुरक्षा" },
  { id: "subadmins", label: "Sub-admins", hi: "उप-प्रशासक खाते", group: "सुरक्षा" },
  { id: "security", label: "Login Security & PIN Resets", hi: "लॉगिन सुरक्षा व PIN", group: "सुरक्षा" },
  { id: "settings", label: "App Settings", hi: "ऐप सेटिंग्स (ON/OFF)", group: "सुरक्षा" },
  { id: "audit", label: "Audit Log", hi: "एडमिन ऑडिट लॉग", group: "सुरक्षा" },
  { id: "backup", label: "Backup & Export", hi: "बैकअप व CSV/JSON", group: "सुरक्षा" },
];

export const SEED_DESIGNATIONS = [
  { id: "d1", name: "राष्ट्रीय अध्यक्ष (National President)", level: "National", rank: 1, active: true },
  { id: "d2", name: "राष्ट्रीय महामंत्री (National General Secretary)", level: "National", rank: 2, active: true },
  { id: "d3", name: "प्रदेश अध्यक्ष (State President)", level: "State", rank: 3, active: true },
  { id: "d4", name: "प्रदेश महामंत्री (State General Secretary)", level: "State", rank: 4, active: true },
  { id: "d5", name: "जिला अध्यक्ष (District President)", level: "District", rank: 5, active: true },
  { id: "d6", name: "जिला महामंत्री / सचिव (District Secretary)", level: "District", rank: 6, active: true },
  { id: "d7", name: "प्रखंड / तहसील अध्यक्ष (Block President)", level: "Block", rank: 7, active: true },
  { id: "d8", name: "नगर / पंचायत संयोजक (City / Panchayat Coordinator)", level: "Panchayat", rank: 8, active: true },
  { id: "d9", name: "ग्राम / वार्ड प्रमुख (Village / Ward Lead)", level: "Village", rank: 9, active: true },
];

export const SEED_BANNERS = [
  {
    id: "b1",
    placement: "carousel",
    tag: "अखिल भारतीय अभियान",
    title: "ब्राह्मण एकता — एक मंच, सशक्त समाज",
    sub: "देश के 28 राज्यों व 8 केंद्र शासित प्रदेशों के ब्राह्मण परिवारों को जोड़ने वाला निःशुल्क डिजिटल मंच।",
    detail: "निःशुल्क सदस्यता लें, डिजिटल QR परिचय पत्र डाउनलोड करें और अपने राज्य व जिले की गतिविधियों से सीधे जुड़ें।",
    image: "./assets/banner-hero.jpg",
    active: true,
    order: 1,
  },
  {
    id: "b2",
    placement: "carousel",
    tag: "शिक्षा एवं संस्कार",
    title: "युवा मार्गदर्शन व छात्रवृत्ति सहयोग",
    sub: "प्रतियोगी परीक्षाओं, संस्कृत संवर्धन एवं उच्च शिक्षा के लिए समाज के विद्वानों से सीधा संपर्क।",
    detail: "अपनी शैक्षिक आवश्यकताएँ या सुझाव सीधे शिकायत/सहायता अनुभाग से भेजें।",
    image: "./assets/banner-education.jpg",
    active: true,
    order: 2,
  },
  {
    id: "b3",
    placement: "carousel",
    tag: "संगठन विस्तार",
    title: "पदाधिकारी बनकर समाज सेवा का नेतृत्व करें",
    sub: "राष्ट्रीय, राज्य, जिला, तहसील, पंचायत एवं ग्राम स्तर पर नियुक्ति पत्र एवं अधिकारी ID कार्ड पाएँ।",
    detail: "प्रोफ़ाइल → पदाधिकारी आवेदन पर जाकर कुछ ही मिनटों में ऑनलाइन आवेदन करें।",
    image: "./assets/banner-unity.jpg",
    active: true,
    order: 3,
  },
  {
    id: "bh1",
    placement: "header",
    tag: "ताज़ा सूचना",
    title: "🙏 ब्राह्मण एकता अखिल भारतीय डिजिटल प्लेटफॉर्म में आपका स्वागत है · निःशुल्क सदस्यता जारी है · हेडर में चमकते 'इंस्टॉल ऐप' बटन से सीधे अपने फ़ोन में ऐप इंस्टॉल करें।",
    sub: "",
    detail: "सभी राज्यों के सदस्य निःशुल्क जुड़कर डिजिटल QR ID कार्ड प्राप्त कर सकते हैं।",
    active: true,
    order: 1,
  },
];

export const SEED_POSTS = [
  {
    id: "p1",
    authorId: "system",
    authorName: "ब्राह्मण एकता केंद्रीय कार्यालय",
    authorRole: "केंद्रीय कार्यालय",
    kind: "announcement",
    title: "अखिल भारतीय डिजिटल सदस्यता महा-अभियान प्रारंभ",
    body: "सभी सम्मानीय सदस्यों को सादर प्रणाम।\n\nअब आप अपने राज्य, जिला, तहसील/ब्लॉक और पंचायत/शहर के अनुसार ब्राह्मण एकता में निःशुल्क सदस्यता ले सकते हैं और तुरंत QR सत्यापित डिजिटल परिचय पत्र डाउनलोड कर सकते हैं। कृपया इस मंच को अपने परिवार और समाज के सभी समूहों में साझा करें।",
    image: "./assets/banner-hero.jpg",
    videoUrl: "",
    videoType: "",
    status: "published",
    pinned: true,
    likes: [],
    comments: [],
    reports: [],
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: "p2",
    authorId: "system",
    authorName: "आचार्य राघवेंद्र शुक्ल",
    authorRole: "जिला अध्यक्ष · Varanasi",
    kind: "video",
    title: "भारतीय संस्कृति, शिक्षा एवं सामाजिक एकता संदेश",
    body: "समाज के युवाओं में संस्कार, आधुनिक शिक्षा और परस्पर सहयोग बढ़ाने हेतु हमारा विशेष उद्बोधन देखें। (YouTube Embedding — Zero Hosting Cost!)",
    image: "",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    videoType: "youtube",
    status: "published",
    pinned: false,
    likes: [],
    comments: [],
    reports: [],
    createdAt: Date.now() - 86400000 * 1.5,
  },
];

export const SEED_NOTIFICATIONS = [
  {
    id: "n1",
    title: "ब्राह्मण एकता में आपका स्वागत है",
    body: "अपना प्रोफ़ाइल पूरा करें और निःशुल्क डिजिटल QR सदस्यता कार्ड प्राप्त करें।",
    target: "all",
    kind: "info",
    createdAt: Date.now() - 86400000 * 4,
    readBy: [],
  },
  {
    id: "n2",
    title: "जिला व तहसील कार्यकारिणी गठन सूचना",
    body: "इच्छुक सक्रिय सदस्य 'पदाधिकारी आवेदन' से अपने क्षेत्र के लिए आवेदन कर सकते हैं।",
    target: "all",
    kind: "announcement",
    createdAt: Date.now() - 86400000 * 1,
    readBy: [],
  },
];

export const SEED_SETTINGS = {
  appName: "ब्राह्मण एकता",
  appNameEn: "BRAHMIN EKTA",
  tagline: "संगठन • संस्कृति • सेवा • सम्मान",
  membershipEnabled: true,
  membershipAutoApprove: true,
  leaderApplyEnabled: true,
  leaderPostReviewRequired: false,
  globalFeedEnabled: true,
  headerTickerEnabled: true,
  installButtonEnabled: true,
  sharePosterEnabled: true,
  shareMessage: "🚩 ब्राह्मण एकता (BRAHMIN EKTA) अखिल भारतीय डिजिटल प्लेटफॉर्म से निःशुल्क जुड़ें! डिजिटल QR ID कार्ड, पदाधिकारी निर्देशिका और समाज की हर सूचना एक ही ऐप में पाएँ।",
  supportWhatsApp: "910000000000",
  supportEmail: "support@brahminekta.example",
  appDownloadUrl: "",
  otpEnabled: false, // STRICT ZERO-COST: SMS OTP requires Blaze billing; disabled!
  uploadCfg: {
    cloudinaryEnabled: false,
    cloudName: "",
    uploadPreset: "",
    maxDim: 800,
    quality: 0.72,
    maxMonthlyUploadMb: 500, // Conservative guard within 25 free credits
    usedMbThisMonth: 0,
  },
  firebaseEnabled: false, // Strictly local mode until explicitly approved & configured
};
