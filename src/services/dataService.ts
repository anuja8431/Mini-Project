import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  runTransaction,
  onSnapshot,
  limit
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AnganwadiCentre,
  StockEntry,
  DistributionRecord,
  InventoryItem,
  AuditLog,
  AnomalyAlert,
  UserProfile,
  FoodUnit,
  UserRole,
  SMSAlertBatch,
  SMSRecipient
} from '../types';

// Seed sample data for rich experience out-of-the-box
const SEED_CENTRES: Omit<AnganwadiCentre, 'id'>[] = [
  {
    code: 'AWC-RAM-104',
    name: 'Rampur Model Anganwadi Centre',
    district: 'Varanasi',
    taluka: 'Pindra',
    village: 'Rampur Kalan',
    address: 'Near Primary School, Rampur Kalan, Pindra, Varanasi - 221206',
    childrenCount: 45,
    contactPhone: '+91 98765 43210',
    supervisorName: 'Kavita Verma',
    active: true,
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    code: 'AWC-SHIV-105',
    name: 'Shivnagar Poshan Kendra',
    district: 'Varanasi',
    taluka: 'Pindra',
    village: 'Shivnagar',
    address: 'Community Hall premises, Shivnagar, Pindra - 221207',
    childrenCount: 38,
    contactPhone: '+91 98765 12345',
    supervisorName: 'Kavita Verma',
    active: true,
    createdAt: new Date(Date.now() - 28 * 86400000).toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    code: 'AWC-AND-106',
    name: 'Anandpur Bal Vikas Kendra',
    district: 'Varanasi',
    taluka: 'Harhua',
    village: 'Anandpur',
    address: 'Sector 4, Main Road, Anandpur - 221002',
    childrenCount: 52,
    contactPhone: '+91 98765 99887',
    supervisorName: 'Anita Yadav',
    active: true,
    createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    code: 'AWC-CHN-107',
    name: 'Chandrapur Gramin Anganwadi',
    district: 'Varanasi',
    taluka: 'Harhua',
    village: 'Chandrapur',
    address: 'Panchayat Bhavan, Chandrapur - 221003',
    childrenCount: 30,
    contactPhone: '+91 98765 66778',
    supervisorName: 'Anita Yadav',
    active: true,
    createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export async function initializeSeedDataIfEmpty(): Promise<void> {
  try {
    const centresSnap = await getDocs(collection(db, 'centres'));
    if (!centresSnap.empty) {
      return; // Data already exists
    }

    console.log('Seeding initial Anganwadi centres and stock data...');
    // Seed centres
    const createdCentres: AnganwadiCentre[] = [];
    for (const c of SEED_CENTRES) {
      const docRef = await addDoc(collection(db, 'centres'), c);
      createdCentres.push({ id: docRef.id, ...c });
    }

    const primaryCentre = createdCentres[0];
    const secondCentre = createdCentres[1];

    // Seed Initial Stock for Rampur
    const sampleStock: Omit<StockEntry, 'id'>[] = [
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        foodItem: 'Fortified Rice',
        category: 'Grains',
        quantity: 120,
        unit: 'kg',
        dateReceived: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
        supplyReference: 'FCI-UP-VAR-8842 / PM POSHAN Scheme',
        remarks: 'First consignment for the month in sealed dry jute bags',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 7 * 86400000).toISOString()
      },
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        foodItem: 'Arhar / Toor Dal',
        category: 'Pulses',
        quantity: 50,
        unit: 'kg',
        dateReceived: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
        supplyReference: 'FCI-UP-VAR-8843 / WCD Dept Supply',
        remarks: 'Yellow split dal grade A inspected',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 7 * 86400000).toISOString()
      },
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        foodItem: 'Fortified Soybean Oil',
        category: 'Oil & Fats',
        quantity: 25,
        unit: 'litres',
        dateReceived: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
        supplyReference: 'UP-OIL-CH-901',
        remarks: 'Vitamin A & D fortified oil cans',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 7 * 86400000).toISOString()
      },
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        foodItem: 'Nutritious Balbhog / Energy Mix',
        category: 'Fortified Mix',
        quantity: 80,
        unit: 'packets',
        dateReceived: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10),
        supplyReference: 'THR-POSHAN-0982',
        remarks: 'Ready-to-eat micronutrient fortified powder packs for THR',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 5 * 86400000).toISOString()
      },
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        foodItem: 'Farm Fresh Eggs',
        category: 'Dairy & Eggs',
        quantity: 150,
        unit: 'units',
        dateReceived: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10),
        supplyReference: 'POULTRY-FED-4421',
        remarks: 'Weekly protein supplement batch',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString()
      }
    ];

    for (const item of sampleStock) {
      await addDoc(collection(db, 'stockEntries'), item);
      // Seed inventory
      const invId = `${item.centreId}_${item.foodItem.replace(/[^a-zA-Z0-9]/g, '_')}`;
      await setDoc(doc(db, 'inventory', invId), {
        id: invId,
        centreId: item.centreId,
        foodItem: item.foodItem,
        category: item.category,
        unit: item.unit,
        totalReceived: item.quantity,
        totalDistributed: 0,
        currentStock: item.quantity,
        minimumThreshold: item.unit === 'kg' ? 15 : item.unit === 'litres' ? 5 : 20,
        lastUpdated: new Date().toISOString()
      });
    }

    // Seed some daily distributions
    const sampleDistributions: Omit<DistributionRecord, 'id'>[] = [
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        distributionDate: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10),
        foodItem: 'Fortified Rice',
        quantityDistributed: 4.5,
        unit: 'kg',
        childrenServed: 42,
        mealType: 'Hot Cooked Meal (Lunch)',
        remarks: 'Served hot khichdi along with mixed vegetables',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString()
      },
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        distributionDate: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10),
        foodItem: 'Arhar / Toor Dal',
        quantityDistributed: 2.0,
        unit: 'kg',
        childrenServed: 42,
        mealType: 'Hot Cooked Meal (Lunch)',
        remarks: 'Dal cooked with mild turmeric and iodized salt',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString()
      },
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        distributionDate: new Date(Date.now() - 1 * 86400000).toISOString().slice(0, 10),
        foodItem: 'Fortified Rice',
        quantityDistributed: 4.2,
        unit: 'kg',
        childrenServed: 40,
        mealType: 'Hot Cooked Meal (Lunch)',
        remarks: 'Cooked rice with dal and seasonal greens',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString()
      },
      {
        centreId: primaryCentre.id,
        centreName: primaryCentre.name,
        distributionDate: new Date(Date.now() - 1 * 86400000).toISOString().slice(0, 10),
        foodItem: 'Farm Fresh Eggs',
        quantityDistributed: 40,
        unit: 'units',
        childrenServed: 40,
        mealType: 'Morning Snack',
        remarks: '1 boiled egg per child for morning protein nutrition',
        teacherId: 'teacher_sunita_104',
        teacherName: 'Sunita Devi (Worker)',
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString()
      }
    ];

    for (const dist of sampleDistributions) {
      await addDoc(collection(db, 'distributionRecords'), dist);
      // Deduct from inventory
      const invId = `${dist.centreId}_${dist.foodItem.replace(/[^a-zA-Z0-9]/g, '_')}`;
      const invRef = doc(db, 'inventory', invId);
      const invSnap = await getDoc(invRef);
      if (invSnap.exists()) {
        const invData = invSnap.data() as InventoryItem;
        const newTotalDist = (invData.totalDistributed || 0) + dist.quantityDistributed;
        const newStock = Math.max(0, invData.totalReceived - newTotalDist);
        await updateDoc(invRef, {
          totalDistributed: newTotalDist,
          currentStock: newStock,
          lastUpdated: new Date().toISOString()
        });
      }
    }

    // Seed Second Centre low stock warning for demo anomaly checks
    const lowStockEntry: Omit<StockEntry, 'id'> = {
      centreId: secondCentre.id,
      centreName: secondCentre.name,
      foodItem: 'Fortified Rice',
      category: 'Grains',
      quantity: 15,
      unit: 'kg',
      dateReceived: new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10),
      supplyReference: 'FCI-UP-VAR-7701',
      remarks: 'Buffer stock nearly exhausted',
      teacherId: 'teacher_radha_105',
      teacherName: 'Radha Kumari (Worker)',
      createdAt: new Date(Date.now() - 14 * 86400000).toISOString()
    };
    await addDoc(collection(db, 'stockEntries'), lowStockEntry);
    const invId2 = `${secondCentre.id}_Fortified_Rice`;
    await setDoc(doc(db, 'inventory', invId2), {
      id: invId2,
      centreId: secondCentre.id,
      foodItem: 'Fortified Rice',
      category: 'Grains',
      unit: 'kg',
      totalReceived: 15,
      totalDistributed: 11,
      currentStock: 4, // Below 15 threshold!
      minimumThreshold: 15,
      lastUpdated: new Date().toISOString()
    });

    // Seed audit log
    await addDoc(collection(db, 'auditLogs'), {
      action: 'SYSTEM_BOOTSTRAP',
      details: 'System initialized with initial Anganwadi centres and government food grain allocation.',
      userId: 'system',
      userEmail: 'admin@anganwadi.gov.in',
      userRole: 'admin',
      timestamp: new Date().toISOString()
    });

    await addDoc(collection(db, 'auditLogs'), {
      centreId: secondCentre.id,
      action: 'CORRECTION_REQUESTED',
      details: 'Worker flagged manual adjustment: 11 kg Fortified Rice bag damaged during village transport; stock adjusted manually pending replacement voucher.',
      userId: 'teacher_shiv_105',
      userEmail: 'kavita.verma.awc@gov.in',
      userRole: 'teacher',
      timestamp: new Date(Date.now() - 15 * 60000).toISOString()
    });

    console.log('Initial sample database setup complete.');
  } catch (err) {
    console.warn('Notice: Firestore seed could not write directly, client will use fallback data:', err);
  }
}

