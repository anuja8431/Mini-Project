import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  writeBatch
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, handleFirestoreError, OperationType } from '../firebase';
import { UserInvite, UserProfile, UserRole } from '../types';
import { addAuditLog } from './dataService';

export function subscribeToAllUsers(
  onData: (users: UserProfile[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'users'));
  return onSnapshot(
    q,
    (snap) => {
      const list: UserProfile[] = [];
      snap.forEach((d) => {
        list.push({ ...(d.data() as UserProfile), uid: d.id });
      });
      onData(list.sort((a, b) => a.email.localeCompare(b.email)));
    },
    (err) => {
      console.error('Users subscription error:', err);
      onError?.(err);
    }
  );
}

export function subscribeToUserInvites(
  onData: (invites: UserInvite[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'userInvites'));
  return onSnapshot(
    q,
    (snap) => {
      const list: UserInvite[] = [];
      snap.forEach((d) => {
        list.push({ ...(d.data() as UserInvite), id: d.id });
      });
      onData(list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
    },
    (err) => {
      console.error('Invites subscription error:', err);
      onError?.(err);
    }
  );
}

export interface UpsertInviteInput {
  email: string;
  displayName: string;
  assignedRole: UserRole;
  centreId?: string;
  centreName?: string;
  district?: string;
  linkedStudentIds?: string[];
  active?: boolean;
}

export async function createOrUpdateUserInvite(
  input: UpsertInviteInput,
  adminUid: string,
  adminEmail: string
): Promise<void> {
  const emailLower = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim();
  if (!emailLower || !emailLower.includes('@') || !displayName) {
    throw new Error('Valid Gmail address and full name are required.');
  }

  const now = new Date().toISOString();
  const payload = {
    inviteId: emailLower,
    email: emailLower,
    displayName,
    assignedRole: input.assignedRole,
    centreId: input.centreId || null,
    centreName: input.centreName || null,
    district: input.district || null,
    linkedStudentIds: Array.isArray(input.linkedStudentIds) ? input.linkedStudentIds : [],
    active: input.active ?? true,
    status: 'pending' as const,
    createdBy: adminUid,
    createdAt: now,
    updatedAt: now
  };

  try {
    try {
      const fn = httpsCallable<typeof payload, { invite: UserInvite }>(
        functions,
        'adminUpsertUserInvite'
      );
      await fn(payload);
    } catch (fnErr: unknown) {
      const code = (fnErr as { code?: string })?.code || '';
      if (code.includes('permission-denied') || code.includes('invalid-argument')) {
        throw fnErr;
      }
      await setDoc(doc(db, 'userInvites', emailLower), payload, { merge: true });
    }

    await addAuditLog({
      centreId: input.centreId || undefined,
      action: 'USER_INVITED',
      details: `Provisioned ${input.assignedRole} invitation for ${emailLower}`,
      collection: 'userInvites',
      documentId: emailLower,
      userId: adminUid,
      userEmail: adminEmail,
      userRole: 'admin',
      timestamp: now
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `userInvites/${emailLower}`);
  }
}

export async function deleteUserInvite(
  emailLower: string,
  adminUid: string,
  adminEmail: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userInvites', emailLower));
    await addAuditLog({
      action: 'USER_INVITE_DELETED',
      details: `Deleted pending invitation for ${emailLower}`,
      collection: 'userInvites',
      documentId: emailLower,
      userId: adminUid,
      userEmail: adminEmail,
      userRole: 'admin',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userInvites/${emailLower}`);
  }
}

export interface UpdateUserAssignmentInput {
  role?: UserRole;
  centreId?: string | null;
  centreName?: string | null;
  district?: string | null;
  linkedStudentIds?: string[];
  active?: boolean;
}

export async function updateUserAssignment(
  targetUser: UserProfile,
  updates: UpdateUserAssignmentInput,
  adminUid: string,
  adminEmail: string
): Promise<void> {
  const now = new Date().toISOString();
  const payload = {
    uid: targetUser.uid,
    ...(updates.role !== undefined ? { role: updates.role } : {}),
    ...(updates.centreId !== undefined ? { centreId: updates.centreId || null } : {}),
    ...(updates.centreName !== undefined ? { centreName: updates.centreName || null } : {}),
    ...(updates.district !== undefined ? { district: updates.district || null } : {}),
    ...(updates.linkedStudentIds !== undefined
      ? { linkedStudentIds: updates.linkedStudentIds }
      : {}),
    ...(updates.active !== undefined ? { active: updates.active } : {}),
    updatedAt: now
  };

  try {
    try {
      const fn = httpsCallable<typeof payload, { profile: UserProfile }>(
        functions,
        'adminUpdateUserAssignment'
      );
      await fn(payload);
    } catch (fnErr: unknown) {
      const code = (fnErr as { code?: string })?.code || '';
      if (code.includes('permission-denied') || code.includes('invalid-argument')) {
        throw fnErr;
      }
      const { uid: _uid, ...firestoreUpdates } = payload;
      await updateDoc(doc(db, 'users', targetUser.uid), firestoreUpdates);
    }

    // Sync parentUid on linked students when linkedStudentIds changes
    if (updates.linkedStudentIds) {
      const prevIds = new Set(targetUser.linkedStudentIds || []);
      const nextIds = new Set(updates.linkedStudentIds);
      const batch = writeBatch(db);
      let hasBatchOps = false;

      for (const sid of nextIds) {
        if (!prevIds.has(sid)) {
          batch.update(doc(db, 'students', sid), {
            parentUid: targetUser.uid,
            parentEmail: targetUser.email,
            updatedAt: now
          });
          hasBatchOps = true;
        }
      }
      for (const sid of prevIds) {
        if (!nextIds.has(sid)) {
          batch.update(doc(db, 'students', sid), {
            parentUid: '',
            updatedAt: now
          });
          hasBatchOps = true;
        }
      }
      if (hasBatchOps) {
        await batch.commit();
      }
    }

    // Sync assignedTeacherId / assignedTeacherName on centre when assigning a teacher
    const nextRole = updates.role || targetUser.role;
    const nextCentreId = updates.centreId !== undefined ? updates.centreId : targetUser.centreId;
    if (nextRole === 'teacher' && nextCentreId) {
      await updateDoc(doc(db, 'centres', nextCentreId), {
        assignedTeacherId: targetUser.uid,
        assignedTeacherName: targetUser.displayName,
        updatedAt: now
      }).catch(() => {});
    }

    await addAuditLog({
      centreId: updates.centreId || targetUser.centreId || undefined,
      action:
        updates.active !== undefined
          ? updates.active
            ? 'USER_ACTIVATED'
            : 'USER_DEACTIVATED'
          : 'USER_ASSIGNMENT_UPDATED',
      details: `Updated user ${targetUser.email}: role=${updates.role || targetUser.role}, active=${updates.active ?? targetUser.active}`,
      collection: 'users',
      documentId: targetUser.uid,
      userId: adminUid,
      userEmail: adminEmail,
      userRole: 'admin',
      timestamp: now
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
  }
}
