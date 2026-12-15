export const DEMO_BATCH_ID = 'belagavi-demo-v1';

export const DEMO_CENTRE_IDS = [
  'awc_bgm_001',
  'awc_bgm_002',
  'awc_bgm_003',
  'awc_bgm_004',
  'awc_bgm_005'
];

function computeAgeMonthsAt(dobStr, refDate) {
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return 36;
  const months =
    (refDate.getFullYear() - dob.getFullYear()) * 12 + (refDate.getMonth() - dob.getMonth());
  return Math.max(1, months);
}

function computeAgeYearsAt(dobStr, refDate) {
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return 3;
  let years = refDate.getFullYear() - dob.getFullYear();
  const m = refDate.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && refDate.getDate() < dob.getDate())) {
    years -= 1;
  }
  return Math.max(0, years);
}

function computeWhoBaselines(ageMonths, gender) {
  const clamped = Math.max(6, Math.min(72, ageMonths));
  const years = clamped / 12;
  const genderOffsetW = gender === 'Girl' ? -0.4 : 0;
  const genderOffsetH = gender === 'Girl' ? -0.8 : 0;
  return {
    whoMedianWeightKg: Number((7.5 + years * 2.1 + genderOffsetW).toFixed(1)),
    whoSdUnitKg: Number((0.75 + years * 0.13).toFixed(2)),
    whoMedianHeightCm: Number((67 + years * 8.6 + genderOffsetH).toFixed(1))
  };
}