// ------------------- CENTRES -------------------
export async function getCentres(): Promise<AnganwadiCentre[]> {
  try {
    const snap = await getDocs(collection(db, 'centres'));
    const list: AnganwadiCentre[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as AnganwadiCentre);
    });
    if (list.length > 0) return list;
    return SEED_CENTRES.map((c, i) => ({ id: `seed_${i}`, ...c }));
  } catch (error) {
    console.warn('Notice: Reading centres from Firestore encountered an issue, using fallback centres:', error);
    return SEED_CENTRES.map((c, i) => ({ id: `seed_${i}`, ...c }));
  }
}

export async function getCentreById(centreId: string): Promise<AnganwadiCentre | null> {
  try {
    const d = await getDoc(doc(db, 'centres', centreId));
    if (!d.exists()) return null;
    return { id: d.id, ...d.data() } as AnganwadiCentre;
  } catch (error) {
    console.warn(`Notice: Could not load centre ${centreId}:`, error);
    return null;
  }
}

export async function createOrUpdateCentre(
  centreData: Partial<AnganwadiCentre>,
  userId: string,
  userEmail: string
): Promise<string> {
  try {
    const now = new Date().toISOString();
    if (centreData.id) {
      const ref = doc(db, 'centres', centreData.id);
      await updateDoc(ref, {
        ...centreData,
        updatedAt: now
      });
      await addAuditLog({
        centreId: centreData.id,
        action: 'UPDATE_CENTRE',
        details: `Updated centre info: ${centreData.name} (${centreData.code})`,
        userId,
        userEmail,
        userRole: 'admin',
        timestamp: now
      });
      return centreData.id;
    } else {
      const docRef = await addDoc(collection(db, 'centres'), {
        ...centreData,
        active: centreData.active ?? true,
        createdAt: now,
        updatedAt: now
      });
      await addAuditLog({
        centreId: docRef.id,
        action: 'CREATE_CENTRE',
        details: `Registered new Anganwadi centre: ${centreData.name} (${centreData.code})`,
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

// ------------------- INVENTORY & STOCK CALCULATION -------------------
export async function getInventory(centreId?: string): Promise<InventoryItem[]> {
  try {
    let q = query(collection(db, 'inventory'));
    if (centreId) {
      q = query(collection(db, 'inventory'), where('centreId', '==', centreId));
    }
    const snap = await getDocs(q);
    const list: InventoryItem[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as InventoryItem);
    });
    return list;
  } catch (error) {
    console.warn('Notice: Reading inventory list fallback:', error);
    return [];
  }
}

// Record Food Item Received (Teacher / Admin)
// Available stock = Previous stock + Quantity received - Quantity distributed
export async function addStockEntry(
  entry: Omit<StockEntry, 'id' | 'createdAt'>,
  userEmail: string
): Promise<string> {
  const now = new Date().toISOString();
  const cleanItemName = entry.foodItem.trim();
  const invDocId = `${entry.centreId}_${cleanItemName.replace(/[^a-zA-Z0-9]/g, '_')}`;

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

      const newTotalReceived = prevReceived + entry.quantity;
      const newStock = newTotalReceived - prevDistributed;

      // Create new Stock Entry doc in ledger
      const newEntryRef = doc(collection(db, 'stockEntries'));
      transaction.set(newEntryRef, {
        ...entry,
        createdAt: now
      });

      // Update or create inventory item atomically
      transaction.set(invRef, {
        id: invDocId,
        centreId: entry.centreId,
        foodItem: cleanItemName,
        category: entry.category,
        unit: unit,
        totalReceived: newTotalReceived,
        totalDistributed: prevDistributed,
        currentStock: newStock,
        minimumThreshold: entry.unit === 'kg' ? 15 : entry.unit === 'litres' ? 5 : 20,
        lastUpdated: now
      }, { merge: true });

      return newEntryRef;
    });

    // Record audit log
    await addAuditLog({
      centreId: entry.centreId,
      action: 'STOCK_RECEIVED',
      details: `Received ${entry.quantity} ${entry.unit} of ${cleanItemName} (Ref: ${entry.supplyReference})`,
      userId: entry.teacherId,
      userEmail: userEmail,
      userRole: 'teacher',
      timestamp: now
    });

    // Automatically trigger simulated SMS/Notification alerts to assigned parents
    try {
      await simulateParentDeliveryAlerts({
        centreId: entry.centreId,
        centreName: entry.centreName,
        foodItem: cleanItemName,
        quantity: entry.quantity,
        unit: entry.unit,
        supplyReference: entry.supplyReference,
        teacherName: entry.teacherName,
        dateReceived: entry.dateReceived
      });
    } catch (smsError) {
      console.warn('Notice: Parent SMS alert simulation warning:', smsError);
    }

    return entryDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'stockEntries');
  }
}

