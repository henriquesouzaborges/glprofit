import { SystemUser, SystemUserRole, TabType } from '../types';

export const MASTER_ADMIN_EMAIL = 'glprofit.adm@gmail.com';
export const MATRIX_COMPANY_ID = 'matriz-gl-pro-fit';

export const INITIAL_SYSTEM_USERS: SystemUser[] = [
  {
    id: 'admin-master-01',
    name: 'GL PRO FIT ADM',
    email: MASTER_ADMIN_EMAIL,
    role: 'admin',
    phone: '(61)992095123',
    department: 'Diretoria Executiva & Master',
    active: true,
    createdAt: '2026-11-01',
    lastLogin: '2026-11-17',
    mustChangePassword: false,
    permissions: ['all'],
    companyId: MATRIX_COMPANY_ID,
    empresaId: MATRIX_COMPANY_ID,
    empresaName: 'GL PRO FIT'
  }
];

const GUEST_UNAUTHENTICATED_USER: SystemUser = {
  id: 'guest-unauthenticated',
  name: 'Visitante',
  email: '',
  role: 'student',
  active: false,
  createdAt: '',
  permissions: []
};

const STORAGE_KEY = 'vbsport_system_users';
const ACTIVE_USER_KEY = 'vbsport_active_user';
const AUTH_USER_KEY = 'vbsport_auth_user';
const USERS_CLEANUP_FLAG = 'glprofit_users_clean_v400';

const LEGACY_MOCK_USER_IDS = new Set(['usr-1', 'usr-2', 'usr-3', 'usr-4', 'usr-5', 'usr-6']);

export const isMasterAdminUser = (user?: SystemUser | null): boolean => {
  if (!user) return false;
  const cleanEmail = (user.email || '').trim().toLowerCase();
  if (cleanEmail === 'marinho.gianluca@gmail.com') return false;
  return cleanEmail === MASTER_ADMIN_EMAIL || user.id === 'admin-master-01';
};

export const isStudentRole = (role?: string | null): boolean => {
  return role === 'student' || role === 'aluno';
};

export const isEmpresaRole = (role?: string | null): boolean => {
  return role === 'empresa' || role === 'gerente';
};

export const isPrimaryEmpresaRole = (role?: string | null): boolean => {
  return role === 'empresa';
};

export const isLegacyMasterOrOldAdmin = (u: any): boolean => {
  if (!u || !u.email) return true;
  const cleanEmail = String(u.email).trim().toLowerCase();
  if (cleanEmail === 'marinho.gianluca@gmail.com') return true;
  if (u.id === 'usr-1') return true;
  if (
    u.role === 'admin' &&
    cleanEmail !== MASTER_ADMIN_EMAIL &&
    String(u.name || '').toLowerCase().includes('gianluca')
  ) {
    return true;
  }
  return false;
};

const isLegacyFictitiousUser = (u: any): boolean => {
  if (!u || !u.email) return true;
  const cleanEmail = String(u.email).trim().toLowerCase();
  if (cleanEmail === MASTER_ADMIN_EMAIL || u.id === 'admin-master-01') return false;
  if (isLegacyMasterOrOldAdmin(u)) return true;
  if (u.id && LEGACY_MOCK_USER_IDS.has(String(u.id))) return true;
  if (cleanEmail.endsWith('@vbsport.com.br') || cleanEmail.endsWith('@glprofit.com')) return true;
  if (
    u.lastLogin === 'Agora' &&
    (u.department === 'Instrutores & Treinadores' || u.department === 'Atendimento & Geral') &&
    !u.phone
  ) {
    return true;
  }
  return false;
};

