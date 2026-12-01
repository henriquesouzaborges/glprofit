import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { AddressInfo } from 'net';
import http from 'http';
import { createServerApp, resetAiRateLimitStore } from '../server';

async function startTestServer(options: Parameters<typeof createServerApp>[0] = {}) {
  const app = await createServerApp({
    skipViteMiddleware: true,
    recordAiUsage: async () => {},
    ...options,
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  return {
    baseUrl,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

describe('Tarefa A — Segurança e Limites da Rota de IA (/api/ai/dashboard-report)', () => {
  beforeEach(() => {
    resetAiRateLimitStore();
  });

  afterEach(() => {
    resetAiRateLimitStore();
  });

  it('Retorna 401 quando chamado sem Bearer token ou com token inválido', async () => {
    const srv = await startTestServer({
      verifyIdToken: async () => {
        throw new Error('invalid token');
      },
    });

    try {
      const noTokenRes = await fetch(`${srv.baseUrl}/api/ai/dashboard-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subTab: 'gerencial' }),
      });
      expect(noTokenRes.status).toBe(401);

      const invalidTokenRes = await fetch(`${srv.baseUrl}/api/ai/dashboard-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer invalid-jwt',
        },
        body: JSON.stringify({ subTab: 'gerencial' }),
      });
      expect(invalidTokenRes.status).toBe(401);
    } finally {
      await srv.close();
    }
  });

  it('Retorna 403 para perfis sem permissão de IA (recepcao, student, treinador)', async () => {
    const srv = await startTestServer({
      verifyIdToken: async (token) =>
        ({
          uid: `user-${token}`,
          email: `${token}@empresa.com`,
          role: token,
        }) as any,
    });

    try {
      for (const role of ['recepcao', 'student', 'treinador']) {
        const res = await fetch(`${srv.baseUrl}/api/ai/dashboard-report`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${role}`,
          },
          body: JSON.stringify({ subTab: 'gerencial' }),
        });
        expect(res.status).toBe(403);
      }
    } finally {
      await srv.close();
    }
  });

  it('Permite até 30 chamadas por hora por uid e retorna 429 na 31ª chamada', async () => {
    const srv = await startTestServer({
      verifyIdToken: async () =>
        ({
          uid: 'uid-quota-test',
          email: 'gerente@empresa.com',
          role: 'gerente',
        }) as any,
      generateAiDashboardContent: async () =>
        JSON.stringify({
          healthScore: 88,
          status: 'otimo',
          statusSummary: 'Operação saudável',
          executiveSummary: 'Resumo real gerado para teste.',
          goalsComparison: [],
          keyStrengths: ['Retenção elevada'],
          criticalRisks: [],
          actionableSuggestions: [],
          decisionSimulation: {
            scenario: 'Manter ritmo',
            ifActionTaken: 'Crescimento sustentável',
            ifNoAction: 'Estabilidade',
          },
        }),
    });

    try {
      for (let i = 1; i <= 30; i++) {
        const res = await fetch(`${srv.baseUrl}/api/ai/dashboard-report`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer valid-gerente',
          },
          body: JSON.stringify({ subTab: 'gerencial', metricsData: { receita: 12000 } }),
        });
        expect(res.status).toBe(200);
        if (i === 1) {
          const json = await res.json();
          expect(json.ok).toBe(true);
          expect(json.report.healthScore).toBe(88);
          expect(json.report.subTab).toBe('gerencial');
          expect(json.report.keyMetricsSnapshot).toEqual({ receita: 12000 });
        }
      }

      const res31 = await fetch(`${srv.baseUrl}/api/ai/dashboard-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-gerente',
        },
        body: JSON.stringify({ subTab: 'gerencial' }),
      });
      expect(res31.status).toBe(429);
      const body31 = await res31.json();
      expect(body31).toEqual({ error: 'Limite de uso de IA atingido. Tente mais tarde.' });
    } finally {
      await srv.close();
    }
  });

  it('Retorna 413 quando o corpo excede o limite de 1 MB', async () => {
    const srv = await startTestServer({
      verifyIdToken: async () =>
        ({
          uid: 'uid-size-test',
          email: 'admin@empresa.com',
          role: 'admin',
        }) as any,
    });

    try {
      const oversizedPayload = JSON.stringify({
        subTab: 'gerencial',
        padding: 'x'.repeat(1_500_000),
      });
      const res = await fetch(`${srv.baseUrl}/api/ai/dashboard-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-admin',
        },
        body: oversizedPayload,
      });
      expect(res.status).toBe(413);
    } finally {
      await srv.close();
    }
  });

  it('Não retorna números fixos quando o Gemini falha com erro de cota (429 RESOURCE_EXHAUSTED)', async () => {
    const srv = await startTestServer({
      verifyIdToken: async () =>
        ({
          uid: 'uid-gemini-quota',
          email: 'financeiro@empresa.com',
          role: 'financeiro',
        }) as any,
      generateAiDashboardContent: async () => {
        const err: any = new Error('RESOURCE_EXHAUSTED: Quota exceeded');
        err.status = 429;
        throw err;
      },
    });

    try {
      const res = await fetch(`${srv.baseUrl}/api/ai/dashboard-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-financeiro',
        },
        body: JSON.stringify({ subTab: 'financeiro' }),
      });
      expect(res.status).toBe(429);
      const body = await res.json();
      expect(body.ok).toBe(false);
      expect(body.errorCode).toBe('RESOURCE_EXHAUSTED');
      expect(body.report).toBeUndefined();
    } finally {
      await srv.close();
    }
  });
});

