import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  where
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, handleFirestoreError, OperationType } from '../firebase';
import {
  AppNotification,
  Complaint,
  ComplaintCategory,
  ComplaintHistoryEntry,
  ComplaintPriority,
  ComplaintStatus,
  ComplaintType,
  FoodUnit,
  UserProfile
} from '../types';

export interface SubmitComplaintInput {
  type: ComplaintType;
  category: ComplaintCategory;
  title: string;
  description: string;
  priority: ComplaintPriority;
  centreId?: string;
  centreName?: string;
  district?: string;
  relatedChildId?: string;
  relatedChildName?: string;
  stockItem?: string;
  availableQuantity?: number;
  requiredQuantity?: number;
  unit?: FoodUnit;
  attachmentName?: string;
  escalatedToOfficer?: boolean;
  escalationReason?: string;
}

export interface UpdateComplaintStatusInput {
  complaint: Complaint;
  newStatus: ComplaintStatus;
  actionNote: string;
  isInternalNote?: boolean;
  notifyReporter?: boolean;
  escalationReason?: string;
  additionalInfoRequested?: string;
  resolutionDetails?: string;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

function shouldFallbackToClientTransaction(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err);
  if (
    code.includes('permission-denied') ||
    code.includes('invalid-argument') ||
    code.includes('failed-precondition') ||
    code.includes('unauthenticated')
  ) {
    return false;
  }
  return (
    code.includes('not-found') ||
    code.includes('unavailable') ||
    code.includes('internal') ||
    msg.includes('Failed to fetch') ||
    msg.includes('CORS') ||
    msg.includes('ERR_FAILED') ||
    msg.includes('network')
  );
}

function buildSubmittedNotificationMeta(role: UserProfile['role'], type: ComplaintType) {
  if (role === 'teacher') {
    if (type === 'stock_shortage') {
      return {
        titleKey: 'notifications.templates.teacherShortageTitle',
        messageKey: 'notifications.templates.teacherShortageMessage',
        notifType: 'stock_shortage' as const
      };
    }
    return {
      titleKey: 'notifications.templates.teacherComplaintTitle',
      messageKey: 'notifications.templates.teacherComplaintMessage',
      notifType: 'teacher_complaint' as const
    };
  }
  if (role === 'parent') {
    return {
      titleKey: 'notifications.templates.parentGrievanceTitle',
      messageKey: 'notifications.templates.parentGrievanceMessage',
      notifType: 'parent_grievance' as const
    };
  }
  return {
    titleKey: 'notifications.templates.adminEscalationTitle',
    messageKey: 'notifications.templates.adminEscalationMessage',
    notifType: 'admin_escalation' as const
  };
}

/**
 * Submit a complaint, stock shortage, or admin escalation.
 * Uses trusted Cloud Function `submitComplaint` when deployed, with a
 * Firestore-rules-enforced atomic transaction fallback when functions are offline.
 */