const sanitizeSessionStorageIfLegacy = (): void => {
  if (typeof window === 'undefined') return;
  try {
    const rawActive = localStorage.getItem(ACTIVE_USER_KEY);
    if (rawActive) {
      const parsedActive = JSON.parse(rawActive);
      if (isLegacyFictitiousUser(parsedActive) || isLegacyMasterOrOldAdmin(parsedActive)) {
        localStorage.removeItem(ACTIVE_USER_KEY);
        localStorage.removeItem(AUTH_USER_KEY);
        localStorage.removeItem('vbsport_auth_session');
      }
    }
  } catch {
    localStorage.removeItem(ACTIVE_USER_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  }
};

export const getSystemUsers = (): SystemUser[] => {
  try {
    if (typeof window !== 'undefined' && localStorage.getItem(USERS_CLEANUP_FLAG) !== 'true') {
      const savedRaw = localStorage.getItem(STORAGE_KEY);
      let preservedValidUsers: SystemUser[] = [];
      if (savedRaw) {
        try {
          const parsedExisting = JSON.parse(savedRaw);
          if (Array.isArray(parsedExisting)) {
            preservedValidUsers = parsedExisting.filter(
              u => !isLegacyFictitiousUser(u) && !isLegacyMasterOrOldAdmin(u) && u?.email?.trim().toLowerCase() !== MASTER_ADMIN_EMAIL
            );
          }
        } catch {
          preservedValidUsers = [];
        }
      }
      const nextUsers = [INITIAL_SYSTEM_USERS[0], ...preservedValidUsers];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUsers));
      sanitizeSessionStorageIfLegacy();
      localStorage.setItem(USERS_CLEANUP_FLAG, 'true');
      return nextUsers;
    }

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const cleaned = parsed
          .filter(u => !isLegacyFictitiousUser(u) && !isLegacyMasterOrOldAdmin(u))
          .map(u => {
            const cleanEmail = u.email.trim().toLowerCase();
            if (cleanEmail === MASTER_ADMIN_EMAIL || u.id === 'admin-master-01') {
              return {
                ...INITIAL_SYSTEM_USERS[0],
                lastLogin: u.lastLogin || INITIAL_SYSTEM_USERS[0].lastLogin,
                avatar: u.avatar
              };
            }
            return u;
          });

        const map = new Map<string, SystemUser>();
        cleaned.forEach(u => {
          if (u && u.email) {
            map.set(u.email.trim().toLowerCase(), u);
          }
        });
        if (!map.has(MASTER_ADMIN_EMAIL)) {
          map.set(MASTER_ADMIN_EMAIL, INITIAL_SYSTEM_USERS[0]);
        }
        const deduped = Array.from(map.values());
        return deduped.length > 0 ? deduped : INITIAL_SYSTEM_USERS;
      }
    }
  } catch (e) {
    console.error('Erro ao ler usuários do sistema:', e);
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SYSTEM_USERS));
  }
  return INITIAL_SYSTEM_USERS;
};

/**
 * Retorna apenas os usuários visíveis para o operador atual (isolando empresas e ocultando o ADM Master de terceiros).
 */
export const getScopedSystemUsers = (currentUser?: SystemUser | null, allUsers?: SystemUser[]): SystemUser[] => {
  const source = (allUsers || getSystemUsers()).filter(
    u => !isLegacyFictitiousUser(u) && !isLegacyMasterOrOldAdmin(u)
  );
  if (!currentUser) return [];
  if (isMasterAdminUser(currentUser)) {
    return source;
  }
  if (isStudentRole(currentUser.role)) {
    return source.filter(u => u.id === currentUser.id);
  }
  const callerCompany = currentUser.companyId || currentUser.empresaId || '';
  return source.filter(u => {
    if (isMasterAdminUser(u) || u.role === 'admin') return false;
    const uCompany = u.companyId || u.empresaId || '';
    if (callerCompany) {
      return uCompany === callerCompany || u.id === currentUser.id;
    }
    return u.id === currentUser.id;
  });
};

export interface CompanyStaffFilterOptions {
  includeInactive?: boolean;
  onlyRole?: SystemUserRole;
  allUsers?: SystemUser[];
}

/**
 * Retorna exclusivamente os usuários de equipe/operação da empresa atual (sem alunos e sem vazar ADM Master).
 */
export const getCompanyStaffUsers = (
  currentUser?: SystemUser | null,
  options?: CompanyStaffFilterOptions
): SystemUser[] => {
  const scoped = getScopedSystemUsers(currentUser, options?.allUsers);
  const callerIsMaster = isMasterAdminUser(currentUser);
  const includeInactive = options?.includeInactive ?? false;
  const onlyRole = options?.onlyRole;

  return scoped.filter(u => {
    if (isStudentRole(u.role)) return false;
    if (!callerIsMaster && (isMasterAdminUser(u) || u.role === 'admin')) return false;
    if (!includeInactive && u.active === false) return false;
    if (onlyRole && u.role !== onlyRole) return false;
    return true;
  });
};

