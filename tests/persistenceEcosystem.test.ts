import { describe, it, expect, beforeEach } from 'vitest';
import {
  sanitizeIdSegment,
  makeSafeDocId,
  buildAssessmentSubRecordId,
  resolveActiveTenantContext
} from '../src/services/assessmentService';
import { getStoredTasks, saveStoredTasks, GoogleTask } from '../src/services/tasksService';

describe('Ecossistema Completo de Persistência & Isolamento Multi-Tenant (v4.0.26)', () => {
  beforeEach(() => {
    if (typeof localStorage === 'undefined') {
      const store: Record<string, string> = {};
      (globalThis as any).localStorage = {
        getItem: (key: string) => (key in store ? store[key] : null),
        setItem: (key: string, value: string) => {
          store[key] = String(value);
        },
        removeItem: (key: string) => {
          delete store[key];
        },
        clear: () => {
          Object.keys(store).forEach(k => delete store[k]);
        }
      };
    } else {
      localStorage.clear();
    }
  });

  it('sanitizeIdSegment deve produzir IDs compatíveis com isValidId do Firestore', () => {
    const cleaned = sanitizeIdSegment('user@email.com / Turma #1 (Manhã)');
    expect(cleaned).toMatch(/^[a-zA-Z0-9_\-]+$/);
    expect(sanitizeIdSegment('')).toBe('default');
  });

  it('makeSafeDocId deve respeitar o limite de 128 caracteres e o padrão ^[a-zA-Z0-9_\\-]+$ mesmo com entradas longas', () => {
    const longCompany = 'empresa-' + 'x'.repeat(80);
    const longStudent = 'student-with-special-chars@domain.com-' + 'y'.repeat(80);
    const docId = makeSafeDocId(longCompany, 'dobras_cutaneas', longStudent);

    expect(docId.length).toBeLessThanOrEqual(128);
    expect(docId).toMatch(/^[a-zA-Z0-9_\-]+$/);
  });

  it('buildAssessmentSubRecordId deve isolar o ID do registro pelo tenant ativo', () => {
    const idA = buildAssessmentSubRecordId('anamnese', 'std-1', 'emp-alpha');
    const idB = buildAssessmentSubRecordId('anamnese', 'std-1', 'emp-beta');

    expect(idA).not.toBe(idB);
    expect(idA).toBe('emp-alpha__anamnese__std-1');
    expect(idB).toBe('emp-beta__anamnese__std-1');
  });

  it('resolveActiveTenantContext deve identificar corretamente Master Admin e empresa cliente', () => {
    const masterCtx = resolveActiveTenantContext({
      id: 'master-1',
      name: 'Master',
      email: 'glprofit.adm@gmail.com',
      role: 'admin',
      active: true,
      permissions: ['all']
    });
    expect(masterCtx.isMaster).toBe(true);
    expect(masterCtx.companyId).toBe('matriz-gl-pro-fit');

    const empCtx = resolveActiveTenantContext({
      id: 'prof-1',
      name: 'Prof Silva',
      email: 'prof@academia.com',
      role: 'treinador',
      active: true,
      companyId: 'emp-academia-01',
      permissions: ['treino']
    });
    expect(empCtx.isMaster).toBe(false);
    expect(empCtx.companyId).toBe('emp-academia-01');
  });

  it('tasksService deve manter isolamento por tenant e sincronizar sob a chave oficial vbsport_google_tasks', () => {
    const taskEmpA: GoogleTask = {
      id: 'task-a-1',
      assignedUserId: 'u-1',
      assignedUserName: 'Prof Ana',
      creatorUserId: 'g-1',
      creatorUserName: 'Gestor A',
      title: 'Montar treino hipertrofia',
      priority: 'alta',
      category: 'aula',
      completed: false,
      createdAt: '2026-11-25T10:00:00.000Z',
      companyId: 'emp-a'
    };

    const taskEmpB: GoogleTask = {
      ...taskEmpA,
      id: 'task-b-1',
      title: 'Avaliação física mensal',
      companyId: 'emp-b'
    };

    saveStoredTasks([taskEmpA], 'emp-a');
    saveStoredTasks([taskEmpB], 'emp-b');

    expect(getStoredTasks('emp-a').map(t => t.id)).toEqual(['task-a-1']);
    expect(getStoredTasks('emp-b').map(t => t.id)).toEqual(['task-b-1']);
  });
});
