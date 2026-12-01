import { SystemUser } from '../types';

export type ProfUserRole = 'teacher' | 'coordinator';

export interface TeacherProfile {
  id: string;
  name: string;
  email: string;
  role: ProfUserRole;
  hourlyRate: number; // R$ por hora
  phone?: string;
  department?: string;
  avatar?: string;
  specialties?: string[];
  companyId?: string;
  active?: boolean;
}

export interface ProfTurma {
  id: string;
  name: string;
  teacherId: string;
  teacherName?: string;
  active: boolean;
  daysOfWeek: number[]; // 0 = Domingo, 1 = Segunda, 2 = Terça, 3 = Quarta, 4 = Quinta, 5 = Sexta, 6 = Sábado
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationHours: number;
  category?: string;
  location?: string;
  companyId?: string;
}

export interface ProfEventAvulso {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationHours: number;
  teacherId?: string; // Se for para um professor específico ou qualquer um
  teacherName?: string;
  location?: string;
  description?: string;
  companyId?: string;
}

export interface ProfClassRecord {
  id: string;
  teacherId: string;
  turmaId?: string | null;
  eventId?: string | null;
  turmaName: string;
  date: string; // YYYY-MM-DD
  hours: number;
  hourlyRateApplied: number;
  totalValue: number;
  timestamp: string; // ISO string
  companyId?: string;
}

export interface TeacherSummaryStats {
  id: string;
  name: string;
  email: string;
  role: ProfUserRole;
  hourlyRate: number;
  realizedHours: number;
  projectedHours: number;
  totalHours: number;
  realizedValue: number;
  projectedValue: number;
}

export interface MonthOverallStats {
  year: number;
  month: number;
  monthName: string;
  totalRealizedValue: number;
  totalProjectedValue: number;
  totalRealizedHours: number;
  totalProjectedHours: number;
  summaries: TeacherSummaryStats[];
}

const STORAGE_KEYS = {
  TEACHERS: 'vbsport_folha_teachers',
  TURMAS: 'vbsport_folha_turmas',
  EVENTOS: 'vbsport_folha_eventos',
  RECORDS: 'vbsport_folha_records'
};

export const INITIAL_TEACHERS: TeacherProfile[] = [];

export const INITIAL_TURMAS: ProfTurma[] = [];

export const INITIAL_EVENTOS: ProfEventAvulso[] = [];

export const INITIAL_RECORDS: ProfClassRecord[] = [];

// Helper to compute duration in hours from "08:00" and "09:30"
export function calculateDurationHours(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 1;
  try {
    const [h1, m1] = startTime.split(':').map(Number);
    const [h2, m2] = endTime.split(':').map(Number);
    const diff = (h2 + m2 / 60) - (h1 + m1 / 60);
    return diff > 0 ? parseFloat(diff.toFixed(2)) : 1;
  } catch {
    return 1;
  }
}

const readAllFromStorage = <T,>(key: string, fallback: T[]): T[] => {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : fallback;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const filterScopedItems = <T extends { companyId?: string; empresaId?: string }>(
  items: T[],
  companyId?: string
): T[] => {
  if (!companyId) return items;
  return items.filter(item => (item.companyId || item.empresaId) === companyId);
};

const mergeScopedItems = <T extends { companyId?: string; empresaId?: string }>(
  key: string,
  scopedItems: T[],
  companyId?: string
): T[] => {
  if (!companyId) return scopedItems;
  const existingAll = readAllFromStorage<T>(key, []);
  const otherTenants = existingAll.filter(item => (item.companyId || item.empresaId) !== companyId);
  const stamped = scopedItems.map(item => ({ ...item, companyId }));
  return [...otherTenants, ...stamped];
};

// Data persistence helpers
export function getFolhaTeachers(companyId?: string): TeacherProfile[] {
  return filterScopedItems(readAllFromStorage(STORAGE_KEYS.TEACHERS, INITIAL_TEACHERS), companyId);
}

const VALID_TEACHER_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function saveFolhaTeachers(
  teachers: TeacherProfile[],
  companyId?: string,
  options?: { skipFirestoreSync?: boolean }
): void {
  try {
    const merged = mergeScopedItems(STORAGE_KEYS.TEACHERS, teachers, companyId);
    localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(merged));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_folha_updated'));
    }
    if (options?.skipFirestoreSync) {
      return;
    }
    const rawSync = companyId ? teachers.map(t => ({ ...t, companyId })) : teachers;
    const toSync = rawSync
      .filter(t => t && VALID_TEACHER_ID_REGEX.test(String(t.id || '')) && String(t.name || '').trim().length > 0)
      .map(t => ({
        ...t,
        name: String(t.name).trim().slice(0, 128),
        email: String(t.email || '').trim().toLowerCase().slice(0, 128)
      }));
    if (toSync.length > 0) {
      import('./firebaseDbService').then(({ syncCollectionToFirestore }) => {
        syncCollectionToFirestore('folha_teachers', toSync);
      }).catch(err => {
        console.warn('Sync folha teachers to firestore skipped:', err);
      });
    }
  } catch (e) {
    console.error('Error saving folha teachers:', e);
  }
}