export const getStaffRoleLabel = (role?: string, department?: string): string => {
  if (department && department.trim()) {
    const deptLower = department.toLowerCase();
    if (deptLower.includes('auxiliar') || deptLower.includes('estágio')) return 'Auxiliar / Assistente';
    if (deptLower.includes('secret')) return 'Secretário(a) / Recepção';
  }
  switch (role) {
    case 'admin':
      return 'Administrador Master';
    case 'empresa':
      return 'Gestão da Empresa';
    case 'gerente':
      return 'Gerente / Coordenador';
    case 'treinador':
      return 'Professor(a) / Treinador';
    case 'financeiro':
      return 'Financeiro / Caixa';
    case 'recepcao':
      return 'Secretário(a) / Recepção';
    default:
      return department || 'Equipe da Unidade';
  }
};

const VALID_FIRESTORE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

const VALID_USER_ROLES = new Set(['admin', 'empresa', 'gerente', 'treinador', 'recepcao', 'financeiro', 'aluno', 'student']);

export const saveSystemUsers = (users: SystemUser[]): void => {
  try {
    const sanitizedUsers = users
      .filter(u => !isLegacyMasterOrOldAdmin(u) && !isLegacyFictitiousUser(u))
      .map(({ password: _ignoredPassword, ...rest }) => ({
        ...rest,
        active: typeof rest.active === 'boolean' ? rest.active : true,
        name: String(rest.name || 'Usuário').trim().slice(0, 128),
        email: String(rest.email || '').trim().toLowerCase().slice(0, 128)
      }) as SystemUser);

    const nextRaw = JSON.stringify(sanitizedUsers);
    const prevRaw = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (prevRaw === nextRaw) {
      return;
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, nextRaw);
      window.dispatchEvent(new CustomEvent('glprofit_system_users_updated', { detail: sanitizedUsers }));
    }
    import('./firebaseDbService').then(({ syncCollectionToFirestore, auth }) => {
      const fbUser = auth?.currentUser;
      if (fbUser && sanitizedUsers.length > 0) {
        const currentEmail = (fbUser.email || '').trim().toLowerCase();
        const isMaster = currentEmail === MASTER_ADMIN_EMAIL;
        const activeUser = getActiveSessionUser();
        const callerCompanyId = activeUser?.companyId || activeUser?.empresaId || '';

        const emailsWithRealUid = new Set<string>();
        sanitizedUsers.forEach(u => {
          if (!String(u.id || '').startsWith('emp-usr-') && u.email) {
            emailsWithRealUid.add(u.email.trim().toLowerCase());
          }
        });

        const toSync = sanitizedUsers.filter(u => {
          if (!u.id || !VALID_FIRESTORE_ID_REGEX.test(String(u.id)) || !u.name || !u.email) {
            return false;
          }
          if (!VALID_USER_ROLES.has(String(u.role || '')) || typeof u.active !== 'boolean') {
            return false;
          }
          if (String(u.id).startsWith('emp-usr-') && emailsWithRealUid.has(u.email.trim().toLowerCase())) {
            return false;
          }
          if (isMaster) return true;
          if (isMasterAdminUser(u) || u.role === 'admin') return false;
          const uCompanyId = u.companyId || u.empresaId || '';
          return (
            u.id === fbUser.uid ||
            (Boolean(callerCompanyId) && uCompanyId === callerCompanyId)
          );
        });
        if (toSync.length > 0) {
          syncCollectionToFirestore('system_users', toSync);
        }
      }
    }).catch(err => {
      console.warn('Sync users skipped:', err);
    });
  } catch (e) {
    console.error('Erro ao salvar usuários do sistema:', e);
  }
};

export const deleteSystemUser = async (userId: string): Promise<void> => {
  if (userId === 'admin-master-01') return;
  try {
    const current = getSystemUsers();
    const updated = current.filter(u => u.id !== userId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('glprofit_system_users_updated', { detail: updated }));
    }
    const { deleteDocFromFirestore, auth } = await import('./firebaseDbService');
    if (auth?.currentUser) {
      await Promise.all([
        deleteDocFromFirestore('system_users', userId),
        deleteDocFromFirestore('users', userId).catch(() => {})
      ]);
    }
  } catch (e) {
    console.error('Erro ao excluir usuário do sistema:', e);
  }
};

