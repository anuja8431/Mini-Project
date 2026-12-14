import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  runTransaction,
  writeBatch,
  onSnapshot,
  limit,
  arrayUnion
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AnganwadiCentre,
  StockEntry,
  DistributionRecord,
  InventoryItem,
  AuditLog,
  AnomalyAlert,
  UserRole,
  FoodUnit,
  Student,
  AttendanceRecord,
  AttendanceStatus,
  FoodPreparationRecord,
  AppNotification
} from '../types';

// ------------------- VALIDATION & SANITIZATION HELPERS -------------------
function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefinedDeep(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Missing required field: ${field}`);
  }
  return value.trim();
}

function requirePositiveNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Missing or invalid field: ${field} (must be a positive number)`);
  }
  return value;
}

export function computeAgeMonths(dobStr: string): number {
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return 36;
  const now = new Date();
  const months =
    (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth());
  return Math.max(1, months);
}

/**
 * Computes approximate WHO median weight/height and 1-SD spread for children 6–72 months
 * so newly registered students automatically have valid anthropometric baselines.
 */
export function computeWhoBaselines(ageMonths: number, gender: 'Boy' | 'Girl' | 'Other') {
  const clamped = Math.max(6, Math.min(72, ageMonths));
  const years = clamped / 12;
  const genderOffsetW = gender === 'Girl' ? -0.4 : 0;
  const genderOffsetH = gender === 'Girl' ? -0.8 : 0;
  const whoMedianWeightKg = Number((7.5 + years * 2.1 + genderOffsetW).toFixed(1));
  const whoSdUnitKg = Number((0.75 + years * 0.13).toFixed(2));
  const whoMedianHeightCm = Number((67 + years * 8.6 + genderOffsetH).toFixed(1));
  return { whoMedianWeightKg, whoSdUnitKg, whoMedianHeightCm };
}

// ------------------- CENTRES -------------------
export async function getCentres(district?: string): Promise<AnganwadiCentre[]> {
  try {
    const q = district
      ? query(collection(db, 'centres'), where('district', '==', district))
      : query(collection(db, 'centres'));
    const snap = await getDocs(q);
    const list: AnganwadiCentre[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as AnganwadiCentre);
    });
    return list.sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'centres');
  }
}

export function subscribeToCentres(
  onData: (centres: AnganwadiCentre[]) => void,
  onError?: (err: Error) => void,
  district?: string
): () => void {
  const q = district
    ? query(collection(db, 'centres'), where('district', '==', district))
    : query(collection(db, 'centres'));
  return onSnapshot(
    q,
    (snap) => {
      const list: AnganwadiCentre[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as AnganwadiCentre);
      });
      onData(list.sort((a, b) => a.name.localeCompare(b.name)));
    },
    (err) => {
      console.error('Centres subscription error:', err);
      onError?.(err);
    }
  );
}

export async function getCentreById(centreId: string): Promise<AnganwadiCentre | null> {
  try {
    const d = await getDoc(doc(db, 'centres', centreId));
    if (!d.exists()) return null;
    return { id: d.id, ...d.data() } as AnganwadiCentre;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `centres/${centreId}`);
  }
}

export function subscribeToCentre(
  centreId: string,
  onData: (centre: AnganwadiCentre | null) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    doc(db, 'centres', centreId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({ id: snap.id, ...snap.data() } as AnganwadiCentre);
    },
    (err) => {
      console.error('Centre subscription error:', err);
      onError?.(err);
    }
  );
}

export async function createOrUpdateCentre(
  centreData: Partial<AnganwadiCentre>,
  userId: string,
  userEmail: string
): Promise<string> {
  try {
    const now = new Date().toISOString();
    const { id: maybeId, ...rest } = centreData;
    const payload = stripUndefinedDeep({
      ...rest,
      code: requireString(rest.code, 'code'),
      name: requireString(rest.name, 'name'),
      district: requireString(rest.district, 'district'),
      taluka: requireString(rest.taluka, 'taluka'),
      address: requireString(rest.address, 'address'),
      state: typeof rest.state === 'string' && rest.state.trim() ? rest.state.trim() : 'Karnataka',
      childrenCount:
        typeof rest.childrenCount === 'number' &&
        Number.isFinite(rest.childrenCount) &&
        rest.childrenCount >= 0
          ? Math.floor(rest.childrenCount)
          : (() => {
              throw new Error('Missing or invalid field: childrenCount');
            })(),
      contactPhone: typeof rest.contactPhone === 'string' ? rest.contactPhone.trim() : '',
      supervisorName: typeof rest.supervisorName === 'string' ? rest.supervisorName.trim() : '',
      village: typeof rest.village === 'string' ? rest.village.trim() : '',
      assignedTeachers: Array.isArray(rest.assignedTeachers) ? rest.assignedTeachers : [],
      active: rest.active ?? true,
      updatedAt: now
    });

    if (typeof maybeId === 'string' && maybeId.trim()) {
      const centreId = maybeId.trim();
      const ref = doc(db, 'centres', centreId);
      await updateDoc(ref, payload);
      await addAuditLog({
        centreId,
        action: 'UPDATE_CENTRE',
        details: `Updated centre info: ${payload.name} (${payload.code})`,
        collection: 'centres',
        documentId: centreId,
        userId,
        userEmail,
        userRole: 'admin',
        timestamp: now
      });
      return centreId;
    } else {
      const docRef = await addDoc(collection(db, 'centres'), {
        ...payload,
        createdAt: now
      });
      await addAuditLog({
        centreId: docRef.id,
        action: 'CREATE_CENTRE',
        details: `Registered new Anganwadi centre: ${payload.name} (${payload.code})`,
        collection: 'centres',
        documentId: docRef.id,
        userId,
        userEmail,
        userRole: 'admin',
        timestamp: now
      });
      return docRef.id;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'centres');
  }
}