export async function deleteFolhaTeacher(teacherId: string, email?: string, companyId?: string): Promise<void> {
  try {
    const cleanEmail = (email || '').trim().toLowerCase();
    const allTeachers = readAllFromStorage<TeacherProfile>(STORAGE_KEYS.TEACHERS, []);
    const matchedIds = new Set<string>([teacherId]);

    allTeachers.forEach(t => {
      const sameCompany = !companyId || !t.companyId || t.companyId === companyId;
      if (!sameCompany) return;
      if (t.id === teacherId || (cleanEmail && (t.email || '').trim().toLowerCase() === cleanEmail)) {
        matchedIds.add(t.id);
      }
    });

    const remainingTeachers = allTeachers.filter(t => !matchedIds.has(t.id));
    localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(remainingTeachers));

    // Desativar turmas ligadas ao professor excluído para cessar horas projetadas mantendo histórico
    const allTurmas = readAllFromStorage<ProfTurma>(STORAGE_KEYS.TURMAS, []);
    let turmasChanged = false;
    const updatedTurmas = allTurmas.map(turma => {
      const sameCompany = !companyId || !turma.companyId || turma.companyId === companyId;
      if (sameCompany && matchedIds.has(turma.teacherId) && turma.active) {
        turmasChanged = true;
        return { ...turma, active: false };
      }
      return turma;
    });
    if (turmasChanged) {
      localStorage.setItem(STORAGE_KEYS.TURMAS, JSON.stringify(updatedTurmas));
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_folha_updated'));
    }

    const { deleteDocFromFirestore, syncCollectionToFirestore, auth } = await import('./firebaseDbService');
    if (auth?.currentUser) {
      await Promise.all(
        Array.from(matchedIds)
          .filter(Boolean)
          .map(id => deleteDocFromFirestore('folha_teachers', id).catch(() => {}))
      );
      if (turmasChanged) {
        const scopedTurmas = companyId ? updatedTurmas.filter(t => t.companyId === companyId) : updatedTurmas;
        if (scopedTurmas.length > 0) {
          syncCollectionToFirestore('folha_turmas', scopedTurmas);
        }
      }
    }
  } catch (e) {
    console.error('Error deleting folha teacher:', e);
  }
}

export function getFolhaTurmas(companyId?: string): ProfTurma[] {
  return filterScopedItems(readAllFromStorage(STORAGE_KEYS.TURMAS, INITIAL_TURMAS), companyId);
}

export function saveFolhaTurmas(turmas: ProfTurma[], companyId?: string): void {
  try {
    const merged = mergeScopedItems(STORAGE_KEYS.TURMAS, turmas, companyId);
    localStorage.setItem(STORAGE_KEYS.TURMAS, JSON.stringify(merged));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_folha_updated'));
    }
    const toSync = companyId ? turmas.map(t => ({ ...t, companyId })) : turmas;
    if (toSync.length > 0) {
      import('./firebaseDbService').then(({ syncCollectionToFirestore }) => {
        syncCollectionToFirestore('folha_turmas', toSync);
      }).catch(err => {
        console.warn('Sync folha turmas to firestore skipped:', err);
      });
    }
  } catch (e) {
    console.error('Error saving folha turmas:', e);
  }
}