export async function submitComplaintReport(
  input: SubmitComplaintInput,
  user: UserProfile
): Promise<{ complaintId: string; status: ComplaintStatus }> {
  const cleanTitle = input.title.trim();
  const cleanDescription = input.description.trim();
  if (!cleanTitle || !cleanDescription || !input.category) {
    throw new Error('Title, category, and description are required.');
  }

  try {
    const fn = httpsCallable<SubmitComplaintInput, { complaintId: string; status: ComplaintStatus }>(
      functions,
      'submitComplaint'
    );
    const res = await fn(input);
    return res.data;
  } catch (fnErr) {
    if (!shouldFallbackToClientTransaction(fnErr)) {
      throw fnErr;
    }
  }

  // Fallback atomic Firestore transaction (enforced strictly by firestore.rules)
  try {
    const now = new Date().toISOString();
    const isTeacher = user.role === 'teacher';
    const isParent = user.role === 'parent';
    const isAdmin = user.role === 'admin';

    if (!isTeacher && !isParent && !isAdmin) {
      throw new Error('Officers cannot submit initial complaints.');
    }

    const resolvedCentreId = isAdmin ? input.centreId || 'CENTRAL' : user.centreId || '';
    const resolvedCentreName = isAdmin
      ? input.centreName || (resolvedCentreId === 'CENTRAL' ? 'Central / Multi-Centre' : resolvedCentreId)
      : user.centreName || resolvedCentreId;
    const resolvedDistrict = input.district || user.district || 'Belagavi';

    if (!resolvedCentreId) {
      throw new Error('No Anganwadi centre is assigned to your account.');
    }

    const escalatedToOfficer = isAdmin && input.escalatedToOfficer !== false;
    const assignedToRole: 'admin' | 'officer' = escalatedToOfficer ? 'officer' : 'admin';
    const status: ComplaintStatus = escalatedToOfficer ? 'Escalated' : 'Submitted';
    const isPrivateToParent = isParent;
    const isConfidentialToTeacher = isParent;

    const complaintRef = doc(collection(db, 'complaints'));
    const complaintId = complaintRef.id;
    const historyRef = doc(collection(db, 'complaintHistory'));
    const notifId = `notif_${complaintId}_created_${assignedToRole}`;
    const notifRef = doc(db, 'notifications', notifId);
    const { titleKey, messageKey, notifType } = buildSubmittedNotificationMeta(user.role, input.type);

    const complaintDoc = stripUndefined({
      complaintId,
      type: input.type,
      category: input.category,
      title: cleanTitle,
      description: cleanDescription,
      submittedBy: user.uid,
      submittedByName: user.displayName || user.email,
      submittedByRole: user.role,
      centreId: resolvedCentreId,
      centreName: resolvedCentreName,
      district: resolvedDistrict,
      relatedChildId: isParent ? input.relatedChildId : undefined,
      relatedChildName: isParent ? input.relatedChildName : undefined,
      isPrivateToParent,
      isConfidentialToTeacher,
      stockItem: input.stockItem?.trim() || undefined,
      availableQuantity:
        typeof input.availableQuantity === 'number' && Number.isFinite(input.availableQuantity)
          ? input.availableQuantity
          : undefined,
      requiredQuantity:
        typeof input.requiredQuantity === 'number' && Number.isFinite(input.requiredQuantity)
          ? input.requiredQuantity
          : undefined,
      unit: input.unit,
      attachmentName: input.attachmentName?.trim() || undefined,
      assignedToRole,
      escalatedToOfficer,
      escalationReason: isAdmin ? input.escalationReason?.trim() || undefined : undefined,
      priority: input.priority,
      status,
      notificationsDispatched: true,
      createdAt: now,
      updatedAt: now
    });

    await runTransaction(db, async (tx) => {
      tx.set(complaintRef, complaintDoc);
      tx.set(
        historyRef,
        stripUndefined({
          complaintId,
          centreId: resolvedCentreId,
          district: resolvedDistrict,
          previousStatus: null,
          newStatus: status,
          actionNote:
            isAdmin && input.escalationReason?.trim()
              ? input.escalationReason.trim()
              : cleanDescription.slice(0, 300),
          isInternalNote: false,
          updatedBy: user.uid,
          updatedByName: user.displayName || user.email,
          updatedByRole: user.role,
          createdAt: now
        })
      );
      tx.set(
        notifRef,
        stripUndefined({
          notificationId: notifId,
          targetRole: assignedToRole,
          recipientRole: assignedToRole,
          centreId: resolvedCentreId,
          centreName: resolvedCentreName,
          district: resolvedDistrict,
          complaintId,
          type: notifType,
          category: input.category,
          priority: input.priority,
          title: cleanTitle.slice(0, 180),
          message: isPrivateToParent
            ? `Confidential grievance submitted at ${resolvedCentreName}.`
            : cleanDescription.slice(0, 280),
          titleKey,
          messageKey,
          messageParams: {
            reporterName: user.displayName || user.email,
            centreName: resolvedCentreName,
            centreId: resolvedCentreId,
            category: input.category,
            priority: input.priority,
            status,
            complaintId,
            stockItem: input.stockItem?.trim() || '',
            availableQty:
              typeof input.availableQuantity === 'number' ? input.availableQuantity : '',
            requiredQty:
              typeof input.requiredQuantity === 'number' ? input.requiredQuantity : '',
            unit: input.unit || '',
            childName: input.relatedChildName || ''
          },
          read: false,
          isRead: false,
          readBy: [],
          isConfidentialToTeacher,
          isPrivateToParent,
          isSensitive: isPrivateToParent,
          createdBy: user.uid,
          createdAt: now
        })
      );
    });

    return { complaintId, status };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'complaints');
  }
}