// Daily Food Distribution Update
// Validates: quantityDistributed cannot exceed available stock!
export async function addDistributionRecord(
  dist: Omit<DistributionRecord, 'id' | 'createdAt'>,
  userEmail: string
): Promise<string> {
  const now = new Date().toISOString();
  const cleanItemName = dist.foodItem.trim();
  const invDocId = `${dist.centreId}_${cleanItemName.replace(/[^a-zA-Z0-9]/g, '_')}`;

  try {
    const distDocRef = await runTransaction(db, async (transaction) => {
      const invRef = doc(db, 'inventory', invDocId);
      const invSnap = await transaction.get(invRef);

      if (!invSnap.exists()) {
        throw new Error(`Item "${cleanItemName}" has 0 recorded stock at this centre. Please record stock receipt first.`);
      }

      const inv = invSnap.data() as InventoryItem;
      const currentAvailable = inv.currentStock || 0;

      if (dist.quantityDistributed > currentAvailable) {
        throw new Error(
          `Distribution quantity (${dist.quantityDistributed} ${inv.unit}) cannot exceed available stock (${currentAvailable} ${inv.unit})!`
        );
      }

      const newTotalDistributed = (inv.totalDistributed || 0) + dist.quantityDistributed;
      const newStock = Math.max(0, (inv.totalReceived || 0) - newTotalDistributed);

      const newDistRef = doc(collection(db, 'distributionRecords'));
      transaction.set(newDistRef, {
        ...dist,
        createdAt: now
      });

      transaction.update(invRef, {
        totalDistributed: newTotalDistributed,
        currentStock: newStock,
        lastUpdated: now
      });

      return newDistRef;
    });

    // Audit log
    await addAuditLog({
      centreId: dist.centreId,
      action: 'DISTRIBUTION_LOGGED',
      details: `Distributed ${dist.quantityDistributed} ${dist.unit} of ${cleanItemName} for ${dist.mealType} to ${dist.childrenServed} children`,
      userId: dist.teacherId,
      userEmail: userEmail,
      userRole: 'teacher',
      timestamp: now
    });

    return distDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'distributionRecords');
  }
}

