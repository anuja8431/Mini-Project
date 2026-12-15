import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentWritten, onDocumentCreated } from 'firebase-functions/v2/firestore';

const app = initializeApp();
const adminAuth = getAuth(app);

const DATABASE_ID = process.env.FIREBASE_DATABASE_ID || '(default)';

const db = DATABASE_ID === '(default)' ? getFirestore(app) : getFirestore(app, DATABASE_ID);
const BOOTSTRAPPED_ADMIN_EMAIL = 'pranalib2026@gmail.com';

type UserRole = 'admin' | 'teacher' | 'parent' | 'officer';

function isValidRole(role: unknown): role is UserRole {
  return role === 'admin' || role === 'teacher' || role === 'parent' || role === 'officer';
}

async function assertCallerIsAdmin(uid: string, tokenEmail?: string): Promise<void> {
  if (tokenEmail && tokenEmail.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return;
  }
  const userSnap = await db.collection('users').doc(uid).get();
  if (!userSnap.exists) {
    throw new HttpsError('permission-denied', 'Admin profile not found.');
  }
  const data = userSnap.data();
  if (!data || data.role !== 'admin' || data.active !== true) {
    throw new HttpsError('permission-denied', 'Only active administrators may perform this action.');
  }
}

/**
 * Provision or fetch an authenticated Google user's Firestore profile securely.
 * - Unknown Gmail accounts (not in users/{uid} or userInvites/{email}) are denied.
 * - Inactive accounts are returned with active=false and denied dashboard access.
 * - Updates Firebase Auth custom claims to mirror Firestore role, centreId, district, active.
 */
export const provisionAuthenticatedUser = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const email = (request.auth.token.email || '').trim().toLowerCase();
  const emailVerified = Boolean(request.auth.token.email_verified);

  if (!email || !emailVerified) {
    throw new HttpsError('permission-denied', 'A verified Google email address is required.');
  }

  const displayNameFromToken =
    typeof request.auth.token.name === 'string' && request.auth.token.name.trim()
      ? request.auth.token.name.trim()
      : email.split('@')[0];
  const photoURL =
    typeof request.auth.token.picture === 'string' ? request.auth.token.picture : undefined;

  const userRef = db.collection('users').doc(uid);
  const inviteRef = db.collection('userInvites').doc(email);

  const profile = await db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    const now = new Date().toISOString();

    if (userSnap.exists) {
      const existing = userSnap.data()!;
      const updates: Record<string, unknown> = { updatedAt: now };
      if (!existing.displayName && displayNameFromToken) updates.displayName = displayNameFromToken;
      if (photoURL && !existing.photoURL) updates.photoURL = photoURL;
      if (Object.keys(updates).length > 1) {
        tx.update(userRef, updates);
      }
      return { ...existing, ...updates, uid };
    }

    // Bootstrapped Superadmin first login
    if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
      const adminProfile: Record<string, unknown> = {
        uid,
        email,
        displayName: displayNameFromToken,
        role: 'admin' as UserRole,
        active: true,
        linkedStudentIds: [] as string[],
        createdAt: now,
        updatedAt: now,
        ...(photoURL ? { photoURL } : {})
      };
      tx.set(userRef, adminProfile);
      tx.set(db.collection('admins').doc(uid), { uid, email, createdAt: now });
      return adminProfile;
    }

    // Check pre-registered admin invitation
    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists) {
      throw new HttpsError(
        'permission-denied',
        `Gmail ${email} is not registered or invited in Yogya Aahar.`
      );
    }

    const invite = inviteSnap.data()!;
    if (!isValidRole(invite.assignedRole)) {
      throw new HttpsError('failed-precondition', 'Invitation has an invalid assigned role.');
    }

    const newProfile: Record<string, unknown> = {
      uid,
      email,
      displayName: invite.displayName || displayNameFromToken,
      role: invite.assignedRole,
      active: invite.active !== false,
      linkedStudentIds: Array.isArray(invite.linkedStudentIds) ? invite.linkedStudentIds : [],
      createdAt: now,
      updatedAt: now
    };
    if (invite.centreId) newProfile.centreId = invite.centreId;
    if (invite.centreName) newProfile.centreName = invite.centreName;
    if (invite.district) newProfile.district = invite.district;
    if (photoURL) newProfile.photoURL = photoURL;

    tx.set(userRef, newProfile);
    tx.update(inviteRef, {
      status: 'claimed',
      claimedByUid: uid,
      claimedAt: now,
      updatedAt: now
    });

    // If parent has linkedStudentIds, update parentUid on those student records
    if (invite.assignedRole === 'parent' && Array.isArray(invite.linkedStudentIds)) {
      for (const studentId of invite.linkedStudentIds) {
        if (typeof studentId === 'string' && studentId.trim()) {
          tx.update(db.collection('students').doc(studentId.trim()), {
            parentUid: uid,
            parentEmail: email,
            updatedAt: now
          });
        }
      }
    }

    return newProfile;
  });

  // Sync Firebase Auth Custom Claims
  await adminAuth.setCustomUserClaims(uid, {
    role: profile.role,
    active: Boolean(profile.active),
    centreId: profile.centreId || null,
    district: profile.district || null
  });

  return { profile };
});