// ------------------- STUDENTS -------------------
export function subscribeToCentreStudents(
  centreId: string,
  onData: (students: Student[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'students'), where('centreId', '==', centreId));
  return onSnapshot(
    q,
    (snap) => {
      const list: Student[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as Student);
      });
      onData(list.sort((a, b) => a.name.localeCompare(b.name)));
    },
    (err) => {
      console.error('Students subscription error:', err);
      onError?.(err);
    }
  );
}

export function subscribeToAllStudents(
  onData: (students: Student[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'students'));
  return onSnapshot(
    q,
    (snap) => {
      const list: Student[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as Student);
      });
      onData(list.sort((a, b) => a.name.localeCompare(b.name)));
    },
    (err) => {
      console.error('All students subscription error:', err);
      onError?.(err);
    }
  );
}

export function subscribeToLinkedStudents(
  linkedStudentIds: string[],
  parentUid: string,
  onData: (students: Student[]) => void,
  onError?: (err: Error) => void
): () => void {
  const map = new Map<string, Student>();
  const unsubscribes: (() => void)[] = [];

  const emit = () => {
    onData(Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)));
  };

  // Query students explicitly referencing parentUid
  const parentQuery = query(collection(db, 'students'), where('parentUid', '==', parentUid));
  unsubscribes.push(
    onSnapshot(
      parentQuery,
      (snap) => {
        snap.forEach((d) => {
          map.set(d.id, { id: d.id, ...d.data() } as Student);
        });
        emit();
      },
      (err) => {
        console.warn('Parent UID student query warning:', err);
        if (linkedStudentIds.length === 0) onError?.(err);
      }
    )
  );

  // Subscribe individually to each admin-linked student document
  const uniqueIds = Array.from(new Set(linkedStudentIds.filter(Boolean)));
  for (const sid of uniqueIds) {
    unsubscribes.push(
      onSnapshot(
        doc(db, 'students', sid),
        (snap) => {
          if (snap.exists()) {
            map.set(snap.id, { id: snap.id, ...snap.data() } as Student);
          } else {
            map.delete(sid);
          }
          emit();
        },
        (err) => {
          console.error(`Linked student ${sid} subscription error:`, err);
          onError?.(err);
        }
      )
    );
  }

  return () => {
    unsubscribes.forEach((u) => u());
  };
}