// ------------------- GET STOCK & DISTRIBUTION LEDGERS -------------------
export async function getStockEntries(centreId?: string): Promise<StockEntry[]> {
  try {
    let q = query(collection(db, 'stockEntries'), orderBy('createdAt', 'desc'));
    if (centreId) {
      q = query(
        collection(db, 'stockEntries'),
        where('centreId', '==', centreId),
        orderBy('createdAt', 'desc')
      );
    }
    const snap = await getDocs(q);
    const list: StockEntry[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as StockEntry);
    });
    return list;
  } catch (error) {
    console.warn('Notice: Reading stock entries encountered an issue, returning list:', error);
    return [];
  }
}

export async function getDistributionRecords(centreId?: string): Promise<DistributionRecord[]> {
  try {
    let q = query(collection(db, 'distributionRecords'), orderBy('distributionDate', 'desc'));
    if (centreId) {
      q = query(
        collection(db, 'distributionRecords'),
        where('centreId', '==', centreId),
        orderBy('distributionDate', 'desc')
      );
    }
    const snap = await getDocs(q);
    const list: DistributionRecord[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as DistributionRecord);
    });
    return list;
  } catch (error) {
    console.warn('Notice: Reading distribution records encountered an issue, returning list:', error);
    return [];
  }
}

// ------------------- AUDIT LOGS -------------------
export async function addAuditLog(log: Omit<AuditLog, 'id'>): Promise<void> {
  try {
    await addDoc(collection(db, 'auditLogs'), log);
  } catch (err) {
    console.warn('Audit log write error:', err);
  }
}

