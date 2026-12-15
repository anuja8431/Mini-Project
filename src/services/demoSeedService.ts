import {
  collection,
  doc,
  getDocs,
  query,
  where,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  buildBelagaviDemoDataset,
  DEMO_BATCH_ID
} from '../data/belagaviDemoDataset';
import { addAuditLog } from './dataService';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../context/AuthContext';

export interface DemoDatasetStatus {
  exists: boolean;
  demoCentresCount: number;
  demoUsersCount: number;
  demoStudentsCount: number;
  nonDemoCentresCount: number;
  nonDemoUsersCount: number;
  nonDemoStudentsCount: number;
  firebaseProjectId: string;
  isProductionEnv: boolean;
}

export interface DemoDatasetPreview {
  centres: number;
  teachers: number;
  children: number;
  parents: number;
  officers: number;
  admins: number;
  attendanceRecords: number;
  stockEntries: number;
  distributionRecords: number;
  inventoryItems: number;
  foodPreparations: number;
  notifications: number;
  centreNames: string[];
}

export function getBelagaviDemoPreview(): DemoDatasetPreview {
  const ds = buildBelagaviDemoDataset();
  return {
    centres: ds.centres.length,
    teachers: ds.teachers.length,
    children: ds.students.length,
    parents: ds.parents.length,
    officers: 1,
    admins: ds.admins.length,
    attendanceRecords: ds.attendance.length,
    stockEntries: ds.stockEntries.length,
    distributionRecords: ds.distributionRecords.length,
    inventoryItems: ds.inventory.length,
    foodPreparations: ds.foodPreparations.length,
    notifications: ds.notifications.length,
    centreNames: ds.centres.map((c) => `${c.code} – ${c.locality}, ${c.district}`)
  };
}

export async function checkDemoDatasetStatus(): Promise<DemoDatasetStatus> {
  const [centresSnap, usersSnap, studentsSnap] = await Promise.all([
    getDocs(collection(db, 'centres')),
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'students'))
  ]);

  let demoCentresCount = 0;
  let nonDemoCentresCount = 0;
  centresSnap.forEach((d) => {
    const data = d.data();
    if (data.isDemo === true || data.demoBatchId === DEMO_BATCH_ID) {
      demoCentresCount += 1;
    } else {
      nonDemoCentresCount += 1;
    }
  });

  let demoUsersCount = 0;
  let nonDemoUsersCount = 0;
  usersSnap.forEach((d) => {
    const data = d.data();
    if (data.isDemo === true || data.demoBatchId === DEMO_BATCH_ID) {
      demoUsersCount += 1;
    } else {
      nonDemoUsersCount += 1;
    }
  });

  let demoStudentsCount = 0;
  let nonDemoStudentsCount = 0;
  studentsSnap.forEach((d) => {
    const data = d.data();
    if (data.isDemo === true || data.demoBatchId === DEMO_BATCH_ID) {
      demoStudentsCount += 1;
    } else {
      nonDemoStudentsCount += 1;
    }
  });

  const firebaseProjectId = String(import.meta.env.VITE_FIREBASE_PROJECT_ID || 'unknown');
  const isProductionEnv = Boolean(import.meta.env.PROD);

  return {
    exists: demoCentresCount > 0 || demoStudentsCount > 0,
    demoCentresCount,
    demoUsersCount,
    demoStudentsCount,
    nonDemoCentresCount,
    nonDemoUsersCount,
    nonDemoStudentsCount,
    firebaseProjectId,
    isProductionEnv
  };
}

interface BatchWriteOp {
  collectionName: string;
  docId: string;
  data: Record<string, unknown>;
}

async function commitInChunks(ops: BatchWriteOp[]): Promise<void> {
  const chunkSize = 400;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const chunk = ops.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(doc(db, op.collectionName, op.docId), op.data);
    }
    await batch.commit();
  }
}

