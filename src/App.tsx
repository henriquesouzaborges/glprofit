import React, { useState, useEffect, useRef, Suspense } from 'react';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import { 
  INITIAL_SETTINGS, 
  INITIAL_PLANS, 
  INITIAL_STUDENTS, 
  INITIAL_PRODUCTS, 
  INITIAL_TRANSACTIONS, 
  INITIAL_CLASSES, 
  INITIAL_WORKOUTS, 
  INITIAL_LEADS,
  INITIAL_COMANDAS,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_SUPPLIERS,
  INITIAL_PAY_RECURRING,
  INITIAL_PAYMENT_LINKS,
  INITIAL_CRM_ACTIVITIES,
  INITIAL_CRM_AUTOMATIONS,
  INITIAL_SATISFACTION_SURVEYS,
  INITIAL_CALENDAR_EVENTS
} from './mockData';
import { 
  Student, 
  StudentStatus, 
  FinancialTransaction, 
  Plan, 
  Product, 
  ClassSession, 
  WorkoutPlan, 
  ExerciseLoadLog,
  Lead, 
  LeadStage, 
  GymSettings,
  Comanda,
  ComandaItem,
  StockMovement,
  Supplier,
  PayRecurringCharge,
  PaymentLink,
  PaymentMethod,
  CrmSubTab,
  CrmActivity,
  CrmAutomation,
  SatisfactionSurveyResponse,
  CalendarEvent,
  AgendaSubTab,
  TreinoSubTab,
  AvaliacoesSubTab,
  NutricaoSubTab,
  BemEstarSubTab,
  WhatsappSubTab,
  FinanceiroSubTab,
  ProfessoresSubTab,
  SystemUser,
  SystemUserRole,
  EmpresaCliente,
  EmpresasClientesSubTab,
  CompanyStudentLink,
  TabType,
  ContractTemplate,
  StudentContract,
  CompanyLocation,
  CompanyGoal,
  CompanyPaymentMethod,
  CompanyModality,
  CompanyService,
  WellnessCheckin,
  PhysicalAssessmentData
} from './types';
import { 
  getActiveSessionUser, 
  setActiveSessionUser, 
  findUserByEmail,
  hasTabPermission,
  getFirstAllowedTab,
  getModuleName,
  getSystemUsers,
  saveSystemUsers,
  deleteSystemUser,
  isMasterAdminUser,
  isStudentRole,
  isEmpresaRole,
  isModuleEnabledInCompany,
  DEFAULT_EMPRESA_ALLOWED_MODULES,
  DEFAULT_STUDENT_PERMISSIONS,
  MATRIX_COMPANY_ID,
  resolveEffectiveStudentPermissions
} from './services/userService';
import { sendFirebasePasswordReset, registerFirebaseAuthAccount, mapFirebaseAuthError } from './lib/firebase';
import { sanitizeStudentsLegacyPlans } from './services/studentService';
import {
  getStoredCompanyStudentLinks,
  isCompanyScopedUser,
  reconcileEmpresasWithLinks,
  resolveActiveEmpresaForUser,
  recordCompanyStudentLink,
  saveCompanyStudentLinksToStorage,
  sanitizeGymSettings,
  resolveRegisteredMainCompanyName,
  getStoredStudentInvites,
  saveStudentInvitesToStorage
} from './services/studentInviteService';
import { Lock, ShieldAlert, SlidersHorizontal, AlertTriangle } from 'lucide-react';
import { Header } from './components/Header';
import { TopNav } from './components/TopNav';
import type { DashboardSubTab } from './components/tabs/DashboardsTab';
import type { WhatsappTargetChat } from './components/tabs/whatsapp/WhatsappTab';
import type { ConfigSubTab } from './components/tabs/ConfiguracoesTab';
import { EmpresasClientesTab, INITIAL_EMPRESAS_CLIENTES } from './components/tabs/EmpresasClientesTab';
import { InicioTab } from './components/tabs/InicioTab';
import { AlunosTab } from './components/tabs/AlunosTab';
import { TabErrorBoundary, lazyWithRetry } from './components/TabErrorBoundary';
import { NovoAlunoModal } from './components/modals/NovoAlunoModal';
import { TabConfigModal } from './components/modals/TabConfigModal';
import { MinhaContaModal } from './components/modals/MinhaContaModal';
import { getActiveSubTabInfo, getAgendaSettings } from './services/tabSettingsService';

// Lazy-loaded Tabs com retentativa automática e proteção contra falhas de rede/atualização
const DashboardsTab = lazyWithRetry(() => import('./components/tabs/DashboardsTab').then(m => ({ default: m.DashboardsTab })));
const ProfessoresTab = lazyWithRetry(() => import('./components/tabs/ProfessoresTab').then(m => ({ default: m.ProfessoresTab })));
const CrmTab = lazyWithRetry(() => import('./components/tabs/CrmTab').then(m => ({ default: m.CrmTab })));
const AgendaTab = lazyWithRetry(() => import('./components/tabs/AgendaTab').then(m => ({ default: m.AgendaTab })));
const WhatsappTab = lazyWithRetry(() => import('./components/tabs/whatsapp/WhatsappTab').then(m => ({ default: m.WhatsappTab })));
const VbSportPayTab = lazyWithRetry(() => import('./components/tabs/VbSportPayTab').then(m => ({ default: m.VbSportPayTab })));
const FinanceiroTab = lazyWithRetry(() => import('./components/tabs/FinanceiroTab').then(m => ({ default: m.FinanceiroTab })));
const EstoqueTab = lazyWithRetry(() => import('./components/tabs/EstoqueTab').then(m => ({ default: m.EstoqueTab })));
const ComandasTab = lazyWithRetry(() => import('./components/tabs/ComandasTab').then(m => ({ default: m.ComandasTab })));
const TreinosTab = lazyWithRetry(() => import('./components/tabs/TreinosTab').then(m => ({ default: m.TreinosTab })));
const AvaliacoesFisicasTab = lazyWithRetry(() => import('./components/tabs/AvaliacoesFisicasTab').then(m => ({ default: m.AvaliacoesFisicasTab })));
const NutricaoTab = lazyWithRetry(() => import('./components/tabs/NutricaoTab').then(m => ({ default: m.NutricaoTab })));
const BemEstarTab = lazyWithRetry(() => import('./components/tabs/BemEstarTab').then(m => ({ default: m.BemEstarTab })));
const RelatoriosTab = lazyWithRetry(() => import('./components/tabs/RelatoriosTab').then(m => ({ default: m.RelatoriosTab })));
const ConfiguracoesTab = lazyWithRetry(() => import('./components/tabs/ConfiguracoesTab').then(m => ({ default: m.ConfiguracoesTab })));
const VendasTab = lazyWithRetry(() => import('./components/tabs/VendasTab').then(m => ({ default: m.VendasTab })));
import { LoginPage } from './components/LoginPage';
import { CadastroPage } from './components/CadastroPage';
import { Footer } from './components/Footer';
import { PushNotificationContainer } from './components/notifications/PushNotificationContainer';
import { dispatchPushNotification } from './services/notificationService';
import { 
  db,
  auth,
  initializeDatabase, 
  subscribeToFirestoreCollection, 
  syncCollectionToFirestore,
  saveDocToFirestore,
  deleteDocFromFirestore,
  subscribeDatabaseStatus,
  sanitizeForFirestore,
  DatabaseStatus
} from './services/firebaseDbService';
import {
  saveSingleCadastroDoc,
  saveCompanyLocationWithSinglePrincipal
} from './services/cadastrosService';
import { getFolhaTeachers } from './services/folhaPontoService';
import {
  deletePhysicalAssessment,
  savePhysicalAssessment,
  subscribePhysicalAssessments
} from './services/assessmentService';
import { INITIAL_WELLNESS_CHECKINS } from './components/tabs/BemEstarTab';
import { INITIAL_ASSESSMENTS } from './components/tabs/treino/AvaliacoesFisicasTab';

const belongsToCompany = (item: any, cid: string): boolean => {
  if (!cid) return true;
  const itemCid = item?.companyId || item?.empresaId;
  return itemCid === cid;
};

const filterByTenant = <T,>(items: T[], cid: string): T[] => {
  if (!cid) return items;
  return items.filter(item => belongsToCompany(item, cid));
};

const TENANT_STORAGE_KEYS = [
  'vbsport_students',
  'vbsport_transactions',
  'vbsport_plans',
  'vbsport_products',
  'vbsport_classes',
  'vbsport_workouts',
  'vbsport_leads',
  'vbsport_comandas',
  'vbsport_stock_movements',
  'vbsport_suppliers',
  'vbsport_recurring',
  'vbsport_payment_links',
  'vbsport_crm_activities',
  'vbsport_crm_automations',
  'vbsport_crm_surveys',
  'vbsport_calendar_events',
  'vbsport_folha_teachers',
  'vbsport_folha_turmas',
  'vbsport_folha_eventos',
  'vbsport_folha_records',
  'glprofit_team_tasks_v1',
  'glprofit_prof_agenda_commitments_v1',
  'vbsport_contract_templates',
  'vbsport_student_contracts',
  'vbsport_company_locations',
  'vbsport_company_goals',
  'vbsport_company_payment_methods',
  'vbsport_company_modalities',
  'vbsport_company_services',
  'vbsport_load_history',
  'vbsport_google_tasks',
  'vbsport_user_agenda_commitments',
  'glfit_elenco_groups',
  'glprofit_wellness_checkins',
  'glprofit_physical_assessments',
  'glprofit_lesson_plans'
];