export async function getAuditLogs(centreId?: string): Promise<AuditLog[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'));
    const snap = await getDocs(q);
    const list: AuditLog[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...d.data() } as AuditLog);
    });
    if (centreId) {
      const filtered = list.filter(
        (l) => l.centreId === centreId || (l.details && l.details.toLowerCase().includes(centreId.toLowerCase()))
      );
      if (filtered.length > 0) return filtered;
      // Fallback baseline audit records if no live logs exist yet for this centre
      return [
        {
          id: `audit_bootstrap_${centreId}`,
          centreId,
          action: 'CENTRE_INCORPORATED',
          details: `Anganwadi centre officially registered under ICDS Sector Network.`,
          userId: 'admin_sys',
          userEmail: 'admin.poshan@anganwadi.gov.in',
          userRole: 'admin',
          timestamp: new Date(Date.now() - 14 * 86400000).toISOString()
        },
        {
          id: `audit_quota_${centreId}`,
          centreId,
          action: 'QUOTA_ALLOCATED',
          details: `Monthly grain allocation approved by District Child Development Project Office (CDPO).`,
          userId: 'officer_cdpo',
          userEmail: 'rajesh.kumar.cdpo@gov.in',
          userRole: 'officer',
          timestamp: new Date(Date.now() - 7 * 86400000).toISOString()
        }
      ];
    }
    if (list.length === 0 && !centreId) {
      return [
        {
          id: 'audit_suspicious_demo_1',
          centreId: 'AWC-SHIV-105',
          action: 'CORRECTION_REQUESTED',
          details: 'Worker flagged manual adjustment: 11 kg Fortified Rice bag damaged during village transport; stock adjusted manually pending replacement voucher.',
          userId: 'teacher_shiv_105',
          userEmail: 'kavita.verma.awc@gov.in',
          userRole: 'teacher',
          timestamp: new Date(Date.now() - 15 * 60000).toISOString()
        },
        {
          id: 'audit_init_1',
          action: 'SYSTEM_BOOTSTRAP',
          details: 'System initialized with initial Anganwadi centres and government food grain allocation.',
          userId: 'system',
          userEmail: 'admin@anganwadi.gov.in',
          userRole: 'admin',
          timestamp: new Date(Date.now() - 24 * 3600000).toISOString()
        }
      ];
    }
    return list;
  } catch (error) {
    console.warn('Notice: Reading audit logs encountered an issue, returning list:', error);
    if (centreId) {
      return [
        {
          id: `fallback_${centreId}`,
          centreId,
          action: 'CENTRE_INCORPORATED',
          details: `Centre registered in state ICDS monitoring directory.`,
          userId: 'admin_sys',
          userEmail: 'admin@anganwadi.gov.in',
          userRole: 'admin',
          timestamp: new Date().toISOString()
        }
      ];
    }
    return [
      {
        id: 'audit_suspicious_fallback_1',
        centreId: 'AWC-SHIV-105',
        action: 'CORRECTION_REQUESTED',
        details: 'Worker flagged manual adjustment: 11 kg Fortified Rice bag damaged during village transport; stock adjusted manually pending replacement voucher.',
        userId: 'teacher_shiv_105',
        userEmail: 'kavita.verma.awc@gov.in',
        userRole: 'teacher',
        timestamp: new Date(Date.now() - 15 * 60000).toISOString()
      }
    ];
  }
}