describe('Blindagem HTTP, Validação de IDs e Isolamento Multi-Tenant (/server.ts)', () => {
  it('Emite cabeçalhos de segurança compatíveis com iFrame e omite X-Powered-By e X-Frame-Options', async () => {
    const srv = await startTestServer();
    try {
      const res = await fetch(`${srv.baseUrl}/api/health`);
      expect(res.status).toBe(200);
      expect(res.headers.get('x-powered-by')).toBeNull();
      expect(res.headers.get('x-frame-options')).toBeNull();
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
      expect(res.headers.get('x-dns-prefetch-control')).toBe('off');
      expect(res.headers.get('permissions-policy')).toContain('camera=()');
    } finally {
      await srv.close();
    }
  });

  it('Rejeita identificadores inválidos (400) em /api/empresas/provision, /set-password e /api/team/users', async () => {
    const srv = await startTestServer({
      verifyIdToken: async (token) => {
        if (token === 'master') {
          return { uid: 'uid-master', email: 'glprofit.adm@gmail.com', role: 'admin' } as any;
        }
        return { uid: 'uid-empresa', email: 'gestor@academia.com', role: 'empresa', companyId: 'emp-1' } as any;
      },
    });

    try {
      const badProvision = await fetch(`${srv.baseUrl}/api/empresas/provision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer master' },
        body: JSON.stringify({
          empresa: { id: '../bad/id', name: 'Academia X', email: 'x@x.com' },
        }),
      });
      expect(badProvision.status).toBe(400);

      const badSetPassword = await fetch(`${srv.baseUrl}/api/empresas/emp$invalido!/set-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer master' },
        body: JSON.stringify({ email: 'a@b.com', password: 'Password123' }),
      });
      expect(badSetPassword.status).toBe(400);

      const badTeamUser = await fetch(`${srv.baseUrl}/api/team/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer empresa' },
        body: JSON.stringify({
          user: { name: 'Prof Teste', email: 'prof@academia.com', role: 'treinador', companyId: 'emp/../hack' },
          password: 'Password123',
        }),
      });
      expect(badTeamUser.status).toBe(400);
    } finally {
      await srv.close();
    }
  });

  it('Bloqueia escalação para admin e cadastro cross-tenant (403) em /api/team/users', async () => {
    const srv = await startTestServer({
      verifyIdToken: async () =>
        ({
          uid: 'uid-gerente',
          email: 'gerente@emp1.com',
          role: 'gerente',
          companyId: 'emp-1',
        }) as any,
    });

    try {
      const escalationRes = await fetch(`${srv.baseUrl}/api/team/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-gerente' },
        body: JSON.stringify({
          user: { name: 'Hack Admin', email: 'hack@emp1.com', role: 'admin', companyId: 'emp-1' },
          password: 'Password123',
        }),
      });
      expect(escalationRes.status).toBe(403);

      const crossTenantRes = await fetch(`${srv.baseUrl}/api/team/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-gerente' },
        body: JSON.stringify({
          user: { name: 'Prof Invasor', email: 'prof@emp2.com', role: 'treinador', companyId: 'emp-2' },
          password: 'Password123',
        }),
      });
      expect(crossTenantRes.status).toBe(403);
    } finally {
      await srv.close();
    }
  });

  it('Rejeita companyId inválido em /api/cadastro/validate-link', async () => {
    const srv = await startTestServer();
    try {
      const res = await fetch(`${srv.baseUrl}/api/cadastro/validate-link?companyId=../etc`);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.valid).toBe(false);
      expect(body.reason).toBe('INVALID_COMPANY_ID');
    } finally {
      await srv.close();
    }
  });
});