export async function deleteFolhaTurma(turmaId: string, companyId?: string): Promise<void> {
  if (!turmaId) return;
  try {
    const allTurmas = readAllFromStorage<ProfTurma>(STORAGE_KEYS.TURMAS, []);
    const remaining = allTurmas.filter(t => !(t.id === turmaId && (!companyId || !t.companyId || t.companyId === companyId)));
    localStorage.setItem(STORAGE_KEYS.TURMAS, JSON.stringify(remaining));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_folha_updated'));
    }
    const { deleteDocFromFirestore, auth } = await import('./firebaseDbService');
    if (auth?.currentUser) {
      await deleteDocFromFirestore('folha_turmas', turmaId).catch(() => {});
    }
  } catch (e) {
    console.error('Error deleting folha turma:', e);
  }
}

export function getFolhaEventos(companyId?: string): ProfEventAvulso[] {
  return filterScopedItems(readAllFromStorage(STORAGE_KEYS.EVENTOS, INITIAL_EVENTOS), companyId);
}

export function saveFolhaEventos(eventos: ProfEventAvulso[], companyId?: string): void {
  try {
    const merged = mergeScopedItems(STORAGE_KEYS.EVENTOS, eventos, companyId);
    localStorage.setItem(STORAGE_KEYS.EVENTOS, JSON.stringify(merged));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_folha_updated'));
    }
    const toSync = companyId ? eventos.map(ev => ({ ...ev, companyId })) : eventos;
    if (toSync.length > 0) {
      import('./firebaseDbService').then(({ syncCollectionToFirestore, auth }) => {
        if (auth?.currentUser) {
          syncCollectionToFirestore('folha_eventos', toSync);
        }
      }).catch(err => {
        console.warn('Sync folha eventos to firestore skipped:', err);
      });
    }
  } catch (e) {
    console.error('Error saving folha eventos:', e);
  }
}

export async function deleteFolhaEvento(eventoId: string, companyId?: string): Promise<void> {
  if (!eventoId) return;
  try {
    const allEventos = readAllFromStorage<ProfEventAvulso>(STORAGE_KEYS.EVENTOS, []);
    const remaining = allEventos.filter(ev => !(ev.id === eventoId && (!companyId || !ev.companyId || ev.companyId === companyId)));
    localStorage.setItem(STORAGE_KEYS.EVENTOS, JSON.stringify(remaining));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_folha_updated'));
    }
    const { deleteDocFromFirestore, auth } = await import('./firebaseDbService');
    if (auth?.currentUser) {
      await deleteDocFromFirestore('folha_eventos', eventoId).catch(() => {});
    }
  } catch (e) {
    console.error('Error deleting folha evento:', e);
  }
}

export function getFolhaRecords(companyId?: string): ProfClassRecord[] {
  return filterScopedItems(readAllFromStorage(STORAGE_KEYS.RECORDS, INITIAL_RECORDS), companyId);
}

export function saveFolhaRecords(records: ProfClassRecord[], companyId?: string): void {
  try {
    const merged = mergeScopedItems(STORAGE_KEYS.RECORDS, records, companyId);
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(merged));
    const toSync = companyId ? records.map(r => ({ ...r, companyId })) : records;
    if (toSync.length > 0) {
      import('./firebaseDbService').then(({ syncCollectionToFirestore, auth }) => {
        if (auth?.currentUser) {
          syncCollectionToFirestore('folha_ponto', toSync);
          syncCollectionToFirestore('folha_records', toSync);
        }
      }).catch(err => {
        console.warn('Sync folha ponto to firestore skipped:', err);
      });
    }
  } catch (e) {
    console.error('Error saving folha records:', e);
  }
}

export async function deleteFolhaRecord(recordId: string, companyId?: string): Promise<void> {
  if (!recordId) return;
  try {
    const allRecords = readAllFromStorage<ProfClassRecord>(STORAGE_KEYS.RECORDS, []);
    const remaining = allRecords.filter(r => !(r.id === recordId && (!companyId || !r.companyId || r.companyId === companyId)));
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(remaining));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_folha_updated'));
    }
    const { deleteDocFromFirestore, auth } = await import('./firebaseDbService');
    if (auth?.currentUser) {
      await Promise.all([
        deleteDocFromFirestore('folha_records', recordId).catch(() => {}),
        deleteDocFromFirestore('folha_ponto', recordId).catch(() => {})
      ]);
    }
  } catch (e) {
    console.error('Error deleting folha record:', e);
  }
}

