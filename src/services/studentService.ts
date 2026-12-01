/**
 * GL PRO FIT - Student Service (Fase 2.1)
 * Repositório de Alunos com suporte híbrido (Nuvem / LocalStorage Fallback)
 * e listener reativo em tempo real.
 */

import { Plan, Student } from '../types';
import { StudentEntity } from '../types/database';
import { INITIAL_STUDENTS } from '../mockData';
import { USE_REAL_DATABASE } from '../lib/db';

const STORAGE_KEY = 'vbsport_students';

// Evento customizado para sincronização de estado reativo no navegador
const STUDENT_UPDATED_EVENT = 'gl_pro_fit_students_updated';

const MATRIX_COMPANY_ID = 'matriz-gl-pro-fit';

export const LEGACY_FICTIONAL_PLAN_IDS = new Set([
  'plan-1',
  'plan-2',
  'plan-3',
  'plan-custom',
  'plan-kids',
  'p1'
]);

export const LEGACY_FICTIONAL_PLAN_NAMES = new Set([
  'musculação & cardio',
  'musculacao & cardio',
  'plano completo all-inclusive',
  'plano kids & teen',
  'plano mensal',
  'plano trimestral performance',
  'plano anual black vip',
  'plano musculação',
  'plano musculacao',
  'plano pro',
  'semestral fit',
  'mensal livre',
  'passaporte diária',
  'passaporte diaria'
]);

export function getPlanDisplayName(plan?: Partial<Plan> | null): string {
  return String(plan?.name || plan?.nome || '').trim();
}

