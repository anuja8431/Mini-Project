/**
 * Type declarations for Firebase modular SDK v9+.
 * Provides type declarations for the auth, firestore, and functions modules.
 */

import { Firestore } from '@firebase/firestore-types';

export interface User {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
  phoneNumber: string | null;
  isAnonymous: boolean;
  tenantId: string | null;
  providerData: any[];
  metadata: { creationTime: string | null; lastSignInTime: string | null };
  refreshToken: string;
  getIdToken(forceRefresh?: boolean): Promise<string>;
  getIdTokenResult(forceRefresh?: boolean): Promise<any>;
  reload(): Promise<void>;
  toJSON(): Object;
}

export interface UserInfo {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
  email: string | null;
  phoneNumber: string | null;
  providerId: string;
}

export interface IdTokenResult {
  token: string;
  authTime: string | null;
  issuedAtTime: string | null;
  expirationTime: string | null;
  signInProvider: string | null;
  claims: { [key: string]: any };
  signInSecondFactor: string | null;
}

export interface AuthCredential {
  providerId: string;
  signInMethod: string | null;
}

export class GoogleAuthProvider {
  static providerId: string;
  constructor();
  setCustomParameters(params: { [key: string]: string }): this;
  addScope(scope: string): this;
}

export interface UserCredential {
  user: User | null;
  credential: AuthCredential | null;
}

export interface Auth {
  currentUser: User | null;
  languageCode: string | null;
  tenantId: string | null;
  settings: any;
  emulatorConfig: any;
}

export interface Unsubscribe {
  (): void;
}

export type Observer<T> =
  | { next?: (value: T) => void; error?: (error: Error) => void; complete?: () => void }
  | ((value: T) => void);

export function getAuth(app?: any): Auth;
export function signInWithPopup(auth: Auth, provider: any): Promise<UserCredential>;
export function signInWithEmailAndPassword(auth: Auth, email: string, password: string): Promise<UserCredential>;
export function createUserWithEmailAndPassword(auth: Auth, email: string, password: string): Promise<UserCredential>;
export function signOut(auth: Auth): Promise<void>;
export function onAuthStateChanged(
  auth: Auth,
  nextOrObserver: Observer<User> | ((user: User | null) => void)
): Unsubscribe;

export interface DocumentReference {
  id: string;
  path: string;
}

export interface CollectionReference {
  id: string;
  path: string;
  ref: CollectionReference;
}

export interface DocumentSnapshot {
  exists(): boolean;
  data(): any;
  id: string;
  ref: DocumentReference;
}

export interface QuerySnapshot {
  forEach(callback: (result: DocumentSnapshot) => void): void;
  docs: DocumentSnapshot[];
  empty: boolean;
  size: number;
}

export interface Query {
  ref: CollectionReference;
}

export interface QueryConstraint {
  type: 'where' | 'orderBy' | 'limit';
}

export type WhereFilterOp =
  | '<'
  | '<='
  | '=='
  | '>='
  | '>'
  | 'array-contains'
  | 'in'
  | 'array-contains-any';

export interface Transaction {
  get(document: DocumentReference): Promise<DocumentSnapshot>;
  set(document: DocumentReference, data: any, options?: SetOptions): Transaction;
  update(document: DocumentReference, data: any): Transaction;
  delete(document: DocumentReference): Transaction;
}

export interface WriteBatch {
  set(document: DocumentReference, data: any, options?: SetOptions): WriteBatch;
  update(document: DocumentReference, data: any): WriteBatch;
  delete(document: DocumentReference): WriteBatch;
  commit(): Promise<void>;
}

export interface SetOptions {
  merge?: boolean;
}

export function getFirestore(app: any, databaseId?: string): Firestore;
export function doc(db: Firestore, path: string | CollectionReference, ...pathSegments: string[]): DocumentReference;
export function doc(ref: CollectionReference): DocumentReference;
export function collection(db: Firestore, path: string, ...pathSegments: string[]): CollectionReference;
export function getDoc(document: DocumentReference): Promise<DocumentSnapshot>;
export function getDocFromServer(document: DocumentReference): Promise<DocumentSnapshot>;
export function setDoc(document: DocumentReference, data: any, options?: SetOptions): Promise<void>;
export function updateDoc(document: DocumentReference, data: any): Promise<void>;
export function deleteDoc(document: DocumentReference): Promise<void>;
export function addDoc(document: CollectionReference, data: any): Promise<DocumentReference>;
export function query(collection: CollectionReference, ...queryConstraints: QueryConstraint[]): Query;
export function where(field: string, op: WhereFilterOp, value: any): QueryConstraint;
export function orderBy(field: string, direction?: 'asc' | 'desc'): QueryConstraint;
export function limit(n: number): QueryConstraint;
export function runTransaction(db: Firestore, updateFunction: (transaction: Transaction) => any): Promise<any>;
export function writeBatch(db: Firestore): WriteBatch;
export function serverTimestamp(): any;
export function arrayUnion(...elements: any[]): any;
export function arrayRemove(...elements: any[]): any;
export function onSnapshot(query: Query, observer: any): Unsubscribe;
export function onSnapshot(
  query: Query,
  next: (snapshot: QuerySnapshot) => void,
  error?: (e: Error) => void
): Unsubscribe;
export function onSnapshot(
  docRef: DocumentReference,
  next: (snapshot: DocumentSnapshot) => void,
  error?: (e: Error) => void
): Unsubscribe;
export function getDocs(query: Query): Promise<QuerySnapshot>;