export default function App() {
  // Purge legacy mock data from browser localStorage on initial boot for v2.5.3 clean slate
  if (typeof window !== 'undefined' && localStorage.getItem('glprofit_clean_slate_v253') !== 'true') {
    const keysToRemove = [
      'vbsport_students', 'vbsport_transactions', 'vbsport_workouts',
      'vbsport_classes', 'vbsport_leads', 'vbsport_products',
      'vbsport_comandas', 'vbsport_stock_movements', 'vbsport_suppliers',
      'vbsport_pay_recurring', 'vbsport_payment_links', 'vbsport_crm_activities',
      'vbsport_surveys', 'vbsport_calendar_events', 'vbsport_empresas_clientes',
      'vbsport_whatsapp_chats', 'vbsport_whatsapp_campaigns', 'vbsport_whatsapp_config',
      'vbsport_folha_teachers', 'vbsport_folha_turmas', 'vbsport_folha_eventos',
      'vbsport_folha_records', 'vbsport_load_logs', 'vbsport_physical_tests',
      'vbsport_partner_school_licenses', 'glfit_elenco_groups', 'glfit_users_v2'
    ];
    keysToRemove.forEach(k => localStorage.removeItem(k));
    localStorage.setItem('glprofit_clean_slate_v253', 'true');
  }

  const [currentUser, setCurrentUser] = useState<SystemUser>(() => getActiveSessionUser());
  const [dbStatus, setDbStatus] = useState<DatabaseStatus>({
    connected: false,
    syncing: false,
    lastSync: null,
    error: null,
    collectionsCount: {}
  });

  // Navigation State - defaults to first allowed tab for current active user
  const [currentTab, setCurrentTab] = useState<TabType>(() => {
    const active = getActiveSessionUser();
    return (hasTabPermission('inicio', active) ? 'inicio' : getFirstAllowedTab(active)) as TabType;
  });
  const [dashboardSubTab, setDashboardSubTab] = useState<DashboardSubTab>('gerencial');
  const [professoresSubTab, setProfessoresSubTab] = useState<ProfessoresSubTab>('folha_ponto');
  const [crmSubTab, setCrmSubTab] = useState<CrmSubTab>('leads');
  const [agendaSubTab, setAgendaSubTab] = useState<AgendaSubTab>('calendario');
  const [treinoSubTab, setTreinoSubTab] = useState<TreinoSubTab>('prescricao');
  const [avaliacoesSubTab, setAvaliacoesSubTab] = useState<AvaliacoesSubTab>('avaliacoes');
  const [nutricaoSubTab, setNutricaoSubTab] = useState<NutricaoSubTab>('planos_alimentares');
  const [bemEstarSubTab, setBemEstarSubTab] = useState<BemEstarSubTab>('checkin');
  const [whatsappSubTab, setWhatsappSubTab] = useState<WhatsappSubTab>('atendimento');
  const [financeiroSubTab, setFinanceiroSubTab] = useState<FinanceiroSubTab>('receber');
  const [empresasClientesSubTab, setEmpresasClientesSubTab] = useState<EmpresasClientesSubTab>('dashboard');
  const [configuracoesSubTab, setConfiguracoesSubTab] = useState<ConfigSubTab>('geral');

  const [empresasClientes, setEmpresasClientes] = useState<EmpresaCliente[]>(() => {
    const saved = localStorage.getItem('vbsport_empresas_clientes');
    return saved ? JSON.parse(saved) : INITIAL_EMPRESAS_CLIENTES;
  });
  const [companyStudentLinks, setCompanyStudentLinks] = useState<CompanyStudentLink[]>(() =>
    getStoredCompanyStudentLinks()
  );

  // Auth State (defaults to false on fresh start to show requested login page immediately)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const saved = localStorage.getItem('vbsport_auth_session');
    return saved ? JSON.parse(saved) : false;
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(() => auth?.currentUser || null);

  useEffect(() => {
    const refreshActiveUser = () => {
      const fresh = getActiveSessionUser();
      setCurrentUser(prev => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
    };
    refreshActiveUser();
    window.addEventListener('glprofit_active_user_updated', refreshActiveUser);
    window.addEventListener('glprofit_system_users_updated', refreshActiveUser);
    return () => {
      window.removeEventListener('glprofit_active_user_updated', refreshActiveUser);
      window.removeEventListener('glprofit_system_users_updated', refreshActiveUser);
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser?.email?.trim().toLowerCase() === 'marinho.gianluca@gmail.com') {
        signOut(auth).catch(() => {});
        localStorage.removeItem('vbsport_auth_session');
        setActiveSessionUser(null);
        setCurrentUser(getActiveSessionUser());
        setFirebaseUser(null);
        setIsAuthenticated(false);
        return;
      }
      setFirebaseUser(fbUser);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    localStorage.setItem('vbsport_empresas_clientes', JSON.stringify(empresasClientes));
    if (isAuthenticated && firebaseUser && isMasterAdminUser(currentUser)) {
      syncCollectionToFirestore('empresas_clientes', empresasClientes);
    }
  }, [empresasClientes, isAuthenticated, firebaseUser, currentUser]);

  const handleResendCompanyWelcomeEmail = async (emp: EmpresaCliente) => {
    const cleanEmail = (emp.email || '').trim().toLowerCase();
    if (!cleanEmail) {
      showToast('Informe um e-mail válido para enviar o acesso.');
      return;
    }

    try {
      let sent = false;
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          const resp = await fetch('/api/empresas/resend-welcome', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              empresaId: emp.id,
              email: cleanEmail,
              name: emp.name
            })
          });
          const json = await resp.json().catch(() => ({}));
          if (resp.ok && json?.emailSent) {
            sent = true;
          }
        } catch (serverErr) {
          console.error('[ResendWelcomeServer]', serverErr);
        }
      }

      if (!sent) {
        await sendFirebasePasswordReset(cleanEmail);
        sent = true;
      }

      const clearedEmp: EmpresaCliente = { ...emp, welcomeEmailFailed: false };
      setEmpresasClientes(prev => prev.map(e => e.id === emp.id ? clearedEmp : e));
      await saveDocToFirestore('empresas_clientes', sanitizeForFirestore(clearedEmp)).catch(err => {
        console.error('[ResendWelcomeUpdate]', err);
      });
      showToast(`E-mail de definição de senha enviado para ${cleanEmail}.`);
    } catch (err) {
      console.error('[ResendWelcomeError]', err);
      const flaggedEmp: EmpresaCliente = { ...emp, welcomeEmailFailed: true };
      setEmpresasClientes(prev => prev.map(e => e.id === emp.id ? flaggedEmp : e));
      showToast('Não foi possível enviar o e-mail agora. Tente novamente em instantes.');
    }
  };

  const handleSetEmpresaPassword = async (
    emp: EmpresaCliente,
    password: string
  ): Promise<{ ok: boolean; authUid?: string; alreadyExists?: boolean; message: string }> => {
    const cleanEmail = (emp.email || '').trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail) {
      return { ok: false, message: 'A empresa não possui um e-mail corporativo cadastrado.' };
    }
    if (cleanPassword.length < 6) {
      return { ok: false, message: 'A senha deve ter no mínimo 6 caracteres.' };
    }

    let authUid = '';
    let handledByServer = false;

    if (firebaseUser) {
      try {
        const token = await firebaseUser.getIdToken();
        const resp = await fetch(`/api/empresas/${encodeURIComponent(emp.id)}/set-password`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            email: cleanEmail,
            password: cleanPassword,
            name: emp.name,
            ownerName: emp.ownerName,
            status: emp.status,
            allowedModules: emp.allowedModules
          })
        });
        const json = await resp.json().catch(() => ({}));
        if (resp.ok && json?.ok) {
          handledByServer = true;
          authUid = json.authUid || '';
        } else if ((resp.status === 400 || resp.status === 403) && json?.ok === false && json?.message) {
          return { ok: false, message: json.message };
        }
      } catch (serverErr) {
        console.warn('[SetEmpresaPasswordServer]', serverErr);
      }
    }

    if (!handledByServer) {
      try {
        const reg = await registerFirebaseAuthAccount(cleanEmail, cleanPassword, undefined, {
          preservePrimarySession: true,
          recoverOrphanedWithPassword: true
        });
        authUid = reg.uid;
      } catch (err: any) {
        const code = String(err?.code || '');
        if (code === 'auth/email-already-in-use' || (err instanceof Error && err.message === 'ORPHAN_AUTH_PASSWORD_MISMATCH')) {
          return {
            ok: false,
            alreadyExists: true,
            message: `O e-mail "${cleanEmail}" já possui uma conta criada no Firebase Authentication. Use o botão "Enviar Link de Redefinição" abaixo para definir uma nova senha.`
          };
        }
        return {
          ok: false,
          message: mapFirebaseAuthError(err, 'register')
        };
      }
    }

    const safeOwnerName = (emp.ownerName?.trim() || emp.name || 'Gestor da Empresa').slice(0, 128);
    const safeEmail = cleanEmail.slice(0, 128);
    const finalUid = authUid || `emp-usr-${emp.id}`;
    const companyUserDoc: SystemUser = sanitizeForFirestore({
      id: finalUid,
      name: safeOwnerName,
      email: safeEmail,
      role: 'empresa',
      phone: emp.phone || undefined,
      avatar: emp.logoUrl || undefined,
      department: emp.name,
      active: emp.status === 'ativo',
      createdAt: emp.activatedAt || new Date().toISOString().slice(0, 10),
      permissions: emp.allowedModules && emp.allowedModules.length > 0
        ? emp.allowedModules
        : [...DEFAULT_EMPRESA_ALLOWED_MODULES],
      companyId: emp.id,
      empresaId: emp.id,
      empresaName: emp.name
    });

    if (!handledByServer) {
      await saveDocToFirestore('users', companyUserDoc).catch(err => {
        console.warn('[SetEmpresaPasswordUsersDoc]', err);
      });
      await saveDocToFirestore('system_users', companyUserDoc).catch(err => {
        console.warn('[SetEmpresaPasswordSystemUsersDoc]', err);
      });
    }

    const updatedEmp: EmpresaCliente = sanitizeForFirestore({
      ...emp,
      authUid: finalUid,
      authProvisioned: true,
      welcomeEmailFailed: false
    });
    setEmpresasClientes(prev => prev.map(e => e.id === emp.id ? updatedEmp : e));
    if (!handledByServer) {
      await saveDocToFirestore('empresas_clientes', updatedEmp).catch(err => {
        console.warn('[SetEmpresaPasswordEmpresaDoc]', err);
      });
      if (authUid) {
        await deleteDocFromFirestore('system_users', `emp-usr-${emp.id}`).catch(() => {});
      }
    }

    const currentUsers = getSystemUsers().filter(
      u => u.id !== `emp-usr-${emp.id}` && u.email.trim().toLowerCase() !== cleanEmail
    );
    saveSystemUsers([companyUserDoc, ...currentUsers]);

    showToast(`Senha de acesso configurada e vinculada exclusivamente à empresa "${emp.name}"!`);
    return {
      ok: true,
      authUid: finalUid,
      message: `Acesso criado com sucesso para "${cleanEmail}" vinculado exclusivamente à empresa ${emp.name}.`
    };
  };

  const handleAddEmpresa = async (emp: EmpresaCliente, initialPassword?: string) => {
    const cleanEmpEmail = (emp.email || '').trim().toLowerCase();
    const cleanInitialPassword = (initialPassword || '').trim();
    const hasInitialPassword = cleanInitialPassword.length >= 6;
    const cleanEmp: EmpresaCliente = sanitizeForFirestore({
      ...emp,
      email: cleanEmpEmail
    });

    try {
      let serverHandled = false;
      let emailSent = false;
      let provisionedAuthUid = '';
      let authProvisioned = false;

      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken();
          const resp = await fetch('/api/empresas/provision', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`
            },
            body: JSON.stringify({
              empresa: cleanEmp,
              initialPassword: hasInitialPassword ? cleanInitialPassword : undefined,
              resendWelcomeEmail: !hasInitialPassword
            })
          });
          const json = await resp.json().catch(() => ({}));
          if (resp.ok && json?.ok) {
            serverHandled = true;
            emailSent = Boolean(json.emailSent);
            provisionedAuthUid = json.authUid || '';
            authProvisioned = Boolean(provisionedAuthUid);
          } else if ((resp.status === 400 || resp.status === 403) && json?.ok === false && json?.message) {
            throw new Error(json.message);
          } else if (!json?.fallbackToClient && !resp.ok) {
            console.warn('[ProvisionEmpresaAPI] fallback cliente:', resp.status);
          }
        } catch (apiErr: any) {
          if (apiErr instanceof Error && apiErr.message && !apiErr.message.includes('Failed to fetch')) {
            throw apiErr;
          }
          console.warn('[ProvisionEmpresaAPI]', apiErr);
        }
      }

      if (!serverHandled && hasInitialPassword && cleanEmpEmail) {
        try {
          const reg = await registerFirebaseAuthAccount(cleanEmpEmail, cleanInitialPassword, undefined, {
            preservePrimarySession: true,
            recoverOrphanedWithPassword: true
          });
          provisionedAuthUid = reg.uid;
          authProvisioned = true;
        } catch (authErr: any) {
          console.warn('[EmpresaInitialPasswordClient]', authErr?.code || authErr);
        }
      }

      if (!authProvisioned && !emailSent && cleanEmpEmail) {
        try {
          await sendFirebasePasswordReset(cleanEmpEmail);
          emailSent = true;
        } catch (resetErr) {
          console.warn('[EmpresaPasswordReset]', resetErr);
        }
      }

      const finalEmp: EmpresaCliente = sanitizeForFirestore({
        ...cleanEmp,
        ...(provisionedAuthUid ? { authUid: provisionedAuthUid } : {}),
        ...(authProvisioned ? { authProvisioned: true } : {}),
        welcomeEmailFailed: !authProvisioned && !emailSent
      });

      if (!serverHandled) {
        await saveDocToFirestore('empresas_clientes', finalEmp);
      } else if (!emailSent && !authProvisioned) {
        await saveDocToFirestore('empresas_clientes', finalEmp).catch(() => {});
      }

      // Provisiona operador local/remoto da empresa cliente
      if (cleanEmpEmail) {
        const existingUsers = getSystemUsers().filter(
          u => u.id !== `emp-usr-${finalEmp.id}` && u.email.trim().toLowerCase() !== cleanEmpEmail
        );
        const opId = provisionedAuthUid || `emp-usr-${finalEmp.id}`;
        const companyOperatorUser: SystemUser = sanitizeForFirestore({
          id: opId,
          name: (finalEmp.ownerName?.trim() || finalEmp.name || 'Gestor').slice(0, 128),
          email: cleanEmpEmail.slice(0, 128),
          role: 'empresa',
          department: finalEmp.name,
          phone: finalEmp.phone,
          avatar: finalEmp.logoUrl,
          active: finalEmp.status === 'ativo',
          createdAt: new Date().toISOString().slice(0, 10),
          permissions: finalEmp.allowedModules && finalEmp.allowedModules.length > 0
            ? finalEmp.allowedModules
            : [...DEFAULT_EMPRESA_ALLOWED_MODULES],
          companyId: finalEmp.id,
          empresaId: finalEmp.id,
          empresaName: finalEmp.name
        });
        if (!serverHandled && firebaseUser) {
          if (provisionedAuthUid) {
            await saveDocToFirestore('users', companyOperatorUser).catch(err => {
              console.warn('[SaveCompanyUsersDoc]', err);
            });
            await deleteDocFromFirestore('system_users', `emp-usr-${finalEmp.id}`).catch(() => {});
          }
          await saveDocToFirestore('system_users', companyOperatorUser).catch(err => {
            console.warn('[SaveCompanyOperator]', err);
          });
        }
        saveSystemUsers([...existingUsers, companyOperatorUser]);
      }

      setEmpresasClientes(prev => [finalEmp, ...prev.filter(e => e.id !== finalEmp.id)]);

      if (authProvisioned) {
        showToast(`Empresa "${finalEmp.name}" cadastrada com login e senha prontos para acesso!`);
      } else if (emailSent) {
        showToast(`Empresa "${finalEmp.name}" cadastrada e e-mail de boas-vindas enviado!`);
      } else {
        showToast(`Empresa "${finalEmp.name}" cadastrada! Use "Definir Senha" no card da empresa para liberar o login imediatamente.`);
      }
    } catch (err) {
      console.error('[handleAddEmpresa]', err);
      showToast('Não foi possível concluir o cadastro. Tente novamente em instantes.');
    }
  };

  const handleUpdateEmpresa = async (emp: EmpresaCliente) => {
    const existing = empresasClientes.find(e => e.id === emp.id);
    const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
    const isStatusChange = Boolean(existing && existing.status !== emp.status);

    if (isStatusChange) {
      if (!isMasterAdminUser(currentUser) || emp.id === MATRIX_COMPANY_ID || (activeEmpId && emp.id === activeEmpId)) {
        showToast('Alteração de status permitida apenas pelo Administrador Master.');
        return;
      }
      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken();
          const resp = await fetch(`/api/empresas/${encodeURIComponent(emp.id)}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`
            },
            body: JSON.stringify({ status: emp.status })
          });
          if (resp.status === 403) {
            showToast('Acesso negado para alterar o status desta empresa.');
            return;
          }
        } catch (err) {
          console.error('[UpdateEmpresaStatusAPI]', err);
        }
      }
    }

    const cleanEmp = sanitizeForFirestore(emp);
    setEmpresasClientes(prev => prev.map(e => e.id === cleanEmp.id ? cleanEmp : e));

    // Atualiza vínculo/permissões dos usuários associados à empresa cliente
    const cleanEmpEmail = (cleanEmp.email || '').trim().toLowerCase();
    const existingUsers = getSystemUsers();
    let userUpdated = false;
    const nextUsers = existingUsers.map(u => {
      if (u.empresaId === cleanEmp.id || u.companyId === cleanEmp.id || (cleanEmpEmail && u.email.trim().toLowerCase() === cleanEmpEmail)) {
        userUpdated = true;
        return {
          ...u,
          active: cleanEmp.status === 'ativo',
          permissions: cleanEmp.allowedModules && cleanEmp.allowedModules.length > 0 ? cleanEmp.allowedModules : u.permissions,
          companyId: cleanEmp.id,
          empresaId: cleanEmp.id,
          empresaName: cleanEmp.name
        };
      }
      return u;
    });
    if (userUpdated) {
      saveSystemUsers(nextUsers);
    }

    try {
      await saveDocToFirestore('empresas_clientes', cleanEmp);
      showToast(`Empresa "${cleanEmp.name}" atualizada.`);
    } catch (err) {
      console.error('[handleUpdateEmpresa]', err);
      showToast('Não foi possível salvar as alterações agora. Tente novamente em instantes.');
    }
  };

  const handleDeleteEmpresa = async (id: string) => {
    const targetEmpresa = empresasClientes.find(e => e.id === id);
    const linkedFromEmpresa = targetEmpresa?.linkedStudents || [];
    const linkedIdsFromEmpresa = new Set<string>(targetEmpresa?.linkedStudentIds || []);
    const linksForEmpresa = companyStudentLinks.filter(
      l => l.companyId === id || l.empresaId === id
    );

    const linkedUserIds = new Set<string>();
    const linkedEmails = new Set<string>();
    const explicitStudentIds = new Set<string>();

    linkedFromEmpresa.forEach(ls => {
      if (ls.userId) linkedUserIds.add(ls.userId);
      if (ls.studentId) explicitStudentIds.add(ls.studentId);
      if (ls.email) linkedEmails.add(ls.email.trim().toLowerCase());
    });
    linksForEmpresa.forEach(l => {
      if (l.userId) linkedUserIds.add(l.userId);
      if (l.studentId) explicitStudentIds.add(l.studentId);
      if (l.email) linkedEmails.add(l.email.trim().toLowerCase());
    });

    const studentsToRemove = students.filter(s => {
      if (s.empresaId === id) return true;
      if (explicitStudentIds.has(s.id)) return true;
      if (linkedIdsFromEmpresa.has(s.id)) return true;
      if (s.registeredUserId && (linkedUserIds.has(s.registeredUserId) || linkedIdsFromEmpresa.has(s.registeredUserId))) {
        return true;
      }
      const cleanEmail = (s.email || '').trim().toLowerCase();
      if (cleanEmail && linkedEmails.has(cleanEmail)) return true;
      return false;
    });

    const studentIdsToRemove = new Set<string>(studentsToRemove.map(s => String(s.id)));
    studentsToRemove.forEach(s => {
      if (s.registeredUserId) linkedUserIds.add(s.registeredUserId);
      if (s.email) linkedEmails.add(s.email.trim().toLowerCase());
    });

    const matchingLinks = companyStudentLinks.filter(
      l =>
        l.companyId === id ||
        l.empresaId === id ||
        studentIdsToRemove.has(l.studentId) ||
        (l.userId && linkedUserIds.has(l.userId))
    );

    // 1. Remover imediatamente do estado local e localStorage
    setEmpresasClientes(prev => prev.filter(e => e.id !== id));
    setStudents(prev => prev.filter(s => !studentIdsToRemove.has(s.id)));
    if (selectedStudentForSheet && studentIdsToRemove.has(selectedStudentForSheet.id)) {
      setSelectedStudentForSheet(null);
    }

    if (matchingLinks.length > 0) {
      const nextLinks = companyStudentLinks.filter(
        l => !matchingLinks.some(m => m.id === l.id)
      );
      setCompanyStudentLinks(nextLinks);
      saveCompanyStudentLinksToStorage(nextLinks);
    }

    const storedInvites = getStoredStudentInvites();
    const invitesToRemove = storedInvites.filter(
      inv => inv.companyId === id || inv.empresaId === id
    );
    if (invitesToRemove.length > 0) {
      saveStudentInvitesToStorage(
        storedInvites.filter(inv => inv.companyId !== id && inv.empresaId !== id)
      );
    }

    const currentUsers = getSystemUsers();
    const usersToRemove = currentUsers.filter(u => {
      if (isMasterAdminUser(u)) return false;
      if (u.companyId === id || u.empresaId === id) return true;
      if (linkedUserIds.has(u.id)) return true;
      const cleanEmail = (u.email || '').trim().toLowerCase();
      return Boolean(cleanEmail && linkedEmails.has(cleanEmail) && isStudentRole(u.role));
    });
    if (usersToRemove.length > 0) {
      const removeUserIds = new Set(usersToRemove.map(u => u.id));
      saveSystemUsers(currentUsers.filter(u => !removeUserIds.has(u.id)));
    }

    // 2. Remover no Firestore (empresa, alunos vinculados, vínculos, convites e usuários associados)
    let firestoreRemovedStudentsCount = 0;
    try {
      await deleteDocFromFirestore('empresas_clientes', id);

      // Coletar eventuais alunos vinculados diretamente no Firestore ainda não presentes em memória
      const firestoreStudentIds = new Set<string>(studentIdsToRemove);
      if (isAuthenticated && firebaseUser) {
        try {
          const snap = await getDocs(query(collection(db, 'students'), where('empresaId', '==', id)));
          snap.forEach(docSnap => firestoreStudentIds.add(docSnap.id));
        } catch (queryErr) {
          console.warn('[handleDeleteEmpresa] Consulta auxiliar de alunos no Firestore:', queryErr);
        }
      }
      firestoreRemovedStudentsCount = firestoreStudentIds.size;

      for (const stId of firestoreStudentIds) {
        await deleteDocFromFirestore('students', stId).catch(err => {
          console.warn(`[handleDeleteEmpresa] Falha ao remover aluno ${stId}:`, err);
        });
      }

      const firestoreLinkIds = new Set<string>(matchingLinks.map(l => l.id));
      if (isAuthenticated && firebaseUser) {
        try {
          const linksSnap = await getDocs(query(collection(db, 'company_student_links'), where('companyId', '==', id)));
          linksSnap.forEach(docSnap => firestoreLinkIds.add(docSnap.id));
        } catch (queryErr) {
          console.warn('[handleDeleteEmpresa] Consulta auxiliar de vínculos:', queryErr);
        }
      }
      for (const linkId of firestoreLinkIds) {
        await deleteDocFromFirestore('company_student_links', linkId).catch(err => {
          console.warn(`[handleDeleteEmpresa] Falha ao remover vínculo ${linkId}:`, err);
        });
      }

      const firestoreInviteIds = new Set<string>(invitesToRemove.map(inv => inv.id));
      if (isAuthenticated && firebaseUser) {
        try {
          const invitesSnap = await getDocs(query(collection(db, 'student_invites'), where('companyId', '==', id)));
          invitesSnap.forEach(docSnap => firestoreInviteIds.add(docSnap.id));
        } catch (queryErr) {
          console.warn('[handleDeleteEmpresa] Consulta auxiliar de convites:', queryErr);
        }
      }
      for (const inviteId of firestoreInviteIds) {
        await deleteDocFromFirestore('student_invites', inviteId).catch(err => {
          console.warn(`[handleDeleteEmpresa] Falha ao remover convite ${inviteId}:`, err);
        });
      }

      for (const usr of usersToRemove) {
        await deleteDocFromFirestore('system_users', usr.id).catch(() => {});
        await deleteDocFromFirestore('users', usr.id).catch(() => {});
      }

      const totalRemoved = Math.max(studentsToRemove.length, firestoreRemovedStudentsCount);
      if (totalRemoved > 0) {
        showToast(
          `Empresa removida e ${totalRemoved} ${totalRemoved === 1 ? 'aluno vinculado excluído' : 'alunos vinculados excluídos'} do sistema.`
        );
      } else {
        showToast('Empresa removida com sucesso.');
      }
    } catch (err) {
      console.error('[handleDeleteEmpresa]', err);
      showToast('Não foi possível remover a empresa agora. Tente novamente em instantes.');
    }
  };
  const [isTabConfigModalOpen, setIsTabConfigModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  const isCadastroQueryActive = () => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view') || params.get('page') || params.get('action');
    return (
      view === 'cadastro' ||
      view === 'register' ||
      window.location.hash === '#cadastro' ||
      window.location.hash === '#register'
    );
  };

  const [forceCadastroRoute, setForceCadastroRoute] = useState<boolean>(() => isCadastroQueryActive());

  const [authView, setAuthView] = useState<'login' | 'cadastro'>(() =>
    isCadastroQueryActive() ? 'cadastro' : 'login'
  );

  useEffect(() => {
    const handleUrlChange = () => {
      const isCad = isCadastroQueryActive();
      setForceCadastroRoute(isCad);
      setAuthView(isCad ? 'cadastro' : 'login');
    };
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  const handleOpenCadastroPreview = (url: string) => {
    try {
      const parsed = new URL(url, window.location.origin);
      window.history.pushState({}, '', `${parsed.pathname}${parsed.search}`);
    } catch {
      // ignore invalid URL parse fallback
    }
    setForceCadastroRoute(true);
    setAuthView('cadastro');
  };

  const [authRole, setAuthRole] = useState<'treinador' | 'aluno'>(() => {
    const active = getActiveSessionUser();
    if (active.role === 'aluno') return 'aluno';
    return 'treinador';
  });

  const handleNavigateTab = (tab: TabType) => {
    if (!hasTabPermission(tab, currentUser)) {
      showToast(`Acesso restrito: Você não tem permissão para acessar o módulo "${getModuleName(tab)}".`);
      return;
    }
    if (tab === 'pay') {
      setFinanceiroSubTab('gl_profit_pay');
      if (hasTabPermission('financeiro', currentUser)) {
        setCurrentTab('financeiro');
        return;
      }
    }
    setCurrentTab(tab);
  };

  const currentSubTabInfo = getActiveSubTabInfo(currentTab, {
    dashboardSubTab,
    professoresSubTab,
    crmSubTab,
    agendaSubTab,
    treinoSubTab,
    avaliacoesSubTab,
    nutricaoSubTab,
    bemEstarSubTab,
    whatsappSubTab,
    financeiroSubTab
  });

  const handleLoginSuccess = (data: { 
    email: string; 
    role: SystemUserRole; 
    provider: string; 
    name?: string;
    user?: SystemUser;
  }) => {
    const cleanEmail = (data.email || '').trim().toLowerCase();
    if (cleanEmail === 'marinho.gianluca@gmail.com') {
      signOut(auth).catch(() => {});
      localStorage.removeItem('vbsport_auth_session');
      setIsAuthenticated(false);
      showToast('Credenciais de acesso inválidas ou desativadas.');
      return;
    }

    let resolvedUser = data.user;
    if (!resolvedUser) {
      resolvedUser = findUserByEmail(data.email) || undefined;
    }

    if (!resolvedUser) {
      try {
        const savedStudents = localStorage.getItem('vbsport_students');
        if (savedStudents) {
          const studentsList = JSON.parse(savedStudents);
          const matchedStudent = studentsList.find((s: any) => s.email && s.email.trim().toLowerCase() === cleanEmail);
          if (matchedStudent) {
            const studentEmp = empresasClientes.find(
              e => e.id === (matchedStudent.companyId || matchedStudent.empresaId)
            );
            resolvedUser = {
              id: matchedStudent.registeredUserId || matchedStudent.id,
              name: matchedStudent.name,
              email: matchedStudent.email,
              role: 'student',
              active: matchedStudent.status === 'ativo',
              createdAt: matchedStudent.startDate || matchedStudent.joinDate || '2026-01-01',
              department: 'Aluno Matriculado',
              avatar: matchedStudent.photo,
              companyId: matchedStudent.companyId || matchedStudent.empresaId,
              empresaId: matchedStudent.empresaId || matchedStudent.companyId,
              empresaName: matchedStudent.empresaName,
              permissions: resolveEffectiveStudentPermissions(
                matchedStudent.allowedModules,
                studentEmp?.allowedModules
              )
            };
          }
        }
      } catch (err) {
        console.error('Erro ao verificar alunos na sessão:', err);
      }
    }

    if (!resolvedUser) {
      showToast('Conta não encontrada no sistema. Verifique seus dados ou solicite acesso à academia.');
      setIsAuthenticated(false);
      return;
    }

    // Verificar se a empresa associada ao usuário está bloqueada
    const matchedEmpresa = empresasClientes.find(e => 
      (resolvedUser?.companyId && e.id === resolvedUser.companyId) ||
      (resolvedUser?.empresaId && e.id === resolvedUser.empresaId) ||
      e.email?.toLowerCase() === cleanEmail
    );
    if (matchedEmpresa && matchedEmpresa.status === 'bloqueado') {
      showToast(`Acesso suspenso: a empresa "${matchedEmpresa.name}" está temporariamente bloqueada.`);
      setIsAuthenticated(false);
      return;
    }

    if (resolvedUser.role === 'empresa') {
      const basePerms = resolvedUser.permissions || [];
      if (!basePerms.includes('configuracoes')) {
        resolvedUser = {
          ...resolvedUser,
          permissions: [...basePerms, 'configuracoes']
        };
      }
    }

    setActiveSessionUser(resolvedUser);
    setCurrentUser(resolvedUser);
    setIsAuthenticated(true);
    setAuthView('login');
    const mappedRole = isStudentRole(resolvedUser.role) ? 'aluno' : 'treinador';
    setAuthRole(mappedRole);
    localStorage.setItem('vbsport_auth_session', JSON.stringify(true));
    localStorage.setItem('vbsport_auth_role', mappedRole);

    // Isolamento multi-tenant imediato ao trocar ou iniciar sessão em empresa cliente
    if (!isMasterAdminUser(resolvedUser)) {
      const userCid = resolvedUser.companyId || resolvedUser.empresaId || '';
      if (userCid) {
        setStudents(prev => filterByTenant(prev, userCid));
        setTransactions(prev => filterByTenant(prev, userCid));
        setPlans(prev => filterByTenant(prev, userCid));
        setProducts(prev => filterByTenant(prev, userCid));
        setClasses(prev => filterByTenant(prev, userCid));
        setWorkouts(prev => filterByTenant(prev, userCid));
        setLeads(prev => filterByTenant(prev, userCid));
        setComandas(prev => filterByTenant(prev, userCid));
        setStockMovements(prev => filterByTenant(prev, userCid));
        setSuppliers(prev => filterByTenant(prev, userCid));
        setRecurringCharges(prev => filterByTenant(prev, userCid));
        setPaymentLinks(prev => filterByTenant(prev, userCid));
        setCrmActivities(prev => filterByTenant(prev, userCid));
        setCrmAutomations(prev => filterByTenant(prev, userCid));
        setSatisfactionSurveys(prev => filterByTenant(prev, userCid));
        setCalendarEvents(prev => filterByTenant(prev, userCid));
        setContractTemplates(prev => filterByTenant(prev, userCid));
        setStudentContracts(prev => filterByTenant(prev, userCid));
        setCompanyLocations(prev => filterByTenant(prev, userCid));
        setCompanyGoals(prev => filterByTenant(prev, userCid));
        setCompanyPaymentMethods(prev => filterByTenant(prev, userCid));
        setCompanyModalities(prev => filterByTenant(prev, userCid));
        setCompanyServices(prev => filterByTenant(prev, userCid));
      }
    }

    // Redirect cleanly to allowed tab for this user
    if (isStudentRole(resolvedUser.role)) {
      setTreinoSubTab('treino_do_dia');
      setAgendaSubTab('calendario');
    }
    const targetTab = isStudentRole(resolvedUser.role)
      ? 'inicio'
      : (hasTabPermission(currentTab, resolvedUser)
          ? currentTab
          : (getFirstAllowedTab(resolvedUser) as TabType));
    setCurrentTab(targetTab);

    showToast(`Bem-vindo, ${resolvedUser.name}!`);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('vbsport_auth_session');
    TENANT_STORAGE_KEYS.forEach(k => localStorage.removeItem(k));
    setActiveSessionUser(null);
    setSelectedStudentForSheet(null);
    setStudents([]);
    setTransactions([]);
    setPlans([]);
    setProducts([]);
    setClasses([]);
    setWorkouts([]);
    setExerciseLoadLogs([]);
    setLeads([]);
    setComandas([]);
    setStockMovements([]);
    setSuppliers([]);
    setRecurringCharges([]);
    setPaymentLinks([]);
    setCrmActivities([]);
    setCrmAutomations([]);
    setSatisfactionSurveys([]);
    setCalendarEvents([]);
    setContractTemplates([]);
    setStudentContracts([]);
    setCompanyLocations([]);
    setCompanyGoals([]);
    setCompanyPaymentMethods([]);
    setCompanyModalities([]);
    setCompanyServices([]);
    setWellnessCheckins([]);
    setPhysicalAssessments([]);
    signOut(auth).catch(() => {});
    showToast('Você saiu da sua conta.');
  };

  // Persistence States
  const [settings, setSettings] = useState<GymSettings>(() => {
    const saved = localStorage.getItem('vbsport_settings');
    if (!saved) return INITIAL_SETTINGS;
    try {
      return sanitizeGymSettings(JSON.parse(saved));
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  const [plans, setPlans] = useState<Plan[]>(() => {
    const saved = localStorage.getItem('vbsport_plans');
    return saved ? JSON.parse(saved) : INITIAL_PLANS;
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('vbsport_students');
    const initialList: Student[] = saved ? JSON.parse(saved) : INITIAL_STUDENTS;
    return sanitizeStudentsLegacyPlans(initialList, [], false).list;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('vbsport_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [transactions, setTransactions] = useState<FinancialTransaction[]>(() => {
    const saved = localStorage.getItem('vbsport_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [classes, setClasses] = useState<ClassSession[]>(() => {
    const saved = localStorage.getItem('vbsport_classes');
    return saved ? JSON.parse(saved) : INITIAL_CLASSES;
  });

  const [workouts, setWorkouts] = useState<WorkoutPlan[]>(() => {
    const saved = localStorage.getItem('vbsport_workouts');
    return saved ? JSON.parse(saved) : INITIAL_WORKOUTS;
  });

  const [exerciseLoadLogs, setExerciseLoadLogs] = useState<ExerciseLoadLog[]>(() => {
    const saved = localStorage.getItem('vbsport_load_history');
    if (!saved) return [];
    try {
      const parsed: ExerciseLoadLog[] = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter(
            l =>
              l &&
              !(l as any).isBaseline &&
              !String(l.id || '').startsWith('prescribed-base-') &&
              Number(l.weightKg) > 0
          )
        : [];
    } catch {
      return [];
    }
  });


  const [wellnessCheckins, setWellnessCheckins] = useState<WellnessCheckin[]>(() => {
    try {
      const saved = localStorage.getItem('glprofit_wellness_checkins');
      return saved ? JSON.parse(saved) : INITIAL_WELLNESS_CHECKINS;
    } catch {
      return INITIAL_WELLNESS_CHECKINS;
    }
  });

  const [physicalAssessments, setPhysicalAssessments] = useState<PhysicalAssessmentData[]>(() => {
    try {
      const saved = localStorage.getItem('glprofit_physical_assessments');
      return saved ? JSON.parse(saved) : INITIAL_ASSESSMENTS;
    } catch {
      return INITIAL_ASSESSMENTS;
    }
  });

  const [leads, setLeads] = useState<Lead[]>(() => {
    const saved = localStorage.getItem('vbsport_leads');
    return saved ? JSON.parse(saved) : INITIAL_LEADS;
  });

  const [comandas, setComandas] = useState<Comanda[]>(() => {
    const saved = localStorage.getItem('vbsport_comandas');
    return saved ? JSON.parse(saved) : INITIAL_COMANDAS;
  });

  const [stockMovements, setStockMovements] = useState<StockMovement[]>(() => {
    const saved = localStorage.getItem('vbsport_stock_movements');
    return saved ? JSON.parse(saved) : INITIAL_STOCK_MOVEMENTS;
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    const saved = localStorage.getItem('vbsport_suppliers');
    return saved ? JSON.parse(saved) : INITIAL_SUPPLIERS;
  });

  const [recurringCharges, setRecurringCharges] = useState<PayRecurringCharge[]>(() => {
    const saved = localStorage.getItem('vbsport_recurring');
    return saved ? JSON.parse(saved) : INITIAL_PAY_RECURRING;
  });

  const [paymentLinks, setPaymentLinks] = useState<PaymentLink[]>(() => {
    const saved = localStorage.getItem('vbsport_payment_links');
    return saved ? JSON.parse(saved) : INITIAL_PAYMENT_LINKS;
  });

  const [crmActivities, setCrmActivities] = useState<CrmActivity[]>(() => {
    const saved = localStorage.getItem('vbsport_crm_activities');
    return saved ? JSON.parse(saved) : INITIAL_CRM_ACTIVITIES;
  });

  const [crmAutomations, setCrmAutomations] = useState<CrmAutomation[]>(() => {
    const saved = localStorage.getItem('vbsport_crm_automations');
    return saved ? JSON.parse(saved) : INITIAL_CRM_AUTOMATIONS;
  });

  const [satisfactionSurveys, setSatisfactionSurveys] = useState<SatisfactionSurveyResponse[]>(() => {
    const saved = localStorage.getItem('vbsport_crm_surveys');
    return saved ? JSON.parse(saved) : INITIAL_SATISFACTION_SURVEYS;
  });

  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() => {
    const saved = localStorage.getItem('vbsport_calendar_events');
    return saved ? JSON.parse(saved) : INITIAL_CALENDAR_EVENTS;
  });

  const [contractTemplates, setContractTemplates] = useState<ContractTemplate[]>(() => {
    try {
      const saved = localStorage.getItem('vbsport_contract_templates');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [studentContracts, setStudentContracts] = useState<StudentContract[]>(() => {
    try {
      const saved = localStorage.getItem('vbsport_student_contracts');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [companyLocations, setCompanyLocations] = useState<CompanyLocation[]>(() => {
    try {
      const saved = localStorage.getItem('vbsport_company_locations');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [companyGoals, setCompanyGoals] = useState<CompanyGoal[]>(() => {
    try {
      const saved = localStorage.getItem('vbsport_company_goals');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [companyPaymentMethods, setCompanyPaymentMethods] = useState<CompanyPaymentMethod[]>(() => {
    try {
      const saved = localStorage.getItem('vbsport_company_payment_methods');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [companyModalities, setCompanyModalities] = useState<CompanyModality[]>(() => {
    try {
      const saved = localStorage.getItem('vbsport_company_modalities');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [companyServices, setCompanyServices] = useState<CompanyService[]>(() => {
    try {
      const saved = localStorage.getItem('vbsport_company_services');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  // Modal States
  const [isNewStudentModalOpen, setIsNewStudentModalOpen] = useState(false);
  const [selectedStudentForSheet, setSelectedStudentForSheet] = useState<Student | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [whatsappTarget, setWhatsappTarget] = useState<WhatsappTargetChat | null>(null);

  // Listen for internal WhatsApp requests from buttons across the system
  useEffect(() => {
    const handleOpenInternalWhatsApp = (e: Event) => {
      const customEvent = e as CustomEvent<{
        phone: string;
        text?: string;
        contactName?: string;
        studentId?: string;
      }>;
      if (customEvent.detail && (customEvent.detail.phone || customEvent.detail.contactName)) {
        setWhatsappTarget({
          ...customEvent.detail,
          timestamp: Date.now()
        });
        setCurrentTab('whatsapp');
        setSelectedStudentForSheet(null);
        setIsNewStudentModalOpen(false);
        const contactIdentifier = customEvent.detail.contactName 
          ? `${customEvent.detail.contactName} (${customEvent.detail.phone})`
          : customEvent.detail.phone;
        setToastMessage(`Direcionando para o WhatsApp interno: ${contactIdentifier}`);
        setTimeout(() => setToastMessage(null), 3500);
      }
    };

    window.addEventListener('gl_pro_fit_open_whatsapp', handleOpenInternalWhatsApp);
    return () => {
      window.removeEventListener('gl_pro_fit_open_whatsapp', handleOpenInternalWhatsApp);
    };
  }, []);

  // Sincronização em Tempo Real com Banco de Dados Firebase Firestore (Política Zero-Mock)
  useEffect(() => {
    initializeDatabase();
    const unsubDbStatus = subscribeDatabaseStatus((st) => setDbStatus(st));
    return () => {
      unsubDbStatus();
    };
  }, []);

  const hydratedCollectionsRef = useRef<Set<string>>(new Set());
  const [hydrationVersion, setHydrationVersion] = useState(0);
  const cleanedOrphanStudentIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isAuthenticated || !firebaseUser) {
      hydratedCollectionsRef.current.clear();
      cleanedOrphanStudentIdsRef.current.clear();
      return;
    }

    const isStudentUser = isStudentRole(currentUser?.role);
    const isMaster = isMasterAdminUser(currentUser);
    const isOperator = isMaster || isEmpresaRole(currentUser?.role);
    const activeCompany = resolveActiveEmpresaForUser(
      currentUser,
      empresasClientes,
      resolveRegisteredMainCompanyName(settings)
    );
    const scopedCompany = isCompanyScopedUser(currentUser, empresasClientes);
    const scopedCid = (!isMaster && (scopedCompany || activeCompany?.id)) ? (currentUser?.companyId || currentUser?.empresaId || activeCompany.id) : '';
    const tenantConstraints = (!isMaster && scopedCid)
      ? [where('companyId', '==', scopedCid)]
      : undefined;
    const scopeList = <T,>(data: T[]): T[] => (!isMaster && scopedCid ? filterByTenant(data, scopedCid) : data);
    const markHydrated = (name: string) => {
      if (!hydratedCollectionsRef.current.has(name)) {
        hydratedCollectionsRef.current.add(name);
        setHydrationVersion(v => v + 1);
      }
    };
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'system_settings', 'general'),
        (snap) => {
          markHydrated('system_settings');
          if (snap.exists() && isMaster) {
            const general = snap.data() as any;
            if (general) {
              setSettings(prev => sanitizeGymSettings({ ...prev, ...general }));
            }
          }
        },
        () => {
          markHydrated('system_settings');
        }
      )
    );
    const studentCid = currentUser?.companyId || currentUser?.empresaId || '';
    const planClassConstraints = isStudentUser
      ? (studentCid ? [where('companyId', '==', studentCid)] : undefined)
      : tenantConstraints;
    const scopePlanClass = <T,>(data: T[]): T[] => {
      if (isMaster) return data;
      const cid = isStudentUser ? studentCid : scopedCid;
      return cid ? filterByTenant(data, cid) : [];
    };

    unsubs.push(subscribeToFirestoreCollection('plans', (data) => { markHydrated('plans'); setPlans(scopePlanClass(data)); }, undefined, undefined, planClassConstraints));
    unsubs.push(subscribeToFirestoreCollection('classes', (data) => { markHydrated('classes'); setClasses(scopePlanClass(data)); }, undefined, undefined, planClassConstraints));

    if (isStudentUser) {
      unsubs.push(
        subscribeToFirestoreCollection(
          'students',
          (data) => { markHydrated('students'); setStudents(data); },
          undefined,
          undefined,
          [where('registeredUserId', '==', firebaseUser.uid)]
        )
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyStudentLink>(
          'company_student_links',
          (links) => {
            markHydrated('company_student_links');
            setCompanyStudentLinks(links);
            saveCompanyStudentLinksToStorage(links);
          },
          undefined,
          undefined,
          [where('userId', '==', firebaseUser.uid)]
        )
      );
      const studentCompanyId = currentUser?.companyId || currentUser?.empresaId;
      if (studentCompanyId) {
        unsubs.push(
          subscribeToFirestoreCollection(
            'empresas_clientes',
            (data) => { markHydrated('empresas_clientes'); setEmpresasClientes(data); },
            undefined,
            undefined,
            [where('id', '==', studentCompanyId)]
          )
        );
      }
      const workoutConstraints = studentCompanyId
        ? [where('companyId', '==', studentCompanyId)]
        : [where('studentUserId', '==', firebaseUser.uid)];
      unsubs.push(
        subscribeToFirestoreCollection(
          'workouts',
          (data) => { markHydrated('workouts'); setWorkouts(data); },
          undefined,
          undefined,
          workoutConstraints
        )
      );
      unsubs.push(
        subscribeToFirestoreCollection<ExerciseLoadLog>(
          'exercise_load_history',
          (data) => {
            markHydrated('exercise_load_history');
            setExerciseLoadLogs(
              data.filter(
                l =>
                  l &&
                  !(l as any).isBaseline &&
                  !String(l.id || '').startsWith('prescribed-base-') &&
                  Number(l.weightKg) > 0
              )
            );
          },
          undefined,
          undefined,
          [where('studentUserId', '==', firebaseUser.uid)]
        )
      );
      unsubs.push(
        subscribeToFirestoreCollection(
          'calendar_events',
          (data) => { markHydrated('calendar_events'); setCalendarEvents(scopePlanClass(data)); },
          undefined,
          undefined,
          planClassConstraints
        )
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyLocation>(
          'locations',
          (data) => { markHydrated('locations'); setCompanyLocations(scopePlanClass(data)); },
          undefined,
          undefined,
          planClassConstraints
        )
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyModality>(
          'modalities',
          (data) => { markHydrated('modalities'); setCompanyModalities(scopePlanClass(data)); },
          undefined,
          undefined,
          planClassConstraints
        )
      );
      unsubs.push(
        subscribeToFirestoreCollection<StudentContract>(
          'student_contracts',
          (data) => { markHydrated('student_contracts'); setStudentContracts(scopePlanClass(data)); },
          undefined,
          undefined,
          planClassConstraints
        )
      );
      unsubs.push(
        subscribeToFirestoreCollection<WellnessCheckin>(
          'wellness_checkins',
          (data) => { markHydrated('wellness_checkins'); setWellnessCheckins(data); },
          undefined,
          undefined,
          [where('studentUserId', '==', firebaseUser.uid)]
        )
      );
      unsubs.push(
        subscribePhysicalAssessments(
          (data) => { markHydrated('physical_assessments'); setPhysicalAssessments(data); },
          { studentUserId: firebaseUser.uid }
        )
      );
    } else {
      const studentConstraints = tenantConstraints;
      unsubs.push(
        subscribeToFirestoreCollection('students', (data) => { markHydrated('students'); setStudents(scopeList(data)); }, undefined, undefined, studentConstraints)
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyStudentLink>(
          'company_student_links',
          (links) => {
            markHydrated('company_student_links');
            const scopedLinks = scopeList(links);
            setCompanyStudentLinks(scopedLinks);
            saveCompanyStudentLinksToStorage(scopedLinks);
          },
          undefined,
          undefined,
          studentConstraints
        )
      );

      if (isOperator || currentUser?.role === 'treinador') {
        unsubs.push(subscribeToFirestoreCollection('workouts', (data) => { markHydrated('workouts'); setWorkouts(scopeList(data)); }, undefined, undefined, tenantConstraints));
        unsubs.push(
          subscribeToFirestoreCollection<ExerciseLoadLog>(
            'exercise_load_history',
            (data) => {
              markHydrated('exercise_load_history');
              setExerciseLoadLogs(
                scopeList(data).filter(
                  l =>
                    l &&
                    !(l as any).isBaseline &&
                    !String(l.id || '').startsWith('prescribed-base-') &&
                    Number(l.weightKg) > 0
                )
              );
            },
            undefined,
            undefined,
            tenantConstraints
          )
        );
      }
      if (isOperator || currentUser?.role === 'financeiro') {
        unsubs.push(subscribeToFirestoreCollection('financial_transactions', (data) => { markHydrated('financial_transactions'); setTransactions(scopeList(data)); }, undefined, undefined, tenantConstraints));
        unsubs.push(subscribeToFirestoreCollection('stock_movements', (data) => { markHydrated('stock_movements'); setStockMovements(scopeList(data)); }, undefined, undefined, tenantConstraints));
        unsubs.push(subscribeToFirestoreCollection('suppliers', (data) => { markHydrated('suppliers'); setSuppliers(scopeList(data)); }, undefined, undefined, tenantConstraints));
        unsubs.push(subscribeToFirestoreCollection('recurring_charges', (data) => { markHydrated('recurring_charges'); setRecurringCharges(scopeList(data)); }, undefined, undefined, tenantConstraints));
        unsubs.push(subscribeToFirestoreCollection('payment_links', (data) => { markHydrated('payment_links'); setPaymentLinks(scopeList(data)); }, undefined, undefined, tenantConstraints));
      }
      if (isOperator || currentUser?.role === 'recepcao') {
        unsubs.push(subscribeToFirestoreCollection('leads', (data) => { markHydrated('leads'); setLeads(scopeList(data)); }, undefined, undefined, tenantConstraints));
        unsubs.push(subscribeToFirestoreCollection('crm_activities', (data) => { markHydrated('crm_activities'); setCrmActivities(scopeList(data)); }, undefined, undefined, tenantConstraints));
        unsubs.push(subscribeToFirestoreCollection('satisfaction_surveys', (data) => { markHydrated('satisfaction_surveys'); setSatisfactionSurveys(scopeList(data)); }, undefined, undefined, tenantConstraints));
      }
      if (isOperator || currentUser?.role === 'financeiro' || currentUser?.role === 'recepcao') {
        unsubs.push(subscribeToFirestoreCollection('comandas', (data) => { markHydrated('comandas'); setComandas(scopeList(data)); }, undefined, undefined, tenantConstraints));
        unsubs.push(subscribeToFirestoreCollection('products', (data) => { markHydrated('products'); setProducts(scopeList(data)); }, undefined, undefined, tenantConstraints));
      }
      if (isOperator) {
        unsubs.push(subscribeToFirestoreCollection('crm_automations', (data) => { markHydrated('crm_automations'); setCrmAutomations(scopeList(data)); }, undefined, undefined, tenantConstraints));
      }
      if (isOperator || currentUser?.role === 'treinador' || currentUser?.role === 'recepcao') {
        unsubs.push(subscribeToFirestoreCollection('calendar_events', (data) => { markHydrated('calendar_events'); setCalendarEvents(scopeList(data)); }, undefined, undefined, tenantConstraints));
      }
      const empresaConstraints = isMaster
        ? undefined
        : [where('id', '==', activeCompany.id)];
      unsubs.push(
        subscribeToFirestoreCollection('empresas_clientes', (data) => { markHydrated('empresas_clientes'); setEmpresasClientes(data); }, undefined, undefined, empresaConstraints)
      );
      unsubs.push(
        subscribeToFirestoreCollection<ContractTemplate>('contract_templates', (data) => { markHydrated('contract_templates'); setContractTemplates(scopeList(data)); }, undefined, undefined, tenantConstraints)
      );
      unsubs.push(
        subscribeToFirestoreCollection<StudentContract>('student_contracts', (data) => { markHydrated('student_contracts'); setStudentContracts(scopeList(data)); }, undefined, undefined, tenantConstraints)
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyLocation>('locations', (data) => { markHydrated('locations'); setCompanyLocations(scopeList(data)); }, undefined, undefined, tenantConstraints)
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyGoal>('goals', (data) => { markHydrated('goals'); setCompanyGoals(scopeList(data)); }, undefined, undefined, tenantConstraints)
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyPaymentMethod>('payment_methods', (data) => { markHydrated('payment_methods'); setCompanyPaymentMethods(scopeList(data)); }, undefined, undefined, tenantConstraints)
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyModality>('modalities', (data) => { markHydrated('modalities'); setCompanyModalities(scopeList(data)); }, undefined, undefined, tenantConstraints)
      );
      unsubs.push(
        subscribeToFirestoreCollection<CompanyService>('services', (data) => { markHydrated('services'); setCompanyServices(scopeList(data)); }, undefined, undefined, tenantConstraints)
      );
      if (isOperator || currentUser?.role === 'treinador') {
        unsubs.push(
          subscribeToFirestoreCollection<WellnessCheckin>(
            'wellness_checkins',
            (data) => { markHydrated('wellness_checkins'); setWellnessCheckins(scopeList(data)); },
            undefined,
            undefined,
            tenantConstraints
          )
        );
        unsubs.push(
          subscribePhysicalAssessments(
            (data) => { markHydrated('physical_assessments'); setPhysicalAssessments(scopeList(data)); },
            { companyId: scopedCid || undefined, isMaster }
          )
        );
      }
    }

    return () => {
      unsubs.forEach(unsub => unsub());
    };
  }, [isAuthenticated, firebaseUser, currentUser?.id, currentUser?.role, currentUser?.companyId, currentUser?.empresaId]);

  // Assinatura em tempo real das faturas do próprio aluno quando o módulo Financeiro está liberado
  useEffect(() => {
    if (!isAuthenticated || !firebaseUser || !isStudentRole(currentUser?.role)) return;
    if (!hasTabPermission('financeiro', currentUser)) return;
    const unsubStudentTx = subscribeToFirestoreCollection(
      'financial_transactions',
      (data) => {
        hydratedCollectionsRef.current.add('financial_transactions');
        setTransactions(data);
      },
      undefined,
      undefined,
      [where('studentUserId', '==', firebaseUser.uid)]
    );
    return () => unsubStudentTx();
  }, [isAuthenticated, firebaseUser, currentUser?.role, currentUser?.permissions]);

  useEffect(() => {
    if (isAuthenticated && !hasTabPermission(currentTab, currentUser)) {
      setCurrentTab(getFirstAllowedTab(currentUser) as TabType);
    }
  }, [isAuthenticated, currentTab, currentUser]);

  useEffect(() => {
    if (!isAuthenticated || !isStudentRole(currentUser?.role)) return;
    if (treinoSubTab !== 'treino_do_dia') {
      setTreinoSubTab('treino_do_dia');
    }
    if (agendaSubTab !== 'calendario' && agendaSubTab !== 'grade') {
      setAgendaSubTab('calendario');
    }
    if (financeiroSubTab !== 'receber') {
      setFinanceiroSubTab('receber');
    }
    if (bemEstarSubTab === 'elenco_hooper' || bemEstarSubTab === 'ciclo_menstrual') {
      setBemEstarSubTab('checkin');
    }
    if (avaliacoesSubTab === 'configuracoes') {
      setAvaliacoesSubTab('avaliacoes');
    }
  }, [isAuthenticated, currentUser?.role, treinoSubTab, agendaSubTab, financeiroSubTab, bemEstarSubTab, avaliacoesSubTab]);

  useEffect(() => {
    if (!isAuthenticated || isMasterAdminUser(currentUser) || isStudentRole(currentUser?.role)) return;
    const companyId = currentUser?.companyId || currentUser?.empresaId;
    if (!companyId) return;
    const matched = empresasClientes.find(e => e.id === companyId);
    if (!matched || !matched.allowedModules || matched.allowedModules.length === 0) return;

    const currentPerms = Array.isArray(currentUser?.permissions) ? currentUser.permissions : [];
    const targetPerms = currentUser?.role === 'empresa'
      ? (matched.allowedModules.includes('configuracoes')
          ? [...matched.allowedModules]
          : [...matched.allowedModules, 'configuracoes'])
      : currentPerms.filter(p => isModuleEnabledInCompany(p, matched.allowedModules));

    if (JSON.stringify(currentPerms) !== JSON.stringify(targetPerms)) {
      const updatedUser: SystemUser = {
        ...currentUser,
        permissions: targetPerms
      };
      setCurrentUser(updatedUser);
      setActiveSessionUser(updatedUser);
    }
  }, [isAuthenticated, currentUser, empresasClientes]);

  // Garante que o documento do operador autenticado (users/{uid}, system_users/{uid}) e da empresa vinculada estejam sempre sincronizados no Firestore
  useEffect(() => {
    if (!isAuthenticated || !firebaseUser || !currentUser || isMasterAdminUser(currentUser) || isStudentRole(currentUser.role)) {
      return;
    }
    const fbEmail = (firebaseUser.email || '').trim().toLowerCase();
    const uiEmail = (currentUser.email || '').trim().toLowerCase();
    if (!fbEmail || fbEmail !== uiEmail) return;

    const targetCompanyId = (currentUser.companyId || currentUser.empresaId || '').trim();
    if (!targetCompanyId || targetCompanyId === MATRIX_COMPANY_ID) return;

    const matchedEmpresa = empresasClientes.find(
      e => e.id === targetCompanyId || (e.email || '').trim().toLowerCase() === fbEmail
    );

    const operatorDoc: SystemUser = sanitizeForFirestore({
      ...currentUser,
      id: firebaseUser.uid,
      name: String(currentUser.name || matchedEmpresa?.ownerName || matchedEmpresa?.name || 'Gestor').trim().slice(0, 128),
      email: fbEmail.slice(0, 128),
      active: currentUser.active !== false,
      companyId: targetCompanyId,
      empresaId: targetCompanyId,
      empresaName: currentUser.empresaName || matchedEmpresa?.name || 'GL PRO FIT',
      createdAt: currentUser.createdAt || new Date().toISOString().slice(0, 10)
    });

    (async () => {
      try {
        if (currentUser.role === 'empresa') {
          const empSnap = await getDoc(doc(db, 'empresas_clientes', targetCompanyId)).catch(() => null);
          if (!empSnap || !empSnap.exists()) {
            const empPayload: EmpresaCliente = sanitizeForFirestore({
              id: targetCompanyId,
              name: matchedEmpresa?.name || currentUser.empresaName || currentUser.name || 'Academia Parceira',
              cnpj: matchedEmpresa?.cnpj || '',
              ownerName: matchedEmpresa?.ownerName || currentUser.name || 'Gestor',
              email: fbEmail,
              phone: matchedEmpresa?.phone || currentUser.phone || '',
              planName: matchedEmpresa?.planName || 'GL PRO FIT Enterprise',
              monthlyValue: typeof matchedEmpresa?.monthlyValue === 'number' ? matchedEmpresa.monthlyValue : 0,
              maxUsers: typeof matchedEmpresa?.maxUsers === 'number' ? matchedEmpresa.maxUsers : 20,
              status: 'ativo',
              dueDate: matchedEmpresa?.dueDate || new Date().toISOString().slice(0, 10),
              activatedAt: matchedEmpresa?.activatedAt || new Date().toISOString().slice(0, 10),
              allowedModules:
                Array.isArray(matchedEmpresa?.allowedModules) && matchedEmpresa!.allowedModules.length > 0
                  ? matchedEmpresa!.allowedModules
                  : Array.isArray(currentUser.permissions) && currentUser.permissions.length > 0
                    ? currentUser.permissions
                    : [...DEFAULT_EMPRESA_ALLOWED_MODULES],
              authUid: firebaseUser.uid,
              authProvisioned: true
            });
            await saveDocToFirestore('empresas_clientes', empPayload).catch(() => {});
          }
        }
        await saveDocToFirestore('users', operatorDoc).catch(() => {});
        await saveDocToFirestore('system_users', operatorDoc).catch(() => {});
      } catch {
        // Silencioso em segundo plano
      }
    })();
  }, [isAuthenticated, firebaseUser?.uid, currentUser?.id, currentUser?.role, currentUser?.companyId, currentUser?.empresaId]);

  // Sincronização em tempo real dos módulos atribuídos ao aluno respeitando o contrato da empresa
  useEffect(() => {
    if (!isAuthenticated || !isStudentRole(currentUser?.role)) return;
    const cleanEmail = (currentUser?.email || '').trim().toLowerCase();
    const matchedStudent = students.find(
      s =>
        (currentUser?.id && s.registeredUserId === currentUser.id) ||
        (cleanEmail && s.email?.trim().toLowerCase() === cleanEmail)
    );
    const matchedLink = companyStudentLinks.find(
      l =>
        (currentUser?.id && l.userId === currentUser.id) ||
        (cleanEmail && l.email?.trim().toLowerCase() === cleanEmail)
    );
    const targetCompanyId =
      matchedStudent?.empresaId ||
      matchedStudent?.companyId ||
      matchedLink?.empresaId ||
      matchedLink?.companyId ||
      currentUser?.empresaId ||
      currentUser?.companyId;
    const matchedEmpresa = empresasClientes.find(e => e.id === targetCompanyId);
    const effective = resolveEffectiveStudentPermissions(
      matchedStudent?.allowedModules || currentUser?.permissions,
      matchedEmpresa?.allowedModules
    );
    const currentPerms = Array.isArray(currentUser?.permissions) ? currentUser.permissions : [];
    const needsCompanySync = Boolean(
      targetCompanyId &&
      (currentUser?.companyId !== targetCompanyId || currentUser?.empresaId !== targetCompanyId)
    );
    if (JSON.stringify(currentPerms) !== JSON.stringify(effective) || needsCompanySync) {
      const updatedUser: SystemUser = {
        ...currentUser,
        ...(targetCompanyId
          ? {
              companyId: targetCompanyId,
              empresaId: targetCompanyId,
              empresaName:
                matchedEmpresa?.name ||
                matchedStudent?.empresaName ||
                matchedLink?.empresaName ||
                currentUser?.empresaName
            }
          : {}),
        permissions: effective
      };
      setCurrentUser(updatedUser);
      setActiveSessionUser(updatedUser);
    }
  }, [isAuthenticated, currentUser, students, empresasClientes, companyStudentLinks]);

  // Reconcilia automaticamente alunos vinculados por link em EmpresasClientes
  useEffect(() => {
    if (!companyStudentLinks || companyStudentLinks.length === 0) return;
    setEmpresasClientes(prev => reconcileEmpresasWithLinks(prev, companyStudentLinks));
  }, [companyStudentLinks]);

  // Sincroniza em tempo real quando um aluno se cadastra via link no mesmo navegador
  useEffect(() => {
    const handleLinkUpdate = () => {
      setCompanyStudentLinks(getStoredCompanyStudentLinks());
    };
    const handleStudentRegistered = (e: Event) => {
      const detail = (e as CustomEvent<{ user: SystemUser; student: Student }>).detail;
      if (detail?.student) {
        setStudents(prev => [
          detail.student,
          ...prev.filter(s => s.id !== detail.student.id)
        ]);
      }
      setCompanyStudentLinks(getStoredCompanyStudentLinks());
    };
    window.addEventListener('glprofit_company_links_updated', handleLinkUpdate);
    window.addEventListener('glprofit_student_registered_via_link', handleStudentRegistered);
    return () => {
      window.removeEventListener('glprofit_company_links_updated', handleLinkUpdate);
      window.removeEventListener('glprofit_student_registered_via_link', handleStudentRegistered);
    };
  }, []);

  // Expurga registros órfãos de usuários-aluno já excluídos em Clientes (evita aluno antigo reaparecer em listas/caches)
  useEffect(() => {
    if (!isAuthenticated || !firebaseUser || isStudentRole(currentUser?.role)) return;
    if (!hydratedCollectionsRef.current.has('students') || !hydratedCollectionsRef.current.has('company_student_links')) return;

    const isMaster = isMasterAdminUser(currentUser);
    const scopedCid = isMaster ? '' : (currentUser?.companyId || currentUser?.empresaId || '');
    if (!isMaster && !scopedCid) return;

    const activeStudentIds = new Set<string>();
    const activeStudentEmails = new Set<string>();
    students.forEach(s => {
      if (s.id) activeStudentIds.add(s.id);
      if (s.registeredUserId) activeStudentIds.add(s.registeredUserId);
      const em = (s.email || '').trim().toLowerCase();
      if (em) activeStudentEmails.add(em);
    });

    const allSysUsers = getSystemUsers();
    const orphanStudentUsers = allSysUsers.filter(u => {
      if (!u.id || u.id === 'guest-unauthenticated') return false;
      if (isMasterAdminUser(u) || !isStudentRole(u.role)) return false;
      const uCompany = u.companyId || u.empresaId || '';
      if (!isMaster && scopedCid && uCompany !== scopedCid) return false;
      if (cleanedOrphanStudentIdsRef.current.has(u.id)) return false;
      const cleanEmail = (u.email || '').trim().toLowerCase();
      const stillExists =
        activeStudentIds.has(u.id) ||
        (cleanEmail && activeStudentEmails.has(cleanEmail));
      return !stillExists;
    });

    if (orphanStudentUsers.length > 0) {
      orphanStudentUsers.forEach(orphan => {
        cleanedOrphanStudentIdsRef.current.add(orphan.id);
        deleteSystemUser(orphan.id).catch(() => {});
      });
    }
  }, [hydrationVersion, isAuthenticated, firebaseUser, currentUser, students]);

  // Remove automaticamente planos fictícios legados (ex: "Musculação & Cardio") em alunos já persistidos quando não existir plano real cadastrado
  useEffect(() => {
    if (!hydratedCollectionsRef.current.has('students') || !hydratedCollectionsRef.current.has('plans')) {
      return;
    }
    const { list, changed } = sanitizeStudentsLegacyPlans(students, plans, true);
    if (changed) {
      setStudents(list);
    }
  }, [hydrationVersion, students, plans]);

  // Propaga edição/exclusão de usuários da equipe em tempo real para Grade, Calendário, Treinos, Modalidades e Metas
  useEffect(() => {
    const handleStaffMutated = (e: Event) => {
      const detail = (e as CustomEvent<{
        action: 'create' | 'update' | 'toggle' | 'delete';
        user?: SystemUser;
        previousUser?: SystemUser | null;
        userId?: string;
        userName?: string;
      }>).detail;
      if (!detail) return;

      if (detail.action === 'update' && detail.user && detail.previousUser) {
        const prevName = detail.previousUser.name?.trim();
        const nextName = detail.user.name?.trim();
        if (prevName && nextName && prevName !== nextName) {
          const prevLower = prevName.toLowerCase();
          setClasses(prev =>
            prev.map(c =>
              (c.instructor || '').trim().toLowerCase() === prevLower ? { ...c, instructor: nextName } : c
            )
          );
          setCalendarEvents(prev =>
            prev.map(ev =>
              (ev.instructorOrHost || '').trim().toLowerCase() === prevLower
                ? { ...ev, instructorOrHost: nextName }
                : ev
            )
          );
          setWorkouts(prev =>
            prev.map(w =>
              (w.instructor || '').trim().toLowerCase() === prevLower ? { ...w, instructor: nextName } : w
            )
          );
        }
      }

      if (detail.action === 'delete' && detail.userId) {
        const deletedId = detail.userId;
        setCompanyModalities(prev =>
          prev.map(mod => {
            if (!mod.professoresIds || !mod.professoresIds.includes(deletedId)) return mod;
            const updatedMod: CompanyModality = {
              ...mod,
              professoresIds: mod.professoresIds.filter(pid => pid !== deletedId)
            };
            if (isAuthenticated && firebaseUser) {
              saveSingleCadastroDoc('modalities', updatedMod).catch(() => {});
            }
            return updatedMod;
          })
        );
        setCompanyGoals(prev =>
          prev.map(goal => {
            if (goal.responsavelId !== deletedId) return goal;
            const updatedGoal: CompanyGoal = { ...goal, responsavelId: undefined };
            if (isAuthenticated && firebaseUser) {
              saveSingleCadastroDoc('goals', updatedGoal).catch(() => {});
            }
            return updatedGoal;
          })
        );
      }
    };

    window.addEventListener('glprofit_staff_user_mutated', handleStaffMutated);
    return () => window.removeEventListener('glprofit_staff_user_mutated', handleStaffMutated);
  }, [isAuthenticated, firebaseUser]);

  // Sync to LocalStorage and Cloud Database (somente após hidratação inicial e sob papel autorizado)
  useEffect(() => {
    localStorage.setItem('vbsport_settings', JSON.stringify(settings));
    if (isAuthenticated && firebaseUser && isMasterAdminUser(currentUser) && hydratedCollectionsRef.current.has('system_settings')) {
      syncCollectionToFirestore('system_settings', [{ id: 'general', ...settings }]);
    }
  }, [settings, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_plans', JSON.stringify(plans));
  }, [plans]);

  useEffect(() => {
    localStorage.setItem('vbsport_contract_templates', JSON.stringify(contractTemplates));
  }, [contractTemplates]);

  useEffect(() => {
    localStorage.setItem('vbsport_student_contracts', JSON.stringify(studentContracts));
  }, [studentContracts]);

  useEffect(() => {
    localStorage.setItem('vbsport_company_locations', JSON.stringify(companyLocations));
  }, [companyLocations]);

  useEffect(() => {
    localStorage.setItem('vbsport_company_goals', JSON.stringify(companyGoals));
  }, [companyGoals]);

  useEffect(() => {
    localStorage.setItem('vbsport_company_payment_methods', JSON.stringify(companyPaymentMethods));
  }, [companyPaymentMethods]);

  useEffect(() => {
    localStorage.setItem('vbsport_company_modalities', JSON.stringify(companyModalities));
  }, [companyModalities]);

  useEffect(() => {
    localStorage.setItem('vbsport_company_services', JSON.stringify(companyServices));
  }, [companyServices]);

  useEffect(() => {
    localStorage.setItem('vbsport_students', JSON.stringify(students));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('students') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'recepcao' || currentUser?.role === 'treinador')) {
      const scopedCompany = !isMasterAdminUser(currentUser) || isCompanyScopedUser(currentUser, empresasClientes);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany
        ? (activeEmpId ? filterByTenant(students, activeEmpId) : [])
        : students;
      if (toSync.length > 0) {
        syncCollectionToFirestore('students', toSync);
      }
    }
  }, [students, isAuthenticated, firebaseUser, currentUser, empresasClientes]);

  useEffect(() => {
    localStorage.setItem('vbsport_transactions', JSON.stringify(transactions));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('financial_transactions') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'financeiro')) {
      const scopedCompany = !isMasterAdminUser(currentUser) || isCompanyScopedUser(currentUser, empresasClientes);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany
        ? (activeEmpId ? filterByTenant(transactions, activeEmpId) : [])
        : transactions;
      if (toSync.length > 0) {
        syncCollectionToFirestore('financial_transactions', toSync);
      }
    }
  }, [transactions, isAuthenticated, firebaseUser, currentUser, empresasClientes]);

  useEffect(() => {
    localStorage.setItem('vbsport_classes', JSON.stringify(classes));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('classes') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'treinador' || currentUser?.role === 'recepcao')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(classes, activeEmpId) : []) : classes;
      if (toSync.length > 0) {
        syncCollectionToFirestore('classes', toSync);
      }
    }
  }, [classes, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_workouts', JSON.stringify(workouts));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('workouts') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'treinador')) {
      const scopedCompany = !isMasterAdminUser(currentUser) || isCompanyScopedUser(currentUser, empresasClientes);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany
        ? (activeEmpId ? filterByTenant(workouts, activeEmpId) : [])
        : workouts;
      if (toSync.length > 0) {
        syncCollectionToFirestore('workouts', toSync);
      }
    }
  }, [workouts, isAuthenticated, firebaseUser, currentUser, empresasClientes]);

  useEffect(() => {
    localStorage.setItem('vbsport_load_history', JSON.stringify(exerciseLoadLogs));
  }, [exerciseLoadLogs]);

  useEffect(() => {
    localStorage.setItem('glprofit_wellness_checkins', JSON.stringify(wellnessCheckins));
  }, [wellnessCheckins]);

  useEffect(() => {
    localStorage.setItem('glprofit_physical_assessments', JSON.stringify(physicalAssessments));
  }, [physicalAssessments]);

  useEffect(() => {
    localStorage.setItem('vbsport_leads', JSON.stringify(leads));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('leads') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'recepcao')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(leads, activeEmpId) : []) : leads;
      if (toSync.length > 0) {
        syncCollectionToFirestore('leads', toSync);
      }
    }
  }, [leads, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_products', JSON.stringify(products));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('products') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'financeiro')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(products, activeEmpId) : []) : products;
      if (toSync.length > 0) {
        syncCollectionToFirestore('products', toSync);
      }
    }
  }, [products, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_comandas', JSON.stringify(comandas));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('comandas') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'financeiro' || currentUser?.role === 'recepcao')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(comandas, activeEmpId) : []) : comandas;
      if (toSync.length > 0) {
        syncCollectionToFirestore('comandas', toSync);
      }
    }
  }, [comandas, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_stock_movements', JSON.stringify(stockMovements));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('stock_movements') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'financeiro')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(stockMovements, activeEmpId) : []) : stockMovements;
      if (toSync.length > 0) {
        syncCollectionToFirestore('stock_movements', toSync);
      }
    }
  }, [stockMovements, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_suppliers', JSON.stringify(suppliers));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('suppliers') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'financeiro')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(suppliers, activeEmpId) : []) : suppliers;
      if (toSync.length > 0) {
        syncCollectionToFirestore('suppliers', toSync);
      }
    }
  }, [suppliers, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_recurring', JSON.stringify(recurringCharges));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('recurring_charges') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'financeiro')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(recurringCharges, activeEmpId) : []) : recurringCharges;
      if (toSync.length > 0) {
        syncCollectionToFirestore('recurring_charges', toSync);
      }
    }
  }, [recurringCharges, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_payment_links', JSON.stringify(paymentLinks));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('payment_links') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'financeiro')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(paymentLinks, activeEmpId) : []) : paymentLinks;
      if (toSync.length > 0) {
        syncCollectionToFirestore('payment_links', toSync);
      }
    }
  }, [paymentLinks, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_crm_activities', JSON.stringify(crmActivities));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('crm_activities') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'recepcao')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(crmActivities, activeEmpId) : []) : crmActivities;
      if (toSync.length > 0) {
        syncCollectionToFirestore('crm_activities', toSync);
      }
    }
  }, [crmActivities, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_crm_automations', JSON.stringify(crmAutomations));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('crm_automations') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role))) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(crmAutomations, activeEmpId) : []) : crmAutomations;
      if (toSync.length > 0) {
        syncCollectionToFirestore('crm_automations', toSync);
      }
    }
  }, [crmAutomations, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_crm_surveys', JSON.stringify(satisfactionSurveys));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('satisfaction_surveys') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'recepcao')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(satisfactionSurveys, activeEmpId) : []) : satisfactionSurveys;
      if (toSync.length > 0) {
        syncCollectionToFirestore('satisfaction_surveys', toSync);
      }
    }
  }, [satisfactionSurveys, isAuthenticated, firebaseUser, currentUser]);

  useEffect(() => {
    localStorage.setItem('vbsport_calendar_events', JSON.stringify(calendarEvents));
    if (isAuthenticated && firebaseUser && hydratedCollectionsRef.current.has('calendar_events') && (isMasterAdminUser(currentUser) || isEmpresaRole(currentUser?.role) || currentUser?.role === 'treinador' || currentUser?.role === 'recepcao')) {
      const scopedCompany = !isMasterAdminUser(currentUser);
      const activeEmpId = currentUser?.companyId || currentUser?.empresaId || '';
      const toSync = scopedCompany ? (activeEmpId ? filterByTenant(calendarEvents, activeEmpId) : []) : calendarEvents;
      if (toSync.length > 0) {
        syncCollectionToFirestore('calendar_events', toSync);
      }
    }
  }, [calendarEvents, isAuthenticated, firebaseUser, currentUser]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Calendar Handlers
  const getScopedCompanyId = () =>
    currentUser?.companyId ||
    currentUser?.empresaId ||
    resolveActiveEmpresaForUser(currentUser, empresasClientes, mainCompanyDisplayName).id;

  const stampTenant = <T extends Record<string, any>>(item: T): T => {
    const cid = item.companyId || item.empresaId || getScopedCompanyId();
    return {
      ...item,
      ...(cid ? { companyId: cid, empresaId: cid } : {})
    };
  };

  const handleAddCalendarEvent = (event: CalendarEvent) => {
    const stamped = sanitizeForFirestore(stampTenant(event));
    setCalendarEvents(prev => [stamped, ...prev]);
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('calendar_events', stamped).catch(() => {});
    }
    showToast(`Agendamento "${stamped.title}" salvo com sucesso!`);
  };

  const handleUpdateCalendarEventStatus = (eventId: string, newStatus: CalendarEvent['status']) => {
    const existing = calendarEvents.find(e => e.id === eventId);
    const updatedEvt = existing ? sanitizeForFirestore(stampTenant({ ...existing, status: newStatus })) : null;
    setCalendarEvents(prev => prev.map(e => e.id === eventId ? (updatedEvt || { ...e, status: newStatus }) : e));
    if (updatedEvt && isAuthenticated && firebaseUser) {
      saveDocToFirestore('calendar_events', updatedEvt).catch(() => {});
    }
    showToast('Status do agendamento atualizado!');
  };

  const handleDeleteCalendarEvent = (eventId: string) => {
    setCalendarEvents(prev => prev.filter(e => e.id !== eventId));
    if (isAuthenticated && firebaseUser) {
      deleteDocFromFirestore('calendar_events', eventId).catch(() => {});
    }
    showToast('Agendamento removido.');
  };

  // Student Handlers
  const mainCompanyDisplayName = resolveRegisteredMainCompanyName(settings);

  const handleAddStudent = (newStudent: Student, firstTx?: FinancialTransaction) => {
    const activeEmp = resolveActiveEmpresaForUser(currentUser, empresasClientes, mainCompanyDisplayName);
    const resolvedCompanyId = newStudent.companyId || newStudent.empresaId || activeEmp.id;
    const enrichedStudent: Student = sanitizeForFirestore({
      ...newStudent,
      companyId: resolvedCompanyId,
      empresaId: resolvedCompanyId,
      empresaName: newStudent.empresaName || activeEmp.name,
      registeredUserId: newStudent.registeredUserId || newStudent.id,
      registrationSource: newStudent.registrationSource || 'manual'
    });

    setStudents(prev => [enrichedStudent, ...prev]);
    const enrichedFirstTx = firstTx
      ? sanitizeForFirestore({
          ...firstTx,
          studentUserId: firstTx.studentUserId || enrichedStudent.registeredUserId,
          companyId: firstTx.companyId || resolvedCompanyId,
          empresaId: firstTx.empresaId || resolvedCompanyId
        })
      : null;

    if (enrichedFirstTx) {
      setTransactions(prev => [enrichedFirstTx, ...prev]);
    }

    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('students', enrichedStudent).catch(() => {});
      if (enrichedFirstTx) {
        saveDocToFirestore('financial_transactions', enrichedFirstTx).catch(() => {});
      }
    }

    if (enrichedStudent.empresaId && enrichedStudent.email) {
      recordCompanyStudentLink({
        empresaId: enrichedStudent.empresaId,
        empresaName: enrichedStudent.empresaName || activeEmp.name,
        userId: enrichedStudent.registeredUserId || enrichedStudent.id,
        studentId: enrichedStudent.id,
        email: enrichedStudent.email,
        studentName: enrichedStudent.name,
        invitedByUserId: currentUser?.id,
        invitedByEmail: currentUser?.email
      }).catch(() => {});
    }

    showToast(`Cliente ${enrichedStudent.name} cadastrado com sucesso!`);
    dispatchPushNotification({
      title: 'Novo Aluno Matriculado',
      message: enrichedStudent.planId && enrichedStudent.planName !== 'Sem Plano Definido'
        ? `${enrichedStudent.name} matriculado no plano ${enrichedStudent.planName}.`
        : `${enrichedStudent.name} cadastrado(a) sem plano vinculado (definir manualmente).`,
      type: 'success',
      module: 'alunos',
      eventType: 'novo_aluno',
      linkTab: 'clientes',
      actionLabel: 'Ver Aluno'
    });
  };

  const handleUpdateStudentStatus = (studentId: string, status: StudentStatus) => {
    const target = students.find(s => s.id === studentId);
    const updated = target
      ? sanitizeForFirestore(stampTenant({
          ...target,
          status,
          pendingAmount: status === 'ativo' ? 0 : target.pendingAmount
        }))
      : null;

    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return updated || {
          ...s,
          status,
          pendingAmount: status === 'ativo' ? 0 : s.pendingAmount
        };
      }
      return s;
    }));
    if (selectedStudentForSheet && selectedStudentForSheet.id === studentId) {
      setSelectedStudentForSheet(prev => prev ? (updated || { ...prev, status }) : null);
    }
    if (updated && isAuthenticated && firebaseUser) {
      saveDocToFirestore('students', updated).catch(() => {});
    }
    showToast(`Situação atualizada para: ${status.toUpperCase()}`);
  };

  const handleSettlePayment = (transactionId: string) => {
    const targetTx = transactions.find(t => t.id === transactionId);
    const updatedTx = targetTx ? sanitizeForFirestore(stampTenant({ ...targetTx, status: 'pago' as const })) : null;
    const targetStudent = targetTx?.studentId ? students.find(s => s.id === targetTx.studentId) : undefined;
    const updatedStudent = targetStudent
      ? sanitizeForFirestore(stampTenant({ ...targetStudent, status: 'ativo' as StudentStatus, pendingAmount: 0 }))
      : null;

    setTransactions(prev => prev.map(t => (t.id === transactionId ? (updatedTx || { ...t, status: 'pago' }) : t)));
    if (targetTx?.studentId) {
      setStudents(studs => studs.map(s => (s.id === targetTx.studentId ? (updatedStudent || { ...s, status: 'ativo', pendingAmount: 0 }) : s)));
    }
    if (isAuthenticated && firebaseUser) {
      if (updatedTx) saveDocToFirestore('financial_transactions', updatedTx).catch(() => {});
      if (updatedStudent) saveDocToFirestore('students', updatedStudent).catch(() => {});
    }
    showToast('Fatura liquidada com sucesso!');
  };

  const handleSettleStudentPayment = (studentId: string) => {
    const targetStudent = students.find(s => s.id === studentId);
    const updatedStudent = targetStudent
      ? sanitizeForFirestore(stampTenant({ ...targetStudent, status: 'ativo' as StudentStatus, pendingAmount: 0 }))
      : null;
    const affectedTxs = transactions
      .filter(t => t.studentId === studentId && (t.status === 'vencido' || t.status === 'pendente'))
      .map(t => sanitizeForFirestore(stampTenant({ ...t, status: 'pago' as const })));

    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return updatedStudent || { ...s, status: 'ativo', pendingAmount: 0 };
      }
      return s;
    }));
    setTransactions(prev => prev.map(t => {
      if (t.studentId === studentId && (t.status === 'vencido' || t.status === 'pendente')) {
        return { ...t, status: 'pago' };
      }
      return t;
    }));
    if (selectedStudentForSheet && selectedStudentForSheet.id === studentId) {
      setSelectedStudentForSheet(prev => prev ? (updatedStudent || { ...prev, status: 'ativo', pendingAmount: 0 }) : null);
    }
    if (isAuthenticated && firebaseUser) {
      if (updatedStudent) saveDocToFirestore('students', updatedStudent).catch(() => {});
      affectedTxs.forEach(tx => saveDocToFirestore('financial_transactions', tx).catch(() => {}));
    }
    showToast('Mensalidade quitada! Cliente regularizado com sucesso.');
  };

  const handleUpdateStudent = (updatedStudent: Student) => {
    const normalizedStudent: Student = sanitizeForFirestore(stampTenant({
      ...updatedStudent,
      planId: updatedStudent.planId || '',
      planName: updatedStudent.planName?.trim() || 'Sem Plano Definido',
      planPrice: Number(updatedStudent.planPrice) || 0
    }));
    setStudents(prev => prev.map(s => s.id === normalizedStudent.id ? normalizedStudent : s));
    if (selectedStudentForSheet && selectedStudentForSheet.id === normalizedStudent.id) {
      setSelectedStudentForSheet(normalizedStudent);
    }
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('students', normalizedStudent).catch(() => {});
    }
    showToast(`Cadastro de ${normalizedStudent.name} atualizado com sucesso!`);
  };

  const handleSaveWellnessCheckin = async (checkin: WellnessCheckin) => {
    const matchedStudent = students.find(s => s.id === checkin.studentId);
    const enriched = sanitizeForFirestore(stampTenant({
      ...checkin,
      studentUserId: checkin.studentUserId || matchedStudent?.registeredUserId || (isStudentRole(currentUser?.role) ? firebaseUser?.uid : undefined)
    }));
    setWellnessCheckins(prev => [enriched, ...prev.filter(c => c.id !== enriched.id)]);
    if (isAuthenticated && firebaseUser) {
      await saveDocToFirestore('wellness_checkins', enriched).catch(() => {});
    }
  };

  const handleDeleteWellnessCheckin = async (checkinId: string) => {
    setWellnessCheckins(prev => prev.filter(c => c.id !== checkinId));
    if (isAuthenticated && firebaseUser) {
      await deleteDocFromFirestore('wellness_checkins', checkinId).catch(() => {});
    }
  };

  const handleSavePhysicalAssessment = async (assessment: PhysicalAssessmentData) => {
    const matchedStudent = students.find(s => s.id === assessment.studentId);
    const enriched = sanitizeForFirestore(stampTenant({
      ...assessment,
      studentUserId: (assessment as any).studentUserId || matchedStudent?.registeredUserId
    }));
    setPhysicalAssessments(prev => [enriched, ...prev.filter(a => a.id !== enriched.id)]);
    if (isAuthenticated && firebaseUser) {
      await savePhysicalAssessment(enriched).catch(() => {});
    }
  };

  const handleDeletePhysicalAssessment = async (assessmentId: string) => {
    setPhysicalAssessments(prev => prev.filter(a => a.id !== assessmentId));
    if (isAuthenticated && firebaseUser) {
      await deletePhysicalAssessment(assessmentId).catch(() => {});
    }
  };

  const handleSaveEmpresaProfileSettings = async (updatedEmpresa: EmpresaCliente) => {
    const cleanEmp = sanitizeForFirestore(updatedEmpresa);
    setEmpresasClientes(prev => prev.map(e => e.id === cleanEmp.id ? cleanEmp : e));

    if (currentUser && (currentUser.empresaId === cleanEmp.id || currentUser.companyId === cleanEmp.id)) {
      const nextCurrentUser: SystemUser = {
        ...currentUser,
        name: cleanEmp.ownerName || currentUser.name,
        phone: cleanEmp.phone || currentUser.phone,
        avatar: cleanEmp.logoUrl || currentUser.avatar,
        department: cleanEmp.name,
        empresaName: cleanEmp.name
      };
      setCurrentUser(nextCurrentUser);
      setActiveSessionUser(nextCurrentUser);
    }

    const existingUsers = getSystemUsers();
    let userUpdated = false;
    const nextUsers = existingUsers.map(u => {
      if (u.empresaId === cleanEmp.id || u.companyId === cleanEmp.id) {
        userUpdated = true;
        return {
          ...u,
          empresaName: cleanEmp.name,
          ...(isEmpresaRole(u.role)
            ? {
                name: cleanEmp.ownerName || u.name,
                phone: cleanEmp.phone || u.phone,
                avatar: cleanEmp.logoUrl || u.avatar,
                department: cleanEmp.name
              }
            : {})
        };
      }
      return u;
    });
    if (userUpdated) {
      saveSystemUsers(nextUsers);
    }

    if (isAuthenticated && firebaseUser) {
      try {
        await saveDocToFirestore('empresas_clientes', cleanEmp);
      } catch (err) {
        console.error('[handleSaveEmpresaProfileSettings]', err);
        showToast('Perfil salvo localmente, mas houve instabilidade ao sincronizar na nuvem.');
      }
    }
  };

  // Handlers unitários por documento (setDoc / onSnapshot, sem regravar coleções inteiras)
  const upsertById = <T extends { id: string }>(list: T[], item: T): T[] => {
    const exists = list.some(x => x.id === item.id);
    return exists ? list.map(x => (x.id === item.id ? item : x)) : [item, ...list];
  };

  const handleSaveCadastrosPlan = async (plan: Plan) => {
    const stamped = sanitizeForFirestore(stampTenant(plan));
    setPlans(prev => upsertById(prev, stamped));
    if (isAuthenticated && firebaseUser) {
      await saveSingleCadastroDoc('plans', stamped);
    }
  };

  const handleSaveContractTemplate = async (template: ContractTemplate) => {
    const stamped = sanitizeForFirestore(stampTenant(template));
    setContractTemplates(prev => upsertById(prev, stamped));
    if (isAuthenticated && firebaseUser) {
      await saveSingleCadastroDoc('contract_templates', stamped);
    }
  };

  const handleSaveStudentContract = async (contract: StudentContract) => {
    const stamped = sanitizeForFirestore(stampTenant(contract));
    setStudentContracts(prev => upsertById(prev, stamped));
    if (isAuthenticated && firebaseUser) {
      await saveSingleCadastroDoc('student_contracts', stamped);
    }
  };

  const handleSaveLocation = async (location: CompanyLocation, allCompanyLocations: CompanyLocation[]) => {
    const stamped = sanitizeForFirestore(stampTenant(location));
    const demotedIds = new Set<string>();
    if (stamped.principal) {
      allCompanyLocations.forEach(existing => {
        if (existing.id !== stamped.id && existing.principal) {
          demotedIds.add(existing.id);
        }
      });
    }
    setCompanyLocations(prev => {
      const updated = prev.map(item => demotedIds.has(item.id) ? { ...item, principal: false } : item);
      return upsertById(updated, stamped);
    });
    if (isAuthenticated && firebaseUser) {
      await saveCompanyLocationWithSinglePrincipal(stamped, allCompanyLocations, {
        companyId: stamped.companyId || getScopedCompanyId(),
        actorId: currentUser?.id || currentUser?.email || 'system'
      });
    }
  };

  const handleSaveGoal = async (goal: CompanyGoal) => {
    const stamped = sanitizeForFirestore(stampTenant(goal));
    setCompanyGoals(prev => upsertById(prev, stamped));
    if (isAuthenticated && firebaseUser) {
      await saveSingleCadastroDoc('goals', stamped);
    }
  };

  const handleSavePaymentMethod = async (pm: CompanyPaymentMethod) => {
    const stamped = sanitizeForFirestore(stampTenant(pm));
    setCompanyPaymentMethods(prev => upsertById(prev, stamped));
    if (isAuthenticated && firebaseUser) {
      await saveSingleCadastroDoc('payment_methods', stamped);
    }
  };

  const handleSaveModality = async (modality: CompanyModality) => {
    const stamped = sanitizeForFirestore(stampTenant(modality));
    setCompanyModalities(prev => upsertById(prev, stamped));
    if (isAuthenticated && firebaseUser) {
      await saveSingleCadastroDoc('modalities', stamped);
    }
  };

  const handleSaveCompanyService = async (service: CompanyService) => {
    const stamped = sanitizeForFirestore(stampTenant(service));
    setCompanyServices(prev => upsertById(prev, stamped));
    if (isAuthenticated && firebaseUser) {
      await saveSingleCadastroDoc('services', stamped);
    }
  };

  const handleDeleteCompanyService = async (serviceId: string) => {
    setCompanyServices(prev => prev.filter(s => s.id !== serviceId));
    if (isAuthenticated && firebaseUser) {
      await deleteDocFromFirestore('services', serviceId).catch(() => {});
    }
  };

  const handleUpdateStudentModules = async (student: Student, allowedModules: TabType[]) => {
    const targetCompanyId = student.empresaId || student.companyId || currentUser?.empresaId || currentUser?.companyId || '';
    const studentCompany = empresasClientes.find(e => e.id === targetCompanyId);
    const companyContract =
      studentCompany?.allowedModules && studentCompany.allowedModules.length > 0
        ? studentCompany.allowedModules
        : (isMasterAdminUser(currentUser) ? ['all'] : currentUser?.permissions);

    const effectiveModules = resolveEffectiveStudentPermissions(allowedModules, companyContract);
    const updatedStudent: Student = sanitizeForFirestore({
      ...student,
      allowedModules: effectiveModules
    });

    setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s));
    if (selectedStudentForSheet && selectedStudentForSheet.id === updatedStudent.id) {
      setSelectedStudentForSheet(updatedStudent);
    }

    // Backfill de studentUserId nas faturas do aluno quando Financeiro estiver liberado
    if (updatedStudent.registeredUserId && effectiveModules.includes('financeiro')) {
      const txToBackfill = transactions.filter(
        t => t.studentId === updatedStudent.id && !t.studentUserId
      );
      if (txToBackfill.length > 0) {
        setTransactions(prev =>
          prev.map(t =>
            t.studentId === updatedStudent.id && !t.studentUserId
              ? { ...t, studentUserId: updatedStudent.registeredUserId }
              : t
          )
        );
      }
    }

    // Sincroniza permissões do perfil SystemUser vinculado ao aluno
    const cleanEmail = (updatedStudent.email || '').trim().toLowerCase();
    const existingUsers = getSystemUsers();
    let linkedSystemUser: SystemUser | undefined;
    const nextUsers = existingUsers.map(u => {
      const matchesUid = updatedStudent.registeredUserId && u.id === updatedStudent.registeredUserId;
      const matchesEmail = cleanEmail && u.email?.trim().toLowerCase() === cleanEmail;
      if (matchesUid || matchesEmail) {
        const updatedU: SystemUser = { ...u, permissions: effectiveModules };
        linkedSystemUser = updatedU;
        return updatedU;
      }
      return u;
    });
    if (linkedSystemUser) {
      saveSystemUsers(nextUsers);
    }

    if (isAuthenticated && firebaseUser) {
      try {
        await saveDocToFirestore('students', updatedStudent);
        if (updatedStudent.registeredUserId && linkedSystemUser) {
          const cleanUser = sanitizeForFirestore({
            ...linkedSystemUser,
            id: updatedStudent.registeredUserId,
            permissions: effectiveModules
          });
          await saveDocToFirestore('users', cleanUser).catch(() => {});
          await saveDocToFirestore('system_users', cleanUser).catch(() => {});
        }
      } catch (err) {
        console.error('[handleUpdateStudentModules]', err);
      }
    }

    showToast(`Módulos de "${updatedStudent.name}" atualizados (${effectiveModules.length} liberado(s))!`);
  };

  const handleDeleteStudent = async (student: Student) => {
    setStudents(prev => prev.filter(s => s.id !== student.id));
    if (selectedStudentForSheet && selectedStudentForSheet.id === student.id) {
      setSelectedStudentForSheet(null);
    }

    const cleanEmail = (student.email || '').trim().toLowerCase();
    const matchingLinks = companyStudentLinks.filter(
      l =>
        l.studentId === student.id ||
        (student.registeredUserId && l.userId === student.registeredUserId) ||
        (cleanEmail && l.email?.trim().toLowerCase() === cleanEmail)
    );
    if (matchingLinks.length > 0) {
      const nextLinks = companyStudentLinks.filter(
        l => !matchingLinks.some(m => m.id === l.id)
      );
      setCompanyStudentLinks(nextLinks);
      saveCompanyStudentLinksToStorage(nextLinks);
    }

    const updatedEmpresasToPersist: EmpresaCliente[] = [];
    setEmpresasClientes(prev =>
      prev.map(emp => {
        const hasLinked =
          emp.linkedStudents?.some(
            ls =>
              ls.studentId === student.id ||
              (student.registeredUserId && ls.userId === student.registeredUserId) ||
              (cleanEmail && ls.email?.trim().toLowerCase() === cleanEmail)
          ) ||
          (student.registeredUserId && emp.linkedStudentIds?.includes(student.registeredUserId));
        if (!hasLinked) return emp;

        const nextLinked = (emp.linkedStudents || []).filter(
          ls =>
            ls.studentId !== student.id &&
            (!student.registeredUserId || ls.userId !== student.registeredUserId) &&
            (!cleanEmail || ls.email?.trim().toLowerCase() !== cleanEmail)
        );
        const nextIds = (emp.linkedStudentIds || []).filter(
          id => id !== student.registeredUserId && id !== student.id
        );
        const cleanedEmp = {
          ...emp,
          linkedStudents: nextLinked,
          linkedStudentIds: nextIds
        };
        updatedEmpresasToPersist.push(cleanedEmp);
        return cleanedEmp;
      })
    );

    // Excluir também a conta SystemUser do aluno para não permanecer órfã em caches/listagens
    const studentUserIdsToDelete = new Set<string>();
    if (student.registeredUserId) {
      studentUserIdsToDelete.add(student.registeredUserId);
    }
    getSystemUsers().forEach(u => {
      if (isMasterAdminUser(u) || !isStudentRole(u.role)) return;
      const matches =
        u.id === student.id ||
        (student.registeredUserId && u.id === student.registeredUserId) ||
        (cleanEmail && u.email?.trim().toLowerCase() === cleanEmail);
      if (matches && u.id) {
        studentUserIdsToDelete.add(u.id);
      }
    });
    for (const uid of studentUserIdsToDelete) {
      await deleteSystemUser(uid).catch(() => {});
    }

    if (isAuthenticated && firebaseUser) {
      try {
        await deleteDocFromFirestore('students', student.id);
      } catch (err) {
        console.warn('[handleDeleteStudent] Erro ao excluir aluno no Firestore:', err);
      }

      for (const link of matchingLinks) {
        try {
          await deleteDocFromFirestore('company_student_links', link.id);
        } catch (err) {
          console.warn('[handleDeleteStudent] Erro ao remover vínculo no Firestore:', err);
        }
      }

      for (const updatedEmp of updatedEmpresasToPersist) {
        try {
          await saveDocToFirestore('empresas_clientes', sanitizeForFirestore(updatedEmp));
        } catch (err) {
          console.warn('[handleDeleteStudent] Erro ao atualizar vínculos da empresa no Firestore:', err);
        }
      }
    }

    showToast(`Aluno "${student.name}" excluído com sucesso!`);
  };

  const handleAddSaleTransaction = (tx: FinancialTransaction, updatedStudent?: Student) => {
    const matchedStudent = updatedStudent || students.find(s => s.id === tx.studentId);
    const enrichedTx: FinancialTransaction = sanitizeForFirestore(stampTenant({
      ...tx,
      ...(tx.studentUserId || matchedStudent?.registeredUserId
        ? { studentUserId: tx.studentUserId || matchedStudent?.registeredUserId }
        : {})
    }));
    setTransactions(prev => [enrichedTx, ...prev]);
    const cleanUpdatedStudent = updatedStudent ? sanitizeForFirestore(stampTenant(updatedStudent)) : null;
    if (cleanUpdatedStudent) {
      setStudents(prev => prev.map(s => s.id === cleanUpdatedStudent.id ? cleanUpdatedStudent : s));
      if (selectedStudentForSheet && selectedStudentForSheet.id === cleanUpdatedStudent.id) {
        setSelectedStudentForSheet(cleanUpdatedStudent);
      }
    }
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('financial_transactions', enrichedTx).catch(() => {});
      if (cleanUpdatedStudent) {
        saveDocToFirestore('students', cleanUpdatedStudent).catch(() => {});
      }
    }
    showToast(`Venda registrada com sucesso! ${tx.description}`);
  };

  const handleCompleteSale = (tx: FinancialTransaction) => {
    const stampedTx = sanitizeForFirestore(stampTenant(tx));
    setTransactions(prev => [stampedTx, ...prev]);
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('financial_transactions', stampedTx).catch(() => {});
    }
    showToast(`Venda de R$ ${tx.amount.toFixed(2)} concluída com sucesso!`);
    dispatchPushNotification({
      title: 'Venda Concluída no PDV',
      message: `${tx.description} no valor de R$ ${tx.amount.toFixed(2)} registrada.`,
      type: 'success',
      module: 'vendas',
      eventType: 'venda_pdv',
      linkTab: 'vendas',
      actionLabel: 'Ver Vendas'
    });
  };

  const handleToggleClassCheckIn = (classId: string, studentId: string) => {
    const existingCls = classes.find(c => c.id === classId);
    const updatedCls = existingCls
      ? sanitizeForFirestore(stampTenant({
          ...existingCls,
          enrolledStudents: existingCls.enrolledStudents.map(e => {
            if (e.studentId === studentId) {
              const nextChecked = !e.checkedIn;
              return {
                ...e,
                checkedIn: nextChecked,
                status: nextChecked ? 'presente' : 'pendente',
                checkInSource: nextChecked ? 'manual' : undefined
              };
            }
            return e;
          })
        }))
      : null;
    if (updatedCls) {
      setClasses(prev => prev.map(c => (c.id === classId ? updatedCls : c)));
      if (isAuthenticated && firebaseUser) {
        saveDocToFirestore('classes', updatedCls).catch(() => {});
      }
    }
    showToast('Presença atualizada na turma!');
  };

  const handleSetClassAttendance = (
    classId: string, 
    studentId: string, 
    status: 'presente' | 'falta' | 'pendente'
  ) => {
    const timeStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const existingCls = classes.find(c => c.id === classId);
    const updatedCls = existingCls
      ? sanitizeForFirestore(stampTenant({
          ...existingCls,
          enrolledStudents: existingCls.enrolledStudents.map(e => {
            if (e.studentId === studentId) {
              const isPresente = status === 'presente';
              return {
                ...e,
                checkedIn: isPresente,
                status,
                checkInTime: isPresente ? (e.checkInTime || timeStr) : undefined,
                checkInSource: isPresente ? (e.checkInSource || 'professor') : undefined
              };
            }
            return e;
          })
        }))
      : null;

    if (updatedCls) {
      setClasses(prev => prev.map(c => (c.id === classId ? updatedCls : c)));
      if (isAuthenticated && firebaseUser) {
        saveDocToFirestore('classes', updatedCls).catch(() => {});
      }
    }

    if (status === 'presente') {
      showToast('Presença confirmada pelo professor (👍)!');
    } else if (status === 'falta') {
      showToast('Falta registrada pelo professor (👎)!');
    } else {
      showToast('Status da chamada redefinido.');
    }
  };

  const handleBulkSetClassAttendance = (classId: string, status: 'presente' | 'falta' | 'pendente') => {
    const timeStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const existingCls = classes.find(c => c.id === classId);
    const updatedCls = existingCls
      ? sanitizeForFirestore(stampTenant({
          ...existingCls,
          enrolledStudents: existingCls.enrolledStudents.map(e => ({
            ...e,
            checkedIn: status === 'presente',
            status,
            checkInTime: status === 'presente' ? timeStr : undefined,
            checkInSource: status === 'presente' ? 'professor' : undefined
          }))
        }))
      : null;

    if (updatedCls) {
      setClasses(prev => prev.map(c => (c.id === classId ? updatedCls : c)));
      if (isAuthenticated && firebaseUser) {
        saveDocToFirestore('classes', updatedCls).catch(() => {});
      }
    }

    if (status === 'presente') {
      showToast('Todos os alunos marcados como presentes (👍)!');
    } else if (status === 'falta') {
      showToast('Falta em lote registrada para a turma (👎).');
    } else {
      showToast('Chamada da turma reiniciada.');
    }
  };

  const handleEnrollStudentInClass = (classId: string, student: Student) => {
    const existingCls = classes.find(c => c.id === classId);
    if (existingCls && !existingCls.enrolledStudents.some(e => e.studentId === student.id)) {
      const updatedCls = sanitizeForFirestore(stampTenant({
        ...existingCls,
        enrolledStudents: [
          ...existingCls.enrolledStudents,
          { studentId: student.id, studentName: student.name, checkedIn: false, status: 'pendente' }
        ]
      }));
      setClasses(prev => prev.map(c => (c.id === classId ? updatedCls : c)));
      if (isAuthenticated && firebaseUser) {
        saveDocToFirestore('classes', updatedCls).catch(() => {});
      }
    }
    showToast(`Cliente ${student.name} inscrito na turma!`);
  };

  const handleUpdateLeadStage = (leadId: string, newStage: LeadStage) => {
    const existingLead = leads.find(l => l.id === leadId);
    const updatedLead = existingLead ? sanitizeForFirestore(stampTenant({ ...existingLead, stage: newStage, lastContact: 'Hoje' })) : null;
    setLeads(prev => prev.map(l => l.id === leadId ? (updatedLead || { ...l, stage: newStage, lastContact: 'Hoje' }) : l));
    if (updatedLead && isAuthenticated && firebaseUser) {
      saveDocToFirestore('leads', updatedLead).catch(() => {});
    }
    showToast(`Lead movido para ${newStage.toUpperCase()}`);
  };

  const handleConvertLeadToStudent = (lead: Lead) => {
    const activeEmp = resolveActiveEmpresaForUser(currentUser, empresasClientes, mainCompanyDisplayName);
    const newStudent: Student = sanitizeForFirestore({
      id: `std-conv-${Date.now()}`,
      code: `${Math.floor(10000 + Math.random() * 89999)}`,
      name: lead.name,
      photo: '',
      email: lead.email || '',
      phone: lead.phone || '',
      cpf: '',
      birthDate: '',
      status: 'ativo',
      planId: '',
      planName: 'Sem Plano Definido',
      planPrice: 0,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      pendingAmount: 0,
      consentLgpd: true,
      consentLgpdDate: new Date().toISOString(),
      consentLgpdVersion: '2026.1',
      companyId: activeEmp.id,
      empresaId: activeEmp.id,
      empresaName: activeEmp.name,
      notes: `Convertido a partir de lead CRM (${lead.interest})`
    });

    const updatedLead = sanitizeForFirestore(stampTenant({ ...lead, stage: 'matriculado' as LeadStage }));
    setStudents(prev => [newStudent, ...prev]);
    setLeads(prev => prev.map(l => l.id === lead.id ? updatedLead : l));
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('students', newStudent).catch(() => {});
      saveDocToFirestore('leads', updatedLead).catch(() => {});
    }
    showToast(`Lead ${lead.name} convertido em Cliente com sucesso!`);
  };

  // Comandas Handlers
  const handleOpenComanda = (newComanda: Comanda) => {
    const stamped = sanitizeForFirestore(stampTenant(newComanda));
    setComandas(prev => [stamped, ...prev]);
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('comandas', stamped).catch(() => {});
    }
    showToast(`Comanda #${newComanda.number} aberta para ${newComanda.studentName}!`);
  };

  const handleAddItemToComanda = (comandaId: string, item: ComandaItem) => {
    const existingCmd = comandas.find(c => c.id === comandaId);
    const updatedCmd = existingCmd
      ? sanitizeForFirestore(stampTenant({
          ...existingCmd,
          items: [...existingCmd.items, item],
          total: existingCmd.total + item.totalPrice
        }))
      : null;

    if (updatedCmd) {
      setComandas(prev => prev.map(c => (c.id === comandaId ? updatedCmd : c)));
      if (isAuthenticated && firebaseUser) {
        saveDocToFirestore('comandas', updatedCmd).catch(() => {});
      }
    }

    const existingProd = products.find(p => p.id === item.productId);
    const updatedProd = existingProd
      ? sanitizeForFirestore(stampTenant({ ...existingProd, stock: Math.max(0, existingProd.stock - item.quantity) }))
      : null;

    if (updatedProd) {
      setProducts(prev => prev.map(p => (p.id === item.productId ? updatedProd : p)));
      if (isAuthenticated && firebaseUser) {
        saveDocToFirestore('products', updatedProd).catch(() => {});
      }
    }

    showToast(`Item ${item.productName} adicionado à comanda!`);
  };

  const handleCloseComanda = (
    comandaId: string,
    paymentMethod: PaymentMethod,
    sendToInvoice?: boolean,
    paymentMethodMeta?: { id?: string; name?: string }
  ) => {
    const cmd = comandas.find(c => c.id === comandaId);
    if (!cmd) return;

    const updatedCmd = sanitizeForFirestore(stampTenant({
      ...cmd,
      status: 'fechada' as const,
      paymentMethod,
      paymentMethodId: paymentMethodMeta?.id,
      paymentMethodName: paymentMethodMeta?.name,
      closedAt: 'Hoje às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    }));

    setComandas(prev => prev.map(c => (c.id === comandaId ? updatedCmd : c)));
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('comandas', updatedCmd).catch(() => {});
    }

    if (sendToInvoice && cmd.studentId) {
      const targetStudent = students.find(s => s.id === cmd.studentId);
      const updatedStudent = targetStudent
        ? sanitizeForFirestore(stampTenant({ ...targetStudent, pendingAmount: targetStudent.pendingAmount + cmd.total }))
        : null;
      if (updatedStudent) {
        setStudents(prev => prev.map(s => (s.id === cmd.studentId ? updatedStudent : s)));
        if (isAuthenticated && firebaseUser) {
          saveDocToFirestore('students', updatedStudent).catch(() => {});
        }
      }
      showToast(`Comanda #${cmd.number} fechada e lançada na fatura do cliente!`);
    } else {
      const activeEmp = resolveActiveEmpresaForUser(currentUser, empresasClientes, mainCompanyDisplayName);
      const newTx: FinancialTransaction = sanitizeForFirestore({
        id: `tx-cmd-${Date.now()}`,
        description: `Consumo Comanda #${cmd.number} - ${cmd.studentName}`,
        amount: cmd.total,
        type: 'receita',
        category: 'venda_produtos',
        paymentMethod,
        paymentMethodId: paymentMethodMeta?.id,
        paymentMethodName: paymentMethodMeta?.name,
        date: new Date().toISOString().slice(0, 10),
        status: 'pago',
        studentId: cmd.studentId,
        studentName: cmd.studentName,
        companyId: activeEmp.id,
        empresaId: activeEmp.id
      });
      setTransactions(prev => [newTx, ...prev]);
      if (isAuthenticated && firebaseUser) {
        saveDocToFirestore('financial_transactions', newTx).catch(() => {});
      }
      showToast(`Comanda #${cmd.number} recebida com sucesso via ${paymentMethodMeta?.name || paymentMethod.toUpperCase()}!`);
    }
  };

  // Estoque Handlers
  const handleAddProduct = (prod: Product) => {
    const stamped = sanitizeForFirestore(stampTenant(prod));
    setProducts(prev => [stamped, ...prev]);
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('products', stamped).catch(() => {});
    }
    showToast(`Produto ${prod.name} cadastrado!`);
  };

  const handleAddStockMovement = (mov: StockMovement) => {
    const stamped = sanitizeForFirestore(stampTenant(mov));
    setStockMovements(prev => [stamped, ...prev]);
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('stock_movements', stamped).catch(() => {});
    }
    showToast(`Movimentação de estoque registrada!`);
  };

  const handleUpdateProductStock = (productId: string, newStock: number) => {
    const existing = products.find(p => p.id === productId);
    const updated = existing ? sanitizeForFirestore(stampTenant({ ...existing, stock: newStock })) : null;
    setProducts(prev => prev.map(p => p.id === productId ? (updated || { ...p, stock: newStock }) : p));
    if (updated && isAuthenticated && firebaseUser) {
      saveDocToFirestore('products', updated).catch(() => {});
    }
  };

  // GL Profit Pay Handlers
  const handleCancelRecurring = (chargeId: string) => {
    const existing = recurringCharges.find(c => c.id === chargeId);
    const updated = existing ? sanitizeForFirestore(stampTenant({ ...existing, status: 'cancelada' as const })) : null;
    setRecurringCharges(prev => prev.map(c => c.id === chargeId ? (updated || { ...c, status: 'cancelada' }) : c));
    if (updated && isAuthenticated && firebaseUser) {
      saveDocToFirestore('recurring_charges', updated).catch(() => {});
    }
    showToast('Cobrança recorrente cancelada!');
  };

  const handleRetryRecurring = (chargeId: string) => {
    const existing = recurringCharges.find(c => c.id === chargeId);
    const updated = existing
      ? sanitizeForFirestore(stampTenant({ ...existing, status: 'ativa' as const, lastChargeStatus: 'sucesso' as const }))
      : null;
    setRecurringCharges(prev => prev.map(c => c.id === chargeId ? (updated || { ...c, status: 'ativa', lastChargeStatus: 'sucesso' }) : c));
    if (updated && isAuthenticated && firebaseUser) {
      saveDocToFirestore('recurring_charges', updated).catch(() => {});
    }
    showToast('Tentativa de cobrança reenviada com sucesso!');
  };

  const handleCreatePaymentLink = (newLink: PaymentLink) => {
    const stamped = sanitizeForFirestore(stampTenant(newLink));
    setPaymentLinks(prev => [stamped, ...prev]);
    if (isAuthenticated && firebaseUser) {
      saveDocToFirestore('payment_links', stamped).catch(() => {});
    }
    showToast('Link de pagamento criado com sucesso!');
  };

  const handleResetToDemo = () => {
    localStorage.clear();
    setSettings(INITIAL_SETTINGS);
    setPlans(INITIAL_PLANS);
    setStudents(INITIAL_STUDENTS);
    setProducts(INITIAL_PRODUCTS);
    setTransactions(INITIAL_TRANSACTIONS);
    setClasses(INITIAL_CLASSES);
    setWorkouts(INITIAL_WORKOUTS);
    setLeads(INITIAL_LEADS);
    setComandas(INITIAL_COMANDAS);
    setStockMovements(INITIAL_STOCK_MOVEMENTS);
    setSuppliers(INITIAL_SUPPLIERS);
    setRecurringCharges(INITIAL_PAY_RECURRING);
    setPaymentLinks(INITIAL_PAYMENT_LINKS);
    setCrmActivities(INITIAL_CRM_ACTIVITIES);
    setCrmAutomations(INITIAL_CRM_AUTOMATIONS);
    setSatisfactionSurveys(INITIAL_SATISFACTION_SURVEYS);
    showToast('Dados restaurados para o padrão de demonstração.');
  };

  const overdueCount = students.filter(s => s.status === 'inadimplente').length;

  if (forceCadastroRoute || !isAuthenticated) {
    return (
      <>
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-xl border border-slate-800 animate-in fade-in slide-in-from-bottom-3 duration-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
            {toastMessage}
          </div>
        )}
        {(forceCadastroRoute || authView === 'cadastro') ? (
          <CadastroPage
            empresasClientes={empresasClientes}
            plans={plans}
            modalities={companyModalities}
            gymName={mainCompanyDisplayName}
            onBackToLogin={() => {
              setForceCadastroRoute(false);
              setAuthView('login');
              try {
                window.history.replaceState({}, '', window.location.pathname);
              } catch (e) {
                console.warn(e);
              }
            }}
            onCadastroSuccess={(data) => {
              if (data.student) {
                setStudents(prev => [
                  data.student!,
                  ...prev.filter(s => s.id !== data.student!.id)
                ]);
              }
              setCompanyStudentLinks(getStoredCompanyStudentLinks());
              setForceCadastroRoute(false);
              try {
                window.history.replaceState({}, '', window.location.pathname);
              } catch (e) {
                console.warn(e);
              }
              handleLoginSuccess({
                email: data.user.email,
                role: data.user.role,
                provider: 'cadastro',
                name: data.user.name,
                user: data.user
              });
            }}
          />
        ) : (
          <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onOpenCadastro={() => setAuthView('cadastro')}
          />
        )}
      </>
    );
  }

  const activeCompanyForBrand = resolveActiveEmpresaForUser(currentUser, empresasClientes, mainCompanyDisplayName);
  const studentFallbackEmpresa = isStudentRole(currentUser?.role) && !activeCompanyForBrand?.logoUrl
    ? empresasClientes.find(e => Boolean(e.logoUrl))
    : undefined;
  const resolvedClientLogo = isMasterAdminUser(currentUser)
    ? (settings.logoUrl || '')
    : (activeCompanyForBrand?.logoUrl || studentFallbackEmpresa?.logoUrl || '');

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 font-sans text-slate-900 antialiased selection:bg-blue-800 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-xl border border-slate-800 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
          {toastMessage}
        </div>
      )}

      {/* Main Content Area - Coluna central com cabeçalho fixo, navegação superior e rolagem isolada */}
      <div className="flex-1 flex flex-col min-w-0 h-screen max-h-screen overflow-hidden">
        {/* Floating Real-Time Push Notification Container */}
        <PushNotificationContainer onNavigateTab={(tab) => handleNavigateTab(tab)} />

        {/* Header - Barra Superior Fixa com Atalhos (Não desaparece ao rolar) */}
        <Header
          onOpenNewStudent={() => setIsNewStudentModalOpen(true)}
          onOpenQuickSale={() => handleNavigateTab('vendas')}
          onOpenNewOpportunity={() => {
            setCrmSubTab('leads');
            handleNavigateTab('crm');
          }}
          onSelectStudent={(student) => setSelectedStudentForSheet(student)}
          students={students}
          onLogout={handleLogout}
          currentUser={currentUser}
          onNavigateTab={(tab) => handleNavigateTab(tab)}
          clientLogo={resolvedClientLogo}
          clientCompanyName={activeCompanyForBrand?.name}
          onOpenAccountModal={() => setIsAccountModalOpen(true)}
        />

        {/* TopNav - Menu Superior em Pílulas com Sub-abas Retráteis (Design Clean) */}
        <TopNav
          currentTab={currentTab}
          onTabChange={(tab) => handleNavigateTab(tab)}
          dashboardSubTab={dashboardSubTab}
          onDashboardSubTabChange={(sub) => {
            setDashboardSubTab(sub);
            handleNavigateTab('dashboards');
          }}
          professoresSubTab={professoresSubTab}
          onProfessoresSubTabChange={(sub) => {
            setProfessoresSubTab(sub);
            handleNavigateTab('professores');
          }}
          crmSubTab={crmSubTab}
          onCrmSubTabChange={(sub) => {
            setCrmSubTab(sub);
            handleNavigateTab('crm');
          }}
          agendaSubTab={agendaSubTab}
          onAgendaSubTabChange={(sub) => {
            setAgendaSubTab(sub);
            handleNavigateTab('agenda');
          }}
          treinoSubTab={treinoSubTab}
          onTreinoSubTabChange={(sub) => {
            setTreinoSubTab(sub);
            handleNavigateTab('treino');
          }}
          avaliacoesSubTab={avaliacoesSubTab}
          onAvaliacoesSubTabChange={(sub) => {
            setAvaliacoesSubTab(sub);
            handleNavigateTab('avaliacoes');
          }}
          nutricaoSubTab={nutricaoSubTab}
          onNutricaoSubTabChange={(sub) => {
            setNutricaoSubTab(sub);
            handleNavigateTab('nutricao');
          }}
          bemEstarSubTab={bemEstarSubTab}
          onBemEstarSubTabChange={(sub) => {
            setBemEstarSubTab(sub);
            handleNavigateTab('bem_estar');
          }}
          whatsappSubTab={whatsappSubTab}
          onWhatsappSubTabChange={(sub) => {
            setWhatsappSubTab(sub);
            handleNavigateTab('whatsapp');
          }}
          financeiroSubTab={financeiroSubTab}
          onFinanceiroSubTabChange={(sub) => {
            setFinanceiroSubTab(sub);
            handleNavigateTab('financeiro');
          }}
          empresasClientesSubTab={empresasClientesSubTab}
          onEmpresasClientesSubTabChange={(sub) => {
            setEmpresasClientesSubTab(sub);
            handleNavigateTab('empresas_clientes');
          }}
          overdueCount={overdueCount}
          leadsCount={leads.length}
          currentUser={currentUser}
        />

        {/* Scroll Container Isolado da Página Central */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden custom-main-scrollbar flex flex-col">
          {/* Tab Router Content (Largura Total 100%) */}
          <main className="flex-1 p-3 sm:p-5 md:p-6 w-full min-w-0">
          {dbStatus.error && (
            <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{dbStatus.error}</span>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await initializeDatabase();
                    if (ok) {
                      showToast('Conexão com a nuvem restabelecida!');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  Tentar Reconectar
                </button>
              </div>
            </div>
          )}
          {!hasTabPermission(currentTab, currentUser) ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-10 text-center max-w-xl mx-auto my-8 sm:my-14 shadow-xs animate-in fade-in duration-200">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 shadow-inner mb-4">
                <Lock className="h-7 w-7 stroke-[2.2]" />
              </div>
              <span className="inline-block rounded-full bg-amber-200/80 px-3 py-1 text-[11px] font-bold text-amber-900 uppercase tracking-wider mb-2">
                Acesso Restrito
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Módulo Não Autorizado pelo Administrador
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                O usuário <strong className="text-slate-900">{currentUser?.name}</strong> (<span className="font-mono text-xs text-slate-500">{currentUser?.email}</span>) não possui permissão para acessar a aba <strong className="text-slate-900">"{getModuleName(currentTab)}"</strong>.
              </p>
              <div className="mt-4 p-3.5 rounded-xl bg-white border border-amber-200/80 text-xs text-slate-600 text-left">
                <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Regra de Acesso Ativa ({currentUser?.role?.toUpperCase()}):
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  O administrador configurou o acesso restrito a módulos para esta conta. Se você precisa utilizar esta ferramenta no dia a dia, solicite a liberação no painel de Configurações.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    const firstAllowed = getFirstAllowedTab(currentUser) as TabType;
                    setCurrentTab(firstAllowed);
                  }}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 shadow-sm transition-colors cursor-pointer"
                >
                  Ir para meu módulo liberado ({getModuleName(getFirstAllowedTab(currentUser))})
                </button>
                <button
                  onClick={handleLogout}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Trocar de Usuário
                </button>
              </div>
            </div>
          ) : (
            <div key={currentTab} className="animate-tab-fade-in">
              <TabErrorBoundary resetKey={currentTab}>
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center min-h-[300px] text-slate-500 font-medium text-xs">
                      Carregando módulo…
                    </div>
                  }
                >
                {/* Tab 1: Início (Home view from screenshot) */}
              {currentTab === 'inicio' && (
                <InicioTab
                  students={students}
                  empresasClientes={empresasClientes}
                  transactions={transactions}
                  onNavigateToTab={(tab) => handleNavigateTab(tab as TabType)}
                  onOpenNewStudent={() => setIsNewStudentModalOpen(true)}
                  onOpenQuickSale={() => handleNavigateTab('vendas')}
                  onOpenNewOpportunity={() => {
                    setCrmSubTab('leads');
                    handleNavigateTab('crm');
                  }}
                  onSelectStudent={(student) => setSelectedStudentForSheet(student)}
                  currentUser={currentUser}
                  onOpenAccountModal={() => setIsAccountModalOpen(true)}
                />
              )}

          {/* Tab 2: Dashboards (BI, gráficos, retenção e financeiro com sub-abas) */}
          {currentTab === 'dashboards' && (
            <DashboardsTab
              students={students}
              transactions={transactions}
              leads={leads}
              classes={classes}
              workouts={workouts}
              automations={crmAutomations}
              goals={companyGoals}
              locations={companyLocations}
              subTab={dashboardSubTab}
              onSubTabChange={(sub) => setDashboardSubTab(sub)}
              onNavigateToTab={(tab) => setCurrentTab(tab as TabType)}
            />
          )}

          {/* Tab 3: Clientes (Lista e Gestão de Alunos com Ficha Central 360°) */}
          {(currentTab === 'clientes' || (currentTab as string) === 'alunos') && (
            <AlunosTab
              students={students}
              plans={plans}
              products={products}
              companyServices={companyServices}
              paymentMethods={companyPaymentMethods}
              studentContracts={studentContracts}
              onOpenNewStudent={() => setIsNewStudentModalOpen(true)}
              transactions={transactions}
              workouts={workouts}
              checkins={wellnessCheckins}
              assessments={physicalAssessments}
              onUpdateStudentStatus={handleUpdateStudentStatus}
              onSettleStudentPayment={handleSettleStudentPayment}
              onNavigateToTab={(tab) => setCurrentTab(tab as TabType)}
              onUpdateStudent={handleUpdateStudent}
              onDeleteStudent={handleDeleteStudent}
              onUpdateStudentModules={handleUpdateStudentModules}
              onAddSaleTransaction={handleAddSaleTransaction}
              currentUser={currentUser}
              empresasClientes={empresasClientes}
              gymName={mainCompanyDisplayName}
              onOpenCadastroPreview={handleOpenCadastroPreview}
            />
          )}

          {/* Tab: Professores (Folha de ponto, Tarefas, Agenda) */}
          {currentTab === 'professores' && (
            <ProfessoresTab
              subTab={professoresSubTab}
              onSubTabChange={(sub) => setProfessoresSubTab(sub)}
              currentUser={currentUser}
              modalities={companyModalities}
              locations={companyLocations}
              onNavigateToTab={(tab) => handleNavigateTab(tab as TabType)}
            />
          )}

          {/* Tab 4: CRM (Leads, Kambam, Atividades, Automações, Pesquisas de Satisfação) */}
          {currentTab === 'crm' && (
            <CrmTab
              leads={leads}
              currentUser={currentUser}
              onUpdateLeadStage={handleUpdateLeadStage}
              onAddLead={(lead) => {
                const stamped = sanitizeForFirestore(stampTenant(lead));
                setLeads(prev => [stamped, ...prev]);
                if (isAuthenticated && firebaseUser) {
                  saveDocToFirestore('leads', stamped).catch(() => {});
                }
                showToast('Novo lead adicionado ao funil!');
              }}
              onConvertLeadToStudent={handleConvertLeadToStudent}
              subTab={crmSubTab}
              onSubTabChange={(sub) => setCrmSubTab(sub)}
              activities={crmActivities}
              onToggleActivityStatus={(id) => {
                const existing = crmActivities.find(a => a.id === id);
                const updated = existing
                  ? sanitizeForFirestore(stampTenant({ ...existing, status: existing.status === 'concluida' ? 'pendente' : 'concluida' }))
                  : null;
                setCrmActivities(prev => prev.map(a => a.id === id ? (updated || { ...a, status: a.status === 'concluida' ? 'pendente' : 'concluida' }) : a));
                if (updated && isAuthenticated && firebaseUser) {
                  saveDocToFirestore('crm_activities', updated).catch(() => {});
                }
                showToast('Status da atividade atualizado!');
              }}
              onAddActivity={(act) => {
                const stamped = sanitizeForFirestore(stampTenant(act));
                setCrmActivities(prev => [stamped, ...prev]);
                if (isAuthenticated && firebaseUser) {
                  saveDocToFirestore('crm_activities', stamped).catch(() => {});
                }
                showToast('Nova atividade comercial agendada!');
              }}
              onDeleteActivity={(id) => {
                setCrmActivities(prev => prev.filter(a => a.id !== id));
                if (isAuthenticated && firebaseUser) {
                  deleteDocFromFirestore('crm_activities', id).catch(() => {});
                }
                showToast('Atividade removida.');
              }}
              automations={crmAutomations}
              onToggleAutomation={(id) => {
                const existing = crmAutomations.find(a => a.id === id);
                const updated = existing
                  ? sanitizeForFirestore(stampTenant({ ...existing, active: !existing.active }))
                  : null;
                setCrmAutomations(prev => prev.map(a => a.id === id ? (updated || { ...a, active: !a.active }) : a));
                if (updated && isAuthenticated && firebaseUser) {
                  saveDocToFirestore('crm_automations', updated).catch(() => {});
                }
                showToast('Status da automação atualizado!');
              }}
              onTestAutomation={(auto) => {
                showToast(`Disparo simulado com sucesso: "${auto.name}" enviado via WhatsApp!`);
              }}
              onAddAutomation={(auto) => {
                const stamped = sanitizeForFirestore(stampTenant(auto));
                setCrmAutomations(prev => [stamped, ...prev]);
                if (isAuthenticated && firebaseUser) {
                  saveDocToFirestore('crm_automations', stamped).catch(() => {});
                }
                showToast('Nova automação ativada!');
              }}
              surveys={satisfactionSurveys}
              onAddSurveyResponse={(resp) => {
                const stamped = sanitizeForFirestore(stampTenant(resp));
                setSatisfactionSurveys(prev => [stamped, ...prev]);
                if (isAuthenticated && firebaseUser) {
                  saveDocToFirestore('satisfaction_surveys', stamped).catch(() => {});
                }
                showToast('Pesquisa registrada com sucesso!');
              }}
              onResolveSurvey={(id) => {
                const existing = satisfactionSurveys.find(s => s.id === id);
                const updated = existing ? sanitizeForFirestore(stampTenant({ ...existing, resolved: true })) : null;
                setSatisfactionSurveys(prev => prev.map(s => s.id === id ? (updated || { ...s, resolved: true }) : s));
                if (updated && isAuthenticated && firebaseUser) {
                  saveDocToFirestore('satisfaction_surveys', updated).catch(() => {});
                }
                showToast('Feedback marcado como tratado!');
              }}
            />
          )}

          {/* Tab 5: Agenda (Grade de Horários, Calendário, Locações, Eventos) */}
          {currentTab === 'agenda' && (
            <AgendaTab
              classes={classes}
              students={students}
              calendarEvents={calendarEvents}
              modalities={companyModalities}
              locations={companyLocations}
              currentUser={currentUser}
              subTab={agendaSubTab}
              isStudentMode={isStudentRole(currentUser?.role)}
              onSubTabChange={(sub) => setAgendaSubTab((sub as string) === 'jogos' ? 'calendario' : sub)}
              onToggleCheckIn={handleToggleClassCheckIn}
              onSetAttendance={handleSetClassAttendance}
              onBulkSetAttendance={handleBulkSetClassAttendance}
              onEnrollStudent={handleEnrollStudentInClass}
              onOpenConfiguracoes={() => {
                setConfiguracoesSubTab('cadastro_modalidades');
                setCurrentTab('configuracoes');
              }}
              onAddNewClass={(newCls) => {
                const stampedCls = sanitizeForFirestore(stampTenant(newCls));
                setClasses(prev => [stampedCls, ...prev]);
                const todayStr = new Date().toISOString().split('T')[0];
                const timeParts = stampedCls.time.split('-').map(t => t.trim());
                const newCalEvent: CalendarEvent = sanitizeForFirestore(stampTenant({
                  id: `evt-${stampedCls.id}-${Date.now()}`,
                  title: stampedCls.title,
                  category: 'grade_turma',
                  date: todayStr,
                  startTime: timeParts[0] || '08:00',
                  endTime: timeParts[1] || '09:00',
                  location: stampedCls.room,
                  instructorOrHost: stampedCls.instructor,
                  capacity: stampedCls.capacity,
                  enrolledOrConfirmedCount: stampedCls.enrolledStudents.length,
                  status: 'confirmado',
                  tag: stampedCls.modality,
                  description: `Aula de ${stampedCls.modality} com ${stampedCls.instructor}. Dias: ${stampedCls.dayOfWeek}.`
                }));
                setCalendarEvents(prev => [newCalEvent, ...prev]);
                if (isAuthenticated && firebaseUser) {
                  saveDocToFirestore('classes', stampedCls).catch(() => {});
                  saveDocToFirestore('calendar_events', newCalEvent).catch(() => {});
                }
                showToast('Nova turma adicionada à grade e ao calendário!');
              }}
              onAddCalendarEvent={handleAddCalendarEvent}
              onUpdateCalendarEventStatus={handleUpdateCalendarEventStatus}
              onDeleteCalendarEvent={handleDeleteCalendarEvent}
            />
          )}

          {/* Tab: WhatsApp Multi-Atendimento */}
          {currentTab === 'whatsapp' && (
            <WhatsappTab
              students={students}
              leads={leads}
              currentUser={currentUser}
              targetChat={whatsappTarget}
              onClearTargetChat={() => setWhatsappTarget(null)}
              activeSubTab={whatsappSubTab}
              onNavigateSubTab={(sub) => setWhatsappSubTab(sub)}
            />
          )}

          {/* Tab: Financeiro (Contas a Receber, Pagar, Planos e Serviços, DRE, Extrato e GL Profit Pay via TopNav) */}
          {(currentTab === 'financeiro' || currentTab === 'pay') && (
            <FinanceiroTab
              transactions={transactions}
              students={students}
              isStudentMode={isStudentRole(currentUser?.role)}
              onAddTransaction={(tx) => {
                const stamped = sanitizeForFirestore(stampTenant(tx));
                setTransactions(prev => [stamped, ...prev]);
                if (isAuthenticated && firebaseUser) {
                  saveDocToFirestore('financial_transactions', stamped).catch(() => {});
                }
                showToast('Movimentação adicionada ao caixa!');
              }}
              onSettlePayment={handleSettlePayment}
              activeSubTab={currentTab === 'pay' ? 'gl_profit_pay' : financeiroSubTab}
              onNavigateSubTab={(sub) => {
                setFinanceiroSubTab(sub);
                if (currentTab === 'pay') {
                  setCurrentTab('financeiro');
                }
              }}
              recurringCharges={recurringCharges}
              paymentLinks={paymentLinks}
              onCancelRecurring={handleCancelRecurring}
              onRetryRecurring={handleRetryRecurring}
              onCreatePaymentLink={handleCreatePaymentLink}
              onAddPaymentLink={handleCreatePaymentLink}
              onAddRecurringCharge={(charge) => {
                const stamped = sanitizeForFirestore(stampTenant(charge));
                setRecurringCharges(prev => [stamped, ...prev]);
                if (isAuthenticated && firebaseUser) {
                  saveDocToFirestore('recurring_charges', stamped).catch(() => {});
                }
                showToast('Cobrança recorrente cadastrada com sucesso!');
              }}
              plans={plans}
              companyServices={companyServices}
              companyId={activeCompanyForBrand?.id}
              actorId={currentUser?.id || currentUser?.email}
              onSaveService={handleSaveCompanyService}
              onDeleteService={handleDeleteCompanyService}
              paymentMethods={companyPaymentMethods}
              onAddPlan={(plan) => {
                const stampedPlan = stampTenant(plan);
                setPlans(prev => [stampedPlan, ...prev]);
                saveDocToFirestore('plans', stampedPlan).catch(() => {});
                showToast(`Plano "${stampedPlan.name}" criado com sucesso!`);
              }}
              onUpdatePlan={(updated) => {
                const stampedPlan = stampTenant(updated);
                setPlans(prev => prev.map(p => p.id === stampedPlan.id ? stampedPlan : p));
                saveDocToFirestore('plans', stampedPlan).catch(() => {});
                showToast(`Plano "${stampedPlan.name}" atualizado!`);
              }}
              onDeletePlan={(id) => {
                setPlans(prev => prev.filter(p => p.id !== id));
                deleteDocFromFirestore('plans', id).catch(() => {});
                showToast('Plano excluído com sucesso!');
              }}
            />
          )}

          {/* Tab 8: Estoque (Inventário, Entrada de Mercadorias e Fornecedores) */}
          {currentTab === 'estoque' && (
            <EstoqueTab
              products={products}
              stockMovements={stockMovements}
              suppliers={suppliers}
              currentUserName={currentUser?.name}
              onAddProduct={handleAddProduct}
              onAddStockMovement={handleAddStockMovement}
              onUpdateProductStock={handleUpdateProductStock}
            />
          )}

          {/* Tab 9: Comandas (Consumo Lanchonete / Balcão e Fechamento) */}
          {currentTab === 'comandas' && (
            <ComandasTab
              comandas={comandas}
              products={products}
              students={students}
              paymentMethods={companyPaymentMethods}
              onOpenComanda={handleOpenComanda}
              onAddItemToComanda={handleAddItemToComanda}
              onCloseComanda={handleCloseComanda}
            />
          )}

          {/* Tab 10: Treino (Fichas de Treino, Exercícios e Séries) */}
          {(currentTab === 'treino' || (currentTab as string) === 'treinos') && (
            <TreinosTab
              workouts={workouts}
              students={students}
              loadLogs={exerciseLoadLogs}
              onRecordLoadLogs={(newLogs) => {
                const valid = newLogs
                  .filter(l => l && l.id && l.studentId && l.exerciseName && Number(l.weightKg) > 0)
                  .map(l => sanitizeForFirestore(l));
                if (valid.length === 0) return;

                setExerciseLoadLogs(prev => {
                  const map = new Map<string, ExerciseLoadLog>();
                  prev.forEach(item => {
                    if (item?.id) map.set(item.id, item);
                  });
                  valid.forEach(item => map.set(item.id, item));
                  return Array.from(map.values());
                });

                if (firebaseUser) {
                  syncCollectionToFirestore('exercise_load_history', valid).catch(err => {
                    console.error('[SaveExerciseLoadHistory]', err);
                  });
                }
              }}
              subTab={treinoSubTab}
              onSubTabChange={(sub) => setTreinoSubTab(sub)}
              currentUser={currentUser}
              assessments={physicalAssessments}
              onSaveAssessment={handleSavePhysicalAssessment}
              onDeleteAssessment={handleDeletePhysicalAssessment}
              onAddWorkout={(w) => {
                const matchedStudent = students.find(s => s.id === w.studentId);
                const resolvedCompanyId =
                  w.companyId ||
                  matchedStudent?.companyId ||
                  matchedStudent?.empresaId ||
                  activeCompanyForBrand?.id ||
                  currentUser?.companyId ||
                  currentUser?.empresaId;
                const enrichedWorkout: WorkoutPlan = sanitizeForFirestore({
                  ...w,
                  companyId: resolvedCompanyId,
                  empresaId: w.empresaId || matchedStudent?.empresaId || resolvedCompanyId,
                  studentUserId: w.studentUserId || matchedStudent?.registeredUserId,
                  studentEmail: w.studentEmail || matchedStudent?.email
                });
                setWorkouts(prev => [enrichedWorkout, ...prev.filter(item => item.id !== enrichedWorkout.id)]);
                if (firebaseUser) {
                  saveDocToFirestore('workouts', enrichedWorkout).catch(err => {
                    console.error('[SaveWorkout]', err);
                  });
                }
                showToast('Ficha de treino prescrita com sucesso!');
              }}
            />
          )}

          {/* Tab: Avaliações Físicas (Anamnese, Protocolos Pollock 7/3, Guedes, Bioimpedância e Evolução) */}
          {currentTab === 'avaliacoes' && (
            <AvaliacoesFisicasTab
              students={students}
              subTab={avaliacoesSubTab}
              onSubTabChange={(sub) => setAvaliacoesSubTab(sub)}
              currentUser={currentUser}
              assessments={physicalAssessments}
              onSaveAssessment={handleSavePhysicalAssessment}
              onDeleteAssessment={handleDeletePhysicalAssessment}
            />
          )}

          {/* Tab: Nutrição (Planos Alimentares, Anamnese, Composição, Suplementação, Metas e TACO) */}
          {currentTab === 'nutricao' && (
            <NutricaoTab
              students={students}
              activeSubTab={nutricaoSubTab}
              onSubTabChange={(sub) => setNutricaoSubTab(sub)}
              currentUser={currentUser}
            />
          )}

          {/* Tab: Questionário de Bem-Estar (Monitoramento Diário: Sono, PSE, EVA, Estresse, Prontidão e Mapa de Dor) */}
          {currentTab === 'bem_estar' && (
            <BemEstarTab
              students={students}
              checkins={wellnessCheckins}
              onSaveCheckin={handleSaveWellnessCheckin}
              onDeleteCheckin={handleDeleteWellnessCheckin}
              activeSubTab={bemEstarSubTab}
              onSubTabChange={(sub) => setBemEstarSubTab(sub)}
              isStudentMode={isStudentRole(currentUser?.role)}
              currentUser={currentUser}
            />
          )}

          {/* Tab 11: Relatórios (DRE, Inadimplência, Evasão e Vendas) */}
          {currentTab === 'relatorios' && (
            <RelatoriosTab
              students={students}
              transactions={transactions}
              plans={plans}
              products={products}
              classes={classes}
              leads={leads}
            />
          )}


          {/* Tab: Empresas Clientes (B2B SaaS) */}
          {currentTab === 'empresas_clientes' && isMasterAdminUser(currentUser) && (
            <EmpresasClientesTab
              subTab={empresasClientesSubTab}
              onSubTabChange={setEmpresasClientesSubTab}
              empresas={empresasClientes}
              onAddEmpresa={handleAddEmpresa}
              onUpdateEmpresa={handleUpdateEmpresa}
              onDeleteEmpresa={handleDeleteEmpresa}
              onResendWelcomeEmail={handleResendCompanyWelcomeEmail}
              onSetEmpresaPassword={handleSetEmpresaPassword}
              activeCompanyId={activeCompanyForBrand?.id}
              students={students}
              plans={plans}
              currentUser={currentUser}
              onOpenCadastroPreview={handleOpenCadastroPreview}
            />
          )}

          {/* Tab 13: Configurações do Sistema */}
          {currentTab === 'configuracoes' && (
            <ConfiguracoesTab
              settings={settings}
              plans={plans}
              students={students}
              transactions={transactions}
              workouts={workouts}
              classes={classes}
              products={products}
              comandas={comandas}
              recurringCharges={recurringCharges}
              paymentLinks={paymentLinks}
              onSaveSettings={(newSettings) => {
                setSettings(newSettings);
                showToast('Configurações salvas com sucesso!');
              }}
              onResetToDemo={handleResetToDemo}
              currentUser={currentUser}
              onUpdateCurrentUser={(updated) => setCurrentUser(updated)}
              initialSubTab={configuracoesSubTab}
              empresasClientes={empresasClientes}
              onOpenAccountModal={() => setIsAccountModalOpen(true)}
              onSaveEmpresaProfile={handleSaveEmpresaProfileSettings}
              contractTemplates={contractTemplates}
              studentContracts={studentContracts}
              locations={companyLocations}
              goals={companyGoals}
              paymentMethods={companyPaymentMethods}
              modalities={companyModalities}
              companyServices={companyServices}
              teachers={getFolhaTeachers(activeCompanyForBrand?.id)}
              onSavePlan={handleSaveCadastrosPlan}
              onSaveContractTemplate={handleSaveContractTemplate}
              onSaveStudentContract={handleSaveStudentContract}
              onSaveLocation={handleSaveLocation}
              onSaveGoal={handleSaveGoal}
              onSavePaymentMethod={handleSavePaymentMethod}
              onSaveModality={handleSaveModality}
              onSaveCompanyService={handleSaveCompanyService}
              onImportStudents={(imported) => {
                const stampedImported = imported.map(item => sanitizeForFirestore(stampTenant(item)));
                setStudents(prev => {
                  const updated = [...prev];
                  stampedImported.forEach(item => {
                    const cleanCpf = (item.cpf || '').replace(/\D/g, '');
                    const cleanEmail = (item.email || '').toLowerCase().trim();
                    const cleanName = item.name.toLowerCase().trim();
                    
                    const existingIdx = updated.findIndex(s => 
                      (cleanCpf && cleanCpf.length >= 7 && s.cpf.replace(/\D/g, '') === cleanCpf) ||
                      (cleanEmail && cleanEmail.includes('@') && s.email.toLowerCase().trim() === cleanEmail) ||
                      (s.name.toLowerCase().trim() === cleanName)
                    );

                    if (existingIdx >= 0) {
                      updated[existingIdx] = {
                        ...updated[existingIdx],
                        ...item,
                        id: updated[existingIdx].id,
                        code: updated[existingIdx].code
                      };
                    } else {
                      updated.unshift(item);
                    }
                  });
                  return updated;
                });
                if (isAuthenticated && firebaseUser && stampedImported.length > 0) {
                  syncCollectionToFirestore('students', stampedImported).catch(() => {});
                }
                showToast(`${stampedImported.length} cliente(s) importado(s)/sincronizado(s) com sucesso!`);
                dispatchPushNotification({
                  title: 'Migração de Clientes Concluída',
                  message: `${stampedImported.length} cadastro(s) de alunos foram importados com sucesso no sistema.`,
                  type: 'success',
                  module: 'alunos',
                  eventType: 'novo_aluno',
                  linkTab: 'clientes',
                  actionLabel: 'Ver Alunos'
                });
              }}
              onImportTransactions={(imported) => {
                const stampedImported = imported.map(item => sanitizeForFirestore(stampTenant(item)));
                setTransactions(prev => [...stampedImported, ...prev]);
                if (isAuthenticated && firebaseUser && stampedImported.length > 0) {
                  syncCollectionToFirestore('financial_transactions', stampedImported).catch(() => {});
                }
                showToast(`${stampedImported.length} lançamento(s) financeiro(s) importado(s)!`);
                dispatchPushNotification({
                  title: 'Migração Financeira Concluída',
                  message: `${stampedImported.length} transação(ões) financeira(s) foram migradas com sucesso.`,
                  type: 'success',
                  module: 'financeiro',
                  eventType: 'pagamento_recebido',
                  linkTab: 'financeiro',
                  actionLabel: 'Ver Financeiro'
                });
              }}
              onImportWorkouts={(imported) => {
                const stampedImported = imported.map(item => sanitizeForFirestore(stampTenant(item)));
                setWorkouts(prev => [...stampedImported, ...prev]);
                if (isAuthenticated && firebaseUser && stampedImported.length > 0) {
                  syncCollectionToFirestore('workouts', stampedImported).catch(() => {});
                }
                showToast(`${stampedImported.length} ficha(s) de treino importada(s)!`);
                dispatchPushNotification({
                  title: 'Fichas de Treino Migradas',
                  message: `${stampedImported.length} treino(s) foram estruturados e vinculados aos alunos.`,
                  type: 'success',
                  module: 'treino',
                  linkTab: 'treino',
                  actionLabel: 'Ver Treinos'
                });
              }}
            />
          )}

          {/* Fallback Vendas */}
          {currentTab === 'vendas' && (
            <VendasTab
              plans={plans}
              products={products}
              students={students}
              paymentMethods={companyPaymentMethods}
              companyServices={companyServices}
              onCompleteSale={handleCompleteSale}
            />
          )}
              </Suspense>
              </TabErrorBoundary>
            </div>
          )}
        </main>

        {/* System Version & Status Footer */}
        <Footer />
        </div>
      </div>

      {/* Modals */}
      <NovoAlunoModal
        isOpen={isNewStudentModalOpen}
        onClose={() => setIsNewStudentModalOpen(false)}
        plans={plans}
        paymentMethods={companyPaymentMethods}
        onAddStudent={handleAddStudent}
      />


      {/* Modal de Configurações Rápidas da Aba / Sub-Aba Ativa */}
      <TabConfigModal
        isOpen={isTabConfigModalOpen}
        onClose={() => setIsTabConfigModalOpen(false)}
        currentTab={currentTab}
        currentSubTab={currentSubTabInfo.subTabKey}
        onNavigateToGeneralSettings={() => {
          setIsTabConfigModalOpen(false);
          const mappedSub: ConfigSubTab = 
            currentTab === 'inicio' ? 'geral' :
            currentTab === 'clientes' ? 'clientes' :
            (currentTab as ConfigSubTab);
          setConfiguracoesSubTab(mappedSub || 'geral');
          handleNavigateTab('configuracoes');
        }}
        onToast={showToast}
      />

      <MinhaContaModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        currentUser={currentUser}
        onEmailUpdated={() => {
          showToast('Link de confirmação enviado para o novo e-mail.');
        }}
      />
    </div>
  );
}