/**
 * Admin-only callable to create/update a user invitation.
 */
export const adminUpsertUserInvite = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  await assertCallerIsAdmin(request.auth.uid, request.auth.token.email);

  const payload = request.data as Record<string, unknown>;
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const displayName = typeof payload.displayName === 'string' ? payload.displayName.trim() : '';
  const assignedRole = payload.assignedRole;

  if (!email || !email.includes('@') || !displayName || !isValidRole(assignedRole)) {
    throw new HttpsError('invalid-argument', 'Valid email, displayName, and assignedRole are required.');
  }

  const now = new Date().toISOString();
  const inviteRef = db.collection('userInvites').doc(email);
  const existing = await inviteRef.get();

  const inviteDoc: Record<string, unknown> = {
    inviteId: email,
    email,
    displayName,
    assignedRole,
    centreId: typeof payload.centreId === 'string' && payload.centreId ? payload.centreId : null,
    centreName: typeof payload.centreName === 'string' && payload.centreName ? payload.centreName : null,
    district: typeof payload.district === 'string' && payload.district ? payload.district : null,
    linkedStudentIds: Array.isArray(payload.linkedStudentIds) ? payload.linkedStudentIds : [],
    active: payload.active !== false,
    status: existing.exists ? existing.data()?.status || 'pending' : 'pending',
    createdBy: request.auth.uid,
    createdAt: existing.exists ? existing.data()?.createdAt || now : now,
    updatedAt: now
  };

  await inviteRef.set(inviteDoc, { merge: true });
  return { invite: inviteDoc };
});

/**
 * Admin-only callable to update an existing user's role, centre, district, linked children, or active status.
 */
export const adminUpdateUserAssignment = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  await assertCallerIsAdmin(request.auth.uid, request.auth.token.email);

  const payload = request.data as Record<string, unknown>;
  const targetUid = typeof payload.uid === 'string' ? payload.uid.trim() : '';
  if (!targetUid) {
    throw new HttpsError('invalid-argument', 'Target uid is required.');
  }

  const userRef = db.collection('users').doc(targetUid);
  const snap = await userRef.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'User profile not found.');
  }

  const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (isValidRole(payload.role)) updates.role = payload.role;
  if (typeof payload.active === 'boolean') updates.active = payload.active;
  if ('centreId' in payload) updates.centreId = payload.centreId || null;
  if ('centreName' in payload) updates.centreName = payload.centreName || null;
  if ('district' in payload) updates.district = payload.district || null;
  if (Array.isArray(payload.linkedStudentIds)) updates.linkedStudentIds = payload.linkedStudentIds;

  await userRef.update(updates);
  const updatedSnap = await userRef.get();
  const updated = updatedSnap.data()!;

  await adminAuth.setCustomUserClaims(targetUid, {
    role: updated.role,
    active: Boolean(updated.active),
    centreId: updated.centreId || null,
    district: updated.district || null
  });

  return { profile: updated };
});

