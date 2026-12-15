import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import dotenv from 'dotenv';
import { buildBelagaviDemoDataset, DEMO_BATCH_ID } from '../src/data/belagaviDemoDataset.js';

const require = createRequire(path.resolve(process.cwd(), 'functions/package.json'));
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

dotenv.config();

const args = new Set(process.argv.slice(2));
const shouldReplaceLegacy = args.has('--replace-legacy-seed');
const shouldResetDemo = args.has('--reset-demo');
const forceReseed = args.has('--force');

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'Demo@1234';

const LEGACY_CENTRE_IDS = ['awc_bengaluru_101', 'awc_bengaluru_102'];
const LEGACY_STUDENT_IDS = ['student_aarav_101'];
const LEGACY_EMAILS = [
  'admin@gmail.com',
  'teacher@gmail.com',
  'parent@gmail.com',
  'officer@gmail.com'
];

const keyPath =
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  path.resolve(process.cwd(), 'serviceAccountKey.json');

if (!fs.existsSync(keyPath)) {
  console.error(
    `\nERROR: Firebase Admin service account key not found at:\n  ${keyPath}\n`
  );
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
const app = initializeApp({
  credential: cert(serviceAccount),
  projectId: serviceAccount.project_id || process.env.VITE_FIREBASE_PROJECT_ID
});

const auth = getAuth(app);
const databaseId = process.env.VITE_FIREBASE_DATABASE_ID || '(default)';
const db = databaseId === '(default)' ? getFirestore(app) : getFirestore(app, databaseId);

async function upsertAuthUserWithUid({ uid, email, password, displayName }) {
  try {
    const byUid = await auth.getUser(uid);
    await auth.updateUser(byUid.uid, {
      email,
      password,
      displayName,
      emailVerified: true,
      disabled: false
    });
    return byUid.uid;
  } catch (err) {
    if (err?.code !== 'auth/user-not-found') {
      throw err;
    }
  }

  try {
    const byEmail = await auth.getUserByEmail(email);
    await auth.updateUser(byEmail.uid, {
      password,
      displayName,
      emailVerified: true,
      disabled: false
    });
    return byEmail.uid;
  } catch (err) {
    if (err?.code === 'auth/user-not-found') {
      const created = await auth.createUser({
        uid,
        email,
        password,
        displayName,
        emailVerified: true,
        disabled: false
      });
      return created.uid;
    }
    throw err;
  }
}

async function cleanupLegacyBengaluruSeed() {
  console.log('Removing legacy Bengaluru seed records from previous seed-firebase.mjs run...');

  // 1. Delete legacy Auth users + matching Firestore users/admins docs
  for (const email of LEGACY_EMAILS) {
    try {
      const userRecord = await auth.getUserByEmail(email);
      await db.collection('users').doc(userRecord.uid).delete().catch(() => {});
      await db.collection('admins').doc(userRecord.uid).delete().catch(() => {});
      await auth.deleteUser(userRecord.uid);
      console.log(`  Removed legacy Auth/User record: ${email} (${userRecord.uid})`);
    } catch (err) {
      if (err?.code !== 'auth/user-not-found') {
        throw err;
      }
    }
  }

  // Also remove any lingering users docs with those legacy emails
  for (const email of LEGACY_EMAILS) {
    const snap = await db.collection('users').where('email', '==', email).get();
    for (const d of snap.docs) {
      await d.ref.delete();
      await db.collection('admins').doc(d.id).delete().catch(() => {});
    }
  }

  // 2. Delete legacy centres, students, and linked legacy seed operational docs
  for (const cid of LEGACY_CENTRE_IDS) {
    await db.collection('centres').doc(cid).delete().catch(() => {});
    const cols = [
      'attendance',
      'inventory',
      'stockEntries',
      'distributionRecords',
      'foodPreparations',
      'notifications',
      'auditLogs'
    ];
    for (const col of cols) {
      const snap = await db.collection(col).where('centreId', '==', cid).get();
      for (const d of snap.docs) {
        await d.ref.delete();
      }
    }
  }

  for (const sid of LEGACY_STUDENT_IDS) {
    await db.collection('students').doc(sid).delete().catch(() => {});
  }
}

async function resetBelagaviDemoRecords() {
  console.log(`Resetting existing demo records for batch "${DEMO_BATCH_ID}"...`);
  const cols = [
    'centres',
    'users',
    'students',
    'attendance',
    'inventory',
    'stockEntries',
    'distributionRecords',
    'foodPreparations',
    'notifications',
    'auditLogs',
    'userInvites'
  ];

  let deleted = 0;
  for (const col of cols) {
    const snap = await db.collection(col).where('isDemo', '==', true).get();
    for (const d of snap.docs) {
      if (col === 'users') {
        await db.collection('admins').doc(d.id).delete().catch(() => {});
      }
      await d.ref.delete();
      deleted += 1;
    }
  }
  console.log(`  Deleted ${deleted} demo-marked Firestore documents.`);
}

async function commitBatchedWrites(ops) {
  const chunkSize = 400;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const chunk = ops.slice(i, i + chunkSize);
    const batch = db.batch();
    for (const { collectionName, docId, data } of chunk) {
      batch.set(db.collection(collectionName).doc(docId), data);
    }
    await batch.commit();
  }
}