export const findUserByEmail = (email: string): SystemUser | null => {
  if (!email) return null;
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === 'marinho.gianluca@gmail.com') return null;
  const users = getSystemUsers();
  return users.find(u => u.email.trim().toLowerCase() === cleanEmail) || null;
};

export const getActiveSessionUser = (): SystemUser => {
  try {
    if (typeof window === 'undefined') return GUEST_UNAUTHENTICATED_USER;
    getSystemUsers();

    const saved = localStorage.getItem(ACTIVE_USER_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.email) {
        if (isLegacyMasterOrOldAdmin(parsed) || isLegacyFictitiousUser(parsed)) {
          localStorage.removeItem(ACTIVE_USER_KEY);
          localStorage.removeItem(AUTH_USER_KEY);
          return GUEST_UNAUTHENTICATED_USER;
        }
        const cleanEmail = String(parsed.email).trim().toLowerCase();
        if (cleanEmail === MASTER_ADMIN_EMAIL) {
          return INITIAL_SYSTEM_USERS[0];
        }
        const matched = findUserByEmail(cleanEmail);
        if (matched && !isMasterAdminUser(matched)) {
          return {
            ...matched,
            companyId: parsed.companyId || matched.companyId || matched.empresaId,
            empresaId: parsed.empresaId || matched.empresaId || matched.companyId,
            empresaName: parsed.empresaName || matched.empresaName,
            role: parsed.role || matched.role,
            permissions: Array.isArray(parsed.permissions) && parsed.permissions.length > 0 ? parsed.permissions : matched.permissions
          };
        }
        return parsed as SystemUser;
      }
    }
  } catch (e) {
    console.error('Erro ao carregar sessão ativa:', e);
  }
  return GUEST_UNAUTHENTICATED_USER;
};

export const setActiveSessionUser = (user: SystemUser | null): void => {
  try {
    if (user && isLegacyMasterOrOldAdmin(user)) {
      user = null;
    }
    if (user) {
      const { password: _ignoredPassword, ...cleanUser } = user as SystemUser;
      if (typeof window !== 'undefined') {
        localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(cleanUser));
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify({
          name: cleanUser.name,
          email: cleanUser.email,
          role: cleanUser.role
        }));
        window.dispatchEvent(new CustomEvent('glprofit_active_user_updated', { detail: cleanUser }));
      }
    } else if (typeof window !== 'undefined') {
      localStorage.removeItem(ACTIVE_USER_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      window.dispatchEvent(new CustomEvent('glprofit_active_user_updated', { detail: null }));
    }
  } catch (e) {
    console.error('Erro ao salvar sessão ativa:', e);
  }
};

export interface SystemModuleDefinition {
  id: string;
  label: string;
  description: string;
  category: 'core' | 'operacional' | 'financeiro' | 'sistema';
}

