import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getReadableFirestoreError } from '../../firebase';
import {
  subscribeToCentres,
  subscribeToDistrictTelemetry,
  detectAnomalies
} from '../../services/dataService';
import {
  AnganwadiCentre,
  InventoryItem,
  StockEntry,
  DistributionRecord,
  Student,
  AttendanceRecord
} from '../../types';

export function useOfficerData() {
  const { userProfile } = useAuth();
  const officerDistrict = userProfile?.district?.trim() || undefined;

  const [centres, setCentres] = useState<AnganwadiCentre[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeToCentres(
      (list) => {
        setCentres(list);
        setLoading(false);
      },
      (err) => {
        setError(getReadableFirestoreError(err));
        setLoading(false);
      },
      officerDistrict
    );
    return () => unsub();
  }, [officerDistrict]);

  const centreIdsKey = centres.map((c) => c.id).join(',');

  useEffect(() => {
    const centreIds = centres.map((c) => c.id);
    if (centreIds.length === 0) {
      setInventory([]);
      setStockEntries([]);
      setDistributions([]);
      setStudents([]);
      setAttendance([]);
      return;
    }

    const unsub = subscribeToDistrictTelemetry(
      centreIds,
      (telemetry) => {
        setInventory(telemetry.inventory);
        setStockEntries(telemetry.stockEntries);
        setDistributions(telemetry.distributions);
        setStudents(telemetry.students);
        setAttendance(telemetry.attendance);
      },
      (err) => setError(getReadableFirestoreError(err))
    );

    return () => unsub();
  }, [centreIdsKey]);

  const anomalies = useMemo(
    () => detectAnomalies(centres, distributions, inventory),
    [centres, distributions, inventory]
  );

  return {
    officerDistrict,
    centres,
    inventory,
    stockEntries,
    distributions,
    students,
    attendance,
    anomalies,
    loading,
    error
  };
}