export async function createOrUpdateStudent(
  studentInput: Partial<Student>,
  actorUid: string,
  actorEmail: string,
  actorRole: UserRole
): Promise<string> {
  try {
    const now = new Date().toISOString();
    const { id: maybeId, ...rest } = studentInput;

    const name = requireString(rest.name, 'name');
    const dateOfBirth = requireString(rest.dateOfBirth, 'dateOfBirth');
    const centreId = requireString(rest.centreId, 'centreId');
    const centreName = requireString(rest.centreName, 'centreName');
    const gender: 'Boy' | 'Girl' | 'Other' =
      rest.gender === 'Girl' || rest.gender === 'Other' ? rest.gender : 'Boy';
    const weightKg = requirePositiveNumber(rest.weightKg, 'weightKg');
    const heightCm = requirePositiveNumber(rest.heightCm, 'heightCm');
    const ageMonths =
      typeof rest.ageMonths === 'number' && rest.ageMonths > 0
        ? rest.ageMonths
        : computeAgeMonths(dateOfBirth);

    const baselines = computeWhoBaselines(ageMonths, gender);
    const measurement = {
      date: now.slice(0, 10),
      weightKg,
      heightCm,
      recordedBy: actorUid
    };

    const existingHistory = Array.isArray(rest.growthHistory) ? rest.growthHistory : [];
    const updatedHistory = [
      ...existingHistory.filter((m) => m.date !== measurement.date),
      measurement
    ].slice(-16);

    const poshanId =
      typeof rest.poshanId === 'string' && rest.poshanId.trim()
        ? rest.poshanId.trim()
        : `POSHAN-${Date.now().toString().slice(-6)}`;

    if (typeof maybeId === 'string' && maybeId.trim()) {
      const studentId = maybeId.trim();
      const updatePayload = stripUndefinedDeep({
        name,
        dateOfBirth,
        ageMonths,
        gender,
        poshanId,
        centreId,
        centreName,
        district: rest.district,
        parentUid: rest.parentUid,
        parentEmail: rest.parentEmail?.trim().toLowerCase(),
        parentName: rest.parentName?.trim(),
        parentPhone: rest.parentPhone?.trim(),
        weightKg,
        heightCm,
        whoMedianWeightKg: rest.whoMedianWeightKg || baselines.whoMedianWeightKg,
        whoSdUnitKg: rest.whoSdUnitKg || baselines.whoSdUnitKg,
        whoMedianHeightCm: rest.whoMedianHeightCm || baselines.whoMedianHeightCm,
        bloodGroup: rest.bloodGroup?.trim(),
        dietaryPreference: rest.dietaryPreference || 'All (With Egg)',
        growthHistory: updatedHistory,
        active: rest.active ?? true,
        updatedAt: now
      });

      await updateDoc(doc(db, 'students', studentId), updatePayload);
      await addAuditLog({
        centreId,
        action: 'STUDENT_UPDATED',
        details: `Updated student profile: ${name} (${poshanId})`,
        collection: 'students',
        documentId: studentId,
        userId: actorUid,
        userEmail: actorEmail,
        userRole: actorRole,
        timestamp: now
      });
      return studentId;
    } else {
      const createPayload = stripUndefinedDeep({
        name,
        dateOfBirth,
        ageMonths,
        gender,
        poshanId,
        centreId,
        centreName,
        district: rest.district,
        parentUid: rest.parentUid,
        parentEmail: rest.parentEmail?.trim().toLowerCase(),
        parentName: rest.parentName?.trim(),
        parentPhone: rest.parentPhone?.trim(),
        weightKg,
        heightCm,
        whoMedianWeightKg: rest.whoMedianWeightKg || baselines.whoMedianWeightKg,
        whoSdUnitKg: rest.whoSdUnitKg || baselines.whoSdUnitKg,
        whoMedianHeightCm: rest.whoMedianHeightCm || baselines.whoMedianHeightCm,
        bloodGroup: rest.bloodGroup?.trim(),
        dietaryPreference: rest.dietaryPreference || 'All (With Egg)',
        growthHistory: updatedHistory,
        active: rest.active ?? true,
        createdBy: actorUid,
        createdAt: now,
        updatedAt: now
      });

      const docRef = await addDoc(collection(db, 'students'), createPayload);
      await addAuditLog({
        centreId,
        action: 'STUDENT_REGISTERED',
        details: `Registered student: ${name} (${poshanId}) at ${centreName}`,
        collection: 'students',
        documentId: docRef.id,
        userId: actorUid,
        userEmail: actorEmail,
        userRole: actorRole,
        timestamp: now
      });
      return docRef.id;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'students');
  }
}

// ------------------- ATTENDANCE -------------------
export function subscribeToCentreAttendanceByDate(
  centreId: string,
  date: string,
  onData: (records: AttendanceRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'attendance'),
    where('centreId', '==', centreId),
    where('date', '==', date)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: AttendanceRecord[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as AttendanceRecord);
      });
      onData(list);
    },
    (err) => {
      console.error('Attendance by date subscription error:', err);
      onError?.(err);
    }
  );
}

export function subscribeToCentreAttendanceHistory(
  centreId: string,
  onData: (records: AttendanceRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'attendance'), where('centreId', '==', centreId));
  return onSnapshot(
    q,
    (snap) => {
      const list: AttendanceRecord[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as AttendanceRecord);
      });
      onData(list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 250));
    },
    (err) => {
      console.error('Attendance history subscription error:', err);
      onError?.(err);
    }
  );
}

export function subscribeToStudentAttendance(
  studentId: string,
  onData: (records: AttendanceRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'attendance'), where('studentId', '==', studentId));
  return onSnapshot(
    q,
    (snap) => {
      const list: AttendanceRecord[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as AttendanceRecord);
      });
      onData(list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 90));
    },
    (err) => {
      console.error('Student attendance subscription error:', err);
      onError?.(err);
    }
  );
}

export interface BatchAttendanceItem {
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  mealServed: boolean;
  notes?: string;
}

