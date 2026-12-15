import {
  AnganwadiCentre,
  AppNotification,
  AttendanceRecord,
  AuditLog,
  DistributionRecord,
  FoodPreparationRecord,
  InventoryItem,
  StockEntry,
  Student,
  UserProfile
} from '../types';

export declare const DEMO_BATCH_ID: string;
export declare const DEMO_CENTRE_IDS: string[];

export interface BelagaviDemoDataset {
  batchId: string;
  centres: AnganwadiCentre[];
  teachers: UserProfile[];
  parents: UserProfile[];
  officer: UserProfile;
  admins: UserProfile[];
  users: UserProfile[];
  students: Student[];
  attendance: AttendanceRecord[];
  stockEntries: StockEntry[];
  foodPreparations: FoodPreparationRecord[];
  distributionRecords: DistributionRecord[];
  inventory: InventoryItem[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
}

export declare function buildBelagaviDemoDataset(referenceDate?: Date): BelagaviDemoDataset;