/**
 * Firestore trigger: whenever users/{uid} changes (including direct Admin updates),
 * keep Firebase Auth Custom Claims synchronized automatically.
 */
export const onUserProfileWrite = onDocumentWritten(
  {
    document: 'users/{uid}',
    ...(DATABASE_ID !== '(default)' ? { database: DATABASE_ID } : {})
  },
  async (event) => {
    const uid = event.params.uid;
    const after = event.data?.after;
    if (!after || !after.exists) {
      await adminAuth.setCustomUserClaims(uid, null);
      return;
    }
    const data = after.data();
    if (!data) {
      await adminAuth.setCustomUserClaims(uid, null);
      return;
    }
    await adminAuth.setCustomUserClaims(uid, {
      role: data.role,
      active: Boolean(data.active),
      centreId: data.centreId || null,
      district: data.district || null
    });
  }
);

// ============================================================================
// Trusted Complaint & Grievance Routing Cloud Functions
// ============================================================================

type ComplaintStatus =
  | 'Submitted'
  | 'Acknowledged'
  | 'Under Review'
  | 'Action Required'
  | 'Escalated'
  | 'Resolved'
  | 'Closed';

const VALID_COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Acknowledged',
  'Under Review',
  'Action Required',
  'Escalated',
  'Resolved',
  'Closed'
];

const VALID_PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

async function getActiveAdminUids(): Promise<string[]> {
  const snap = await db
    .collection('users')
    .where('role', '==', 'admin')
    .where('active', '==', true)
    .get();
  return snap.docs.map((d) => d.id);
}

async function getAuthorizedOfficerUids(district?: string | null): Promise<string[]> {
  const snap = await db
    .collection('users')
    .where('role', '==', 'officer')
    .where('active', '==', true)
    .get();
  return snap.docs
    .filter((d) => {
      if (!district) return true;
      const dDistrict = d.data().district;
      return !dDistrict || String(dDistrict).toLowerCase() === String(district).toLowerCase();
    })
    .map((d) => d.id);
}

function buildComplaintSubmittedNotificationKeys(
  submittedByRole: UserRole,
  type: string
): { titleKey: string; messageKey: string; notifType: string } {
  if (submittedByRole === 'teacher') {
    if (type === 'stock_shortage') {
      return {
        titleKey: 'notifications.templates.teacherShortageTitle',
        messageKey: 'notifications.templates.teacherShortageMessage',
        notifType: 'stock_shortage'
      };
    }
    return {
      titleKey: 'notifications.templates.teacherComplaintTitle',
      messageKey: 'notifications.templates.teacherComplaintMessage',
      notifType: 'teacher_complaint'
    };
  }
  if (submittedByRole === 'parent') {
    return {
      titleKey: 'notifications.templates.parentGrievanceTitle',
      messageKey: 'notifications.templates.parentGrievanceMessage',
      notifType: 'parent_grievance'
    };
  }
  return {
    titleKey: 'notifications.templates.adminEscalationTitle',
    messageKey: 'notifications.templates.adminEscalationMessage',
    notifType: 'admin_escalation'
  };
}

/**
 * Trusted server-side callable to submit a complaint/shortage/escalation
 * and atomically create history + role-isolated notifications in a single transaction.
 */