export async function saveBatchAttendance(
  centreId: string,
  centreName: string,
  district: string | undefined,
  date: string,
  entries: BatchAttendanceItem[],
  actorUid: string,
  actorEmail: string,
  actorName: string
): Promise<void> {
  if (!entries.length) {
    throw new Error('No students selected for attendance.');
  }
  const cleanCentreId = requireString(centreId, 'centreId');
  const cleanDate = requireString(date, 'date');
  const now = new Date().toISOString();

  try {
    const batch = writeBatch(db);
    for (const item of entries) {
      const docId = `${cleanCentreId}_${cleanDate}_${item.studentId}`;
      const ref = doc(db, 'attendance', docId);
      batch.set(
        ref,
        stripUndefinedDeep({
          studentId: item.studentId,
          studentName: item.studentName,
          centreId: cleanCentreId,
          centreName,
          district,
          date: cleanDate,
          status: item.status,
          mealServed: item.mealServed,
          notes: item.notes?.trim() || '',
          markedBy: actorUid,
          markedByName: actorName,
          createdAt: now,
          updatedAt: now
        }),
        { merge: true }
      );
    }

    await batch.commit();

    const presentCount = entries.filter((e) => e.status === 'present').length;
    await addAuditLog({
      centreId: cleanCentreId,
      action: 'ATTENDANCE_MARKED',
      details: `Saved daily attendance for ${cleanDate}: ${presentCount}/${entries.length} children present at ${centreName}`,
      collection: 'attendance',
      documentId: `${cleanCentreId}_${cleanDate}`,
      userId: actorUid,
      userEmail: actorEmail,
      userRole: 'teacher',
      timestamp: now
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'attendance');
  }
}

// ------------------- INVENTORY & STOCK -------------------
export async function getInventory(centreId?: string): Promise<InventoryItem[]> {
  try {
    const q = centreId
      ? query(collection(db, 'inventory'), where('centreId', '==', centreId))
      : query(collection(db, 'inventory'));
    const snap = await getDocs(q);
    const list: InventoryItem[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as InventoryItem);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inventory');
  }
}

export function subscribeToInventory(
  onData: (items: InventoryItem[]) => void,
  onError?: (err: Error) => void,
  centreId?: string
): () => void {
  const q = centreId
    ? query(collection(db, 'inventory'), where('centreId', '==', centreId))
    : query(collection(db, 'inventory'));
  return onSnapshot(
    q,
    (snap) => {
      const list: InventoryItem[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as InventoryItem);
      });
      onData(list);
    },
    (err) => {
      console.error('Inventory subscription error:', err);
      onError?.(err);
    }
  );
}

export async function addStockEntry(
  entry: Omit<StockEntry, 'id' | 'createdAt'>,
  userEmail: string,
  userRole: UserRole = 'teacher'
): Promise<string> {
  const now = new Date().toISOString();
  const cleanItemName = requireString(entry.foodItem, 'foodItem');
  const cleanCentreId = requireString(entry.centreId, 'centreId');
  const quantity = requirePositiveNumber(entry.quantity, 'quantity');
  if (!entry.unit || !['kg', 'litres', 'packets', 'quintals', 'units'].includes(entry.unit)) {
    throw new Error('Missing or invalid field: unit');
  }
  const cleanDateReceived = requireString(entry.dateReceived, 'dateReceived');
  const cleanSupplyReference = requireString(entry.supplyReference, 'supplyReference');
  const cleanTeacherId = requireString(entry.teacherId, 'teacherId');
  const invDocId = `${cleanCentreId}_${cleanItemName.replace(/[^a-zA-Z0-9]/g, '_')}`;

  try {
    const entryDocRef = await runTransaction(db, async (transaction) => {
      const invRef = doc(db, 'inventory', invDocId);
      const invSnap = await transaction.get(invRef);

      let prevReceived = 0;
      let prevDistributed = 0;
      let unit: FoodUnit = entry.unit;

      if (invSnap.exists()) {
        const inv = invSnap.data() as InventoryItem;
        prevReceived = inv.totalReceived || 0;
        prevDistributed = inv.totalDistributed || 0;
        unit = inv.unit || entry.unit;
      }

      const newTotalReceived = prevReceived + quantity;
      const newStock = newTotalReceived - prevDistributed;

      const newEntryRef = doc(collection(db, 'stockEntries'));
      transaction.set(
        newEntryRef,
        stripUndefinedDeep({
          ...entry,
          centreId: cleanCentreId,
          foodItem: cleanItemName,
          quantity,
          dateReceived: cleanDateReceived,
          supplyReference: cleanSupplyReference,
          teacherId: cleanTeacherId,
          recordedBy: cleanTeacherId,
          createdAt: now
        })
      );

      transaction.set(
        invRef,
        stripUndefinedDeep({
          id: invDocId,
          centreId: cleanCentreId,
          district: entry.district,
          foodItem: cleanItemName,
          category: entry.category,
          unit,
          totalReceived: newTotalReceived,
          totalDistributed: prevDistributed,
          currentStock: newStock,
          minimumThreshold: entry.unit === 'kg' ? 15 : entry.unit === 'litres' ? 5 : 20,
          lastUpdated: now
        }),
        { merge: true }
      );

      return newEntryRef;
    });

    await addAuditLog({
      centreId: cleanCentreId,
      action: 'STOCK_RECEIVED',
      details: `Received ${quantity} ${entry.unit} of ${cleanItemName} (Ref: ${cleanSupplyReference})`,
      collection: 'stockEntries',
      documentId: entryDocRef.id,
      userId: cleanTeacherId,
      userEmail,
      userRole,
      timestamp: now
    });

    // Persist multilingual parent notification to Firestore
    await createNotification({
      centreId: cleanCentreId,
      centreName: entry.centreName,
      targetRole: 'parent',
      type: 'stock_delivery',
      title: `New Food Supply Received: ${cleanItemName}`,
      message: `${entry.centreName} received ${quantity} ${entry.unit} of ${cleanItemName} (Challan: ${cleanSupplyReference}).`,
      titleKn: `ಹೊಸ ಆಹಾರ ಸರಬರಾಜು ಸ್ವೀಕೃತಿ: ${cleanItemName}`,
      messageKn: `${entry.centreName} ಕೇಂದ್ರಕ್ಕೆ ${quantity} ${entry.unit} ${cleanItemName} ಸರಬರಾಜು ಬಂದಿದೆ (ಚಲನ್: ${cleanSupplyReference}).`,
      titleHi: `नई खाद्य आपूर्ति प्राप्त: ${cleanItemName}`,
      messageHi: `${entry.centreName} में ${quantity} ${entry.unit} ${cleanItemName} प्राप्त हुआ है (चालान: ${cleanSupplyReference})।`,
      metadata: {
        foodItem: cleanItemName,
        quantity,
        unit: entry.unit,
        supplyReference: cleanSupplyReference
      },
      read: false,
      createdBy: cleanTeacherId
    });

    return entryDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'stockEntries');
  }
}

