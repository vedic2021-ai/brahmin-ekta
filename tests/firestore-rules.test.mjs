/* ============================================================================
   BRAHMIN EKTA — Real Firebase Emulator Firestore Rules Test Suite
   Run on a machine with Node.js 20+, Java 17+, and firebase-tools installed:
     npm install --no-save @firebase/rules-unit-testing firebase
     firebase emulators:exec --only firestore "node tests/firestore-rules.test.mjs"
   ============================================================================ */

import fs from "node:fs";
import assert from "node:assert/strict";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection } from "firebase/firestore";

const PROJECT_ID = "brahmin-ekta-rules-test";

const testEnv = await initializeTestEnvironment({
  projectId: PROJECT_ID,
  firestore: {
    rules: fs.readFileSync("firebase/firestore.rules", "utf8"),
    host: "127.0.0.1",
    port: 8085,
  },
});

const results = [];
async function runCase(name, fn) {
  try {
    await fn();
    results.push({ name, status: "PASS" });
    console.log("PASS:", name);
  } catch (err) {
    results.push({ name, status: "FAIL", error: err.message });
    console.error("FAIL:", name, err.message);
  }
}

try {
  // Seed baseline docs bypassing rules
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/u_public"), {
      name: "Normal User", mobile: "9000000001", role: "public", adminRole: "",
      status: "active", isMember: false, memberStatus: "none", memberNo: "", officerNo: "",
    });
    await setDoc(doc(db, "users/u_other"), {
      name: "Other User", mobile: "9000000002", role: "member", adminRole: "",
      status: "active", isMember: true, memberStatus: "approved", memberNo: "BE-IND-0001", officerNo: "",
    });
    await setDoc(doc(db, "users/u_sub"), {
      name: "Sub Admin", mobile: "9000000003", role: "admin", adminRole: "sub",
      status: "active", isMember: true, memberStatus: "approved", memberNo: "BE-IND-0002", officerNo: "",
    });
    await setDoc(doc(db, "users/u_super"), {
      name: "Super Admin", mobile: "9000000004", role: "admin", adminRole: "super",
      status: "active", isMember: true, memberStatus: "approved", memberNo: "BE-IND-0003", officerNo: "",
    });
    await setDoc(doc(db, "posts/p1"), {
      authorId: "u_super", title: "Hello", body: "Body", status: "published", pinned: false, likes: [], reports: [],
    });
    await setDoc(doc(db, "auditLogs/a1"), {
      actorId: "u_super", actorName: "Super", actorRole: "super", action: "Init", target: "DB", at: Date.now(),
    });
    await setDoc(doc(db, "publicVerification/BE-IND-0001"), {
      name: "Other User", type: "member", designation: "Member", area: "UP",
    });
  });

  const unauth = testEnv.unauthenticatedContext().firestore();
  const pubUser = testEnv.authenticatedContext("u_public").firestore();
  const subAdmin = testEnv.authenticatedContext("u_sub").firestore();
  const superAdmin = testEnv.authenticatedContext("u_super").firestore();

  // 1. Unauthorized Reads
  await runCase("DENY unauth read users/u_public", () => assertFails(getDoc(doc(unauth, "users/u_public"))));
  await runCase("DENY normal user read another user users/u_other", () => assertFails(getDoc(doc(pubUser, "users/u_other"))));
  await runCase("DENY unauth read auditLogs", () => assertFails(getDoc(doc(unauth, "auditLogs/a1"))));
  await runCase("DENY normal user read auditLogs", () => assertFails(getDoc(doc(pubUser, "auditLogs/a1"))));
  await runCase("ALLOW public get publicVerification/BE-IND-0001", () => assertSucceeds(getDoc(doc(unauth, "publicVerification/BE-IND-0001"))));

  // 2. User Enumeration
  await runCase("DENY normal user list /users", () => assertFails(getDocs(collection(pubUser, "users"))));
  await runCase("DENY normal user list /memberIndex", () => assertFails(getDocs(collection(pubUser, "memberIndex"))));
  await runCase("DENY unauth list /publicVerification", () => assertFails(getDocs(collection(unauth, "publicVerification"))));
  await runCase("ALLOW super admin list /users", () => assertSucceeds(getDocs(collection(superAdmin, "users"))));

  // 3. Self Role Upgrade
  await runCase("DENY create user with adminRole=super", () =>
    assertFails(setDoc(doc(testEnv.authenticatedContext("u_new").firestore(), "users/u_new"), {
      name: "Attacker", mobile: "9000000099", role: "public", adminRole: "super",
      status: "active", isMember: false, memberStatus: "none",
    }))
  );
  await runCase("DENY owner self-upgrade role to admin", () =>
    assertFails(updateDoc(doc(pubUser, "users/u_public"), { role: "admin", adminRole: "super" }))
  );
  await runCase("DENY owner self-approve membership", () =>
    assertFails(updateDoc(doc(pubUser, "users/u_public"), { isMember: true, memberStatus: "approved", memberNo: "BE-FAKE" }))
  );
  await runCase("DENY sub admin modifying super admin account", () =>
    assertFails(updateDoc(doc(subAdmin, "users/u_super"), { status: "suspended" }))
  );

  // 4. PIN / Sensitive Field Exposure
  await runCase("DENY storing plain 'pin' field in users", () =>
    assertFails(updateDoc(doc(pubUser, "users/u_public"), { pin: "1234" }))
  );
  await runCase("DENY storing 'mobile' in publicVerification", () =>
    assertFails(setDoc(doc(superAdmin, "publicVerification/BE-BAD"), { name: "X", mobile: "9000000001" }))
  );

  // 5. Audit Log Tampering
  await runCase("DENY normal user creating auditLogs", () =>
    assertFails(setDoc(doc(pubUser, "auditLogs/a_fake"), { actorId: "u_public", action: "x", at: Date.now() }))
  );
  await runCase("DENY super admin updating auditLogs (append-only)", () =>
    assertFails(updateDoc(doc(superAdmin, "auditLogs/a1"), { action: "TAMPERED" }))
  );
  await runCase("DENY super admin deleting auditLogs (append-only)", () =>
    assertFails(deleteDoc(doc(superAdmin, "auditLogs/a1")))
  );
  await runCase("DENY sub admin spoofing actorId in auditLogs", () =>
    assertFails(setDoc(doc(subAdmin, "auditLogs/a_spoof"), { actorId: "u_super", action: "spoof", at: Date.now() }))
  );

  // 6. Narrow post likes update vs blocked title edit
  await runCase("ALLOW signed-in user updating likes list on published post", () =>
    assertSucceeds(updateDoc(doc(pubUser, "posts/p1"), { likes: ["u_public"] }))
  );
  await runCase("DENY signed-in user editing post title", () =>
    assertFails(updateDoc(doc(pubUser, "posts/p1"), { title: "Hacked" }))
  );
  // 7. v4.0.0 Subcollection comments & owner memberStatus none->pending only
  await runCase("ALLOW owner requesting membership status none -> pending", () =>
    assertSucceeds(updateDoc(doc(pubUser, "users/u_public"), { memberStatus: "pending" }))
  );
  await runCase("ALLOW signed-in user creating valid comment in subcollection", () =>
    assertSucceeds(setDoc(doc(pubUser, "posts/p1/comments/c1"), {
      userId: "u_public", name: "Normal User", text: "Jay Parashuram", parentId: "", hidden: false, removed: false, createdAt: Date.now(),
    }))
  );

  const failed = results.filter((r) => r.status === "FAIL").length;
  console.log(`\nTOTAL: ${results.length} | PASS: ${results.length - failed} | FAIL: ${failed}`);
  if (failed > 0) process.exitCode = 1;
} finally {
  await testEnv.cleanup();
}
