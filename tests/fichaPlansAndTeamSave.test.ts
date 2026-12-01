import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import type { AddressInfo } from 'net';
import http from 'http';
import { createServerApp } from '../server';
import {
  resolveStudentPlan,
  hasActiveStudentPlan,
  sanitizeStudentLegacyPlan,
  getTenantPlans,
} from '../src/services/studentService';
import type { Plan, Student } from '../src/types';

function makeStudent(overrides: Partial<Student> = {}): Student {
  return {
    id: 'stu-1',
    name: 'Aluno Teste',
    email: 'aluno@teste.com',
    phone: '(61) 99999-0000',
    cpf: '12345678900',
    birthDate: '',
    status: 'ativo',
    joinDate: '2026-11-24',
    planId: '',
    planName: 'Sem Plano Definido',
    planPrice: 0,
    dueDate: '',
    emergencyContact: '',
    avatar: '',
    companyId: 'empresa-a',
    empresaId: 'empresa-a',
    ...overrides,
  };
}

describe('FichaCompletaAlunoView & studentService — Consumo Estrito de Planos Reais', () => {
  const realPlans: (Plan & { nome?: string; valor?: number; tipo?: string })[] = [
    {
      id: 'plan-real-a',
      name: 'Plano Gold Anual',
      nome: 'Plano Gold Anual',
      price: 199.9,
      valor: 199.9,
      durationMonths: 12,
      billingCycle: 'anual',
      tipo: 'anual',
      description: 'Plano cadastrado manualmente',
      active: true,
      companyId: 'empresa-a',
      empresaId: 'empresa-a',
    },
    {
      id: 'plan-real-b',
      name: 'Plano Empresa B',
      nome: 'Plano Empresa B',
      price: 250,
      valor: 250,
      durationMonths: 1,
      billingCycle: 'mensal',
      tipo: 'mensal',
      description: 'Outro tenant',
      active: true,
      companyId: 'empresa-b',
      empresaId: 'empresa-b',
    },
  ];

  it('Isola planos estritamente ao tenant do aluno e resolve planId/planName/preço reais', () => {
    const studentA = makeStudent({
      planId: 'plan-real-a',
      planName: 'Nome Antigo Desatualizado',
      planPrice: 99,
    });

    const tenantPlans = getTenantPlans(realPlans, studentA.companyId);
    expect(tenantPlans).toHaveLength(1);
    expect(tenantPlans[0].id).toBe('plan-real-a');

    const resolved = resolveStudentPlan(studentA, realPlans);
    expect(resolved.hasPlan).toBe(true);
    expect(resolved.planId).toBe('plan-real-a');
    expect(resolved.planName).toBe('Plano Gold Anual');
    expect(resolved.planPrice).toBe(199.9);
    expect(resolved.billingCycle).toBe('anual');
    expect(hasActiveStudentPlan(studentA, realPlans)).toBe(true);
  });

  it('Não retorna plano de outro tenant nem planos fictícios quando não há correspondência real', () => {
    const crossTenantStudent = makeStudent({
      planId: 'plan-real-b',
      planName: 'Musculação & Cardio',
      planPrice: 149.9,
      dueDate: '10',
    });

    const resolved = resolveStudentPlan(crossTenantStudent, realPlans);
    expect(resolved.hasPlan).toBe(false);
    expect(resolved.planName).toBe('Sem Plano Definido');
    expect(resolved.planPrice).toBe(0);

    const sanitized = sanitizeStudentLegacyPlan(crossTenantStudent, realPlans, true);
    expect(sanitized.planId).toBe('');
    expect(sanitized.planName).toBe('Sem Plano Definido');
    expect(sanitized.planPrice).toBe(0);
    expect(sanitized.dueDate).toBe('');
  });
});

describe('Cadastro de Professores & Equipe — Segurança do Endpoint e Regras Firestore', () => {
  it('POST /api/team/users exige autenticação e bloqueia papéis não autorizados, escalação para admin e troca de tenant', async () => {
    const app = await createServerApp({
      skipViteMiddleware: true,
      verifyIdToken: async (token) => {
        if (token === 'token-professor') {
          return { uid: 'uid-prof', email: 'prof@empresa.com', role: 'treinador', companyId: 'empresa-a' } as any;
        }
        if (token === 'token-empresa') {
          return { uid: 'uid-emp', email: 'gestor@empresa.com', role: 'empresa', companyId: 'empresa-a' } as any;
        }
        throw new Error('invalid token');
      },
    });
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${address.port}`;

    try {
      const unauthRes = await fetch(`${baseUrl}/api/team/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: { name: 'Prof', email: 'p@emp.com', role: 'treinador' },
          password: 'Password123!',
        }),
      });
      expect(unauthRes.status).toBe(401);

      const forbiddenRoleRes = await fetch(`${baseUrl}/api/team/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-professor',
        },
        body: JSON.stringify({
          user: { name: 'Prof', email: 'p@emp.com', role: 'treinador', companyId: 'empresa-a' },
          password: 'Password123!',
        }),
      });
      expect(forbiddenRoleRes.status).toBe(403);

      const adminEscalationRes = await fetch(`${baseUrl}/api/team/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-empresa',
        },
        body: JSON.stringify({
          user: {
            name: 'Invasor',
            email: 'invasor@empresa.com',
            role: 'admin',
            companyId: 'empresa-a',
          },
          password: 'Password123!',
        }),
      });
      expect(adminEscalationRes.status).toBe(403);

      const crossTenantRes = await fetch(`${baseUrl}/api/team/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-empresa',
        },
        body: JSON.stringify({
          user: {
            name: 'Prof Outro Tenant',
            email: 'prof2@outra.com',
            role: 'treinador',
            companyId: 'empresa-b',
          },
          password: 'Password123!',
        }),
      });
      expect(crossTenantRes.status).toBe(403);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
  });

  it('firestore.rules permite auto-sincronização controlada do proprietário da Empresa Cliente em users e system_users', () => {
    const rulesContent = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf-8');
    expect(rulesContent).toContain('function isCompanyOwnerByEmail(companyId)');
    expect(rulesContent).toContain('function sysUserDocData()');
    expect(rulesContent).toContain("incoming().role in ['empresa', 'gerente', 'treinador', 'recepcao', 'financeiro']");
    expect(rulesContent).toContain('isCompanyOwnerByEmail(incoming().companyId)');
    expect(rulesContent).toContain('.lower()');
    expect(rulesContent).toContain('authUid == request.auth.uid');
    expect(rulesContent).toContain("(!('role' in existing()) || existing().role != 'admin')");
  });
});
