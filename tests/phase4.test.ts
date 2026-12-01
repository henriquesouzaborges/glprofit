import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import {
  MASTER_ADMIN_EMAIL,
  MATRIX_COMPANY_ID,
  isMasterAdminUser,
  isStudentRole,
  isEmpresaRole,
  getScopedSystemUsers,
  hasTabPermission,
  getActiveSessionUser,
  STUDENT_ALLOWED_TABS,
  DEFAULT_EMPRESA_ALLOWED_MODULES,
  DEFAULT_STUDENT_PERMISSIONS,
  isModuleEnabledInCompany,
} from '../src/services/userService';
import { isMasterAdministrator } from '../src/services/partnerSchoolLicenseService';
import { FRIENDLY_CONNECTION_ERROR } from '../src/services/firebaseDbService';
import { normalizeDashboardAiReport } from '../src/components/tabs/dashboards/aiDashboardService';
import { SYSTEM_VERSION_INFO, APP_VERSION } from '../src/version';
import type { SystemUser } from '../src/types';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relPath), 'utf-8');
}

describe('Fase 4 (v4.0.4) — Governança, Segurança, Isolamento Multi-Tenant e UX', () => {
  it('Mantém versão sincronizada entre package.json, src/version.ts e changelog', () => {
    const pkg = JSON.parse(readProjectFile('package.json'));
    const expectedTag = `v${pkg.version}`;
    expect(APP_VERSION).toBe(expectedTag);
    expect(SYSTEM_VERSION_INFO.version).toBe(expectedTag);
    expect(SYSTEM_VERSION_INFO.changelog[0]?.version).toBe(expectedTag);
  });

  it('Reconhece exclusivamente o ADM Master oficial e bloqueia marinho.gianluca@gmail.com e usuários nulos', () => {
    const masterUser: SystemUser = {
      id: 'admin-master-01',
      name: 'GL PRO FIT ADM',
      email: MASTER_ADMIN_EMAIL,
      role: 'admin',
      active: true,
      permissions: ['all'],
      companyId: MATRIX_COMPANY_ID,
      createdAt: '2026-01-01',
    };
    const legacyFakeMaster: SystemUser = {
      ...masterUser,
      email: 'marinho.gianluca@gmail.com',
    };
    const companyUser: SystemUser = {
      id: 'emp-user-1',
      name: 'Academia Alpha',
      email: 'contato@alpha.com',
      role: 'empresa',
      active: true,
      permissions: ['inicio', 'alunos', 'financeiro'],
      companyId: 'emp-alpha-01',
      createdAt: '2026-01-01',
    };
    const studentUser: SystemUser = {
      id: 'stu-user-1',
      name: 'Aluno Teste',
      email: 'aluno@alpha.com',
      role: 'student',
      active: true,
      permissions: Array.from(STUDENT_ALLOWED_TABS),
      companyId: 'emp-alpha-01',
      createdAt: '2026-01-01',
    };

    expect(isMasterAdminUser(masterUser)).toBe(true);
    expect(isMasterAdminUser(legacyFakeMaster)).toBe(false);
    expect(isMasterAdminUser(companyUser)).toBe(false);
    expect(isMasterAdminUser(studentUser)).toBe(false);
    expect(isMasterAdminUser(null)).toBe(false);

    expect(isMasterAdministrator(masterUser)).toBe(true);
    expect(isMasterAdministrator(legacyFakeMaster)).toBe(false);
    expect(isMasterAdministrator(companyUser)).toBe(false);
    expect(isMasterAdministrator(studentUser)).toBe(false);
    expect(isMasterAdministrator(null)).toBe(false);
    expect(isMasterAdministrator(undefined)).toBe(false);
  });

  it('Isola permissões de abas e lista de usuários para empresas clientes e alunos', () => {
    const masterUser: SystemUser = {
      id: 'admin-master-01',
      name: 'GL PRO FIT ADM',
      email: MASTER_ADMIN_EMAIL,
      role: 'admin',
      active: true,
      permissions: ['all'],
      companyId: MATRIX_COMPANY_ID,
      createdAt: '2026-01-01',
    };
    const empresaUser: SystemUser = {
      id: 'emp-op-1',
      name: 'Gestor Alpha',
      email: 'gestor@alpha.com',
      role: 'empresa',
      active: true,
      permissions: ['inicio', 'alunos', 'configuracoes'],
      companyId: 'emp-alpha',
      createdAt: '2026-01-01',
    };
    const otherCompanyUser: SystemUser = {
      id: 'emp-op-2',
      name: 'Gestor Beta',
      email: 'gestor@beta.com',
      role: 'empresa',
      active: true,
      permissions: ['inicio', 'alunos'],
      companyId: 'emp-beta',
      createdAt: '2026-01-01',
    };
    const studentUser: SystemUser = {
      id: 'stu-1',
      name: 'João Aluno',
      email: 'joao@alpha.com',
      role: 'student',
      active: true,
      permissions: ['inicio', 'alunos', 'treinos', 'empresas_clientes'],
      companyId: 'emp-alpha',
      createdAt: '2026-01-01',
    };

    expect(isEmpresaRole(empresaUser.role)).toBe(true);
    expect(isStudentRole(studentUser.role)).toBe(true);

    // Empresas Clientes e Configurações ADM Master nunca são liberadas para empresa/student
    expect(hasTabPermission('empresas_clientes', masterUser)).toBe(true);
    expect(hasTabPermission('empresas_clientes', empresaUser)).toBe(false);
    expect(hasTabPermission('empresas_clientes', studentUser)).toBe(false);

    // Aluno acessa exclusivamente STUDENT_ALLOWED_TABS
    expect(hasTabPermission('inicio', studentUser)).toBe(true);
    expect(hasTabPermission('treinos', studentUser)).toBe(true);
    expect(hasTabPermission('alunos', studentUser)).toBe(false);
    expect(hasTabPermission('financeiro', studentUser)).toBe(false);

    // getScopedSystemUsers nunca expõe GL PRO FIT ADM ou usuários de outra empresa
    const allUsers = [masterUser, empresaUser, otherCompanyUser, studentUser];
    const scopedForEmpresa = getScopedSystemUsers(empresaUser, allUsers);
    expect(scopedForEmpresa.map(u => u.id)).toEqual(['emp-op-1', 'stu-1']);

    const scopedForStudent = getScopedSystemUsers(studentUser, allUsers);
    expect(scopedForStudent.map(u => u.id)).toEqual(['stu-1']);

    const scopedForMaster = getScopedSystemUsers(masterUser, allUsers);
    expect(scopedForMaster.length).toBe(4);
  });

  it('Retorna sessão não autenticada quando storage está vazio (sem fallback Master Admin)', () => {
    const guest = getActiveSessionUser();
    expect(guest.email).toBe('');
    expect(isMasterAdminUser(guest)).toBe(false);
  });

  it('Garante ausência de senhas/códigos em texto claro e de mensagens técnicas ao usuário final', () => {
    expect(FRIENDLY_CONNECTION_ERROR).toBe('Não conseguimos carregar os dados agora. Verifique sua conexão.');

    const esqueciModal = readProjectFile('src/components/modals/EsqueciSenhaModal.tsx');
    expect(esqueciModal).not.toContain('998877');
    expect(esqueciModal).not.toContain('generatedCode');
    expect(esqueciModal).toContain('sendFirebasePasswordReset');
    expect(esqueciModal).toContain('Se este e-mail estiver cadastrado, você receberá as instruções em instantes.');

    const loginPage = readProjectFile('src/components/LoginPage.tsx');
    expect(loginPage).toContain('Continuar com o Google');
    expect(loginPage).toContain('#747775');
    expect(loginPage).not.toContain('Alteração de e-mail');

    const appTsx = readProjectFile('src/App.tsx');
    expect(appTsx).not.toContain('Falha de Conexão com Firebase Firestore');
    expect(appTsx).not.toContain('Autenticar Firebase');
    expect(appTsx).toContain('subscribeDatabaseStatus');

    const badge = readProjectFile('src/components/DatabaseStatusBadge.tsx');
    expect(badge).not.toContain('Firebase');
    expect(badge).not.toContain('Firestore');
  });

  it('Garante vínculo estrito de aluno via link de convite e validação server-side/rules', () => {
    const cadastroPage = readProjectFile('src/components/CadastroPage.tsx');
    expect(cadastroPage).toContain('Este link de cadastro é inválido. Solicite um novo à academia.');
    expect(cadastroPage).toContain("role: 'student'");

    const serverTs = readProjectFile('server.ts');
    expect(serverTs).toContain("app.post('/api/empresas/provision'");
    expect(serverTs).toContain("app.post('/api/empresas/resend-welcome'");
    expect(serverTs).toContain("app.patch('/api/empresas/:empresaId/status'");
    expect(serverTs).toContain("app.get('/api/cadastro/validate-link'");
    expect(serverTs).toContain('res.status(403)');

    const rules = readProjectFile('firestore.rules');
    expect(rules).toContain('"empresa"');
    expect(rules).toContain("'student'");
  });

  it('Aplica rigorosamente os padrões de módulos por tipo de usuário (ADM Master, Empresa Cliente e Aluno)', () => {
    expect(DEFAULT_EMPRESA_ALLOWED_MODULES).toEqual([
      'inicio',
      'dashboards',
      'clientes',
      'professores',
      'crm',
      'agenda',
      'financeiro',
      'relatorios',
      'configuracoes',
    ]);
    expect(DEFAULT_STUDENT_PERMISSIONS).toEqual(['inicio', 'treino', 'agenda']);

    const defaultEmpresaUser: SystemUser = {
      id: 'emp-default-1',
      name: 'Empresa Padrão',
      email: 'contato@empresapadrao.com',
      role: 'empresa',
      active: true,
      permissions: [...DEFAULT_EMPRESA_ALLOWED_MODULES],
      companyId: 'emp-default-1',
      createdAt: '2026-11-17',
    };

    // Todos os 9 módulos padrão liberados (incluindo alias alunos <-> clientes)
    for (const mod of DEFAULT_EMPRESA_ALLOWED_MODULES) {
      expect(hasTabPermission(mod, defaultEmpresaUser)).toBe(true);
    }
    expect(hasTabPermission('alunos', defaultEmpresaUser)).toBe(true);

    // Módulos extras bloqueados até liberação do ADM Master (sem vazamento entre financeiro/pay/vendas ou treino/avaliacoes)
    const restrictedExtras = [
      'whatsapp',
      'pay',
      'vendas',
      'estoque',
      'comandas',
      'treino',
      'treinos',
      'bem_estar',
      'avaliacoes',
      'nutricao',
      'empresas_clientes',
    ];
    for (const extra of restrictedExtras) {
      expect(hasTabPermission(extra, defaultEmpresaUser)).toBe(false);
    }

    // Liberação pontual pelo ADM Master não vaza para módulos correlatos
    const empresaComWhatsAppETreino: SystemUser = {
      ...defaultEmpresaUser,
      permissions: [...DEFAULT_EMPRESA_ALLOWED_MODULES, 'whatsapp', 'treino'],
    };
    expect(hasTabPermission('whatsapp', empresaComWhatsAppETreino)).toBe(true);
    expect(hasTabPermission('treino', empresaComWhatsAppETreino)).toBe(true);
    expect(hasTabPermission('treinos', empresaComWhatsAppETreino)).toBe(true);
    expect(hasTabPermission('avaliacoes', empresaComWhatsAppETreino)).toBe(false);
    expect(hasTabPermission('nutricao', empresaComWhatsAppETreino)).toBe(false);
    expect(hasTabPermission('bem_estar', empresaComWhatsAppETreino)).toBe(false);
    expect(hasTabPermission('pay', empresaComWhatsAppETreino)).toBe(false);
    expect(hasTabPermission('vendas', empresaComWhatsAppETreino)).toBe(false);

    // Empresa com array de permissões vazio cai exatamente nos 9 módulos padrão
    const empresaFallback: SystemUser = {
      ...defaultEmpresaUser,
      permissions: [],
    };
    expect(hasTabPermission('configuracoes', empresaFallback)).toBe(true);
    expect(hasTabPermission('pay', empresaFallback)).toBe(false);

    // isModuleEnabledInCompany respeita aliases e bloqueia módulos fora da lista
    expect(isModuleEnabledInCompany('alunos', DEFAULT_EMPRESA_ALLOWED_MODULES)).toBe(true);
    expect(isModuleEnabledInCompany('treino', DEFAULT_EMPRESA_ALLOWED_MODULES)).toBe(false);
    expect(isModuleEnabledInCompany('treinos', [...DEFAULT_EMPRESA_ALLOWED_MODULES, 'treino'])).toBe(true);

    // Aluno padrão acessa exclusivamente Meu Perfil (inicio), Treino do Dia (treino/treinos) e Agenda (agenda),
    // e nenhum aluno jamais acessa abas administrativas/operacionais mesmo se presentes em permissões legadas
    const studentWithStalePerms: SystemUser = {
      id: 'stu-legacy-1',
      name: 'Aluno Legado',
      email: 'aluno.legado@academia.com',
      role: 'student',
      active: true,
      permissions: ['inicio', 'treinos', 'agenda', 'clientes', 'financeiro', 'dashboards', 'empresas_clientes'],
      companyId: 'emp-default-1',
      createdAt: '2026-11-17',
    };
    expect(hasTabPermission('inicio', studentWithStalePerms)).toBe(true);
    expect(hasTabPermission('treino', studentWithStalePerms)).toBe(true);
    expect(hasTabPermission('treinos', studentWithStalePerms)).toBe(true);
    expect(hasTabPermission('agenda', studentWithStalePerms)).toBe(true);
    expect(hasTabPermission('avaliacoes', studentWithStalePerms)).toBe(false);
    expect(hasTabPermission('nutricao', studentWithStalePerms)).toBe(false);
    expect(hasTabPermission('bem_estar', studentWithStalePerms)).toBe(false);
    for (const deniedForStudent of [
      'dashboards',
      'clientes',
      'alunos',
      'professores',
      'crm',
      'whatsapp',
      'pay',
      'vendas',
      'estoque',
      'comandas',
      'relatorios',
      'configuracoes',
      'empresas_clientes',
    ]) {
      expect(hasTabPermission(deniedForStudent, studentWithStalePerms)).toBe(false);
    }
  });

  it('Normaliza relatórios de IA e impede erros de .map em respostas inválidas ou parciais', () => {
    expect(normalizeDashboardAiReport('texto legado invalido', 'gerencial', {})).toBeNull();
    expect(normalizeDashboardAiReport(null, 'gerencial', {})).toBeNull();

    const partial = normalizeDashboardAiReport({ statusSummary: 'OK' }, 'crm', { leads: 10 });
    expect(partial).not.toBeNull();
    expect(Array.isArray(partial?.goalsComparison)).toBe(true);
    expect(Array.isArray(partial?.keyStrengths)).toBe(true);
    expect(Array.isArray(partial?.criticalRisks)).toBe(true);
    expect(Array.isArray(partial?.actionableSuggestions)).toBe(true);
    expect(partial?.decisionSimulation).toBeDefined();

    const serverTs = readProjectFile('server.ts');
    expect(serverTs).toContain("model: 'gemini-4-hydrogen'");
    expect(serverTs).toContain("'User-Agent': 'aistudio-build'");
    expect(serverTs).toContain('response.text ||');
    expect(serverTs).not.toContain('gemini-3.8-flash');
  });
});