export const ALL_SYSTEM_MODULES: SystemModuleDefinition[] = [
  { id: 'inicio', label: 'Painel Inicial (Visão Geral)', description: 'Visão geral, indicadores do dia e atalhos', category: 'core' },
  { id: 'dashboards', label: 'Dashboards & Indicadores BI', description: 'Gráficos gerenciais, retenção e ticket médio', category: 'core' },
  { id: 'alunos', label: 'Alunos & Matrículas', description: 'Cadastro, matrículas, faturas e ficha do aluno', category: 'operacional' },
  { id: 'professores', label: 'Professores & Colaboradores', description: 'Folha de ponto, tarefas e agenda da equipe técnica', category: 'operacional' },
  { id: 'agenda', label: 'Agenda, Turmas & Locações', description: 'Grade horária, check-in e reserva de quadras', category: 'operacional' },
  { id: 'empresas_clientes', label: 'Empresas Clientes (B2B SaaS)', description: 'Gestão de contratos, licenciamento e liberação de módulos por cliente', category: 'core' },
  { id: 'crm', label: 'CRM & Funil de Vendas', description: 'Gestão de leads, follow-up e oportunidades', category: 'operacional' },
  { id: 'whatsapp', label: 'WhatsApp Multi-Atendimento', description: 'Multi-atendimento, disparo de mensagens e avisos (Em breve • Fase 2)', category: 'operacional' },
  { id: 'financeiro', label: 'Financeiro, Caixa & DRE', description: 'Contas a pagar/receber, conciliação e DRE', category: 'financeiro' },
  { id: 'pay', label: 'GL Profit Pay (Recorrência & Links)', description: 'Sub-aba do Financeiro: cobrança recorrente no cartão, PIX e links de pagamento', category: 'financeiro' },
  { id: 'treinos', label: 'Treinos & Fichas de Alunos', description: 'Prescrição de fichas, exercícios e divisões A/B/C', category: 'operacional' },
  { id: 'bem_estar', label: 'Questionário de Bem-Estar', description: 'Monitoramento diário de sono, PSE, EVA, estresse, prontidão e matriz do elenco', category: 'operacional' },
  { id: 'avaliacoes', label: 'Avaliações Físicas', description: 'Protocolos de dobras (Pollock), perimetria, bioimpedância, testes e biometria inicial', category: 'operacional' },
  { id: 'vendas', label: 'Vendas & PDV Balcão', description: 'Venda rápida de planos, produtos e serviços', category: 'financeiro' },
  { id: 'comandas', label: 'Lanchonete', description: 'Controle da lanchonete da empresa, pedidos de alunos e consumos', category: 'financeiro' },
  { id: 'estoque', label: 'Estoque & Produtos', description: 'Inventário, movimentações e alerta de estoque baixo', category: 'financeiro' },
  { id: 'nutricao', label: 'Nutrição & Dietas', description: 'Planos alimentares, cálculo de macros, suplementação e bioimpedância', category: 'operacional' },
  { id: 'relatorios', label: 'Relatórios & Exportações', description: 'Exportação em Excel/PDF de faturamento e frequência', category: 'sistema' },
  { id: 'configuracoes', label: 'Configurações da Unidade', description: 'Parâmetros da academia, usuários e permissões', category: 'sistema' }
];

export const getModuleName = (tabId: string): string => {
  const normalized = tabId.toLowerCase().trim();
  if (normalized === 'clientes') return 'Alunos & Clientes';
  if (normalized === 'professores') return 'Professores';
  if (normalized === 'treino') return 'Treinos & Fichas';
  if (normalized === 'avaliacoes' || normalized === 'avaliacoes_fisicas') return 'Avaliações Físicas';
  if (normalized === 'nutricao') return 'Nutrição & Dietas';
  if (normalized === 'bem_estar') return 'Questionário de Bem-Estar';
  const found = ALL_SYSTEM_MODULES.find(m => m.id === normalized);
  return found ? found.label : tabId.toUpperCase();
};

export const updateSystemUser = (userId: string, updates: Partial<SystemUser>): SystemUser | null => {
  const users = getSystemUsers();
  const index = users.findIndex(u => u.id === userId);
  if (index === -1) return null;

  const updatedUser: SystemUser = {
    ...users[index],
    ...updates
  };
  users[index] = updatedUser;
  saveSystemUsers(users);

  const activeUser = getActiveSessionUser();
  if (activeUser && (activeUser.id === userId || activeUser.email.toLowerCase() === updatedUser.email.toLowerCase())) {
    setActiveSessionUser(updatedUser);
  }

  return updatedUser;
};

export const DEFAULT_EMPRESA_ALLOWED_MODULES: TabType[] = [
  'inicio',
  'dashboards',
  'clientes',
  'professores',
  'crm',
  'agenda',
  'financeiro',
  'relatorios',
  'configuracoes'
];

export const DEFAULT_STUDENT_PERMISSIONS: string[] = [
  'inicio',
  'treino',
  'agenda'
];

export const STUDENT_ALLOWED_TABS = new Set([
  'inicio',
  'treino',
  'treinos',
  'agenda',
  'avaliacoes',
  'avaliacoes_fisicas',
  'bem_estar',
  'nutricao',
  'financeiro'
]);

export interface StudentModuleOption {
  id: TabType;
  label: string;
  description: string;
  companyModuleIds: string[];
  required?: boolean;
}