export function getPlanDisplayPrice(plan?: Partial<Plan> | null): number {
  const raw = plan?.price ?? plan?.valor ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function getPlanDisplayCycle(plan?: Partial<Plan> | null): string {
  return String(plan?.billingCycle || plan?.tipo || 'mensal').trim() || 'mensal';
}

export function getTenantPlans(plans: Plan[] = [], companyId?: string): Plan[] {
  const cleanCompanyId = String(companyId || '').trim();
  return plans.filter((p) => {
    const pid = String(p.companyId || p.empresaId || '').trim();
    if (!cleanCompanyId || cleanCompanyId === MATRIX_COMPANY_ID) {
      return !pid || pid === MATRIX_COMPANY_ID;
    }
    return pid === cleanCompanyId;
  });
}

export interface ResolvedStudentPlanInfo {
  matchedPlan: Plan | null;
  hasPlan: boolean;
  planId: string;
  planName: string;
  planPrice: number;
  billingCycle: string;
  isInactive: boolean;
}

export function resolveStudentPlan(
  student?: Partial<Student> | null,
  plans: Plan[] = []
): ResolvedStudentPlanInfo {
  if (!student) {
    return {
      matchedPlan: null,
      hasPlan: false,
      planId: '',
      planName: 'Sem Plano Definido',
      planPrice: 0,
      billingCycle: '',
      isInactive: false
    };
  }

  const cleanId = (student.planId || '').trim();
  const cleanName = (student.planName || '').trim();
  const normalizedName = cleanName.toLowerCase();
  const studentCompanyId = student.companyId || student.empresaId || '';
  const tenantPlans = getTenantPlans(plans, studentCompanyId);

  const byId =
    cleanId && !LEGACY_FICTIONAL_PLAN_IDS.has(cleanId)
      ? tenantPlans.find((p) => p.id === cleanId)
      : undefined;

  const isEmptyLabel =
    !normalizedName ||
    normalizedName === 'sem plano definido' ||
    normalizedName === 'nenhum plano vinculado' ||
    normalizedName === 'nenhum plano contratado';

  const byName =
    !byId && !isEmptyLabel && !LEGACY_FICTIONAL_PLAN_NAMES.has(normalizedName)
      ? tenantPlans.find((p) => getPlanDisplayName(p).toLowerCase() === normalizedName)
      : undefined;

  const matchedPlan = byId || byName || null;
  if (!matchedPlan) {
    return {
      matchedPlan: null,
      hasPlan: false,
      planId: '',
      planName: 'Sem Plano Definido',
      planPrice: 0,
      billingCycle: '',
      isInactive: false
    };
  }

  return {
    matchedPlan,
    hasPlan: true,
    planId: matchedPlan.id,
    planName: getPlanDisplayName(matchedPlan) || 'Sem Plano Definido',
    planPrice: getPlanDisplayPrice(matchedPlan),
    billingCycle: getPlanDisplayCycle(matchedPlan),
    isInactive: matchedPlan.ativo === false || (matchedPlan as { active?: boolean }).active === false
  };
}

export function hasActiveStudentPlan(
  student?: Partial<Student> | null,
  plans?: Plan[]
): boolean {
  if (!student) return false;
  if (Array.isArray(plans)) {
    return resolveStudentPlan(student, plans).hasPlan;
  }
  const cleanId = (student.planId || '').trim();
  const cleanName = (student.planName || '').trim().toLowerCase();
  const price = Number(student.planPrice || 0);
  if (cleanId) return true;
  if (price > 0) return true;
  return Boolean(
    cleanName &&
      cleanName !== 'sem plano definido' &&
      cleanName !== 'nenhum plano vinculado' &&
      cleanName !== 'nenhum plano contratado'
  );
}

export function sanitizeStudentLegacyPlan(
  student: Student,
  plans: Plan[] = [],
  plansHydrated: boolean = false
): Student {
  const cleanId = (student.planId || '').trim();
  const cleanName = (student.planName || '').trim();
  const normalizedName = cleanName.toLowerCase();
  const resolved = resolveStudentPlan(student, plans);

  if (resolved.matchedPlan) {
    if (
      student.planId === resolved.planId &&
      student.planName === resolved.planName &&
      Number(student.planPrice || 0) === resolved.planPrice
    ) {
      return student;
    }
    return {
      ...student,
      planId: resolved.planId,
      planName: resolved.planName,
      planPrice: resolved.planPrice
    };
  }

  const isLegacyId = Boolean(cleanId && LEGACY_FICTIONAL_PLAN_IDS.has(cleanId));
  const isLegacyName = Boolean(normalizedName && LEGACY_FICTIONAL_PLAN_NAMES.has(normalizedName));
  const hasAnyPlanData = Boolean(
    cleanId ||
      Number(student.planPrice || 0) > 0 ||
      (normalizedName &&
        normalizedName !== 'sem plano definido' &&
        normalizedName !== 'nenhum plano vinculado' &&
        normalizedName !== 'nenhum plano contratado')
  );

  // Quando a lista real de planos já foi hidratada e não há plano correspondente cadastrado,
  // remove qualquer resíduo de plano fixo, fictício ou órfão.
  if (!isLegacyId && !isLegacyName && !(plansHydrated && hasAnyPlanData)) {
    return student;
  }

  if (
    student.planId === '' &&
    student.planName === 'Sem Plano Definido' &&
    Number(student.planPrice || 0) === 0 &&
    student.dueDate !== '10'
  ) {
    return student;
  }

  return {
    ...student,
    planId: '',
    planName: 'Sem Plano Definido',
    planPrice: 0,
    ...(student.dueDate === '10' ? { dueDate: '' } : {})
  };
}

export function sanitizeStudentsLegacyPlans(
  students: Student[],
  plans: Plan[] = [],
  plansHydrated: boolean = false
): { list: Student[]; changed: boolean } {
  let changed = false;
  const list = students.map((student) => {
    const cleaned = sanitizeStudentLegacyPlan(student, plans, plansHydrated);
    if (cleaned !== student) {
      changed = true;
    }
    return cleaned;
  });
  return { list, changed };
}

class StudentService {
  /**
   * Obtém a lista atual de alunos (com fallback automático para LocalStorage/Mock)
   */
  async getAll(): Promise<Student[]> {
    if (!USE_REAL_DATABASE) {
      return this.getFromLocalStorage();
    }

    try {
      // Se conectado ao banco real em nuvem, pode ser chamado aqui
      // Mantendo fallback caso a rede oscile
      return this.getFromLocalStorage();
    } catch (error) {
      console.warn('[studentService] Falha ao consultar nuvem. Usando fallback LocalStorage:', error);
      return this.getFromLocalStorage();
    }
  }

  /**
   * Busca aluno por ID
   */
  async getById(id: string): Promise<Student | null> {
    const list = await this.getAll();
    return list.find(s => s.id === id) || null;
  }

  /**
   * Busca aluno por número de telefone / WhatsApp
   */
  async getByPhone(phone: string): Promise<Student | null> {
    const list = await this.getAll();
    const cleanTarget = phone.replace(/\D/g, '');
    return list.find(s => {
      const sPhone = s.phone.replace(/\D/g, '');
      return (cleanTarget && sPhone.includes(cleanTarget)) || (cleanTarget && cleanTarget.includes(sPhone));
    }) || null;
  }

  /**
   * Salva ou atualiza um aluno
   */
  async save(student: StudentEntity): Promise<Student> {
    const now = new Date().toISOString();
    const studentToSave: StudentEntity = {
      ...student,
      updatedAt: now,
      createdAt: student.createdAt || now,
    };

    const currentList = this.getFromLocalStorage();
    const existingIndex = currentList.findIndex(s => s.id === studentToSave.id);

    let updatedList: Student[];
    if (existingIndex >= 0) {
      updatedList = [...currentList];
      updatedList[existingIndex] = studentToSave;
    } else {
      updatedList = [studentToSave, ...currentList];
    }

    this.saveToLocalStorage(updatedList);
    this.notifySubscribers(updatedList);

    import('./firebaseDbService').then(({ saveDocToFirestore }) =>
      saveDocToFirestore('students', studentToSave)
    ).catch(err => {
      console.warn('Sync student to firestore skipped:', err);
    });

    return studentToSave;
  }

  /**
   * Exclui um aluno
   */
  async delete(id: string): Promise<boolean> {
    const currentList = this.getFromLocalStorage();
    const filtered = currentList.filter(s => s.id !== id);

    this.saveToLocalStorage(filtered);
    this.notifySubscribers(filtered);

    import('./firebaseDbService').then(({ deleteDocFromFirestore }) =>
      deleteDocFromFirestore('students', id)
    ).catch(err => {
      console.warn('Delete student from firestore skipped:', err);
    });

    return true;
  }

  /**
   * Atualiza status de matrícula do aluno
   */
  async updateStatus(id: string, status: Student['status']): Promise<Student | null> {
    const student = await this.getById(id);
    if (!student) return null;

    return this.save({
      ...student,
      status
    });
  }

  /**
   * Assina atualizações em tempo real (Real-time listener)
   */
  subscribe(callback: (students: Student[]) => void): () => void {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<Student[]>;
      if (customEvent.detail) {
        callback(customEvent.detail);
      } else {
        this.getAll().then(callback);
      }
    };

    window.addEventListener(STUDENT_UPDATED_EVENT, handler);
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        this.getAll().then(callback);
      }
    });

    // Emissão inicial imediata
    this.getAll().then(callback);

    // Retorna função para cancelar assinatura (unsubscribe)
    return () => {
      window.removeEventListener(STUDENT_UPDATED_EVENT, handler);
    };
  }

  // ==========================================
  // HELPERS PRIVADOS DE PERSISTÊNCIA LOCAL
  // ==========================================
  private getFromLocalStorage(): Student[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('[studentService] Erro ao carregar LocalStorage:', e);
    }
    return INITIAL_STUDENTS;
  }

  private saveToLocalStorage(data: Student[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('[studentService] Erro ao gravar LocalStorage:', e);
    }
  }

  private notifySubscribers(data: Student[]): void {
    const event = new CustomEvent(STUDENT_UPDATED_EVENT, { detail: data });
    window.dispatchEvent(event);
  }
}

export const studentService = new StudentService();