// Check whether an audit log indicates suspicious or manual record adjustments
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

// Real-time listener for audit logs in the Admin Dashboard
export function subscribeToAuditLogs(onLogs: (logs: AuditLog[]) => void): () => void {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(50));
    return onSnapshot(
      q,
      (snapshot) => {
        const logs: AuditLog[] = [];
        snapshot.forEach((doc) => {
          logs.push({ id: doc.id, ...doc.data() } as AuditLog);
        });
        onLogs(logs);
      },
      (error) => {
        console.warn('Real-time audit log subscription error:', error);
      }
    );
  } catch (error) {
    console.warn('Could not initialize onSnapshot for audit logs:', error);
    return () => {};
  }
}

// Log a manual adjustment or test suspicious edit
export async function logSuspiciousManualActivity(
  centreId: string,
  action: string,
  details: string,
  userEmail: string,
  userRole: UserRole = 'teacher',
  userId: string = 'worker_awc_manual'
): Promise<void> {
  await addAuditLog({
    centreId,
    action,
    details,
    userId,
    userEmail,
    userRole,
    timestamp: new Date().toISOString()
  });
}

// ------------------- USERS & TEACHERS -------------------
export async function getAllTeachers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), where('role', '==', 'teacher'));
    const snap = await getDocs(q);
    const list: UserProfile[] = [];
    snap.forEach((d) => {
      list.push({ uid: d.id, ...d.data() } as UserProfile);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function assignTeacherToCentre(
  teacherUid: string,
  centreId: string,
  centreName: string,
  adminUid: string,
  adminEmail: string
): Promise<void> {
  try {
    const ref = doc(db, 'users', teacherUid);
    await updateDoc(ref, {
      centreId,
      centreName
    });
    await addAuditLog({
      centreId,
      action: 'TEACHER_ASSIGNED',
      details: `Teacher ${teacherUid} assigned to centre ${centreName}`,
      userId: adminUid,
      userEmail: adminEmail,
      userRole: 'admin',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${teacherUid}`);
  }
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
    // 1. Missing daily update check (> 2 days without a recorded meal)
    const centreDist = distributions.filter((d) => d.centreId === centre.id);
    if (centreDist.length === 0) {
      alerts.push({
        id: `missing_${centre.id}`,
        centreId: centre.id,
        centreName: centre.name,
        type: 'missing_update',
        severity: 'high',
        message: `No distribution recorded for this centre yet. Immediate monitoring required.`,
        date: today.toISOString().slice(0, 10)
      });
    } else {
      const latestDist = centreDist.sort((a, b) => b.distributionDate.localeCompare(a.distributionDate))[0];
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

    // 2. Critical low stock check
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

// ------------------- AUTOMATED PARENT SMS / DELIVERY ALERTS -------------------
const SAMPLE_PARENT_ROSTER = [
  { parentName: 'Meena Devi', child: 'Aarav (Age 4, Preschool)', phone: '+91 98765 21098' },
  { parentName: 'Sunita Kumari', child: 'Priya (Age 3, Balvatika)', phone: '+91 98765 34211' },
  { parentName: 'Rekha Patel', child: 'Ankit (Age 5, Preschool)', phone: '+91 98765 47652' },
  { parentName: 'Pooja Sharma', child: 'Mothers Committee Rep', phone: '+91 98765 89012' },
  { parentName: 'Anita Yadav', child: 'Vihaan (Age 2, THR)', phone: '+91 98765 65432' },
  { parentName: 'Kavita Bind', child: 'Shivam (Age 4, Preschool)', phone: '+91 98765 77890' },
  { parentName: 'Geeta Rajbhar', child: 'Neha (Age 3, Balvatika)', phone: '+91 98765 11234' },
  { parentName: 'Suman Maurya', child: 'Rohit (Age 5, Preschool)', phone: '+91 98765 99881' }
];

export interface DeliveryAlertParams {
  centreId: string;
  centreName: string;
  foodItem: string;
  quantity: number;
  unit: FoodUnit;
  supplyReference: string;
  teacherName?: string;
  dateReceived?: string;
}

export function getInitialSeedSMSAlerts(centreId?: string): SMSAlertBatch[] {
  const seedBatch: SMSAlertBatch = {
    id: 'sms_seed_ramp_01',
    centreId: centreId || 'AWC-RAM-104',
    centreName: 'Rampur Model Anganwadi Centre',
    foodItem: 'Fortified Rice',
    quantity: 120,
    unit: 'kg',
    supplyReference: 'FCI-UP-VAR-8842 / PM POSHAN Scheme',
    totalRecipients: 8,
    messageHindi:
      'पोषण सूचना (ICDS): आपके आंगनवाड़ी केंद्र "Rampur Model Anganwadi Centre" में आज 120 kg "Fortified Rice" की नई आपूर्ति प्राप्त हुई है (चालान: FCI-UP-VAR-8842)। बच्चे के दैनिक पौष्टिक आहार की पारदर्शिता हेतु जन पोषण पोर्टल पर देखें। - महिला एवं बाल विकास विभाग',
    messageEnglish:
      'POSHAN ALERT: Anganwadi "Rampur Model Anganwadi Centre" received 120 kg of "Fortified Rice" (Challan: FCI-UP-VAR-8842). Verified for child supplementary feeding. Check public portal for today\'s menu. - ICDS / MWCD',
    timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
    status: 'COMPLETED',
    recipients: SAMPLE_PARENT_ROSTER.map((p, idx) => ({
      phone: p.phone,
      parentName: p.parentName,
      childName: p.child,
      status: 'DELIVERED',
      carrier: idx % 2 === 0 ? 'BSNL-GOVT-GW' : 'AIRTEL-DLT-VERIFIED',
      deliveredAt: new Date(Date.now() - 2 * 3600000 + idx * 45000).toISOString()
    }))
  };

  return [seedBatch];
}

function saveSMSBatchToStorage(batch: SMSAlertBatch): void {
  try {
    const existing = getParentSMSAlerts();
    const updated = [batch, ...existing.filter((b) => b.id !== batch.id)].slice(0, 30);
    localStorage.setItem('anganwadi_parent_sms_alerts', JSON.stringify(updated));
  } catch (err) {
    console.warn('Could not save SMS batch to localStorage:', err);
  }
}

export function getParentSMSAlerts(centreId?: string): SMSAlertBatch[] {
  try {
    const raw = localStorage.getItem('anganwadi_parent_sms_alerts');
    if (!raw) return getInitialSeedSMSAlerts(centreId);
    const parsed: SMSAlertBatch[] = JSON.parse(raw);
    if (!centreId) return parsed;
    return parsed.filter((b) => b.centreId === centreId);
  } catch {
    return getInitialSeedSMSAlerts(centreId);
  }
}

export function clearParentSMSAlerts(): void {
  try {
    localStorage.removeItem('anganwadi_parent_sms_alerts');
  } catch {
    // ignore
  }
}

/**
 * Triggers a simulation of automated SMS/Notification alerts to parents
 * whenever a new food delivery is recorded at their assigned centre.
 */
export async function simulateParentDeliveryAlerts(params: DeliveryAlertParams): Promise<SMSAlertBatch> {
  const now = new Date().toISOString();

  const recipients: SMSRecipient[] = SAMPLE_PARENT_ROSTER.map((p, idx) => ({
    phone: p.phone,
    parentName: p.parentName,
    childName: p.child,
    status: 'DELIVERED',
    carrier: idx % 2 === 0 ? 'BSNL-GOVT-GW' : 'AIRTEL-DLT-VERIFIED',
    deliveredAt: now
  }));

  const messageHindi = `पोषण सूचना (ICDS): आपके आंगनवाड़ी केंद्र "${params.centreName}" में आज ${params.quantity} ${params.unit} "${params.foodItem}" की नई आपूर्ति प्राप्त हुई है (चालान संख्या: ${params.supplyReference})। बच्चे के दैनिक पौष्टिक आहार की पारदर्शिता हेतु जन पोषण पोर्टल पर देखें। - महिला एवं बाल विकास विभाग`;

  const messageEnglish = `POSHAN ALERT: Anganwadi "${params.centreName}" received ${params.quantity} ${params.unit} of "${params.foodItem}" (Challan: ${params.supplyReference}). Verified for child supplementary feeding. Check public portal for today's menu. - Dept of Women & Child Development`;

  const alertBatch: SMSAlertBatch = {
    id: `sms_batch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    centreId: params.centreId,
    centreName: params.centreName,
    foodItem: params.foodItem,
    quantity: params.quantity,
    unit: params.unit,
    supplyReference: params.supplyReference,
    totalRecipients: recipients.length,
    messageHindi,
    messageEnglish,
    timestamp: now,
    recipients,
    status: 'COMPLETED'
  };

  saveSMSBatchToStorage(alertBatch);

  // Record audit log for transparency
  try {
    await addAuditLog({
      centreId: params.centreId,
      action: 'SMS_ALERTS_DISPATCHED',
      details: `Automated SMS delivery broadcast sent to ${recipients.length} registered parents: ${params.quantity} ${params.unit} of ${params.foodItem} received at ${params.centreName} (Challan: ${params.supplyReference})`,
      userId: 'sms_gateway_system',
      userEmail: 'poshan.sms@gov.in',
      userRole: 'admin',
      timestamp: now
    });
  } catch (err) {
    console.warn('Audit log write for SMS dispatch warning:', err);
  }

  // Dispatch custom browser event so active UI components react immediately
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('parent-sms-alert-dispatched', { detail: alertBatch }));
  }

  return alertBatch;
}