export const STUDENT_ASSIGNABLE_MODULES: StudentModuleOption[] = [
  {
    id: 'inicio',
    label: 'Meu Perfil & Início',
    description: 'Visualização dos dados cadastrais, matrícula e atalhos dos módulos liberados',
    companyModuleIds: ['inicio'],
    required: true
  },
  {
    id: 'treino',
    label: 'Treino do Dia & Fichas',
    description: 'Acesso às fichas prescritas, séries, cargas e cronômetro de descanso',
    companyModuleIds: ['treino', 'treinos']
  },
  {
    id: 'agenda',
    label: 'Agenda & Grade de Turmas',
    description: 'Consulta ao calendário da academia e grade de horários das aulas',
    companyModuleIds: ['agenda']
  },
  {
    id: 'avaliacoes',
    label: 'Avaliações Físicas',
    description: 'Acompanhamento de anamnese, bioimpedância, perimetria e evolução física',
    companyModuleIds: ['avaliacoes', 'avaliacoes_fisicas']
  },
  {
    id: 'bem_estar',
    label: 'Bem-Estar & Prontidão',
    description: 'Check-in diário de sono, fadiga, dor (EVA) e análise individual de prontidão',
    companyModuleIds: ['bem_estar']
  },
  {
    id: 'nutricao',
    label: 'Nutrição & Dietas',
    description: 'Plano alimentar, metas de hidratação e recomendações nutricionais',
    companyModuleIds: ['nutricao']
  },
  {
    id: 'financeiro',
    label: 'Financeiro (Faturas)',
    description: 'Consulta das próprias mensalidades, histórico e faturas em aberto',
    companyModuleIds: ['financeiro']
  }
];

const MODULE_ID_ALIASES: Record<string, string[]> = {
  clientes: ['clientes', 'alunos'],
  alunos: ['alunos', 'clientes'],
  treino: ['treino', 'treinos'],
  treinos: ['treinos', 'treino'],
  avaliacoes: ['avaliacoes', 'avaliacoes_fisicas'],
  avaliacoes_fisicas: ['avaliacoes_fisicas', 'avaliacoes']
};

export const isModuleEnabledInCompany = (
  moduleId: string,
  companyAllowedModules: string[]
): boolean => {
  if (!Array.isArray(companyAllowedModules) || companyAllowedModules.length === 0) {
    return DEFAULT_EMPRESA_ALLOWED_MODULES.includes(moduleId as TabType);
  }
  const normalized = moduleId.toLowerCase().trim();
  if (companyAllowedModules.includes('all')) return normalized !== 'empresas_clientes';
  const candidates = MODULE_ID_ALIASES[normalized] || [normalized];
  return candidates.some(id => companyAllowedModules.includes(id));
};

export const resolveEffectiveStudentPermissions = (
  studentModules?: string[],
  companyAllowedModules?: string[]
): TabType[] => {
  const baseModules =
    Array.isArray(studentModules) && studentModules.length > 0
      ? studentModules.map(m => m.toLowerCase().trim())
      : DEFAULT_STUDENT_PERMISSIONS;

  const hasCompanyContract = Array.isArray(companyAllowedModules) && companyAllowedModules.length > 0;

  const resolved: TabType[] = [];
  for (const mod of STUDENT_ASSIGNABLE_MODULES) {
    if (mod.required) {
      resolved.push(mod.id);
      continue;
    }

    const candidates = MODULE_ID_ALIASES[mod.id] || [mod.id];
    const requestedByStudent = candidates.some(c => baseModules.includes(c));
    if (!requestedByStudent) continue;

    if (hasCompanyContract) {
      const contractedByCompany =
        companyAllowedModules!.includes('all') ||
        mod.companyModuleIds.some(cid => isModuleEnabledInCompany(cid, companyAllowedModules!));
      if (!contractedByCompany) continue;
    }

    resolved.push(mod.id);
  }

  return resolved.length > 0 ? resolved : ['inicio'];
};

/**
 * Checks whether a user is authorized to access a given tab/module.
 * Strict isolation:
 * - Unauthenticated/null users have no tab access.
 * - `empresas_clientes` is strictly exclusive to Master Admin (glprofit.adm@gmail.com).
 * - `student` / `aluno` roles ONLY access modules within STUDENT_ALLOWED_TABS explicitly assigned to them.
 * - `empresa` / `gerente` accounts always keep access to their scoped `configuracoes` profile tab.
 * - Non-master companies and sub-users only access modules explicitly enabled (no silent privilege escalation across modules).
 */