/**
 * Update complaint status (Admin / Officer only) with history tracking and notifications.
 */
export async function updateComplaintStatusAction(
  input: UpdateComplaintStatusInput,
  actor: UserProfile
): Promise<void> {
  if (actor.role !== 'admin' && actor.role !== 'officer') {
    throw new Error('Only Administrators or Government Officers may update complaint statuses.');
  }

  const cleanNote = input.actionNote.trim();
  if (!cleanNote) {
    throw new Error('An action note is required when updating complaint status.');
  }

  try {
    const fn = httpsCallable<Record<string, unknown>, { complaintId: string; status: ComplaintStatus }>(
      functions,
      'updateComplaintStatus'
    );
    await fn({
      complaintId: input.complaint.id,
      newStatus: input.newStatus,
      actionNote: cleanNote,
      isInternalNote: Boolean(input.isInternalNote),
      notifyReporter: input.notifyReporter !== false,
      escalationReason: input.escalationReason?.trim() || undefined,
      additionalInfoRequested: input.additionalInfoRequested?.trim() || undefined,
      resolutionDetails: input.resolutionDetails?.trim() || undefined
    });
    return;
  } catch (fnErr) {
    if (!shouldFallbackToClientTransaction(fnErr)) {
      throw fnErr;
    }
  }

  // Fallback atomic Firestore transaction
  try {
    const now = new Date().toISOString();
    const { complaint, newStatus } = input;
    const isInternalNote = Boolean(input.isInternalNote);
    const notifyReporter = input.notifyReporter !== false && !isInternalNote;
    const complaintRef = doc(db, 'complaints', complaint.id);
    const historyRef = doc(collection(db, 'complaintHistory'));

    await runTransaction(db, async (tx) => {
      const updates: Record<string, unknown> = {
        status: newStatus,
        updatedAt: now
      };
      if (!isInternalNote) {
        updates.latestActionNote = cleanNote;
      } else {
        updates.internalNotes = cleanNote;
      }
      if (newStatus === 'Escalated') {
        updates.escalatedToOfficer = true;
        updates.assignedToRole = 'officer';
        if (input.escalationReason?.trim()) {
          updates.escalationReason = input.escalationReason.trim();
        }
      }
      if (input.additionalInfoRequested?.trim()) {
        updates.additionalInfoRequested = input.additionalInfoRequested.trim();
      }
      if (input.resolutionDetails?.trim()) {
        updates.resolutionDetails = input.resolutionDetails.trim();
      }

      tx.update(complaintRef, updates);
      tx.set(
        historyRef,
        stripUndefined({
          complaintId: complaint.id,
          centreId: complaint.centreId,
          district: complaint.district,
          previousStatus: complaint.status,
          newStatus,
          actionNote: cleanNote,
          isInternalNote,
          updatedBy: actor.uid,
          updatedByName: actor.displayName || actor.email,
          updatedByRole: actor.role,
          createdAt: now
        })
      );

      // Admin -> Officer escalation notification
      if (newStatus === 'Escalated') {
        const officerNotifId = `notif_${complaint.id}_${historyRef.id}_officer`;
        tx.set(
          doc(db, 'notifications', officerNotifId),
          stripUndefined({
            notificationId: officerNotifId,
            targetRole: 'officer',
            recipientRole: 'officer',
            centreId: complaint.centreId,
            centreName: complaint.centreName,
            district: complaint.district,
            complaintId: complaint.id,
            type: 'admin_escalation',
            category: complaint.category,
            priority: complaint.priority,
            title: `Escalated Case: ${complaint.centreName}`.slice(0, 180),
            message: cleanNote.slice(0, 280),
            titleKey: 'notifications.templates.adminEscalationTitle',
            messageKey: 'notifications.templates.adminEscalationMessage',
            messageParams: {
              centreName: complaint.centreName,
              category: complaint.category,
              priority: complaint.priority,
              complaintId: complaint.id,
              status: newStatus
            },
            read: false,
            isRead: false,
            readBy: [],
            isConfidentialToTeacher: Boolean(complaint.isConfidentialToTeacher),
            isPrivateToParent: Boolean(complaint.isPrivateToParent),
            isSensitive: Boolean(complaint.isPrivateToParent),
            createdBy: actor.uid,
            createdAt: now
          })
        );
      }

      // Officer -> Admin notification
      if (actor.role === 'officer') {
        const adminNotifId = `notif_${complaint.id}_${historyRef.id}_admin`;
        tx.set(
          doc(db, 'notifications', adminNotifId),
          stripUndefined({
            notificationId: adminNotifId,
            targetRole: 'admin',
            recipientRole: 'admin',
            centreId: complaint.centreId,
            centreName: complaint.centreName,
            district: complaint.district,
            complaintId: complaint.id,
            type: 'officer_update',
            category: complaint.category,
            priority: complaint.priority,
            title: `Officer Update (${newStatus}): ${complaint.centreName}`.slice(0, 180),
            message: cleanNote.slice(0, 280),
            titleKey: 'notifications.templates.officerUpdateTitle',
            messageKey: 'notifications.templates.officerUpdateMessage',
            messageParams: {
              actorName: actor.displayName || actor.email,
              centreName: complaint.centreName,
              status: newStatus,
              complaintId: complaint.id
            },
            read: false,
            isRead: false,
            readBy: [],
            isConfidentialToTeacher: Boolean(complaint.isConfidentialToTeacher),
            isPrivateToParent: Boolean(complaint.isPrivateToParent),
            isSensitive: Boolean(complaint.isPrivateToParent),
            createdBy: actor.uid,
            createdAt: now
          })
        );
      }

      // Notify original reporter (never expose confidential/internal notes or notify teacher about parent complaint)
      if (notifyReporter && complaint.submittedBy && complaint.submittedBy !== actor.uid) {
        const repNotifId = `notif_${complaint.id}_${historyRef.id}_reporter_${complaint.submittedBy}`;
        tx.set(
          doc(db, 'notifications', repNotifId),
          stripUndefined({
            notificationId: repNotifId,
            recipientUid: complaint.submittedBy,
            recipientUserId: complaint.submittedBy,
            targetRole: 'direct',
            recipientRole: complaint.submittedByRole,
            centreId: complaint.centreId,
            centreName: complaint.centreName,
            district: complaint.district,
            complaintId: complaint.id,
            type: 'status_update',
            category: complaint.category,
            priority: complaint.priority,
            title: `Complaint Status Updated: ${newStatus}`.slice(0, 180),
            message: cleanNote.slice(0, 280),
            titleKey: 'notifications.templates.statusUpdateTitle',
            messageKey: 'notifications.templates.statusUpdateMessage',
            messageParams: {
              centreName: complaint.centreName,
              status: newStatus,
              complaintId: complaint.id
            },
            read: false,
            isRead: false,
            readBy: [],
            isConfidentialToTeacher: Boolean(complaint.isConfidentialToTeacher),
            isPrivateToParent: Boolean(complaint.isPrivateToParent),
            isSensitive: Boolean(complaint.isPrivateToParent),
            createdBy: actor.uid,
            createdAt: now
          })
        );
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `complaints/${input.complaint.id}`);
  }
}

/**
 * Role-isolated real-time subscription to complaints.
 */
export function subscribeToComplaints(
  user: UserProfile,
  onData: (complaints: Complaint[]) => void,
  onError?: (err: Error) => void
): () => void {
  let q;
  if (user.role === 'admin') {
    q = query(collection(db, 'complaints'));
  } else if (user.role === 'officer') {
    q = user.district
      ? query(collection(db, 'complaints'), where('district', '==', user.district))
      : query(collection(db, 'complaints'));
  } else if (user.role === 'teacher') {
    if (!user.centreId) {
      onData([]);
      return () => {};
    }
    q = query(
      collection(db, 'complaints'),
      where('centreId', '==', user.centreId),
      where('submittedBy', '==', user.uid),
      where('submittedByRole', '==', 'teacher')
    );
  } else {
    q = query(
      collection(db, 'complaints'),
      where('submittedBy', '==', user.uid),
      where('submittedByRole', '==', 'parent')
    );
  }

  return onSnapshot(
    q,
    (snap) => {
      const list: Complaint[] = [];
      snap.forEach((d) => {
        const item = { id: d.id, ...(d.data() as Omit<Complaint, 'id'>) };
        // Extra client-side isolation defense-in-depth
        if (user.role === 'teacher' && item.isConfidentialToTeacher) return;
        if (user.role === 'parent' && item.submittedBy !== user.uid) return;
        list.push(item);
      });
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onData(list);
    },
    (err) => {
      console.error('Complaints subscription error:', err);
      onError?.(err);
    }
  );
}

/**
 * Real-time subscription to status history for a specific complaint.
 */
export function subscribeToComplaintHistory(
  complaintId: string,
  userRole: UserProfile['role'],
  onData: (entries: ComplaintHistoryEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!complaintId) {
    onData([]);
    return () => {};
  }

  // Non-admin/non-officer users can only read non-internal history entries per firestore.rules
  const q =
    userRole === 'admin' || userRole === 'officer'
      ? query(collection(db, 'complaintHistory'), where('complaintId', '==', complaintId))
      : query(
          collection(db, 'complaintHistory'),
          where('complaintId', '==', complaintId),
          where('isInternalNote', '==', false)
        );

  return onSnapshot(
    q,
    (snap) => {
      const list: ComplaintHistoryEntry[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...(d.data() as Omit<ComplaintHistoryEntry, 'id'>) });
      });
      list.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
      onData(list);
    },
    (err) => {
      console.error('Complaint history subscription error:', err);
      onError?.(err);
    }
  );
}