// ------------------- FOOD PREPARATION -------------------
export function subscribeToFoodPreparations(
  centreId: string,
  onData: (records: FoodPreparationRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'foodPreparations'), where('centreId', '==', centreId));
  return onSnapshot(
    q,
    (snap) => {
      const list: FoodPreparationRecord[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as FoodPreparationRecord);
      });
      onData(list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 100));
    },
    (err) => {
      console.error('Food preparation subscription error:', err);
      onError?.(err);
    }
  );
}

export async function addFoodPreparationRecord(
  prep: Omit<FoodPreparationRecord, 'id' | 'createdAt' | 'updatedAt'>,
  userEmail: string
): Promise<string> {
  const now = new Date().toISOString();
  const cleanCentreId = requireString(prep.centreId, 'centreId');
  const cleanDate = requireString(prep.date, 'date');
  const cleanMenu = requireString(prep.menuTitle, 'menuTitle');
  const cleanIngredients = requireString(prep.ingredientsSummary, 'ingredientsSummary');
  const cleanRecordedBy = requireString(prep.recordedBy, 'recordedBy');

  try {
    const docRef = await addDoc(
      collection(db, 'foodPreparations'),
      stripUndefinedDeep({
        ...prep,
        centreId: cleanCentreId,
        date: cleanDate,
        menuTitle: cleanMenu,
        ingredientsSummary: cleanIngredients,
        recordedBy: cleanRecordedBy,
        createdAt: now,
        updatedAt: now
      })
    );

    await addAuditLog({
      centreId: cleanCentreId,
      action: 'FOOD_PREPARATION_LOGGED',
      details: `Logged food preparation (${prep.mealType}): ${cleanMenu} for ${prep.plannedChildrenCount} children`,
      collection: 'foodPreparations',
      documentId: docRef.id,
      userId: cleanRecordedBy,
      userEmail,
      userRole: 'teacher',
      timestamp: now
    });

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'foodPreparations');
  }
}

