import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import dotenv from 'dotenv';

const require = createRequire(path.resolve(process.cwd(), 'functions/package.json'));
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

dotenv.config();

const keyPath =
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  path.resolve(process.cwd(), 'serviceAccountKey.json');

if (!fs.existsSync(keyPath)) {
  console.error(
    `\nERROR: Firebase Admin service account key not found at:\n  ${keyPath}\n\n` +
      'To create the accounts and Firestore database:\n' +
      '1. Open Firebase Console -> Project Settings -> Service accounts -> Generate new private key.\n' +
      '2. Save the downloaded JSON file as "serviceAccountKey.json" in the project root.\n' +
      '3. Re-run: npm run seed:firebase\n'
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

async function upsertAuthUser({ email, password, displayName }) {
  try {
    const existing = await auth.getUserByEmail(email);
    await auth.updateUser(existing.uid, {
      password,
      displayName,
      emailVerified: true,
      disabled: false
    });
    return existing.uid;
  } catch (err) {
    if (err?.code === 'auth/user-not-found') {
      const created = await auth.createUser({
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

async function main() {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  console.log(`Connecting to project "${serviceAccount.project_id}" (database: "${databaseId}")...`);

  // 1. Create / update Auth Users FIRST (works even before Firestore DB is created)
  const adminUid = await upsertAuthUser({
    email: 'admin@gmail.com',
    password: 'admin123',
    displayName: 'State Administrator'
  });
  const teacherUid = await upsertAuthUser({
    email: 'teacher@gmail.com',
    password: 'teacher123',
    displayName: 'Kavitha Rao (Anganwadi Teacher)'
  });
  const parentUid = await upsertAuthUser({
    email: 'parent@gmail.com',
    password: 'parent123',
    displayName: 'Meena Gowda (Parent)'
  });
  const officerUid = await upsertAuthUser({
    email: 'officer@gmail.com',
    password: 'officer123',
    displayName: 'Raghavendra Kulkarni (CDPO)'
  });

  console.log('Firebase Auth users created/updated:');
  console.log('  admin@gmail.com / admin123');
  console.log('  teacher@gmail.com / teacher123');
  console.log('  parent@gmail.com / parent123');
  console.log('  officer@gmail.com / officer123');

  // 2. Seed Centres
  const centres = [
    {
      id: 'awc_bengaluru_101',
      code: 'AWC-BLR-101',
      name: 'Indiranagar Model Anganwadi Centre',
      district: 'Bengaluru Urban',
      taluka: 'Bengaluru East',
      village: 'Indiranagar Ward 80',
      state: 'Karnataka',
      address: '12th Main Road, Indiranagar, Bengaluru - 560038',
      childrenCount: 42,
      contactPhone: '+91 98450 11223',
      supervisorName: 'Lakshmi Devi',
      assignedTeachers: [teacherUid],
      active: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'awc_bengaluru_102',
      code: 'AWC-BLR-102',
      name: 'Jayanagar Bal Vikas Kendra',
      district: 'Bengaluru Urban',
      taluka: 'Bengaluru South',
      village: 'Jayanagar 4th Block',
      state: 'Karnataka',
      address: 'Near Govt Primary School, Jayanagar, Bengaluru - 560011',
      childrenCount: 36,
      contactPhone: '+91 98450 44556',
      supervisorName: 'Lakshmi Devi',
      assignedTeachers: [],
      active: true,
      createdAt: now,
      updatedAt: now
    }
  ];

  const primaryCentre = centres[0];

  try {
    for (const c of centres) {
      const { id, ...data } = c;
      await db.collection('centres').doc(id).set(data, { merge: true });
    }
  } catch (err) {
    if (err?.code === 5 || String(err?.message || '').includes('NOT_FOUND')) {
      console.error(
        `\nERROR: Cloud Firestore database "${databaseId}" does not exist yet in project "${serviceAccount.project_id}".\n` +
          `Auth accounts WERE created, but Firestore must be created once in Firebase Console:\n` +
          `  https://console.firebase.google.com/project/${serviceAccount.project_id}/firestore\n` +
          `Click "Create database" -> Production mode -> Enable, then re-run: npm run seed:firebase\n`
      );
      process.exit(1);
    }
    throw err;
  }

  // 3. Seed Students
  const studentId = 'student_aarav_101';
  await db.collection('students').doc(studentId).set(
    {
      name: 'Aarav Gowda',
      dateOfBirth: '2022-06-15',
      ageMonths: 42,
      gender: 'Boy',
      poshanId: 'POSHAN-KA-BLR-101',
      centreId: primaryCentre.id,
      centreName: primaryCentre.name,
      district: primaryCentre.district,
      parentUid,
      parentEmail: 'parent@gmail.com',
      parentName: 'Meena Gowda',
      parentPhone: '+91 98450 99887',
      weightKg: 14.5,
      heightCm: 97.0,
      whoMedianWeightKg: 14.6,
      whoSdUnitKg: 1.2,
      whoMedianHeightCm: 97.2,
      bloodGroup: 'O+',
      dietaryPreference: 'All (With Egg)',
      growthHistory: [
        { date: yesterday, weightKg: 14.3, heightCm: 96.8, recordedBy: teacherUid },
        { date: today, weightKg: 14.5, heightCm: 97.0, recordedBy: teacherUid }
      ],
      active: true,
      createdBy: teacherUid,
      createdAt: now,
      updatedAt: now
    },
    { merge: true }
  );

  // 4. Write Firestore User Profiles & Custom Claims
  const profiles = [
    {
      uid: adminUid,
      email: 'admin@gmail.com',
      displayName: 'State Administrator',
      role: 'admin',
      active: true,
      linkedStudentIds: [],
      createdAt: now,
      updatedAt: now
    },
    {
      uid: teacherUid,
      email: 'teacher@gmail.com',
      displayName: 'Kavitha Rao (Anganwadi Teacher)',
      role: 'teacher',
      centreId: primaryCentre.id,
      centreName: primaryCentre.name,
      district: primaryCentre.district,
      active: true,
      linkedStudentIds: [],
      createdAt: now,
      updatedAt: now
    },
    {
      uid: parentUid,
      email: 'parent@gmail.com',
      displayName: 'Meena Gowda (Parent)',
      role: 'parent',
      centreId: primaryCentre.id,
      centreName: primaryCentre.name,
      district: primaryCentre.district,
      linkedStudentIds: [studentId],
      active: true,
      createdAt: now,
      updatedAt: now
    },
    {
      uid: officerUid,
      email: 'officer@gmail.com',
      displayName: 'Raghavendra Kulkarni (CDPO)',
      role: 'officer',
      district: primaryCentre.district,
      active: true,
      linkedStudentIds: [],
      createdAt: now,
      updatedAt: now
    }
  ];

  for (const p of profiles) {
    await db.collection('users').doc(p.uid).set(p, { merge: true });
    await auth.setCustomUserClaims(p.uid, {
      role: p.role,
      active: p.active,
      centreId: p.centreId || null,
      district: p.district || null
    });
  }
  await db.collection('admins').doc(adminUid).set({
    uid: adminUid,
    email: 'admin@gmail.com',
    createdAt: now
  });

  // 5. Seed Attendance, Stock, Inventory, Preparation, Distribution & Notifications
  await db
    .collection('attendance')
    .doc(`${primaryCentre.id}_${today}_${studentId}`)
    .set(
      {
        studentId,
        studentName: 'Aarav Gowda',
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        district: primaryCentre.district,
        date: today,
        status: 'present',
        mealServed: true,
        notes: 'Present and active',
        markedBy: teacherUid,
        markedByName: 'Kavitha Rao (Anganwadi Teacher)',
        createdAt: now,
        updatedAt: now
      },
      { merge: true }
    );

  await db.collection('stockEntries').doc('seed_stock_rice_101').set(
    {
      centreId: primaryCentre.id,
      centreName: primaryCentre.name,
      district: primaryCentre.district,
      foodItem: 'Fortified Rice',
      category: 'Grains',
      quantity: 100,
      unit: 'kg',
      dateReceived: yesterday,
      supplyReference: 'FCI-KA-BLR-2026-01',
      remarks: 'Sealed dry rice consignment',
      teacherId: teacherUid,
      teacherName: 'Kavitha Rao (Anganwadi Teacher)',
      recordedBy: teacherUid,
      createdAt: now
    },
    { merge: true }
  );

  await db.collection('inventory').doc(`${primaryCentre.id}_Fortified_Rice`).set(
    {
      id: `${primaryCentre.id}_Fortified_Rice`,
      centreId: primaryCentre.id,
      district: primaryCentre.district,
      foodItem: 'Fortified Rice',
      category: 'Grains',
      unit: 'kg',
      totalReceived: 100,
      totalDistributed: 4.5,
      currentStock: 95.5,
      minimumThreshold: 15,
      lastUpdated: now
    },
    { merge: true }
  );

  await db.collection('foodPreparations').doc('seed_prep_101').set(
    {
      centreId: primaryCentre.id,
      centreName: primaryCentre.name,
      district: primaryCentre.district,
      date: today,
      mealType: 'Hot Cooked Meal (Lunch)',
      menuTitle: 'Spinach Dal Khichdi + Boiled Egg',
      ingredientsSummary: '4.5 kg Fortified Rice, 1.5 kg Toor Dal, 0.4 L Soybean Oil',
      plannedChildrenCount: 40,
      hygieneVerified: true,
      remarks: 'Prepared with clean filtered water',
      recordedBy: teacherUid,
      recordedByName: 'Kavitha Rao (Anganwadi Teacher)',
      createdAt: now,
      updatedAt: now
    },
    { merge: true }
  );

  await db.collection('distributionRecords').doc('seed_dist_101').set(
    {
      centreId: primaryCentre.id,
      centreName: primaryCentre.name,
      district: primaryCentre.district,
      distributionDate: today,
      foodItem: 'Fortified Rice',
      quantityDistributed: 4.5,
      unit: 'kg',
      childrenServed: 40,
      mealType: 'Hot Cooked Meal (Lunch)',
      remarks: 'Served hot khichdi to 40 enrolled children',
      teacherId: teacherUid,
      teacherName: 'Kavitha Rao (Anganwadi Teacher)',
      recordedBy: teacherUid,
      createdAt: now
    },
    { merge: true }
  );

  await db.collection('notifications').doc('seed_notif_101').set(
    {
      centreId: primaryCentre.id,
      centreName: primaryCentre.name,
      targetRole: 'parent',
      type: 'meal_served',
      title: 'Daily Meal Served: Hot Cooked Meal (Lunch)',
      message: `${primaryCentre.name} served Fortified Rice (4.5 kg) to 40 children on ${today}.`,
      titleKn: 'ದೈನಂದಿನ ಆಹಾರ ವಿತರಣೆ: ಬಿಸಿ ಅಡುಗೆ ಊಟ',
      messageKn: `${primaryCentre.name} ಕೇಂದ್ರದಲ್ಲಿ ${today} ರಂದು 40 ಮಕ್ಕಳಿಗೆ Fortified Rice (4.5 kg) ವಿತರಿಸಲಾಗಿದೆ.`,
      titleHi: 'दैनिक भोजन वितरित: गर्म पका भोजन',
      messageHi: `${primaryCentre.name} में ${today} को 40 बच्चों को Fortified Rice (4.5 kg) परोसा गया।`,
      read: false,
      readBy: [],
      createdBy: teacherUid,
      createdAt: now
    },
    { merge: true }
  );

  await db.collection('auditLogs').doc('seed_audit_101').set(
    {
      centreId: primaryCentre.id,
      action: 'SYSTEM_INITIALIZED',
      details: 'Initialized Yogya Aahar database with 4 role accounts, 2 centres, and sample records.',
      collection: 'users',
      documentId: adminUid,
      userId: adminUid,
      userEmail: 'admin@gmail.com',
      userRole: 'admin',
      timestamp: now
    },
    { merge: true }
  );

  console.log('\nSeed complete! Created/updated accounts:');
  console.log('  Admin:   admin@gmail.com   / admin123');
  console.log('  Teacher: teacher@gmail.com / teacher123');
  console.log('  Parent:  parent@gmail.com  / parent123');
  console.log('  Officer: officer@gmail.com / officer123\n');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