export const submitComplaint = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const userSnap = await db.collection('users').doc(uid).get();
  if (!userSnap.exists) {
    throw new HttpsError('permission-denied', 'User profile not found.');
  }
  const user = userSnap.data()!;
  if (user.active !== true || !isValidRole(user.role)) {
    throw new HttpsError('permission-denied', 'Account is inactive or has an invalid role.');
  }
  if (user.role === 'officer') {
    throw new HttpsError('permission-denied', 'Officers cannot submit initial complaints.');
  }

  const payload = (request.data || {}) as Record<string, unknown>;
  const category = typeof payload.category === 'string' ? payload.category.trim() : '';
  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const description = typeof payload.description === 'string' ? payload.description.trim() : '';
  const priority =
    typeof payload.priority === 'string' &&
    (VALID_PRIORITIES as readonly string[]).includes(payload.priority)
      ? payload.priority
      : 'medium';

  if (!category || !title || !description) {
    throw new HttpsError('invalid-argument', 'Category, title, and description are required.');
  }

  let centreId = '';
  let centreName = '';
  let district: string | undefined;
  let relatedChildId: string | undefined;
  let relatedChildName: string | undefined;
  let complaintType = typeof payload.type === 'string' ? payload.type : 'teacher_complaint';
  let assignedToRole: 'admin' | 'officer' = 'admin';
  let escalatedToOfficer = false;
  let status: ComplaintStatus = 'Submitted';
  let isPrivateToParent = false;
  let isConfidentialToTeacher = false;

  if (user.role === 'teacher') {
    if (!user.centreId) {
      throw new HttpsError('failed-precondition', 'Teacher has no assigned centre.');
    }
    centreId = String(user.centreId);
    const centreSnap = await db.collection('centres').doc(centreId).get();
    centreName = centreSnap.exists ? String(centreSnap.data()!.name) : String(user.centreName || centreId);
    district = centreSnap.exists ? centreSnap.data()!.district : user.district;
    complaintType = payload.type === 'stock_shortage' ? 'stock_shortage' : 'teacher_complaint';
  } else if (user.role === 'parent') {
    if (!user.centreId) {
      throw new HttpsError('failed-precondition', 'Parent has no assigned centre.');
    }
    centreId = String(user.centreId);
    const linkedIds = Array.isArray(user.linkedStudentIds) ? (user.linkedStudentIds as string[]) : [];
    const requestedChildId =
      typeof payload.relatedChildId === 'string' ? payload.relatedChildId.trim() : '';

    if (requestedChildId) {
      const studentSnap = await db.collection('students').doc(requestedChildId).get();
      if (!studentSnap.exists) {
        throw new HttpsError('not-found', 'Selected child record not found.');
      }
      const student = studentSnap.data()!;
      if (student.parentUid !== uid && !linkedIds.includes(requestedChildId)) {
        throw new HttpsError('permission-denied', 'Child is not linked to this parent account.');
      }
      relatedChildId = requestedChildId;
      relatedChildName = String(student.name || '');
      centreId = String(student.centreId || centreId);
    }

    const centreSnap = await db.collection('centres').doc(centreId).get();
    centreName = centreSnap.exists ? String(centreSnap.data()!.name) : String(user.centreName || centreId);
    district = centreSnap.exists ? centreSnap.data()!.district : user.district;
    complaintType = 'parent_grievance';
    isPrivateToParent = true;
    isConfidentialToTeacher = true;
  } else if (user.role === 'admin') {
    centreId = typeof payload.centreId === 'string' && payload.centreId.trim() ? payload.centreId.trim() : 'CENTRAL';
    if (centreId !== 'CENTRAL') {
      const centreSnap = await db.collection('centres').doc(centreId).get();
      if (!centreSnap.exists) {
        throw new HttpsError('not-found', 'Selected centre not found.');
      }
      centreName = String(centreSnap.data()!.name);
      district = centreSnap.data()!.district;
    } else {
      centreName = 'Central / Multi-Centre';
      district = typeof payload.district === 'string' ? payload.district.trim() : undefined;
    }
    complaintType = 'admin_escalation';
    escalatedToOfficer = payload.escalatedToOfficer !== false;
    assignedToRole = escalatedToOfficer ? 'officer' : 'admin';
    status = escalatedToOfficer ? 'Escalated' : 'Submitted';
  }

  const now = new Date().toISOString();
  const complaintRef = db.collection('complaints').doc();
  const complaintId = complaintRef.id;
  const historyRef = db.collection('complaintHistory').doc();

  const recipientUids =
    assignedToRole === 'officer'
      ? await getAuthorizedOfficerUids(district)
      : await getActiveAdminUids();

  const complaintDoc: Record<string, unknown> = {
    complaintId,
    type: complaintType,
    category,
    title,
    description,
    submittedBy: uid,
    submittedByName: String(user.displayName || user.email || 'User'),
    submittedByRole: user.role,
    centreId,
    centreName,
    assignedToRole,
    escalatedToOfficer,
    priority,
    status,
    isPrivateToParent,
    isConfidentialToTeacher,
    notificationsDispatched: true,
    createdAt: now,
    updatedAt: now
  };
  if (district) complaintDoc.district = district;
  if (relatedChildId) complaintDoc.relatedChildId = relatedChildId;
  if (relatedChildName) complaintDoc.relatedChildName = relatedChildName;
  if (typeof payload.stockItem === 'string' && payload.stockItem.trim()) {
    complaintDoc.stockItem = payload.stockItem.trim();
  }
  if (typeof payload.availableQuantity === 'number' && Number.isFinite(payload.availableQuantity)) {
    complaintDoc.availableQuantity = payload.availableQuantity;
  }
  if (typeof payload.requiredQuantity === 'number' && Number.isFinite(payload.requiredQuantity)) {
    complaintDoc.requiredQuantity = payload.requiredQuantity;
  }
  if (typeof payload.unit === 'string' && payload.unit.trim()) {
    complaintDoc.unit = payload.unit.trim();
  }
  if (typeof payload.attachmentName === 'string' && payload.attachmentName.trim()) {
    complaintDoc.attachmentName = payload.attachmentName.trim();
  }
  if (typeof payload.escalationReason === 'string' && payload.escalationReason.trim()) {
    complaintDoc.escalationReason = payload.escalationReason.trim();
  }

  const { titleKey, messageKey, notifType } = buildComplaintSubmittedNotificationKeys(
    user.role,
    complaintType
  );

  await db.runTransaction(async (tx) => {
    tx.set(complaintRef, complaintDoc);
    tx.set(historyRef, {
      complaintId,
      centreId,
      ...(district ? { district } : {}),
      previousStatus: null,
      newStatus: status,
      actionNote:
        user.role === 'admin' && complaintDoc.escalationReason
          ? String(complaintDoc.escalationReason)
          : description.slice(0, 300),
      isInternalNote: false,
      updatedBy: uid,
      updatedByName: String(user.displayName || user.email || 'User'),
      updatedByRole: user.role,
      createdAt: now
    });

    const targets = recipientUids.length > 0 ? recipientUids : ['ROLE_BROADCAST'];
    for (const targetUid of targets) {
      const isBroadcast = targetUid === 'ROLE_BROADCAST';
      const notifId = isBroadcast
        ? `notif_${complaintId}_created_${assignedToRole}`
        : `notif_${complaintId}_created_${targetUid}`;
      const notifRef = db.collection('notifications').doc(notifId);
      tx.set(notifRef, {
        notificationId: notifId,
        ...(isBroadcast ? {} : { recipientUid: targetUid, recipientUserId: targetUid }),
        targetRole: assignedToRole,
        recipientRole: assignedToRole,
        centreId,
        centreName,
        ...(district ? { district } : {}),
        complaintId,
        type: notifType,
        category,
        priority,
        title,
        message: isPrivateToParent
          ? `Confidential grievance submitted at ${centreName} (${category}).`
          : description.slice(0, 280),
        titleKey,
        messageKey,
        messageParams: {
          reporterName: String(user.displayName || user.email || 'User'),
          centreName,
          centreId,
          category,
          priority,
          status,
          complaintId,
          stockItem: String(complaintDoc.stockItem || ''),
          availableQty:
            typeof complaintDoc.availableQuantity === 'number' ? complaintDoc.availableQuantity : '',
          requiredQty:
            typeof complaintDoc.requiredQuantity === 'number' ? complaintDoc.requiredQuantity : '',
          unit: String(complaintDoc.unit || ''),
          childName: relatedChildName || ''
        },
        read: false,
        isRead: false,
        readBy: [],
        isConfidentialToTeacher,
        isPrivateToParent,
        isSensitive: isPrivateToParent,
        createdBy: uid,
        createdAt: now
      });
    }
  });

  return { complaintId, status };
});