function daysAgoStr(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

/**
 * Builds the complete, deterministic, interconnected Belagavi demonstration dataset.
 * All people, emails, phone numbers, and transactions are clearly marked as fictional demonstration data.
 */
export function buildBelagaviDemoDataset(referenceDate = new Date()) {
  const now = referenceDate.toISOString();
  const day0 = daysAgoStr(referenceDate, 0);
  const day1 = daysAgoStr(referenceDate, 1);
  const day2 = daysAgoStr(referenceDate, 2);
  const stockDay = daysAgoStr(referenceDate, 5);

  const officerUid = 'demo_officer_bgm_001';

  const admins = [
    {
      uid: 'demo_admin_bgm_001',
      email: 'admin.belagavi1.demo@example.com',
      displayName: 'Prashant Kamat',
      role: 'admin',
      state: 'Karnataka',
      permissions: ['system_admin'],
      phone: '+91 90000 04001',
      linkedStudentIds: [],
      active: true,
      isDemo: true,
      demoBatchId: DEMO_BATCH_ID,
      createdAt: now,
      updatedAt: now
    },
    {
      uid: 'demo_admin_bgm_002',
      email: 'admin.belagavi2.demo@example.com',
      displayName: 'Nandini Hegde',
      role: 'admin',
      state: 'Karnataka',
      permissions: ['system_admin'],
      phone: '+91 90000 04002',
      linkedStudentIds: [],
      active: true,
      isDemo: true,
      demoBatchId: DEMO_BATCH_ID,
      createdAt: now,
      updatedAt: now
    }
  ];

  const officer = {
    uid: officerUid,
    email: 'officer.belagavi.demo@example.com',
    displayName: 'Shashidhar Hiremath',
    role: 'officer',
    district: 'Belagavi',
    state: 'Karnataka',
    monitoringScope: 'Belagavi region',
    permissions: ['read_only_monitoring'],
    phone: '+91 90000 03001',
    linkedStudentIds: [],
    active: true,
    isDemo: true,
    demoBatchId: DEMO_BATCH_ID,
    createdAt: now,
    updatedAt: now
  };

  const centreSpecs = [
    {
      id: 'awc_bgm_001',
      code: 'AWC-BGM-001',
      name: 'Shahapur Anganwadi Centre',
      locality: 'Shahapur',
      pinCode: '590003',
      lat: 15.8400681,
      lng: 74.5177745,
      coordinateSource: 'OpenStreetMap Nominatim locality centroid (Shahapur, Belagavi)',
      contactPhone: '+91 831 000 0101',
      contactEmail: 'centre.shahapur.demo@example.com',
      teacher: {
        uid: 'demo_teacher_bgm_001',
        email: 'teacher.shahapur.demo@example.com',
        displayName: 'Savita Patil',
        phone: '+91 90000 01001'
      },
      children: [
        {
          id: 'demo_student_bgm_001',
          name: 'Aarav Deshmukh',
          dateOfBirth: '2024-06-14',
          gender: 'Boy',
          weightKg: 12.6,
          heightCm: 89.2,
          bloodGroup: 'O+',
          dietaryPreference: 'All (With Egg)',
          enrollmentDate: '2026-06-01',
          parent: {
            uid: 'demo_parent_bgm_001',
            name: 'Sunita Deshmukh',
            email: 'parent.01.demo@example.com',
            phone: '+91 90000 02001'
          },
          attendance: ['present', 'present', 'present']
        },
        {
          id: 'demo_student_bgm_002',
          name: 'Ananya Patil',
          dateOfBirth: '2023-03-22',
          gender: 'Girl',
          weightKg: 14.3,
          heightCm: 96.4,
          bloodGroup: 'A+',
          dietaryPreference: 'Vegetarian',
          enrollmentDate: '2026-06-01',
          parent: {
            uid: 'demo_parent_bgm_002',
            name: 'Mahesh Patil',
            email: 'parent.02.demo@example.com',
            phone: '+91 90000 02002'
          },
          attendance: ['present', 'present', 'present']
        },
        {
          id: 'demo_student_bgm_003',
          name: 'Pranav Kore',
          dateOfBirth: '2021-11-08',
          gender: 'Boy',
          weightKg: 17.8,
          heightCm: 108.5,
          bloodGroup: 'B+',
          dietaryPreference: 'All (With Egg)',
          enrollmentDate: '2026-06-05',
          parent: {
            uid: 'demo_parent_bgm_003',
            name: 'Lakshmi Kore',
            email: 'parent.03.demo@example.com',
            phone: '+91 90000 02003'
          },
          attendance: ['present', 'absent', 'present']
        }
      ],
      riceReceivedKg: 25,
      dalReceivedKg: 18,
      oilReceivedLitres: 8
    },
    {
      id: 'awc_bgm_002',
      code: 'AWC-BGM-002',
      name: 'Angol Anganwadi Centre',
      locality: 'Angol',
      pinCode: '590006',
      lat: 15.8229951,
      lng: 74.5030977,
      coordinateSource: 'OpenStreetMap Nominatim locality centroid (Angol, Belagavi)',
      contactPhone: '+91 831 000 0102',
      contactEmail: 'centre.angol.demo@example.com',
      teacher: {
        uid: 'demo_teacher_bgm_002',
        email: 'teacher.angol.demo@example.com',
        displayName: 'Rekha Kulkarni',
        phone: '+91 90000 01002'
      },
      children: [
        {
          id: 'demo_student_bgm_004',
          name: 'Diya Chougule',
          dateOfBirth: '2024-04-19',
          gender: 'Girl',
          weightKg: 12.1,
          heightCm: 88.6,
          bloodGroup: 'B+',
          dietaryPreference: 'Vegetarian',
          enrollmentDate: '2026-06-02',
          parent: {
            uid: 'demo_parent_bgm_004',
            name: 'Ramesh Chougule',
            email: 'parent.04.demo@example.com',
            phone: '+91 90000 02004'
          },
          attendance: ['present', 'present', 'present']
        },
        {
          id: 'demo_student_bgm_005',
          name: 'Vihaan Naik',
          dateOfBirth: '2022-09-11',
          gender: 'Boy',
          weightKg: 15.4,
          heightCm: 101.2,
          bloodGroup: 'O+',
          dietaryPreference: 'All (With Egg)',
          enrollmentDate: '2026-06-02',
          parent: {
            uid: 'demo_parent_bgm_005',
            name: 'Pooja Naik',
            email: 'parent.05.demo@example.com',
            phone: '+91 90000 02005'
          },
          attendance: ['present', 'absent', 'present']
        },
        {
          id: 'demo_student_bgm_006',
          name: 'Saanvi Angolkar',
          dateOfBirth: '2021-09-25',
          gender: 'Girl',
          weightKg: 17.1,
          heightCm: 107.4,
          bloodGroup: 'AB+',
          dietaryPreference: 'Vegetarian',
          enrollmentDate: '2026-06-04',
          parent: {
            uid: 'demo_parent_bgm_006',
            name: 'Prakash Angolkar',
            email: 'parent.06.demo@example.com',
            phone: '+91 90000 02006'
          },
          attendance: ['present', 'present', 'present']
        }
      ],
      riceReceivedKg: 25,
      dalReceivedKg: 16,
      oilReceivedLitres: 7
    },
    {
      id: 'awc_bgm_003',
      code: 'AWC-BGM-003',
      name: 'Majgaon Anganwadi Centre',
      locality: 'Majgaon',
      pinCode: '590008',
      lat: 15.8087,
      lng: 74.4951,
      coordinateSource: 'Belagavi locality reference centroid (Majgaon, Belagavi)',
      contactPhone: '+91 831 000 0103',
      contactEmail: 'centre.majgaon.demo@example.com',
      teacher: {
        uid: 'demo_teacher_bgm_003',
        email: 'teacher.majgaon.demo@example.com',
        displayName: 'Deepa Deshpande',
        phone: '+91 90000 01003'
      },
      children: [
        {
          id: 'demo_student_bgm_007',
          name: 'Aditya Pawar',
          dateOfBirth: '2024-08-03',
          gender: 'Boy',
          weightKg: 11.9,
          heightCm: 87.5,
          bloodGroup: 'A+',
          dietaryPreference: 'All (With Egg)',
          enrollmentDate: '2026-06-03',
          parent: {
            uid: 'demo_parent_bgm_007',
            name: 'Kavita Pawar',
            email: 'parent.07.demo@example.com',
            phone: '+91 90000 02007'
          },
          attendance: ['present', 'present', 'present']
        },
        {
          id: 'demo_student_bgm_008',
          name: 'Meera Shinde',
          dateOfBirth: '2022-04-28',
          gender: 'Girl',
          weightKg: 15.8,
          heightCm: 102.0,
          bloodGroup: 'O+',
          dietaryPreference: 'Vegetarian',
          enrollmentDate: '2026-06-03',
          parent: {
            uid: 'demo_parent_bgm_008',
            name: 'Santosh Shinde',
            email: 'parent.08.demo@example.com',
            phone: '+91 90000 02008'
          },
          attendance: ['present', 'present', 'excused']
        },
        {
          id: 'demo_student_bgm_009',
          name: 'Rohan Jadhav',
          dateOfBirth: '2021-12-17',
          gender: 'Boy',
          weightKg: 17.4,
          heightCm: 107.9,
          bloodGroup: 'B+',
          dietaryPreference: 'All (With Egg)',
          enrollmentDate: '2026-06-06',
          parent: {
            uid: 'demo_parent_bgm_009',
            name: 'Geeta Jadhav',
            email: 'parent.09.demo@example.com',
            phone: '+91 90000 02009'
          },
          attendance: ['present', 'present', 'present']
        }
      ],
      riceReceivedKg: 24,
      dalReceivedKg: 17,
      oilReceivedLitres: 7
    },
    {
      id: 'awc_bgm_004',
      code: 'AWC-BGM-004',
      name: 'Machhe Anganwadi Centre',
      locality: 'Machhe',
      pinCode: '590014',
      lat: 15.7915932,
      lng: 74.4840647,
      coordinateSource: 'OpenStreetMap Nominatim locality centroid (Machhe, Belagavi)',
      contactPhone: '+91 831 000 0104',
      contactEmail: 'centre.machhe.demo@example.com',
      teacher: {
        uid: 'demo_teacher_bgm_004',
        email: 'teacher.machhe.demo@example.com',
        displayName: 'Anitha Joshi',
        phone: '+91 90000 01004'
      },
      children: [
        {
          id: 'demo_student_bgm_010',
          name: 'Kavya Biradar',
          dateOfBirth: '2024-05-30',
          gender: 'Girl',
          weightKg: 12.0,
          heightCm: 88.2,
          bloodGroup: 'O+',
          dietaryPreference: 'Vegetarian',
          enrollmentDate: '2026-06-04',
          parent: {
            uid: 'demo_parent_bgm_010',
            name: 'Vijay Biradar',
            email: 'parent.10.demo@example.com',
            phone: '+91 90000 02010'
          },
          attendance: ['present', 'present', 'present']
        },
        {
          id: 'demo_student_bgm_011',
          name: 'Siddharth Kamble',
          dateOfBirth: '2022-10-09',
          gender: 'Boy',
          weightKg: 15.1,
          heightCm: 99.8,
          bloodGroup: 'A+',
          dietaryPreference: 'All (With Egg)',
          enrollmentDate: '2026-06-04',
          parent: {
            uid: 'demo_parent_bgm_011',
            name: 'Asha Kamble',
            email: 'parent.11.demo@example.com',
            phone: '+91 90000 02011'
          },
          attendance: ['present', 'present', 'absent']
        },
        {
          id: 'demo_student_bgm_012',
          name: 'Niharika Sawant',
          dateOfBirth: '2021-08-14',
          gender: 'Girl',
          weightKg: 17.5,
          heightCm: 108.1,
          bloodGroup: 'B+',
          dietaryPreference: 'Vegetarian',
          enrollmentDate: '2026-06-07',
          parent: {
            uid: 'demo_parent_bgm_012',
            name: 'Ganesh Sawant',
            email: 'parent.12.demo@example.com',
            phone: '+91 90000 02012'
          },
          attendance: ['present', 'present', 'present']
        }
      ],
      riceReceivedKg: 22,
      dalReceivedKg: 12, // Intentionally below 15 kg threshold to demonstrate low-stock alert
      oilReceivedLitres: 6
    },
    {
      id: 'awc_bgm_005',
      code: 'AWC-BGM-005',
      name: 'Hindalge Anganwadi Centre',
      locality: 'Hindalge',
      pinCode: undefined, // Boundary PIN varies across 591108 / 590001 / 591128; omitted per rule
      lat: 15.8737744,
      lng: 74.4751943,
      coordinateSource: 'OpenStreetMap Nominatim locality centroid (Hindalaga / Hindalge, Belagavi)',
      contactPhone: '+91 831 000 0105',
      contactEmail: 'centre.hindalge.demo@example.com',
      teacher: {
        uid: 'demo_teacher_bgm_005',
        email: 'teacher.hindalge.demo@example.com',
        displayName: 'Manjula Nadkarni',
        phone: '+91 90000 01005'
      },
      children: [
        {
          id: 'demo_student_bgm_013',
          name: 'Arjun Desai',
          dateOfBirth: '2024-02-21',
          gender: 'Boy',
          weightKg: 13.1,
          heightCm: 91.4,
          bloodGroup: 'AB+',
          dietaryPreference: 'All (With Egg)',
          enrollmentDate: '2026-06-05',
          parent: {
            uid: 'demo_parent_bgm_013',
            name: 'Shobha Desai',
            email: 'parent.13.demo@example.com',
            phone: '+91 90000 02013'
          },
          attendance: ['present', 'present', 'present']
        },
        {
          id: 'demo_student_bgm_014',
          name: 'Tanvi Gokhale',
          dateOfBirth: '2022-06-06',
          gender: 'Girl',
          weightKg: 15.6,
          heightCm: 101.6,
          bloodGroup: 'A+',
          dietaryPreference: 'Vegetarian',
          enrollmentDate: '2026-06-05',
          parent: {
            uid: 'demo_parent_bgm_014',
            name: 'Nitin Gokhale',
            email: 'parent.14.demo@example.com',
            phone: '+91 90000 02014'
          },
          attendance: ['present', 'present', 'present']
        },
        {
          id: 'demo_student_bgm_015',
          name: 'Karthik Hiremath',
          dateOfBirth: '2021-10-12',
          gender: 'Boy',
          weightKg: 17.9,
          heightCm: 108.9,
          bloodGroup: 'O+',
          dietaryPreference: 'Vegetarian',
          enrollmentDate: '2026-06-08',
          parent: {
            uid: 'demo_parent_bgm_015',
            name: 'Suma Hiremath',
            email: 'parent.15.demo@example.com',
            phone: '+91 90000 02015'
          },
          attendance: ['absent', 'present', 'present']
        }
      ],
      riceReceivedKg: 26,
      dalReceivedKg: 18,
      oilReceivedLitres: 8
    }
  ];

  const centres = [];
  const teachers = [];
  const parents = [];
  const students = [];
  const attendance = [];
  const stockEntries = [];
  const distributionRecords = [];
  const foodPreparations = [];
  const inventory = [];
  const notifications = [];
  const auditLogs = [];

  const dates = [day0, day1, day2];

  for (const spec of centreSpecs) {
    const centreAddress = spec.pinCode
      ? `${spec.locality} Locality Area, Belagavi Taluk, Belagavi - ${spec.pinCode}, Karnataka, India`
      : `${spec.locality} Locality Area, Belagavi Taluk, Belagavi, Karnataka, India`;

    centres.push({
      id: spec.id,
      code: spec.code,
      name: spec.name,
      locality: spec.locality,
      district: 'Belagavi',
      taluka: 'Belagavi',
      village: spec.locality,
      state: 'Karnataka',
      country: 'India',
      ...(spec.pinCode ? { pinCode: spec.pinCode } : {}),
      address: centreAddress,
      latitude: spec.lat,
      longitude: spec.lng,
      mapLocation: {
        lat: spec.lat,
        lng: spec.lng,
        label: `${spec.locality}, Belagavi`,
        accuracy: 'locality_approximate',
        source: spec.coordinateSource
      },
      coordinateAccuracy: 'locality_approximate',
      coordinateSource: spec.coordinateSource,
      childrenCount: spec.children.length,
      contactPhone: spec.contactPhone,
      contactEmail: spec.contactEmail,
      supervisorName: spec.teacher.displayName,
      assignedTeacherId: spec.teacher.uid,
      assignedTeacherName: spec.teacher.displayName,
      assignedTeachers: [spec.teacher.uid],
      monitoringScope: 'Belagavi region',
      assignedOfficerId: officerUid,
      active: true,
      isDemo: true,
      demoBatchId: DEMO_BATCH_ID,
      createdAt: now,
      updatedAt: now
    });

    teachers.push({
      uid: spec.teacher.uid,
      email: spec.teacher.email,
      displayName: spec.teacher.displayName,
      role: 'teacher',
      centreId: spec.id,
      centreName: spec.name,
      district: 'Belagavi',
      state: 'Karnataka',
      phone: spec.teacher.phone,
      linkedStudentIds: [],
      active: true,
      isDemo: true,
      demoBatchId: DEMO_BATCH_ID,
      createdAt: now,
      updatedAt: now
    });

    for (const child of spec.children) {
      const ageMonths = computeAgeMonthsAt(child.dateOfBirth, referenceDate);
      const ageYears = computeAgeYearsAt(child.dateOfBirth, referenceDate);
      const baselines = computeWhoBaselines(ageMonths, child.gender);
      const poshanId = `KA-${spec.code.replace('AWC-', '')}-${child.id.slice(-3)}`;

      parents.push({
        uid: child.parent.uid,
        email: child.parent.email,
        displayName: child.parent.name,
        role: 'parent',
        centreId: spec.id,
        centreName: spec.name,
        district: 'Belagavi',
        state: 'Karnataka',
        phone: child.parent.phone,
        linkedStudentIds: [child.id],
        active: true,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdAt: now,
        updatedAt: now
      });

      students.push({
        id: child.id,
        name: child.name,
        dateOfBirth: child.dateOfBirth,
        ageMonths,
        ageYears,
        gender: child.gender,
        poshanId,
        centreId: spec.id,
        centreName: spec.name,
        district: 'Belagavi',
        teacherId: spec.teacher.uid,
        enrollmentDate: child.enrollmentDate,
        parentUid: child.parent.uid,
        parentEmail: child.parent.email,
        parentName: child.parent.name,
        parentPhone: child.parent.phone,
        weightKg: child.weightKg,
        heightCm: child.heightCm,
        whoMedianWeightKg: baselines.whoMedianWeightKg,
        whoSdUnitKg: baselines.whoSdUnitKg,
        whoMedianHeightCm: baselines.whoMedianHeightCm,
        bloodGroup: child.bloodGroup,
        dietaryPreference: child.dietaryPreference,
        growthHistory: [
          {
            date: day2,
            weightKg: Number((child.weightKg - 0.1).toFixed(1)),
            heightCm: Number((child.heightCm - 0.2).toFixed(1)),
            recordedBy: spec.teacher.uid
          },
          {
            date: day0,
            weightKg: child.weightKg,
            heightCm: child.heightCm,
            recordedBy: spec.teacher.uid
          }
        ],
        active: true,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdBy: spec.teacher.uid,
        createdAt: now,
        updatedAt: now
      });

      // 3 days of attendance per child
      dates.forEach((dateStr, idx) => {
        const status = child.attendance[idx];
        const mealServed = status === 'present';
        attendance.push({
          id: `${spec.id}_${dateStr}_${child.id}`,
          studentId: child.id,
          studentName: child.name,
          centreId: spec.id,
          centreName: spec.name,
          district: 'Belagavi',
          date: dateStr,
          status,
          mealServed,
          notes:
            status === 'present'
              ? 'Present & mid-day meal served'
              : `Marked ${status}`,
          markedBy: spec.teacher.uid,
          markedByName: spec.teacher.displayName,
          isDemo: true,
          demoBatchId: DEMO_BATCH_ID,
          createdAt: now,
          updatedAt: now
        });
      });
    }

    // Stock receipts (consistent with inventory)
    const riceStockId = `demo_stock_${spec.id}_rice`;
    const dalStockId = `demo_stock_${spec.id}_dal`;
    const oilStockId = `demo_stock_${spec.id}_oil`;

    stockEntries.push(
      {
        id: riceStockId,
        centreId: spec.id,
        centreName: spec.name,
        district: 'Belagavi',
        foodItem: 'Fortified Rice',
        category: 'Grains',
        quantity: spec.riceReceivedKg,
        unit: 'kg',
        dateReceived: stockDay,
        supplyReference: `CHALLAN-${spec.code}-R01`,
        remarks: 'Fortified rice consignment received at centre',
        teacherId: spec.teacher.uid,
        teacherName: spec.teacher.displayName,
        recordedBy: spec.teacher.uid,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdAt: now
      },
      {
        id: dalStockId,
        centreId: spec.id,
        centreName: spec.name,
        district: 'Belagavi',
        foodItem: 'Toor Dal',
        category: 'Pulses',
        quantity: spec.dalReceivedKg,
        unit: 'kg',
        dateReceived: stockDay,
        supplyReference: `CHALLAN-${spec.code}-D01`,
        remarks: 'Toor Dal consignment received at centre',
        teacherId: spec.teacher.uid,
        teacherName: spec.teacher.displayName,
        recordedBy: spec.teacher.uid,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdAt: now
      },
      {
        id: oilStockId,
        centreId: spec.id,
        centreName: spec.name,
        district: 'Belagavi',
        foodItem: 'Fortified Soybean Oil',
        category: 'Oil & Fats',
        quantity: spec.oilReceivedLitres,
        unit: 'litres',
        dateReceived: stockDay,
        supplyReference: `CHALLAN-${spec.code}-O01`,
        remarks: 'Fortified cooking oil consignment received at centre',
        teacherId: spec.teacher.uid,
        teacherName: spec.teacher.displayName,
        recordedBy: spec.teacher.uid,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdAt: now
      }
    );

    // 3 days of distributions & food preparations derived directly from present children count
    let totalRiceDistributed = 0;
    let totalDalDistributed = 0;

    dates.forEach((dateStr, idx) => {
      const presentChildren = spec.children.filter((c) => c.attendance[idx] === 'present').length;
      const servedCount = Math.max(1, presentChildren);
      // Realistic ICDS norm per child (~50g rice, ~20g dal per hot cooked meal)
      const riceQty = Number((servedCount * 0.05).toFixed(2));
      const dalQty = Number((servedCount * 0.02).toFixed(2));

      totalRiceDistributed = Number((totalRiceDistributed + riceQty).toFixed(2));
      totalDalDistributed = Number((totalDalDistributed + dalQty).toFixed(2));

      foodPreparations.push({
        id: `demo_prep_${spec.id}_${dateStr}`,
        centreId: spec.id,
        centreName: spec.name,
        district: 'Belagavi',
        date: dateStr,
        mealType: 'Hot Cooked Meal (Lunch)',
        menuTitle: 'Fortified Rice & Toor Dal Khichdi',
        ingredientsSummary: `${riceQty} kg Fortified Rice, ${dalQty} kg Toor Dal`,
        plannedChildrenCount: servedCount,
        hygieneVerified: true,
        remarks: 'Daily mid-day meal preparation log',
        recordedBy: spec.teacher.uid,
        recordedByName: spec.teacher.displayName,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdAt: now,
        updatedAt: now
      });

      distributionRecords.push(
        {
          id: `demo_dist_${spec.id}_${dateStr}_rice`,
          centreId: spec.id,
          centreName: spec.name,
          district: 'Belagavi',
          distributionDate: dateStr,
          foodItem: 'Fortified Rice',
          quantityDistributed: riceQty,
          unit: 'kg',
          childrenServed: servedCount,
          mealType: 'Hot Cooked Meal (Lunch)',
          remarks: 'Daily lunch fortified rice distribution',
          teacherId: spec.teacher.uid,
          teacherName: spec.teacher.displayName,
          recordedBy: spec.teacher.uid,
          isDemo: true,
          demoBatchId: DEMO_BATCH_ID,
          createdAt: now
        },
        {
          id: `demo_dist_${spec.id}_${dateStr}_dal`,
          centreId: spec.id,
          centreName: spec.name,
          district: 'Belagavi',
          distributionDate: dateStr,
          foodItem: 'Toor Dal',
          quantityDistributed: dalQty,
          unit: 'kg',
          childrenServed: servedCount,
          mealType: 'Hot Cooked Meal (Lunch)',
          remarks: 'Daily lunch Toor Dal distribution',
          teacherId: spec.teacher.uid,
          teacherName: spec.teacher.displayName,
          recordedBy: spec.teacher.uid,
          isDemo: true,
          demoBatchId: DEMO_BATCH_ID,
          createdAt: now
        }
      );
    });

    // Inventory balances matching exact receipts - distributions
    inventory.push(
      {
        id: `${spec.id}_Fortified_Rice`,
        centreId: spec.id,
        district: 'Belagavi',
        foodItem: 'Fortified Rice',
        category: 'Grains',
        unit: 'kg',
        totalReceived: spec.riceReceivedKg,
        totalDistributed: totalRiceDistributed,
        currentStock: Number((spec.riceReceivedKg - totalRiceDistributed).toFixed(2)),
        minimumThreshold: 15,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        lastUpdated: now
      },
      {
        id: `${spec.id}_Toor_Dal`,
        centreId: spec.id,
        district: 'Belagavi',
        foodItem: 'Toor Dal',
        category: 'Pulses',
        unit: 'kg',
        totalReceived: spec.dalReceivedKg,
        totalDistributed: totalDalDistributed,
        currentStock: Number((spec.dalReceivedKg - totalDalDistributed).toFixed(2)),
        minimumThreshold: 15,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        lastUpdated: now
      },
      {
        id: `${spec.id}_Fortified_Soybean_Oil`,
        centreId: spec.id,
        district: 'Belagavi',
        foodItem: 'Fortified Soybean Oil',
        category: 'Oil & Fats',
        unit: 'litres',
        totalReceived: spec.oilReceivedLitres,
        totalDistributed: 0,
        currentStock: spec.oilReceivedLitres,
        minimumThreshold: 5,
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        lastUpdated: now
      }
    );

    // Multilingual EN/KN/HI notifications
    const todayServed = spec.children.filter((c) => c.attendance[0] === 'present').length;
    notifications.push(
      {
        id: `demo_notif_${spec.id}_meal`,
        centreId: spec.id,
        centreName: spec.name,
        targetRole: 'parent',
        type: 'meal_served',
        title: `Daily Meal Logged: ${spec.locality}`,
        message: `${spec.name} logged Hot Cooked Meal (Lunch) for ${todayServed} children on ${day0}.`,
        titleKn: `ದೈನಂದಿನ ಆಹಾರ ದಾಖಲು: ${spec.locality}`,
        messageKn: `${spec.name} ಕೇಂದ್ರದಲ್ಲಿ ${day0} ರಂದು ${todayServed} ಮಕ್ಕಳಿಗೆ ಮಧ್ಯಾಹ್ನದ ಬಿಸಿ ಊಟ ದಾಖಲಿಸಲಾಗಿದೆ.`,
        titleHi: `दैनिक भोजन दर्ज: ${spec.locality}`,
        messageHi: `${spec.name} में ${day0} को ${todayServed} बच्चों के लिए गर्म पका भोजन दर्ज किया गया।`,
        titleMr: `दैनिक भोजन नोंद: ${spec.locality}`,
        messageMr: `${spec.name} केंद्रामध्ये ${day0} रोजी ${todayServed} मुलांसाठी गरम शिजवलेल्या भोजनाची नोंद केली आहे.`,
        read: false,
        readBy: [],
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdBy: spec.teacher.uid,
        createdAt: now
      },
      {
        id: `demo_notif_${spec.id}_stock`,
        centreId: spec.id,
        centreName: spec.name,
        targetRole: 'all',
        type: 'stock_delivery',
        title: `Stock Receipt Logged: ${spec.code}`,
        message: `${spec.name} recorded ${spec.riceReceivedKg} kg Fortified Rice and ${spec.dalReceivedKg} kg Toor Dal.`,
        titleKn: `ಆಹಾರ ದಾಸ್ತಾನು ದಾಖಲು: ${spec.code}`,
        messageKn: `${spec.name} ಕೇಂದ್ರದಲ್ಲಿ ${spec.riceReceivedKg} ಕೆ.ಜಿ ಅಕ್ಕಿ ಮತ್ತು ${spec.dalReceivedKg} ಕೆ.ಜಿ ತೊಗರಿ ಬೇಳೆ ದಾಖಲಾಗಿದೆ.`,
        titleHi: `राशन स्टॉक दर्ज: ${spec.code}`,
        messageHi: `${spec.name} में ${spec.riceReceivedKg} किग्रा फोर्टिफाइड चावल और ${spec.dalReceivedKg} किग्रा तूर दाल दर्ज की गई।`,
        titleMr: `धान्य साठा नोंद: ${spec.code}`,
        messageMr: `${spec.name} केंद्रामध्ये ${spec.riceReceivedKg} किलो फोर्टिफाइड तांदूळ आणि ${spec.dalReceivedKg} किलो तूर डाळ नोंदवली आहे.`,
        read: false,
        readBy: [],
        isDemo: true,
        demoBatchId: DEMO_BATCH_ID,
        createdBy: spec.teacher.uid,
        createdAt: now
      }
    );

    auditLogs.push({
      id: `demo_audit_${spec.id}`,
      centreId: spec.id,
      action: 'SAMPLE_CENTRE_INITIALIZED',
      details: `[Sample Data] Initialized ${spec.name} (${spec.code}) in ${spec.locality}, Belagavi with 1 teacher, 3 children, 3 parents, stock & feeding records.`,
      collection: 'centres',
      documentId: spec.id,
      userId: admins[0].uid,
      userEmail: admins[0].email,
      userRole: 'admin',
      isDemo: true,
      demoBatchId: DEMO_BATCH_ID,
      timestamp: now
    });
  }

  auditLogs.push({
    id: 'demo_audit_bgm_summary',
    action: 'SAMPLE_DATASET_INITIALIZED',
    details:
      '[Sample Data] Initialized Belagavi regional sample dataset: 5 centres, 5 teachers, 15 children, 15 parents, 1 officer, 2 admins.',
    collection: 'centres',
    userId: admins[0].uid,
    userEmail: admins[0].email,
    userRole: 'admin',
    isDemo: true,
    demoBatchId: DEMO_BATCH_ID,
    timestamp: now
  });

  const users = [...admins, officer, ...teachers, ...parents];

  return {
    batchId: DEMO_BATCH_ID,
    centres,
    teachers,
    parents,
    officer,
    admins,
    users,
    students,
    attendance,
    stockEntries,
    foodPreparations,
    distributionRecords,
    inventory,
    notifications,
    auditLogs
  };
}
