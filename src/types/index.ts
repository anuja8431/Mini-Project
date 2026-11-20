export type UserRole = 'admin' | 'teacher' | 'parent' | 'officer';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  centreId?: string;
  centreName?: string;
  phone?: string;
  createdAt: string;
  photoURL?: string;
}

export interface AnganwadiCentre {
  id: string;
  code: string;
  name: string;
  district: string;
  taluka: string;
  village?: string;
  address: string;
  childrenCount: number;
  contactPhone: string;
  supervisorName?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type FoodUnit = 'kg' | 'litres' | 'packets' | 'quintals' | 'units';

export interface StockEntry {
  id: string;
  centreId: string;
  centreName: string;
  foodItem: string;
  category: 'Grains' | 'Pulses' | 'Dairy & Eggs' | 'Oil & Fats' | 'Fortified Mix' | 'Vegetables & Fruits' | 'Other';
  quantity: number;
  unit: FoodUnit;
  dateReceived: string; // YYYY-MM-DD
  supplyReference: string; // e.g. Challan No. / Scheme (THR/HCM)
  remarks?: string;
  teacherId: string;
  teacherName: string;
  createdAt: string;
}

export interface DistributionRecord {
  id: string;
  centreId: string;
  centreName: string;
  distributionDate: string; // YYYY-MM-DD
  foodItem: string;
  quantityDistributed: number;
  unit: FoodUnit;
  childrenServed: number;
  mealType: 'Morning Snack' | 'Hot Cooked Meal (Lunch)' | 'Evening Snack' | 'Take Home Ration (THR)';
  remarks?: string;
  teacherId: string;
  teacherName: string;
  createdAt: string;
}

export interface InventoryItem {
  id: string; // centreId_foodItem
  centreId: string;
  foodItem: string;
  category: string;
  unit: FoodUnit;
  totalReceived: number;
  totalDistributed: number;
  currentStock: number;
  minimumThreshold: number; // Low stock alert threshold
  lastUpdated: string;
}

export interface AuditLog {
  id: string;
  centreId?: string;
  action: string;
  details: string;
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

export interface SMSRecipient {
  phone: string;
  parentName: string;
  childName: string;
  status: 'DELIVERED' | 'SENT' | 'PENDING';
  carrier: string;
  deliveredAt: string;
}

export interface SMSAlertBatch {
  id: string;
  centreId: string;
  centreName: string;
  foodItem: string;
  quantity: number;
  unit: FoodUnit;
  supplyReference: string;
  totalRecipients: number;
  messageHindi: string;
  messageEnglish: string;
  timestamp: string;
  recipients: SMSRecipient[];
  status: 'COMPLETED' | 'IN_TRANSIT';
}