/**
 * Role-isolated real-time subscription to notifications for any authenticated user.
 */
export function subscribeToRoleNotifications(
  user: UserProfile,
  onData: (notifications: AppNotification[]) => void,
  onError?: (err: Error) => void
): () => void {
  const byId = new Map<string, AppNotification>();
  const unsubs: (() => void)[] = [];

  const emit = () => {
    const sorted = Array.from(byId.values()).sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );
    onData(sorted.slice(0, 100));
  };

  if (user.role === 'admin') {
    const qAdmin = query(collection(db, 'notifications'), where('targetRole', '==', 'admin'));
    const qDirect = query(collection(db, 'notifications'), where('recipientUid', '==', user.uid));
    unsubs.push(
      onSnapshot(
        qAdmin,
        (snap) => {
          snap.forEach((d) => byId.set(d.id, { id: d.id, ...d.data() } as AppNotification));
          emit();
        },
        (err) => onError?.(err)
      ),
      onSnapshot(
        qDirect,
        (snap) => {
          snap.forEach((d) => byId.set(d.id, { id: d.id, ...d.data() } as AppNotification));
          emit();
        },
        (err) => onError?.(err)
      )
    );
  } else if (user.role === 'officer') {
    const qOfficer = user.district
      ? query(
          collection(db, 'notifications'),
          where('targetRole', '==', 'officer'),
          where('district', '==', user.district)
        )
      : query(collection(db, 'notifications'), where('targetRole', '==', 'officer'));
    const qDirect = query(collection(db, 'notifications'), where('recipientUid', '==', user.uid));

    unsubs.push(
      onSnapshot(
        qOfficer,
        (snap) => {
          snap.forEach((d) => byId.set(d.id, { id: d.id, ...d.data() } as AppNotification));
          emit();
        },
        (err) => onError?.(err)
      ),
      onSnapshot(
        qDirect,
        (snap) => {
          snap.forEach((d) => byId.set(d.id, { id: d.id, ...d.data() } as AppNotification));
          emit();
        },
        (err) => onError?.(err)
      )
    );
  } else if (user.role === 'teacher') {
    if (user.centreId) {
      const qCentre = query(
        collection(db, 'notifications'),
        where('centreId', '==', user.centreId),
        where('targetRole', 'in', ['teacher', 'all'])
      );
      unsubs.push(
        onSnapshot(
          qCentre,
          (snap) => {
            snap.forEach((d) => {
              const notif = { id: d.id, ...d.data() } as AppNotification;
              if (!notif.isConfidentialToTeacher && !notif.isPrivateToParent) {
                byId.set(d.id, notif);
              }
            });
            emit();
          },
          (err) => onError?.(err)
        )
      );
    }
    const qDirect = query(collection(db, 'notifications'), where('recipientUid', '==', user.uid));
    unsubs.push(
      onSnapshot(
        qDirect,
        (snap) => {
          snap.forEach((d) => {
            const notif = { id: d.id, ...d.data() } as AppNotification;
            if (!notif.isConfidentialToTeacher && !notif.isPrivateToParent) {
              byId.set(d.id, notif);
            }
          });
          emit();
        },
        (err) => onError?.(err)
      )
    );
  } else if (user.role === 'parent') {
    const linkedIds = user.linkedStudentIds || [];
    if (user.centreId) {
      const qCentre = query(
        collection(db, 'notifications'),
        where('centreId', '==', user.centreId),
        where('targetRole', 'in', ['parent', 'all'])
      );
      unsubs.push(
        onSnapshot(
          qCentre,
          (snap) => {
            snap.forEach((d) => {
              const notif = { id: d.id, ...d.data() } as AppNotification;
              const isAllowedType = [
                'stock_delivery',
                'meal_served',
                'attendance',
                'growth_alert',
                'system'
              ].includes(notif.type);
              if (
                isAllowedType &&
                !notif.isPrivateToParent &&
                (!notif.studentId || linkedIds.includes(notif.studentId))
              ) {
                byId.set(d.id, notif);
              }
            });
            emit();
          },
          (err) => onError?.(err)
        )
      );
    }
    const qDirect = query(collection(db, 'notifications'), where('recipientUid', '==', user.uid));
    unsubs.push(
      onSnapshot(
        qDirect,
        (snap) => {
          snap.forEach((d) => byId.set(d.id, { id: d.id, ...d.data() } as AppNotification));
          emit();
        },
        (err) => onError?.(err)
      )
    );
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}

export function isNotificationReadByUser(n: AppNotification, uid: string): boolean {
  if (!uid) return Boolean(n.isRead || n.read);
  if (n.readBy && n.readBy.includes(uid)) return true;
  if (n.recipientUid === uid || n.recipientUserId === uid) {
    return Boolean(n.isRead || n.read);
  }
  return false;
}
