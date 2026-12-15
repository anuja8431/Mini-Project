import { useEffect, useState } from 'react';
import { getReadableFirestoreError } from '../../firebase';
import {
  subscribeToCentres,
  subscribeToInventory,
  subscribeToStockEntries,
  subscribeToDistributionRecords,
  subscribeToAuditLogs,
  subscribeToAllStudents,
  subscribeToAllAttendance
} from '../../services/dataService';
import { subscribeToAllUsers, subscribeToUserInvites } from '../../services/adminUserService';
import {
  AnganwadiCentre,
  InventoryItem,
  StockEntry,
  DistributionRecord,
  AuditLog,
  UserProfile,
  UserInvite,
  Student,
  AttendanceRecord
} from '../../types';

export function useAdminData() {
  const [centres, setCentres] = useState<AnganwadiCentre[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [invites, setInvites] = useState<UserInvite[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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
      subscribeToCentres((d) => {
        setCentres(d);
        markSettled();
      }, handleErr),
      subscribeToInventory((d) => {
        setInventory(d);
        markSettled();
      }, handleErr),
      subscribeToStockEntries((d) => {
        setStockEntries(d);
        markSettled();
      }, handleErr),
      subscribeToDistributionRecords((d) => {
        setDistributions(d);
        markSettled();
      }, handleErr),
      subscribeToAuditLogs((d) => setAuditLogs(d), undefined, handleErr),
      subscribeToAllUsers((d) => setUsers(d), handleErr),
      subscribeToUserInvites((d) => setInvites(d), handleErr),
      subscribeToAllStudents((d) => setStudents(d), handleErr),
      subscribeToAllAttendance((d) => setAttendance(d), handleErr)
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  return {
    centres,
    inventory,
    stockEntries,
    distributions,
    auditLogs,
    users,
    invites,
    students,
    attendance,
    loading,
    error
  };
}