// ------------------- DISTRIBUTION -------------------
export async function addDistributionRecord(
  dist: Omit<DistributionRecord, 'id' | 'createdAt'>,
  userEmail: string,
  userRole: UserRole = 'teacher'
): Promise<string> {
  const now = new Date().toISOString();
  const cleanItemName = requireString(dist.foodItem, 'foodItem');
  const cleanCentreId = requireString(dist.centreId, 'centreId');
  const quantityDistributed = requirePositiveNumber(dist.quantityDistributed, 'quantityDistributed');
  const childrenServed = requirePositiveNumber(dist.childrenServed, 'childrenServed');
  const cleanDistributionDate = requireString(dist.distributionDate, 'distributionDate');
  const cleanTeacherId = requireString(dist.teacherId, 'teacherId');
  const invDocId = `${cleanCentreId}_${cleanItemName.replace(/[^a-zA-Z0-9]/g, '_')}`;

  try {
    const distDocRef = await runTransaction(db, async (transaction) => {
      const invRef = doc(db, 'inventory', invDocId);
      const invSnap = await transaction.get(invRef);

      if (!invSnap.exists()) {
        throw new Error(
          `Item "${cleanItemName}" has 0 recorded stock at this centre. Please record stock receipt first.`
        );
      }

      const inv = invSnap.data() as InventoryItem;
      const currentAvailable = inv.currentStock || 0;

      if (quantityDistributed > currentAvailable) {
        throw new Error(
          `Distribution quantity (${quantityDistributed} ${inv.unit}) cannot exceed available stock (${currentAvailable} ${inv.unit})!`
        );
      }

      const newTotalDistributed = (inv.totalDistributed || 0) + quantityDistributed;
      const newStock = Math.max(0, (inv.totalReceived || 0) - newTotalDistributed);

      const newDistRef = doc(collection(db, 'distributionRecords'));
      transaction.set(
        newDistRef,
        stripUndefinedDeep({
          ...dist,
          centreId: cleanCentreId,
          foodItem: cleanItemName,
          quantityDistributed,
          childrenServed,
          distributionDate: cleanDistributionDate,
          teacherId: cleanTeacherId,
          recordedBy: cleanTeacherId,
          createdAt: now
        })
      );

      transaction.update(invRef, {
        totalDistributed: newTotalDistributed,
        currentStock: newStock,
        lastUpdated: now
      });

      return newDistRef;
    });

    await addAuditLog({
      centreId: cleanCentreId,
      action: 'DISTRIBUTION_LOGGED',
      details: `Distributed ${quantityDistributed} ${dist.unit} of ${cleanItemName} for ${dist.mealType} to ${childrenServed} children`,
      collection: 'distributionRecords',
      documentId: distDocRef.id,
      userId: cleanTeacherId,
      userEmail,
      userRole,
      timestamp: now
    });

    await createNotification({
      centreId: cleanCentreId,
      centreName: dist.centreName,
      targetRole: 'parent',
      type: 'meal_served',
      title: `Daily Meal Served: ${dist.mealType}`,
      message: `${dist.centreName} served ${cleanItemName} (${quantityDistributed} ${dist.unit}) to ${childrenServed} children on ${cleanDistributionDate}.`,
      titleKn: `ದೈನಂದಿನ ಆಹಾರ ವಿತರಣೆ: ${dist.mealType}`,
      messageKn: `${dist.centreName} ಕೇಂದ್ರದಲ್ಲಿ ${cleanDistributionDate} ರಂದು ${childrenServed} ಮಕ್ಕಳಿಗೆ ${cleanItemName} (${quantityDistributed} ${dist.unit}) ವಿತರಿಸಲಾಗಿದೆ.`,
      titleHi: `दैनिक भोजन वितरित: ${dist.mealType}`,
      messageHi: `${dist.centreName} में ${cleanDistributionDate} को ${childrenServed} बच्चों को ${cleanItemName} (${quantityDistributed} ${dist.unit}) परोसा गया।`,
      metadata: {
        foodItem: cleanItemName,
        quantityDistributed,
        unit: dist.unit,
        childrenServed
      },
      read: false,
      createdBy: cleanTeacherId
    });

    return distDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'distributionRecords');
  }
}

export async function getStockEntries(centreId?: string): Promise<StockEntry[]> {
  try {
    const q = centreId
      ? query(
          collection(db, 'stockEntries'),
          where('centreId', '==', centreId),
          orderBy('createdAt', 'desc')
        )
      : query(collection(db, 'stockEntries'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    const list: StockEntry[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as StockEntry);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'stockEntries');
  }
}

export function subscribeToStockEntries(
  onData: (entries: StockEntry[]) => void,
  onError?: (err: Error) => void,
  centreId?: string
): () => void {
  const q = centreId
    ? query(collection(db, 'stockEntries'), where('centreId', '==', centreId))
    : query(collection(db, 'stockEntries'), orderBy('createdAt', 'desc'), limit(200));

  return onSnapshot(
    q,
    (snap) => {
      const list: StockEntry[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as StockEntry);
      });
      onData(
        list
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
          .slice(0, 200)
      );
    },
    (err) => {
      console.error('Stock entries subscription error:', err);
      onError?.(err);
    }
  );
}

export async function getDistributionRecords(centreId?: string): Promise<DistributionRecord[]> {
  try {
    const q = centreId
      ? query(collection(db, 'distributionRecords'), where('centreId', '==', centreId))
      : query(collection(db, 'distributionRecords'), orderBy('distributionDate', 'desc'));
    const snap = await getDocs(q);
    const list: DistributionRecord[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as DistributionRecord);
    });
    return list.sort((a, b) => b.distributionDate.localeCompare(a.distributionDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'distributionRecords');
  }
}

