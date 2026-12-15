import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getReadableFirestoreError } from '../../firebase';
import {
  subscribeToLinkedStudents,
  subscribeToCentre,
  subscribeToStudentAttendance,
  subscribeToInventory,
  subscribeToStockEntries,
  subscribeToDistributionRecords,
  subscribeToFoodPreparations,
  subscribeToParentNotifications
} from '../../services/dataService';
import {
  Student,
  AnganwadiCentre,
  AttendanceRecord,
  InventoryItem,
  StockEntry,
  DistributionRecord,
  FoodPreparationRecord,
  AppNotification
} from '../../types';

export function useParentData() {
  const { userProfile } = useAuth();
  const uid = userProfile?.uid || '';
  const linkedIds = userProfile?.linkedStudentIds || [];
  const linkedKey = linkedIds.join(',');

  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [centre, setCentre] = useState<AnganwadiCentre | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [preparations, setPreparations] = useState<FoodPreparationRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Subscribe to linked children only
  useEffect(() => {
    if (!uid) {
      setLoading(false);
      return;
    }

    const unsub = subscribeToLinkedStudents(
      linkedIds,
      uid,
      (list) => {
        setStudents(list);
        setSelectedStudentId((prev) =>
          prev && list.some((s) => s.id === prev) ? prev : list[0]?.id || ''
        );
        setLoading(false);
      },
      (err) => {
        setError(getReadableFirestoreError(err));
        setLoading(false);
      }
    );

    return () => unsub();
  }, [uid, linkedKey]);

  const selectedStudent =
    students.find((s) => s.id === selectedStudentId) || students[0] || null;
  const centreId = selectedStudent?.centreId || userProfile?.centreId || '';

  // Subscribe to selected child's attendance
  useEffect(() => {
    if (!selectedStudent?.id) {
      setAttendance([]);
      return;
    }
    const unsub = subscribeToStudentAttendance(
      selectedStudent.id,
      (records) => setAttendance(records),
      (err) => setError(getReadableFirestoreError(err))
    );
    return () => unsub();
  }, [selectedStudent?.id]);

  // Subscribe to assigned centre's meals, stock, and notifications
  useEffect(() => {
    if (!centreId || !uid) return;

    const handleErr = (err: Error) => setError(getReadableFirestoreError(err));

    const unsubs = [
      subscribeToCentre(centreId, (c) => setCentre(c), handleErr),
      subscribeToInventory((inv) => setInventory(inv), handleErr, centreId),
      subscribeToStockEntries((s) => setStockEntries(s), handleErr, centreId),
      subscribeToDistributionRecords((d) => setDistributions(d), handleErr, centreId),
      subscribeToFoodPreparations(centreId, (p) => setPreparations(p), handleErr),
      subscribeToParentNotifications(
        centreId,
        uid,
        linkedIds,
        (n) => setNotifications(n),
        handleErr
      )
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [centreId, uid, linkedKey]);

  return {
    students,
    selectedStudent,
    selectedStudentId,
    setSelectedStudentId,
    centreId,
    centre,
    attendance,
    inventory,
    stockEntries,
    distributions,
    preparations,
    notifications,
    loading,
    error
  };
}