export interface Functions {
  app: any;
  region: string;
}

export interface HttpsCallableResult<ResponseData = unknown> {
  readonly data: ResponseData;
}

export type HttpsCallable<RequestData = unknown, ResponseData = unknown> = (
  data?: RequestData
) => Promise<HttpsCallableResult<ResponseData>>;

export function getFunctions(app?: any, regionOrCustomDomain?: string): Functions;
export function httpsCallable<RequestData = unknown, ResponseData = unknown>(
  functionsInstance: Functions,
  name: string
): HttpsCallable<RequestData, ResponseData>;

declare module 'firebase/auth' {
  export { User, GoogleAuthProvider, UserCredential, Auth, Unsubscribe, Observer };
  export function getAuth(app?: any): Auth;
  export function signInWithPopup(auth: Auth, provider: any): Promise<UserCredential>;
  export function signInWithEmailAndPassword(auth: Auth, email: string, password: string): Promise<UserCredential>;
  export function createUserWithEmailAndPassword(auth: Auth, email: string, password: string): Promise<UserCredential>;
  export function signOut(auth: Auth): Promise<void>;
  export function onAuthStateChanged(
    auth: Auth,
    nextOrObserver: Observer<User> | ((user: User | null) => void)
  ): Unsubscribe;
}

declare module 'firebase/firestore' {
  export {
    Firestore,
    DocumentReference,
    CollectionReference,
    DocumentSnapshot,
    QuerySnapshot,
    Query,
    QueryConstraint,
    Transaction,
    WriteBatch,
    SetOptions
  };
  export function getFirestore(app: any, databaseId?: string): Firestore;
  export function doc(db: Firestore, path: string | CollectionReference, ...pathSegments: string[]): DocumentReference;
  export function doc(ref: CollectionReference): DocumentReference;
  export function collection(db: Firestore, path: string, ...pathSegments: string[]): CollectionReference;
  export function getDoc(document: DocumentReference): Promise<DocumentSnapshot>;
  export function getDocFromServer(document: DocumentReference): Promise<DocumentSnapshot>;
  export function setDoc(document: DocumentReference, data: any, options?: SetOptions): Promise<void>;
  export function updateDoc(document: DocumentReference, data: any): Promise<void>;
  export function deleteDoc(document: DocumentReference): Promise<void>;
  export function addDoc(document: CollectionReference, data: any): Promise<DocumentReference>;
  export function query(collection: CollectionReference, ...queryConstraints: QueryConstraint[]): Query;
  export function where(field: string, op: WhereFilterOp, value: any): QueryConstraint;
  export function orderBy(field: string, direction?: 'asc' | 'desc'): QueryConstraint;
  export function limit(n: number): QueryConstraint;
  export function runTransaction(db: Firestore, updateFunction: (transaction: Transaction) => any): Promise<any>;
  export function writeBatch(db: Firestore): WriteBatch;
  export function serverTimestamp(): any;
  export function arrayUnion(...elements: any[]): any;
  export function arrayRemove(...elements: any[]): any;
  export function onSnapshot(query: Query, observer: any): Unsubscribe;
  export function onSnapshot(
    query: Query,
    next: (snapshot: QuerySnapshot) => void,
    error?: (e: Error) => void
  ): Unsubscribe;
  export function onSnapshot(
    docRef: DocumentReference,
    next: (snapshot: DocumentSnapshot) => void,
    error?: (e: Error) => void
  ): Unsubscribe;
  export function getDocs(query: Query): Promise<QuerySnapshot>;
}

declare module 'firebase/functions' {
  export { Functions, HttpsCallable, HttpsCallableResult };
  export function getFunctions(app?: any, regionOrCustomDomain?: string): Functions;
  export function httpsCallable<RequestData = unknown, ResponseData = unknown>(
    functionsInstance: Functions,
    name: string
  ): HttpsCallable<RequestData, ResponseData>;
}
