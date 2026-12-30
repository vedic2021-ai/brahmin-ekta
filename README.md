# 🚩 BRAHMIN EKTA (ब्राह्मण एकता) — Live Web App & PWA

**अखिल भारतीय ब्राह्मण समाज डिजिटल प्लेटफॉर्म**  
- **Live Website (HTTPS, Zero-Cost):** https://vedic2021-ai.github.io/brahmin-ekta/
- **Admin Console Login:** https://vedic2021-ai.github.io/brahmin-ekta/#admin
- **Planned Custom Domain (pending approval):** `https://brahminekta.in`

## मुख्य सुविधाएँ
- **Glowing `INSTALL NOW` Button (Real PWA):** Android Chrome व Desktop Edge/Chrome पर 1-टैप ऐप इंस्टॉलेशन + iOS Safari निर्देश।
- **30 User Screens:** Splash, Login, Register (All India 28 States + 8 UTs, 712 Districts + Cascade Reset), PIN Lockout, Forgot PIN, Home Carousel & Feed, Like/Comment/Reply, Digital QR ID Card (PNG/PDF), Officer ID Card, Official Appointment Letter (A4 PDF), Public QR Verify, Leader Directory & Application, Complaints/Reports, WhatsApp Support, Share Poster।
- **28 Admin Console Modules:** Dashboard, Analytics, Users, Membership Approval, Directory, ID Cards, Leaders, Officers, Requests, Designations, Hierarchy, Banners, Listing, Posts, Content, Share Poster, Moderation, Comments, Broadcast, Complaints, Activity, Help, Roles RBAC, Sub-admins, PIN Security, Settings ON/OFF & Cloudinary Guard, Audit Log, Backup CSV/JSON।
- **Zero Hardcoded Credentials:** कोई भी Demo Mobile/PIN या Service Account Secret इस रिपॉजिटरी में नहीं है।

## प्रथम Super Admin कैसे सेटअप करें (पहली बार `/#admin` खोलने पर)
1. खोलें: https://vedic2021-ai.github.io/brahmin-ekta/#admin
2. चूँकि अभी कोई Super Admin खाता मौजूद नहीं है, आपको **"प्रथम Super Admin सेटअप"** फ़ॉर्म दिखेगा।
3. अपना नाम, 10-अंकीय मोबाइल नंबर और मजबूत PIN डालकर खाता बनाएँ (PBKDF2-SHA256 100,000 iterations से सुरक्षित)।
4. एक बार खाता बनने के बाद सेटअप फ़ॉर्म स्थायी रूप से बंद हो जाएगा और `/#admin` सामान्य Admin Login मोड में चला जाएगा।

## Backend स्थिति (ईमानदार सूचना)
- वर्तमान लाइव होस्टिंग **GitHub Pages (₹0, zero billing)** पर **Standalone Client-Side Mode (`localStorage`)** में चल रही है — अर्थात् प्रत्येक मोबाइल/ब्राउज़र अपना लोकल डेटा सहेजता है।
- विभिन्न मोबाइल उपकरणों के बीच **रियल-टाइम क्रॉस-डिवाइस क्लाउड सिंक** के लिए अपना नया स्वतंत्र **Firebase Spark Free** प्रोजेक्ट बनाकर `js/firebase-config.js` भरें और `docs/PHASE3_MANUAL_FIREBASE_SETUP.md` का पालन करें।