// Iniciar assinaturas em tempo real do Folha de Ponto com Firestore após autenticação Firebase (restrito a papéis autorizados e isolado por empresa)
if (typeof window !== 'undefined') {
  Promise.all([
    import('firebase/auth'),
    import('firebase/firestore'),
    import('./firebaseDbService')
  ]).then(([{ onAuthStateChanged }, { doc, getDoc }, { db, subscribeToFirestoreCollection, auth }]) => {
    let unsubs: Array<() => void> = [];
    onAuthStateChanged(auth, async (fbUser) => {
      unsubs.forEach(u => u());
      unsubs = [];
      if (!fbUser) return;

      const cleanEmail = (fbUser.email || '').trim().toLowerCase();
      const isMaster = cleanEmail === 'glprofit.adm@gmail.com';
      let role: string | undefined = isMaster ? 'admin' : undefined;
      let resolvedCompanyId = isMaster ? 'matriz-gl-pro-fit' : '';

      if (!isMaster) {
        try {
          const snap = await getDoc(doc(db, 'users', fbUser.uid));
          if (snap.exists()) {
            const d = snap.data() as any;
            role = d?.role;
            resolvedCompanyId = d?.companyId || d?.empresaId || '';
          } else {
            const sysSnap = await getDoc(doc(db, 'system_users', fbUser.uid));
            if (sysSnap.exists()) {
              const d = sysSnap.data() as any;
              role = d?.role;
              resolvedCompanyId = d?.companyId || d?.empresaId || '';
            }
          }
        } catch {
          // Ignorar falha pontual e verificar sessão local
        }
      }

      if (!role || !resolvedCompanyId) {
        try {
          const raw = localStorage.getItem('vbsport_active_user');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.email?.trim().toLowerCase() === cleanEmail) {
              role = role || parsed.role;
              resolvedCompanyId = resolvedCompanyId || parsed.companyId || parsed.empresaId || '';
            }
          }
        } catch {
          // Ignorar
        }
      }

      if (!role || !['admin', 'empresa', 'gerente', 'treinador', 'financeiro'].includes(role)) {
        return;
      }
      if (!isMaster && !resolvedCompanyId) {
        return;
      }

      const scopeRemote = <T extends { companyId?: string; empresaId?: string }>(remote: T[]): T[] => {
        if (isMaster) return remote;
        return remote.filter(item => (item.companyId || item.empresaId) === resolvedCompanyId);
      };

      const notifyFolhaUpdated = () => {
        window.dispatchEvent(new CustomEvent('glprofit_folha_updated'));
      };

      unsubs.push(
        subscribeToFirestoreCollection('folha_teachers', (remote: TeacherProfile[]) => {
          const scoped = scopeRemote(remote || []);
          localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(scoped));
          notifyFolhaUpdated();
        }),
        subscribeToFirestoreCollection('folha_turmas', (remote: ProfTurma[]) => {
          const scoped = scopeRemote(remote || []);
          localStorage.setItem(STORAGE_KEYS.TURMAS, JSON.stringify(scoped));
          notifyFolhaUpdated();
        }),
        subscribeToFirestoreCollection('folha_eventos', (remote: ProfEventAvulso[]) => {
          const scoped = scopeRemote(remote || []);
          localStorage.setItem(STORAGE_KEYS.EVENTOS, JSON.stringify(scoped));
          notifyFolhaUpdated();
        }),
        subscribeToFirestoreCollection('folha_records', (remote: ProfClassRecord[]) => {
          const scoped = scopeRemote(remote || []);
          localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(scoped));
          notifyFolhaUpdated();
        })
      );
    });
  }).catch(() => {});
}

// Calculate projected hours remaining in a month from a reference date
export function calculateProjectedHours(
  turmas: ProfTurma[],
  year: number,
  month: number, // 0-indexed (0 = Jan, 8 = Setembro)
  fromDay: number // e.g. today's day of month + 1
): number {
  let total = 0;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let day = fromDay; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month, day);
    const dayOfWeek = dateObj.getDay();

    turmas.forEach(turma => {
      if (!turma.active) return;
      if (turma.daysOfWeek.includes(dayOfWeek)) {
        total += turma.durationHours || calculateDurationHours(turma.startTime, turma.endTime);
      }
    });
  }

  return parseFloat(total.toFixed(1));
}

// Month name in Portuguese
export const MONTH_NAMES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export const DAYS_NAMES_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const DAYS_NAMES_FULL = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
