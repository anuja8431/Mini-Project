export type UserRole = 'admin' | 'teacher' | 'parent' | 'officer';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  centreId?: string;
  centreName?: string;
  district?: string;
  state?: string;
  monitoringScope?: string;
  permissions?: string[];
  linkedStudentIds?: string[];
  active: boolean;
  phone?: string;
  photoURL?: string;
  isDemo?: boolean;
  demoBatchId?: string;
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
  isDemo?: boolean;
  demoBatchId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CentreMapLocation {
  lat: number;
  lng: number;
  label: string;
  accuracy: 'locality_approximate' | 'verified_address';
  source: string;
}

export interface AnganwadiCentre {
  id: string;
  code: string;
  name: string;
  locality?: string;
  district: string;
  taluka: string;
  village?: string;
  state?: string;
  country?: string;
  pinCode?: string;
  address: string;
  latitude?: number;
  longitude?: number;
  mapLocation?: CentreMapLocation;
  coordinateAccuracy?: 'locality_approximate' | 'verified_address';
  coordinateSource?: string;
  childrenCount: number;
  contactPhone: string;
  contactEmail?: string;
  supervisorName?: string;
  assignedTeacherId?: string;
  assignedTeacherName?: string;
  assignedTeachers?: string[];
  monitoringScope?: string;
  assignedOfficerId?: string;
  active: boolean;
  isDemo?: boolean;
  demoBatchId?: string;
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
  ageYears?: number;
  gender: 'Boy' | 'Girl' | 'Other';
  poshanId: string;
  centreId: string;
  centreName: string;
  district?: string;
  teacherId?: string;
  enrollmentDate?: string;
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
  isDemo?: boolean;
  demoBatchId?: string;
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
  isDemo?: boolean;
  demoBatchId?: string;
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
  isDemo?: boolean;
  demoBatchId?: string;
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
  isDemo?: boolean;
  demoBatchId?: string;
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
  isDemo?: boolean;
  demoBatchId?: string;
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
  isDemo?: boolean;
  demoBatchId?: string;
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
  isDemo?: boolean;
  demoBatchId?: string;
  timestamp: string;
}

export interface AnomalyAlert {
  id: string;
  centreId: string;
  centreName: string;
  type: 'missing_update' | 'critical_low_stock' | 'unusual_consumption' | 'negative_attempt';
  severity: 'high' | 'medium' | 'low';
  message: string;
  messageKey?: string;
  messageParams?: Record<string, string | number>;
  date: string;
}

export type ComplaintStatus =
  | 'Submitted'
  | 'Acknowledged'
  | 'Under Review'
  | 'Action Required'
  | 'Escalated'
  | 'Resolved'
  | 'Closed';

export type ComplaintPriority = 'low' | 'medium' | 'high' | 'critical';

export type ComplaintType =
  | 'stock_shortage'
  | 'teacher_complaint'
  | 'parent_grievance'
  | 'admin_escalation';

export type TeacherComplaintCategory =
  | 'rice_shortage'
  | 'wheat_shortage'
  | 'dal_shortage'
  | 'oil_shortage'
  | 'other_grain_shortage'
  | 'insufficient_stock'
  | 'delayed_supply'
  | 'damaged_expired_stock'
  | 'distribution_irregularity'
  | 'infrastructure_problem'
  | 'other_operational';

export type ParentComplaintCategory =
  | 'teacher_conduct'
  | 'poor_food_quality'
  | 'food_not_received'
  | 'irregular_distribution'
  | 'attendance_concern'
  | 'centre_cleanliness'
  | 'child_safety'
  | 'incorrect_child_records'
  | 'other_service';

export type AdminComplaintCategory =
  | 'serious_irregularity'
  | 'repeated_stock_shortage'
  | 'financial_admin_concern'
  | 'distribution_irregularity'
  | 'centre_violation'
  | 'serious_parent_grievance'
  | 'government_monitoring_issue';

export type ComplaintCategory =
  | TeacherComplaintCategory
  | ParentComplaintCategory
  | AdminComplaintCategory;

export interface Complaint {
  id: string;
  complaintId: string;
  type: ComplaintType;
  category: ComplaintCategory;
  title: string;
  description: string;
  submittedBy: string;
  submittedByName: string;
  submittedByRole: UserRole;
  centreId: string;
  centreName: string;
  district?: string;
  relatedChildId?: string;
  relatedChildName?: string;
  subjectTeacherId?: string;
  isConfidentialToTeacher?: boolean;
  isPrivateToParent?: boolean;
  stockItem?: string;
  availableQuantity?: number;
  requiredQuantity?: number;
  unit?: FoodUnit;
  attachmentName?: string;
  attachmentUrl?: string;
  assignedTo?: string;
  assignedToRole: 'admin' | 'officer';
  escalatedToOfficer?: boolean;
  escalationReason?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  latestActionNote?: string;
  internalNotes?: string;
  additionalInfoRequested?: string;
  resolutionDetails?: string;
  notificationsDispatched?: boolean;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface ComplaintHistoryEntry {
  id: string;
  complaintId: string;
  centreId: string;
  district?: string;
  previousStatus: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  actionNote: string;
  isInternalNote?: boolean;
  updatedBy: string;
  updatedByName: string;
  updatedByRole: UserRole;
  createdAt: string;
  isDemoData?: boolean;
}

export type NotificationType =
  | 'stock_delivery'
  | 'meal_served'
  | 'attendance'
  | 'growth_alert'
  | 'correction_request'
  | 'stock_shortage'
  | 'teacher_complaint'
  | 'parent_grievance'
  | 'admin_escalation'
  | 'officer_update'
  | 'status_update'
  | 'system';

export interface AppNotification {
  id: string;
  notificationId?: string;
  recipientUid?: string;
  recipientUserId?: string;
  targetRole?: UserRole | 'all';
  recipientRole?: UserRole | 'all';
  studentId?: string;
  centreId: string;
  centreName?: string;
  district?: string;
  complaintId?: string;
  type: NotificationType;
  category?: string;
  priority?: ComplaintPriority;
  title: string;
  message: string;
  titleKn?: string;
  messageKn?: string;
  titleHi?: string;
  messageHi?: string;
  titleMr?: string;
  messageMr?: string;
  titleKey?: string;
  messageKey?: string;
  messageParams?: Record<string, string | number>;
  metadata?: Record<string, string | number | boolean>;
  read: boolean;
  isRead?: boolean;
  readBy?: string[];
  readAt?: string;
  isConfidentialToTeacher?: boolean;
  isPrivateToParent?: boolean;
  isSensitive?: boolean;
  isDemo?: boolean;
  demoBatchId?: string;
  createdBy?: string;
  createdAt: string;
}
