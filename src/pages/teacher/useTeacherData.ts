import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getReadableFirestoreError } from '../../firebase';
import {
  subscribeToCentre,
  subscribeToCentreStudents,
  subscribeToInventory,
  subscribeToStockEntries,
  subscribeToDistributionRecords,
  subscribeToFoodPreparations,
  subscribeToCentreAttendanceHistory,
  subscribeToCentreNotifications
} from '../../services/dataService';
import {
  AnganwadiCentre,
  Student,
  InventoryItem,
  StockEntry,
  DistributionRecord,
  FoodPreparationRecord,
  AttendanceRecord,
  AppNotification
} from '../../types';

export function useTeacherData() {
  const { userProfile } = useAuth();
  const centreId = userProfile?.centreId || '';

  const [centre, setCentre] = useState<AnganwadiCentre | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [preparations, setPreparations] = useState<FoodPreparationRecord[]>([]);
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!centreId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    let settled = 0;
    const markSettled = () => {
      settled += 1;
      if (settled >= 4) setLoading(false);
    };
    const handleErr = (err: Error) => {
      setError(getReadableFirestoreError(err));
      setLoading(false);
    };

    const unsubs = [
      subscribeToCentre(
        centreId,
        (c) => {
          setCentre(c);
          markSettled();
        },
        handleErr
      ),
      subscribeToCentreStudents(
        centreId,
        (s) => {
          setStudents(s);
          markSettled();
        },
        handleErr
      ),
      subscribeToInventory(
        (inv) => {
          setInventory(inv);
          markSettled();
        },
        handleErr,
        centreId
      ),
      subscribeToStockEntries(
        (s) => {
          setStockEntries(s);
          markSettled();
        },
        handleErr,
        centreId
      ),
      subscribeToDistributionRecords(
        (d) => {
          setDistributions(d);
          markSettled();
        },
        handleErr,
        centreId
      ),
      subscribeToFoodPreparations(centreId, (p) => setPreparations(p), handleErr),
      subscribeToCentreAttendanceHistory(centreId, (a) => setAttendanceHistory(a), handleErr),
      subscribeToCentreNotifications(centreId, (n) => setNotifications(n), handleErr)
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [centreId]);

  return {
    centreId,
    centre,
    centreName: centre?.name || userProfile?.centreName || '',
    students,
    inventory,
    stockEntries,
    distributions,
    preparations,
    attendanceHistory,
    notifications,
    loading,
    error
  };
}