/**
 * Trusted server-side callable for Admin / Government Officer to update complaint status,
 * add action notes, escalate, or resolve, and atomically notify authorized recipients.
 */
export const updateComplaintStatus = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const userSnap = await db.collection('users').doc(uid).get();
  if (!userSnap.exists) {
    throw new HttpsError('permission-denied', 'User profile not found.');
  }
  const actor = userSnap.data()!;
  if (actor.active !== true || (actor.role !== 'admin' && actor.role !== 'officer')) {
    throw new HttpsError(
      'permission-denied',
      'Only active Administrators or Government Officers may update complaint statuses.'
    );
  }

  const payload = (request.data || {}) as Record<string, unknown>;
  const complaintId = typeof payload.complaintId === 'string' ? payload.complaintId.trim() : '';
  const newStatus = payload.newStatus as ComplaintStatus;
  const actionNote = typeof payload.actionNote === 'string' ? payload.actionNote.trim() : '';
  const isInternalNote = payload.isInternalNote === true;
  const notifyReporter = payload.notifyReporter !== false && !isInternalNote;
  const escalationReason =
    typeof payload.escalationReason === 'string' ? payload.escalationReason.trim() : '';
  const additionalInfoRequested =
    typeof payload.additionalInfoRequested === 'string'
      ? payload.additionalInfoRequested.trim()
      : '';
  const resolutionDetails =
    typeof payload.resolutionDetails === 'string' ? payload.resolutionDetails.trim() : '';

  if (!complaintId || !VALID_COMPLAINT_STATUSES.includes(newStatus) || !actionNote) {
    throw new HttpsError(
      'invalid-argument',
      'complaintId, valid newStatus, and actionNote are required.'
    );
  }

  const complaintRef = db.collection('complaints').doc(complaintId);
  const complaintSnap = await complaintRef.get();
  if (!complaintSnap.exists) {
    throw new HttpsError('not-found', 'Complaint not found.');
  }
  const existing = complaintSnap.data()!;

  if (
    actor.role === 'officer' &&
    actor.district &&
    existing.district &&
    String(actor.district).toLowerCase() !== String(existing.district).toLowerCase()
  ) {
    throw new HttpsError('permission-denied', 'Officer jurisdiction mismatch for this centre.');
  }

  const now = new Date().toISOString();
  const historyRef = db.collection('complaintHistory').doc();
  const adminUids = await getActiveAdminUids();
  const officerUids =
    newStatus === 'Escalated' ? await getAuthorizedOfficerUids(existing.district) : [];

  await db.runTransaction(async (tx) => {
    const updates: Record<string, unknown> = {
      status: newStatus,
      updatedAt: now
    };
    if (!isInternalNote) {
      updates.latestActionNote = actionNote;
    } else {
      updates.internalNotes = actionNote;
    }
    if (newStatus === 'Escalated') {
      updates.escalatedToOfficer = true;
      updates.assignedToRole = 'officer';
      if (escalationReason) updates.escalationReason = escalationReason;
    }
    if (additionalInfoRequested) updates.additionalInfoRequested = additionalInfoRequested;
    if (resolutionDetails) updates.resolutionDetails = resolutionDetails;

    tx.update(complaintRef, updates);
    tx.set(historyRef, {
      complaintId,
      centreId: existing.centreId,
      ...(existing.district ? { district: existing.district } : {}),
      previousStatus: existing.status,
      newStatus,
      actionNote,
      isInternalNote,
      updatedBy: uid,
      updatedByName: String(actor.displayName || actor.email || 'Official'),
      updatedByRole: actor.role,
      createdAt: now
    });

    // 1. If escalated by Admin -> notify authorized district officers
    if (newStatus === 'Escalated') {
      const targets = officerUids.length > 0 ? officerUids : ['ROLE_BROADCAST'];
      for (const targetUid of targets) {
        const isBroadcast = targetUid === 'ROLE_BROADCAST';
        const notifId = isBroadcast
          ? `notif_${complaintId}_${historyRef.id}_officer`
          : `notif_${complaintId}_${historyRef.id}_${targetUid}`;
        tx.set(db.collection('notifications').doc(notifId), {
          notificationId: notifId,
          ...(isBroadcast ? {} : { recipientUid: targetUid, recipientUserId: targetUid }),
          targetRole: 'officer',
          recipientRole: 'officer',
          centreId: existing.centreId,
          centreName: existing.centreName,
          ...(existing.district ? { district: existing.district } : {}),
          complaintId,
          type: 'admin_escalation',
          category: existing.category,
          priority: existing.priority,
          title: `Escalated Case: ${existing.centreName}`,
          message: actionNote.slice(0, 280),
          titleKey: 'notifications.templates.adminEscalationTitle',
          messageKey: 'notifications.templates.adminEscalationMessage',
          messageParams: {
            centreName: existing.centreName,
            category: existing.category,
            priority: existing.priority,
            complaintId,
            status: newStatus
          },
          read: false,
          isRead: false,
          readBy: [],
          isConfidentialToTeacher: Boolean(existing.isConfidentialToTeacher),
          isPrivateToParent: Boolean(existing.isPrivateToParent),
          isSensitive: Boolean(existing.isPrivateToParent),
          createdBy: uid,
          createdAt: now
        });
      }
    }

    // 2. If updated by Officer -> notify relevant Admin(s)
    if (actor.role === 'officer') {
      const targets = adminUids.length > 0 ? adminUids : ['ROLE_BROADCAST'];
      for (const targetUid of targets) {
        const isBroadcast = targetUid === 'ROLE_BROADCAST';
        const notifId = isBroadcast
          ? `notif_${complaintId}_${historyRef.id}_admin`
          : `notif_${complaintId}_${historyRef.id}_${targetUid}`;
        tx.set(db.collection('notifications').doc(notifId), {
          notificationId: notifId,
          ...(isBroadcast ? {} : { recipientUid: targetUid, recipientUserId: targetUid }),
          targetRole: 'admin',
          recipientRole: 'admin',
          centreId: existing.centreId,
          centreName: existing.centreName,
          ...(existing.district ? { district: existing.district } : {}),
          complaintId,
          type: 'officer_update',
          category: existing.category,
          priority: existing.priority,
          title: `Officer Update (${newStatus}): ${existing.centreName}`,
          message: actionNote.slice(0, 280),
          titleKey: 'notifications.templates.officerUpdateTitle',
          messageKey: 'notifications.templates.officerUpdateMessage',
          messageParams: {
            actorName: String(actor.displayName || actor.email || 'Officer'),
            centreName: existing.centreName,
            status: newStatus,
            complaintId
          },
          read: false,
          isRead: false,
          readBy: [],
          isConfidentialToTeacher: Boolean(existing.isConfidentialToTeacher),
          isPrivateToParent: Boolean(existing.isPrivateToParent),
          isSensitive: Boolean(existing.isPrivateToParent),
          createdBy: uid,
          createdAt: now
        });
      }
    }

    // 3. Notify original reporter when non-internal and reporter != actor
    if (notifyReporter && existing.submittedBy && existing.submittedBy !== uid) {
      const reporterNotifId = `notif_${complaintId}_${historyRef.id}_reporter_${existing.submittedBy}`;
      tx.set(db.collection('notifications').doc(reporterNotifId), {
        notificationId: reporterNotifId,
        recipientUid: existing.submittedBy,
        recipientUserId: existing.submittedBy,
        targetRole: 'direct',
        recipientRole: existing.submittedByRole,
        centreId: existing.centreId,
        centreName: existing.centreName,
        ...(existing.district ? { district: existing.district } : {}),
        complaintId,
        type: 'status_update',
        category: existing.category,
        priority: existing.priority,
        title: `Complaint Status Updated: ${newStatus}`,
        message: actionNote.slice(0, 280),
        titleKey: 'notifications.templates.statusUpdateTitle',
        messageKey: 'notifications.templates.statusUpdateMessage',
        messageParams: {
          centreName: existing.centreName,
          status: newStatus,
          complaintId
        },
        read: false,
        isRead: false,
        readBy: [],
        isConfidentialToTeacher: Boolean(existing.isConfidentialToTeacher),
        isPrivateToParent: Boolean(existing.isPrivateToParent),
        isSensitive: Boolean(existing.isPrivateToParent),
        createdBy: uid,
        createdAt: now
      });
    }
  });

  return { complaintId, status: newStatus, historyId: historyRef.id };
});