export const hasTabPermission = (tabId: string, user?: SystemUser | null): boolean => {
  if (!user || !user.email) return false;
  const normalized = tabId.toLowerCase().trim();

  // Exclusivo do ADM Master
  if (normalized === 'empresas_clientes') {
    return isMasterAdminUser(user);
  }

  // Isolamento estrito do Portal do Aluno com liberação granular por aluno
  if (isStudentRole(user.role)) {
    if (!STUDENT_ALLOWED_TABS.has(normalized)) return false;
    if (normalized === 'inicio') return true;
    const rawStudentPerms =
      Array.isArray(user.permissions) && user.permissions.length > 0
        ? user.permissions
        : DEFAULT_STUDENT_PERMISSIONS;
    const normalizedStudentPerms = rawStudentPerms.map(p => p.toLowerCase().trim());
    const candidates = MODULE_ID_ALIASES[normalized] || [normalized];
    return candidates.some(c => normalizedStudentPerms.includes(c));
  }

  if (isMasterAdminUser(user)) {
    return true;
  }

  // Configurações próprias da empresa cliente aparecem sempre por padrão para a conta principal da empresa
  if (normalized === 'configuracoes' && isPrimaryEmpresaRole(user.role)) {
    return true;
  }

  const rawPerms = user.permissions || [];
  if ((user.role === 'admin' || rawPerms.includes('all')) && normalized !== 'empresas_clientes') {
    return true;
  }

  const perms = rawPerms.length > 0
    ? rawPerms
    : (isPrimaryEmpresaRole(user.role) ? (DEFAULT_EMPRESA_ALLOWED_MODULES as string[]) : []);

  if (perms.length === 0) return normalized === 'inicio';

  switch (normalized) {
    case 'inicio':
      return perms.includes('inicio');
    case 'dashboards':
      return perms.includes('dashboards');
    case 'clientes':
    case 'alunos':
      return perms.includes('clientes') || perms.includes('alunos');
    case 'professores':
      return perms.includes('professores') || perms.includes('treinador');
    case 'treino':
    case 'treinos':
      return perms.includes('treino') || perms.includes('treinos');
    case 'avaliacoes':
    case 'avaliacoes_fisicas':
      return perms.includes('avaliacoes') || perms.includes('avaliacoes_fisicas');
    case 'nutricao':
      return perms.includes('nutricao');
    case 'bem_estar':
      return perms.includes('bem_estar');
    case 'agenda':
      return perms.includes('agenda');
    case 'financeiro':
      return perms.includes('financeiro');
    case 'pay':
      return perms.includes('pay');
    case 'vendas':
      return perms.includes('vendas');
    case 'comandas':
      return perms.includes('comandas');
    case 'estoque':
      return perms.includes('estoque');
    case 'crm':
      return perms.includes('crm');
    case 'whatsapp':
      return perms.includes('whatsapp');
    case 'relatorios':
      return perms.includes('relatorios');
    case 'configuracoes':
      return perms.includes('configuracoes');
    default:
      return perms.includes(normalized);
  }
};

export const getFirstAllowedTab = (user?: SystemUser | null): string => {
  const tabsInDisplayOrder = [
    'inicio',
    'dashboards',
    'clientes',
    'professores',
    'crm',
    'agenda',
    'whatsapp',
    'pay',
    'financeiro',
    'estoque',
    'comandas',
    'treino',
    'avaliacoes',
    'nutricao',
    'bem_estar',
    'relatorios',
    'empresas_clientes',
    'configuracoes'
  ];

  for (const tab of tabsInDisplayOrder) {
    if (hasTabPermission(tab, user)) {
      return tab;
    }
  }

  return 'inicio';
};