export function subscribeToDistributionRecords(
  onData: (records: DistributionRecord[]) => void,
  onError?: (err: Error) => void,
  centreId?: string
): () => void {
  const q = centreId
    ? query(collection(db, 'distributionRecords'), where('centreId', '==', centreId))
    : query(collection(db, 'distributionRecords'), orderBy('distributionDate', 'desc'), limit(200));

  return onSnapshot(
    q,
    (snap) => {
      const list: DistributionRecord[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as DistributionRecord);
      });
      onData(
        list
          .sort((a, b) => b.distributionDate.localeCompare(a.distributionDate))
          .slice(0, 200)
      );
    },
    (err) => {
      console.error('Distribution records subscription error:', err);
      onError?.(err);
    }
  );
}

/**
 * District-scoped subscription helper for Officers: queries per centreId so Firestore
 * security rules validate each centre's district cleanly without unbounded collection scans.
 */
export function subscribeToDistrictTelemetry(
  centreIds: string[],
  onData: (data: {
    inventory: InventoryItem[];
    stockEntries: StockEntry[];
    distributions: DistributionRecord[];
  }) => void,
  onError?: (err: Error) => void
): () => void {
  if (centreIds.length === 0) {
    onData({ inventory: [], stockEntries: [], distributions: [] });
    return () => {};
  }

  const invByCentre = new Map<string, InventoryItem[]>();
  const stockByCentre = new Map<string, StockEntry[]>();
  const distByCentre = new Map<string, DistributionRecord[]>();
  const unsubscribes: (() => void)[] = [];

  const emit = () => {
    onData({
      inventory: Array.from(invByCentre.values()).flat(),
      stockEntries: Array.from(stockByCentre.values())
        .flat()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      distributions: Array.from(distByCentre.values())
        .flat()
        .sort((a, b) => b.distributionDate.localeCompare(a.distributionDate))
    });
  };

  for (const cid of centreIds) {
    unsubscribes.push(
      subscribeToInventory(
        (items) => {
          invByCentre.set(cid, items);
          emit();
        },
        onError,
        cid
      ),
      subscribeToStockEntries(
        (items) => {
          stockByCentre.set(cid, items);
          emit();
        },
        onError,
        cid
      ),
      subscribeToDistributionRecords(
        (items) => {
          distByCentre.set(cid, items);
          emit();
        },
        onError,
        cid
      )
    );
  }

  return () => {
    unsubscribes.forEach((u) => u());
  };
}

// ------------------- NOTIFICATIONS -------------------
export async function createNotification(
  input: Omit<AppNotification, 'id' | 'createdAt'>
): Promise<string> {
  try {
    const now = new Date().toISOString();
    const docRef = await addDoc(
      collection(db, 'notifications'),
      stripUndefinedDeep({
        ...input,
        read: input.read ?? false,
        readBy: input.readBy || [],
        createdAt: now
      })
    );
    return docRef.id;
  } catch (err) {
    console.warn('Notification write warning:', err);
    return '';
  }
}

export function subscribeToCentreNotifications(
  centreId: string,
  onData: (notifications: AppNotification[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'notifications'), where('centreId', '==', centreId));
  return onSnapshot(
    q,
    (snap) => {
      const list: AppNotification[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as AppNotification);
      });
      onData(
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 50)
      );
    },
    (err) => {
      console.error('Notifications subscription error:', err);
      onError?.(err);
    }
  );
}

