# 🧪 Real Firebase Emulator Security Rules Test Suite

यह टेस्ट सूट इस क्लाउड VM में नहीं चल सका क्योंकि यहाँ `firebase-tools` CLI और Firestore Emulator JAR पहले से इंस्टॉल नहीं हैं और बाहरी npm रजिस्ट्री ब्लॉक है।

अपने कंप्यूटर पर (Deploy करने से **पहले**) इसे चलाएँ:

```bash
# Prerequisites: Node.js 20+, Java 17+, firebase-tools
npm install -g firebase-tools
npm install --no-save @firebase/rules-unit-testing firebase

# Run all 21 real Firestore Emulator positive & negative tests:
firebase emulators:exec --only firestore "node tests/firestore-rules.test.mjs"
```

यह फ़ोल्डर (`tests/**`) `firebase.json` में `ignore` है — यह कभी Public Hosting पर प्रकाशित **नहीं** होगा।