/**
 * Safety-net Firestore trigger: if a complaint is inserted directly into `complaints/{complaintId}`
 * without `notificationsDispatched: true`, create deterministic notifications for authorized recipients.
 */
export const onComplaintCreated = onDocumentCreated(
  {
    document: 'complaints/{complaintId}',
    ...(DATABASE_ID !== '(default)' ? { database: DATABASE_ID } : {})
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data();
    if (!data || data.notificationsDispatched === true) {
      return;
    }

    const complaintId = event.params.complaintId;
    const targetRole: 'admin' | 'officer' = data.assignedToRole === 'officer' ? 'officer' : 'admin';
    const recipients =
      targetRole === 'officer'
        ? await getAuthorizedOfficerUids(data.district)
        : await getActiveAdminUids();

    const { titleKey, messageKey, notifType } = buildComplaintSubmittedNotificationKeys(
      data.submittedByRole,
      data.type
    );
    const now = new Date().toISOString();
    const batch = db.batch();

    for (const targetUid of recipients) {
      const notifId = `notif_${complaintId}_created_${targetUid}`;
      const ref = db.collection('notifications').doc(notifId);
      batch.set(
        ref,
        {
          notificationId: notifId,
          recipientUid: targetUid,
          recipientUserId: targetUid,
          targetRole,
          recipientRole: targetRole,
          centreId: data.centreId,
          centreName: data.centreName,
          ...(data.district ? { district: data.district } : {}),
          complaintId,
          type: notifType,
          category: data.category,
          priority: data.priority || 'medium',
          title: data.title,
          message: data.isPrivateToParent
            ? `Confidential grievance submitted at ${data.centreName}.`
            : String(data.description || '').slice(0, 280),
          titleKey,
          messageKey,
          messageParams: {
            reporterName: String(data.submittedByName || 'User'),
            centreName: String(data.centreName || ''),
            centreId: String(data.centreId || ''),
            category: String(data.category || ''),
            priority: String(data.priority || 'medium'),
            status: String(data.status || 'Submitted'),
            complaintId
          },
          read: false,
          isRead: false,
          readBy: [],
          isConfidentialToTeacher: Boolean(data.isConfidentialToTeacher),
          isPrivateToParent: Boolean(data.isPrivateToParent),
          isSensitive: Boolean(data.isPrivateToParent),
          createdBy: data.submittedBy,
          createdAt: now
        },
        { merge: true }
      );
    }

    batch.update(snap.ref, { notificationsDispatched: true });
    await batch.commit();
  }
);