export function subscribeToParentNotifications(
  centreId: string,
  parentUid: string,
  linkedStudentIds: string[],
  onData: (notifications: AppNotification[]) => void,
  onError?: (err: Error) => void
): () => void {
  const byId = new Map<string, AppNotification>();
  const emit = () => {
    const sorted = Array.from(byId.values()).sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );
    onData(sorted);
  };

  // Query 1: Centre-wide parent announcements (no studentId)
  const centreQuery = query(
    collection(db, 'notifications'),
    where('centreId', '==', centreId),
    where('targetRole', '==', 'parent')
  );

  // Query 2: Direct notifications targeted to this parent UID
  const directQuery = query(
    collection(db, 'notifications'),
    where('recipientUid', '==', parentUid)
  );

  const unsub1 = onSnapshot(
    centreQuery,
    (snap) => {
      snap.forEach((d) => {
        const notif = { id: d.id, ...d.data() } as AppNotification;
        if (!notif.studentId || linkedStudentIds.includes(notif.studentId)) {
          byId.set(d.id, notif);
        }
      });
      emit();
    },
    (err) => {
      console.error('Parent centre notifications subscription error:', err);
      onError?.(err);
    }
  );

  const unsub2 = onSnapshot(
    directQuery,
    (snap) => {
      snap.forEach((d) => {
        byId.set(d.id, { id: d.id, ...d.data() } as AppNotification);
      });
      emit();
    },
    (err) => {
      console.error('Parent direct notifications subscription error:', err);
      onError?.(err);
    }
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export async function markNotificationAsRead(notificationId: string, uid: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      readBy: arrayUnion(uid)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

// ------------------- AUDIT LOGS -------------------
export async function addAuditLog(log: Omit<AuditLog, 'id'>): Promise<void> {
  try {
    await addDoc(
      collection(db, 'auditLogs'),
      stripUndefinedDeep({
        ...log,
        action: requireString(log.action, 'action'),
        userId: requireString(log.userId, 'userId'),
        timestamp: requireString(log.timestamp, 'timestamp')
      })
    );
  } catch (err) {
    console.warn('Audit log write error:', err);
  }
}

export async function getAuditLogs(centreId?: string): Promise<AuditLog[]> {
  try {
    const q = centreId
      ? query(collection(db, 'auditLogs'), where('centreId', '==', centreId))
      : query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(100));
    const snap = await getDocs(q);
    const list: AuditLog[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as AuditLog);
    });
    return list
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
      .slice(0, 100);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

export function isSuspiciousAuditActivity(log: AuditLog): boolean {
  if (!log) return false;
  const suspiciousActions = [
    'CORRECTION_REQUESTED',
    'MANUAL_ADJUSTMENT',
    'MANUAL_OVERRIDE',
    'MANUAL_EDIT',
    'STOCK_OVERRIDE',
    'STOCK_EDITED',
    'RECORD_DELETED',
    'DISTRIBUTION_VOIDED',
    'DISTRIBUTION_EDITED',
    'DISCREPANCY_FLAGGED',
    'SUSPICIOUS_ACTIVITY',
    'ANOMALY_DETECTED',
    'UNUSUAL_CONSUMPTION',
    'NEGATIVE_STOCK_ATTEMPT'
  ];

  const actionUpper = (log.action || '').toUpperCase();
  if (suspiciousActions.some((act) => actionUpper.includes(act))) {
    return true;
  }

  const detailsLower = (log.details || '').toLowerCase();
  const suspiciousKeywords = [
    'correction',
    'manual',
    'override',
    'adjusted',
    'altering',
    'altered',
    'discrepancy',
    'voided',
    'tamper',
    'suspicious',
    'unauthorized',
    'unusual reduction',
    'spoilage',
    'overdraft',
    'missing consignment',
    'unaccounted'
  ];
  return suspiciousKeywords.some((kw) => detailsLower.includes(kw));
}

export function subscribeToAuditLogs(
  onLogs: (logs: AuditLog[]) => void,
  centreId?: string,
  onError?: (err: Error) => void
): () => void {
  const q = centreId
    ? query(collection(db, 'auditLogs'), where('centreId', '==', centreId))
    : query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const logs: AuditLog[] = [];
      snapshot.forEach((d) => {
        logs.push({ id: d.id, ...d.data() } as AuditLog);
      });
      onLogs(
        logs
          .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
          .slice(0, 100)
      );
    },
    (error) => {
      console.error('Real-time audit log subscription error:', error);
      onError?.(error);
    }
  );
}

// ------------------- ANOMALY & MONITORING DETECTION -------------------
export function detectAnomalies(
  centres: AnganwadiCentre[],
  distributions: DistributionRecord[],
  inventory: InventoryItem[]
): AnomalyAlert[] {
  const alerts: AnomalyAlert[] = [];
  const today = new Date();

  centres.forEach((centre) => {
    const centreDist = distributions.filter((d) => d.centreId === centre.id);
    if (centreDist.length === 0) {
      alerts.push({
        id: `missing_${centre.id}`,
        centreId: centre.id,
        centreName: centre.name,
        type: 'missing_update',
        severity: 'high',
        message: 'No distribution recorded for this centre yet. Immediate monitoring required.',
        date: today.toISOString().slice(0, 10)
      });
    } else {
      const latestDist = [...centreDist].sort((a, b) =>
        b.distributionDate.localeCompare(a.distributionDate)
      )[0];
      const latestDate = new Date(latestDist.distributionDate);
      const diffDays = Math.floor((today.getTime() - latestDate.getTime()) / (1000 * 3600 * 24));
      if (diffDays >= 2) {
        alerts.push({
          id: `missing_${centre.id}`,
          centreId: centre.id,
          centreName: centre.name,
          type: 'missing_update',
          severity: diffDays > 3 ? 'high' : 'medium',
          message: `Missing daily updates: Last distribution logged ${diffDays} days ago on ${latestDist.distributionDate}.`,
          date: latestDist.distributionDate
        });
      }
    }

    const centreInv = inventory.filter((i) => i.centreId === centre.id);
    centreInv.forEach((item) => {
      if (item.currentStock <= item.minimumThreshold) {
        alerts.push({
          id: `low_${centre.id}_${item.foodItem}`,
          centreId: centre.id,
          centreName: centre.name,
          type: 'critical_low_stock',
          severity: item.currentStock <= 2 ? 'high' : 'medium',
          message: `Low Stock Warning: "${item.foodItem}" at only ${item.currentStock} ${item.unit} (Threshold: ${item.minimumThreshold} ${item.unit}). Replenishment needed.`,
          date: today.toISOString().slice(0, 10)
        });
      }
    });
  });

  return alerts;
}