// Assinatura em tempo real de usuários (isolada por tenant e restrita a Master/Empresa/Gerente)
if (typeof window !== 'undefined') {
  Promise.all([
    import('firebase/auth'),
    import('firebase/firestore'),
    import('./firebaseDbService')
  ]).then(([{ onAuthStateChanged }, { doc, getDoc, where }, { db, subscribeToFirestoreCollection, deleteDocFromFirestore, auth }]) => {
    let unsubUsers: (() => void) | null = null;
    onAuthStateChanged(auth, async (fbUser) => {
      if (unsubUsers) {
        unsubUsers();
        unsubUsers = null;
      }
      if (!fbUser) return;

      const cleanEmail = (fbUser.email || '').trim().toLowerCase();
      let resolvedRole: SystemUserRole | undefined;
      let resolvedCompanyId: string | undefined;

      if (cleanEmail === MASTER_ADMIN_EMAIL) {
        resolvedRole = 'admin';
        resolvedCompanyId = MATRIX_COMPANY_ID;
      } else {
        try {
          const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
          if (userSnap.exists()) {
            const d = userSnap.data() as any;
            resolvedRole = d?.role;
            resolvedCompanyId = d?.companyId || d?.empresaId;
          } else {
            const sysSnap = await getDoc(doc(db, 'system_users', fbUser.uid));
            if (sysSnap.exists()) {
              const d = sysSnap.data() as any;
              resolvedRole = d?.role;
              resolvedCompanyId = d?.companyId || d?.empresaId;
            }
          }
        } catch {
          // Segue fallback local seguro
        }
        if (!resolvedRole) {
          const localActive = getActiveSessionUser();
          if (localActive?.email?.trim().toLowerCase() === cleanEmail) {
            resolvedRole = localActive.role;
            resolvedCompanyId = localActive.companyId || localActive.empresaId;
          }
        }
      }

      if (resolvedRole !== 'admin' && resolvedRole !== 'empresa' && resolvedRole !== 'gerente') {
        return;
      }

      const isMaster = cleanEmail === MASTER_ADMIN_EMAIL;
      if (!isMaster && !resolvedCompanyId) {
        return;
      }

      const constraints = !isMaster && resolvedCompanyId
        ? [where('companyId', '==', resolvedCompanyId)]
        : undefined;

      unsubUsers = subscribeToFirestoreCollection(
        'system_users',
        (remoteUsers: SystemUser[]) => {
          try {
            if (!remoteUsers || remoteUsers.length === 0) return;

            if (isMaster) {
              const legacyRemote = remoteUsers.filter(u => isLegacyFictitiousUser(u));
              legacyRemote.forEach(legacy => {
                if (legacy?.id) {
                  deleteDocFromFirestore('system_users', legacy.id).catch(() => {});
                }
              });
            }

            const validRemote = remoteUsers.filter(u => !isLegacyFictitiousUser(u) && (isMaster || !isMasterAdminUser(u)));
            const mergedMap = new Map<string, SystemUser>();
            if (isMaster) {
              mergedMap.set(MASTER_ADMIN_EMAIL, INITIAL_SYSTEM_USERS[0]);
            }
            validRemote.forEach(u => {
              const uEmail = (u.email || '').trim().toLowerCase();
              if (!uEmail) return;
              if (uEmail === MASTER_ADMIN_EMAIL && isMaster) {
                mergedMap.set(uEmail, {
                  ...INITIAL_SYSTEM_USERS[0],
                  lastLogin: u.lastLogin || INITIAL_SYSTEM_USERS[0].lastLogin,
                  avatar: u.avatar
                });
              } else if (uEmail !== MASTER_ADMIN_EMAIL) {
                const existing = mergedMap.get(uEmail);
                const isPlaceholder = String(u.id || '').startsWith('emp-usr-');
                const existingIsPlaceholder = existing ? String(existing.id || '').startsWith('emp-usr-') : false;
                if (!existing || (existingIsPlaceholder && !isPlaceholder) || !isPlaceholder) {
                  mergedMap.set(uEmail, u);
                }
              }
            });
            const mergedList = Array.from(mergedMap.values());
            const nextRaw = JSON.stringify(mergedList);
            if (localStorage.getItem(STORAGE_KEY) !== nextRaw) {
              localStorage.setItem(STORAGE_KEY, nextRaw);
              window.dispatchEvent(new CustomEvent('glprofit_system_users_updated', { detail: mergedList }));
            }
          } catch (err) {
            console.warn('Erro ao sincronizar usuários remotos:', err);
          }
        },
        undefined,
        undefined,
        constraints
      );
    });
  }).catch(() => {});
}
