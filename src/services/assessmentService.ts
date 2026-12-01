import { doc, onSnapshot, where } from 'firebase/firestore';
import {
  auth,
  db,
  deleteDocFromFirestore,
  saveDocToFirestore,
  sanitizeForFirestore,
  subscribeToFirestoreCollection
} from './firebaseDbService';
import { PhysicalAssessmentData, Student, SystemUser } from '../types';

export interface AssessmentSubRecord<T = any> {
  id: string;
  moduleKey: string;
  studentId: string;
  studentUserId?: string;
  companyId?: string;
  empresaId?: string;
  payload: T;
  updatedAt: string;
}

export function sanitizeIdSegment(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '_');
  return cleaned || 'default';
}

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/**
 * Generates a Firestore-safe document ID guaranteed to match `^[a-zA-Z0-9_\-]+$` and <= 128 chars.
 */
export function makeSafeDocId(...parts: string[]): string {
  const raw = parts.map(sanitizeIdSegment).join('__');
  if (raw.length <= 128) return raw;
  const hash = simpleHash(raw);
  return `${raw.slice(0, 128 - hash.length - 2)}__${hash}`;
}

export function resolveActiveTenantContext(currentUser?: SystemUser | null): {
  companyId: string;
  isMaster: boolean;
} {
  let user = currentUser || null;
  if (!user && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem('vbsport_active_user');
      if (raw) user = JSON.parse(raw);
    } catch {
      // Ignore parse error
    }
  }
  const email = (user?.email || auth?.currentUser?.email || '').trim().toLowerCase();
  const isMaster =
    email === 'glprofit.adm@gmail.com' || user?.role === 'admin' || (user as any)?.isMasterAdmin === true;
  const companyId =
    user?.companyId ||
    user?.empresaId ||
    (isMaster ? 'matriz-gl-pro-fit' : '');
  return { companyId, isMaster };
}

export function buildAssessmentSubRecordId(
  moduleKey: string,
  studentId: string,
  companyId?: string
): string {
  const resolvedCompany = companyId || resolveActiveTenantContext().companyId || 'matriz-gl-pro-fit';
  return makeSafeDocId(resolvedCompany, moduleKey, studentId || 'global');
}

export function subscribeAssessmentSubRecord<T = any>(
  moduleKey: string,
  studentId: string,
  onData: (payload: T | null, record?: AssessmentSubRecord<T>) => void,
  options?: { companyId?: string; localStorageKey?: string }
): () => void {
  if (!auth?.currentUser || !studentId || studentId === 'std-empty') {
    return () => {};
  }

  const docId = buildAssessmentSubRecordId(moduleKey, studentId, options?.companyId);
  const docRef = doc(db, 'assessment_sub_records', docId);

  const unsub = onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as AssessmentSubRecord<T>;
      if (data && data.payload !== undefined) {
        if (options?.localStorageKey && typeof localStorage !== 'undefined') {
          try {
            localStorage.setItem(options.localStorageKey, JSON.stringify(data.payload));
          } catch {
            // Ignore local cache write errors
          }
        }
        onData(data.payload, data);
      }
    },
    (err) => {
      console.warn(`[assessmentService] Snapshot warning for ${moduleKey}/${studentId}:`, err?.message || err);
    }
  );

  return unsub;
}

export async function saveAssessmentSubRecord<T = any>(
  moduleKey: string,
  studentOrId: Student | string,
  payload: T,
  options?: { companyId?: string; localStorageKey?: string }
): Promise<void> {
  const studentId = typeof studentOrId === 'string' ? studentOrId : studentOrId?.id || 'global';
  if (!studentId || studentId === 'std-empty') return;

  if (options?.localStorageKey && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(options.localStorageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  if (!auth?.currentUser) return;

  const tenant = resolveActiveTenantContext();
  const studentObj = typeof studentOrId === 'object' ? studentOrId : undefined;
  const companyId =
    options?.companyId ||
    studentObj?.companyId ||
    studentObj?.empresaId ||
    tenant.companyId ||
    'matriz-gl-pro-fit';

  const docId = buildAssessmentSubRecordId(moduleKey, studentId, companyId);
  const record: AssessmentSubRecord<T> = sanitizeForFirestore({
    id: docId,
    moduleKey,
    studentId,
    ...(studentObj?.registeredUserId ? { studentUserId: studentObj.registeredUserId } : {}),
    companyId,
    empresaId: companyId,
    payload,
    updatedAt: new Date().toISOString()
  });

  try {
    await saveDocToFirestore('assessment_sub_records', record);
  } catch (err) {
    console.warn(`[assessmentService] Failed saving ${moduleKey}/${studentId} to Firestore:`, err);
  }
}

export async function deleteAssessmentSubRecord(
  moduleKey: string,
  studentId: string,
  options?: { companyId?: string; localStorageKey?: string }
): Promise<void> {
  if (!studentId || studentId === 'std-empty') return;

  if (options?.localStorageKey && typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(options.localStorageKey);
    } catch {
      // Ignore
    }
  }

  if (!auth?.currentUser) return;
  const docId = buildAssessmentSubRecordId(moduleKey, studentId, options?.companyId);
  try {
    await deleteDocFromFirestore('assessment_sub_records', docId);
  } catch (err) {
    console.warn(`[assessmentService] Failed deleting ${moduleKey}/${studentId} from Firestore:`, err);
  }
}

export function subscribePhysicalAssessments(
  onData: (assessments: PhysicalAssessmentData[]) => void,
  options?: { companyId?: string; isMaster?: boolean; studentUserId?: string }
): () => void {
  if (!auth?.currentUser) return () => {};

  const constraints = options?.studentUserId
    ? [where('studentUserId', '==', options.studentUserId)]
    : !options?.isMaster && options?.companyId
    ? [where('companyId', '==', options.companyId)]
    : undefined;

  return subscribeToFirestoreCollection<PhysicalAssessmentData>(
    'physical_assessments',
    (items) => {
      const sorted = [...(items || [])].sort(
        (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
      );
      onData(sorted);
    },
    undefined,
    undefined,
    constraints
  );
}

export async function savePhysicalAssessment(
  assessment: PhysicalAssessmentData,
  student?: Student | null,
  currentUser?: SystemUser | null
): Promise<void> {
  if (!assessment?.id || !auth?.currentUser) return;
  const tenant = resolveActiveTenantContext(currentUser);
  const companyId =
    (assessment as any).companyId ||
    student?.companyId ||
    student?.empresaId ||
    tenant.companyId ||
    'matriz-gl-pro-fit';

  const safeId = makeSafeDocId(assessment.id);
  const docPayload = sanitizeForFirestore({
    ...assessment,
    id: safeId,
    companyId,
    empresaId: companyId,
    ...(student?.registeredUserId ? { studentUserId: student.registeredUserId } : {})
  });

  await saveDocToFirestore('physical_assessments', docPayload);
}

export async function deletePhysicalAssessment(assessmentId: string): Promise<void> {
  if (!assessmentId || !auth?.currentUser) return;
  const safeId = makeSafeDocId(assessmentId);
  await deleteDocFromFirestore('physical_assessments', safeId);
}
