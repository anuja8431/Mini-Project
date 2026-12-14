import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';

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