export async function initializeBelagaviDemoDataset(
  actorUid: string,
  actorEmail: string
): Promise<DemoDatasetPreview> {
  if (!actorUid) {
    throw new Error('Authenticated administrator UID is required.');
  }

  const status = await checkDemoDatasetStatus();
  if (status.exists) {
    throw new Error(
      'Sample dataset records already exist. Reset existing sample data before re-initializing to prevent duplicates.'
    );
  }

  // Guard against overwriting any existing non-demo documents that happen to share an ID
  const existingCentreIds = new Set<string>();
  const existingCentresSnap = await getDocs(collection(db, 'centres'));
  existingCentresSnap.forEach((d) => existingCentreIds.add(d.id));

  const dataset = buildBelagaviDemoDataset();
  const ops: BatchWriteOp[] = [];

  for (const centre of dataset.centres) {
    if (existingCentreIds.has(centre.id)) {
      throw new Error(`Refusing to overwrite existing centre record "${centre.id}".`);
    }
    const { id, ...data } = centre;
    ops.push({ collectionName: 'centres', docId: id, data });
  }

  for (const user of dataset.users) {
    ops.push({ collectionName: 'users', docId: user.uid, data: user as unknown as Record<string, unknown> });

    const emailLower = String(user.email || '').trim().toLowerCase();
    if (emailLower) {
      ops.push({
        collectionName: 'userInvites',
        docId: emailLower,
        data: {
          inviteId: emailLower,
          email: emailLower,
          displayName: user.displayName,
          assignedRole: user.role,
          centreId: user.centreId || null,
          centreName: user.centreName || null,
          district: user.district || null,
          linkedStudentIds: Array.isArray(user.linkedStudentIds) ? user.linkedStudentIds : [],
          active: true,
          status: 'pending',
          isDemo: true,
          demoBatchId: DEMO_BATCH_ID,
          createdBy: actorUid,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      });
    }
  }

  if (actorEmail.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    for (const adm of dataset.admins) {
      ops.push({
        collectionName: 'admins',
        docId: adm.uid,
        data: { uid: adm.uid, email: adm.email, createdAt: adm.createdAt }
      });
    }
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
    ops.push({ collectionName: 'inventory', docId: inv.id, data: inv as unknown as Record<string, unknown> });
  }

  for (const notif of dataset.notifications) {
    const { id, ...data } = notif;
    ops.push({ collectionName: 'notifications', docId: id, data });
  }

  // Audit logs must bind userId to the authenticated admin's uid per firestore.rules
  for (const log of dataset.auditLogs) {
    const { id, ...data } = log;
    ops.push({
      collectionName: 'auditLogs',
      docId: id,
      data: {
        ...data,
        userId: actorUid,
        userEmail: actorEmail,
        userRole: 'admin'
      }
    });
  }

  await commitInChunks(ops);
  return getBelagaviDemoPreview();
}

export async function resetBelagaviDemoDataset(
  actorUid: string,
  actorEmail: string
): Promise<{ deletedCount: number }> {
  if (!actorUid) {
    throw new Error('Authenticated administrator UID is required.');
  }

  const targetCollections = [
    'centres',
    'students',
    'attendance',
    'stockEntries',
    'foodPreparations',
    'distributionRecords',
    'inventory',
    'notifications',
    'userInvites',
    'users'
  ];

  const refsToDelete: ReturnType<typeof doc>[] = [];

  for (const colName of targetCollections) {
    const q = query(collection(db, colName), where('isDemo', '==', true));
    const snap = await getDocs(q);
    snap.forEach((d) => {
      // Never delete the currently signed-in admin's own profile
      if (colName === 'users' && d.id === actorUid) return;
      refsToDelete.push(doc(db, colName, d.id));
    });
  }

  const chunkSize = 400;
  for (let i = 0; i < refsToDelete.length; i += chunkSize) {
    const chunk = refsToDelete.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const ref of chunk) {
      batch.delete(ref);
    }
    await batch.commit();
  }

  await addAuditLog({
    action: 'SAMPLE_DATASET_RESET',
    details: `[Sample Data] Safely removed ${refsToDelete.length} sample-flagged records (verified records preserved).`,
    collection: 'centres',
    userId: actorUid,
    userEmail: actorEmail,
    userRole: 'admin',
    isDemo: true,
    demoBatchId: DEMO_BATCH_ID,
    timestamp: new Date().toISOString()
  });

  return { deletedCount: refsToDelete.length };
}
