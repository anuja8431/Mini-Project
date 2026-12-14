export type UserRole = 'admin' | 'teacher' | 'parent' | 'officer';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  centreId?: string;
  centreName?: string;
  district?: string;
  linkedStudentIds?: string[];
  active: boolean;
  phone?: string;
  photoURL?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface UserInvite {
  id: string; // normalized lowercase email
  inviteId: string;
  email: string;
  displayName: string;
  assignedRole: UserRole;
  centreId?: string;
  centreName?: string;
  district?: string;
  linkedStudentIds?: string[];
  active: boolean;
  status: 'pending' | 'claimed';
  claimedByUid?: string;
  claimedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AnganwadiCentre {
  id: string;
  code: string;
  name: string;
  district: string;
  taluka: string;
  village?: string;
  state?: string;
  address: string;
  childrenCount: number;
  contactPhone: string;
  supervisorName?: string;
  assignedTeachers?: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GrowthMeasurement {
  date: string;
  weightKg: number;
  heightCm: number;
  recordedBy?: string;
}

export interface Student {
  id: string;
  name: string;
  dateOfBirth: string;
  ageMonths: number;
  gender: 'Boy' | 'Girl' | 'Other';
  poshanId: string;
  centreId: string;
  centreName: string;
  district?: string;
  parentUid?: string;
  parentEmail?: string;
  parentName?: string;
  parentPhone?: string;
  weightKg: number;
  heightCm: number;
  whoMedianWeightKg: number;
  whoSdUnitKg: number;
  whoMedianHeightCm: number;
  bloodGroup?: string;
  dietaryPreference?: 'All (With Egg)' | 'Vegetarian';
  growthHistory?: GrowthMeasurement[];
  active: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'excused';

export interface AttendanceRecord {
  id: string; // deterministic: `${centreId}_${date}_${studentId}`
  studentId: string;
  studentName: string;
  centreId: string;
  centreName?: string;
  district?: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  mealServed: boolean;
  notes?: string;
  markedBy: string;
  markedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export type FoodUnit = 'kg' | 'litres' | 'packets' | 'quintals' | 'units';

export interface StockEntry {
  id: string;
  centreId: string;
  centreName: string;
  district?: string;
  foodItem: string;
  category:
    | 'Grains'
    | 'Pulses'
    | 'Dairy & Eggs'
    | 'Oil & Fats'
    | 'Fortified Mix'
    | 'Vegetables & Fruits'
    | 'Other';
  quantity: number;
  unit: FoodUnit;
  dateReceived: string; // YYYY-MM-DD
  supplyReference: string;
  remarks?: string;
  teacherId: string;
  teacherName: string;
  recordedBy?: string;
  createdAt: string;
}

export interface FoodPreparationRecord {
  id: string;
  centreId: string;
  centreName: string;
  district?: string;
  date: string; // YYYY-MM-DD
  mealType:
    | 'Morning Snack'
    | 'Hot Cooked Meal (Lunch)'
    | 'Evening Snack'
    | 'Take Home Ration (THR)';
  menuTitle: string;
  ingredientsSummary: string;
  plannedChildrenCount: number;
  hygieneVerified: boolean;
  remarks?: string;
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface DistributionRecord {
  id: string;
  centreId: string;
  centreName: string;
  district?: string;
  distributionDate: string; // YYYY-MM-DD
  foodItem: string;
  quantityDistributed: number;
  unit: FoodUnit;
  childrenServed: number;
  mealType:
    | 'Morning Snack'
    | 'Hot Cooked Meal (Lunch)'
    | 'Evening Snack'
    | 'Take Home Ration (THR)';
  remarks?: string;
  teacherId: string;
  teacherName: string;
  recordedBy?: string;
  createdAt: string;
}

export interface InventoryItem {
  id: string; // centreId_foodItem
  centreId: string;
  district?: string;
  foodItem: string;
  category: string;
  unit: FoodUnit;
  totalReceived: number;
  totalDistributed: number;
  currentStock: number;
  minimumThreshold: number;
  lastUpdated: string;
}

export interface AuditLog {
  id: string;
  centreId?: string;
  action: string;
  details: string;
  collection?: string;
  documentId?: string;
  userId: string;
  userEmail: string;
  userRole: UserRole;
  timestamp: string;
}

export interface AnomalyAlert {
  id: string;
  centreId: string;
  centreName: string;
  type: 'missing_update' | 'critical_low_stock' | 'unusual_consumption' | 'negative_attempt';
  severity: 'high' | 'medium' | 'low';
  message: string;
  date: string;
}

export type NotificationType =
  | 'stock_delivery'
  | 'meal_served'
  | 'attendance'
  | 'growth_alert'
  | 'correction_request'
  | 'system';

export interface AppNotification {
  id: string;
  recipientUid?: string;
  targetRole?: UserRole | 'all';
  studentId?: string;
  centreId: string;
  centreName?: string;
  type: NotificationType;
  title: string;
  message: string;
  titleKn?: string;
  messageKn?: string;
  titleHi?: string;
  messageHi?: string;
  metadata?: Record<string, string | number | boolean>;
  read: boolean;
  readBy?: string[];
  createdBy?: string;
  createdAt: string;
}