async function main() {
  console.log(`Connecting to project "${serviceAccount.project_id}" (database: "${databaseId}")...`);

  if (shouldReplaceLegacy) {
    await cleanupLegacyBengaluruSeed();
  }

  if (shouldResetDemo) {
    await resetBelagaviDemoRecords();
    if (!forceReseed && !args.has('--reseed')) {
      console.log('Reset complete. Exiting.');
      return;
    }
  }

  // Duplicate check
  const existingDemoCentres = await db
    .collection('centres')
    .where('demoBatchId', '==', DEMO_BATCH_ID)
    .get();

  if (!existingDemoCentres.empty && !forceReseed) {
    console.log(
      `Belagavi demo dataset already exists (${existingDemoCentres.size} centres found). ` +
        'Pass --force or --reset-demo --reseed to overwrite.'
    );
    return;
  }

  const dataset = buildBelagaviDemoDataset();

  // 1. Provision Firebase Auth accounts for all 23 demo users with deterministic UIDs
  console.log('Provisioning Firebase Auth accounts for 23 Belagavi demo users...');
  const resolvedUidByEmail = new Map();
  for (const u of dataset.users) {
    const actualUid = await upsertAuthUserWithUid({
      uid: u.uid,
      email: u.email,
      password: DEMO_PASSWORD,
      displayName: u.displayName
    });
    resolvedUidByEmail.set(u.email.toLowerCase(), actualUid);
    await auth.setCustomUserClaims(actualUid, {
      role: u.role,
      active: u.active,
      centreId: u.centreId || null,
      district: u.district || null
    });
  }

  // 2. Write Firestore collections atomically in chunks
  const ops = [];

  for (const c of dataset.centres) {
    const { id, ...data } = c;
    ops.push({ collectionName: 'centres', docId: id, data });
  }
  for (const u of dataset.users) {
    const emailLower = u.email.toLowerCase();
    const actualUid = resolvedUidByEmail.get(emailLower) || u.uid;
    ops.push({
      collectionName: 'users',
      docId: actualUid,
      data: { ...u, uid: actualUid }
    });
    ops.push({
      collectionName: 'userInvites',
      docId: emailLower,
      data: {
        inviteId: emailLower,
        email: emailLower,
        displayName: u.displayName,
        assignedRole: u.role,
        centreId: u.centreId || null,
        centreName: u.centreName || null,
        district: u.district || null,
        linkedStudentIds: Array.isArray(u.linkedStudentIds) ? u.linkedStudentIds : [],
        active: true,
        status: 'claimed',
        claimedByUid: actualUid,
        claimedAt: u.createdAt,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdBy: 'seed-firebase',
        createdAt: u.createdAt,
        updatedAt: u.updatedAt
      }
    });
  }
  for (const adm of dataset.admins) {
    const actualUid = resolvedUidByEmail.get(adm.email.toLowerCase()) || adm.uid;
    ops.push({
      collectionName: 'admins',
      docId: actualUid,
      data: { uid: actualUid, email: adm.email, createdAt: adm.createdAt }
    });
  }
  for (const st of dataset.students) {
    const { id, ...data } = st;
    ops.push({ collectionName: 'students', docId: id, data });
  }
  for (const att of dataset.attendance) {
    const { id, ...data } = att;
    ops.push({ collectionName: 'attendance', docId: id, data });
  }
  for (const entry of dataset.stockEntries) {
    const { id, ...data } = entry;
    ops.push({ collectionName: 'stockEntries', docId: id, data });
  }
  for (const prep of dataset.foodPreparations) {
    const { id, ...data } = prep;
    ops.push({ collectionName: 'foodPreparations', docId: id, data });
  }
  for (const dist of dataset.distributionRecords) {
    const { id, ...data } = dist;
    ops.push({ collectionName: 'distributionRecords', docId: id, data });
  }
  for (const inv of dataset.inventory) {
    ops.push({ collectionName: 'inventory', docId: inv.id, data: inv });
  }
  for (const notif of dataset.notifications) {
    const { id, ...data } = notif;
    ops.push({ collectionName: 'notifications', docId: id, data });
  }
  for (const log of dataset.auditLogs) {
    const { id, ...data } = log;
    ops.push({ collectionName: 'auditLogs', docId: id, data });
  }

  await commitBatchedWrites(ops);

  console.log('\nBelagavi demonstration dataset seeded successfully!');
  console.log(`  Centres:       ${dataset.centres.length}`);
  console.log(`  Teachers:      ${dataset.teachers.length}`);
  console.log(`  Children:      ${dataset.students.length}`);
  console.log(`  Parents:       ${dataset.parents.length}`);
  console.log(`  Officers:      1`);
  console.log(`  Admins:        ${dataset.admins.length}`);
  console.log(`  Attendance:    ${dataset.attendance.length}`);
  console.log(`  Stock Entries: ${dataset.stockEntries.length}`);
  console.log(`  Distributions: ${dataset.distributionRecords.length}`);
  console.log(`  Inventory:     ${dataset.inventory.length}`);
  console.log(`  Preparations:  ${dataset.foodPreparations.length}`);
  console.log(`  Notifications: ${dataset.notifications.length}`);
  console.log(`  Audit Logs:    ${dataset.auditLogs.length}`);
  console.log(`  Demo password: ${DEMO_PASSWORD}`);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
