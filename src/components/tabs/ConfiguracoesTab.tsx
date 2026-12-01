import React, { useState, useEffect, useMemo } from 'react';
import { 
  Settings, 
  Building2, 
  ShieldCheck, 
  Users, 
  CreditCard, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  UserPlus, 
  Search, 
  Trash2, 
  Check, 
  Power, 
  Phone, 
  SlidersHorizontal,
  TrendingUp,
  UserCheck,
  GraduationCap,
  Share2,
  Calendar,
  MessageCircle,
  CircleDollarSign,
  Receipt,
  Dumbbell,
  Salad,
  HeartPulse,
  Package,
  FileText,
  Sparkles,
  Info,
  Clock,
  Layers,
  ArrowRight,
  Bell,
  ClipboardCheck,
  HardDrive,
  Download,
  FileJson,
  Database,
  ThumbsUp,
  ThumbsDown,
  ArrowLeft,
  LayoutGrid,
  ChevronRight,
  X,
  Upload,
  Mail,
  KeyRound,
  MapPin,
  Target
} from 'lucide-react';
import { 
  GymSettings, 
  Plan, 
  SystemUser, 
  SystemUserRole,
  Student,
  FinancialTransaction,
  WorkoutPlan,
  ClassSession,
  Product,
  Comanda,
  PayRecurringCharge,
  PaymentLink,
  TabType,
  EmpresaCliente,
  ContractTemplate,
  StudentContract,
  CompanyLocation,
  CompanyGoal,
  CompanyPaymentMethod,
  CompanyModality,
  CompanyService
} from '../../types';
import { TeacherProfile } from '../../services/folhaPontoService';
import { NovoUsuarioModal, CargoPresetKey, CreateUserSubmitOptions, CreateUserResult } from '../modals/NovoUsuarioModal';
import { EditarUsuarioModal } from '../modals/EditarUsuarioModal';
import {
  getSystemUsers,
  saveSystemUsers,
  updateSystemUser,
  deleteSystemUser,
  getCompanyStaffUsers,
  hasTabPermission,
  isMasterAdminUser,
  isEmpresaRole,
  isStudentRole,
  MASTER_ADMIN_EMAIL,
  MATRIX_COMPANY_ID
} from '../../services/userService';
import {
  getFolhaTeachers,
  saveFolhaTeachers,
  deleteFolhaTeacher,
  getFolhaTurmas,
  saveFolhaTurmas,
  getFolhaEventos,
  saveFolhaEventos
} from '../../services/folhaPontoService';
import { syncTaskAssigneeName } from '../../services/tasksService';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { registerFirebaseAuthAccount, mapFirebaseAuthError } from '../../lib/firebase';
import { auth, db, saveDocToFirestore } from '../../services/firebaseDbService';
import { isCompanyScopedUser, resolveActiveEmpresaForUser } from '../../services/studentInviteService';
import { formatCnpj, formatPhone } from '../../utils';
import { processCompanyLogoFile } from '../../lib/imageUpload';
import { NotificacoesConfigView } from './configuracoes/NotificacoesConfigView';
import { BackupManualConfigView } from './configuracoes/BackupManualConfigView';
import { MigracoesConfigView } from './configuracoes/MigracoesConfigView';
import { CadastroPlanosView } from './configuracoes/cadastros/CadastroPlanosView';
import { CadastroContratosView } from './configuracoes/cadastros/CadastroContratosView';
import { CadastroLocaisView } from './configuracoes/cadastros/CadastroLocaisView';
import { CadastroMetasView } from './configuracoes/cadastros/CadastroMetasView';
import { CadastroMetodosPagamentoView } from './configuracoes/cadastros/CadastroMetodosPagamentoView';
import { CadastroModalidadesView } from './configuracoes/cadastros/CadastroModalidadesView';
import { CadastroServicosView } from './configuracoes/cadastros/CadastroServicosView';
import { 
  getTabConfiguration, 
  saveTabConfiguration, 
  resetTabConfiguration, 
  TabConfiguration, 
  TabConfigGroup, 
  TabConfigField,
  DEFAULT_TAB_CONFIGURATIONS
} from '../../services/tabSettingsService';

export type ConfigSubTab = 
  | 'geral'
  | 'notificacoes'
  | 'usuarios'
  | 'migracoes'
  | 'backup'
  | 'cadastro_planos'
  | 'cadastro_contratos'
  | 'cadastro_locais'
  | 'cadastro_metas'
  | 'cadastro_metodos_pagamento'
  | 'cadastro_modalidades'
  | 'cadastro_servicos'
  | 'cadastro_usuarios'
  | 'dashboards'
  | 'clientes'
  | 'professores'
  | 'crm'
  | 'agenda'
  | 'whatsapp'
  | 'financeiro'
  | 'treino'
  | 'bem_estar'
  | 'avaliacoes'
  | 'pay'
  | 'vendas'
  | 'nutricao'
  | 'estoque'
  | 'relatorios';

export const CADASTROS_EMPRESA_IDS: ConfigSubTab[] = [
  'cadastro_planos',
  'cadastro_contratos',
  'cadastro_locais',
  'cadastro_metas',
  'cadastro_metodos_pagamento',
  'cadastro_modalidades',
  'cadastro_servicos',
  'cadastro_usuarios',
];

interface SubTabItem {
  id: ConfigSubTab;
  label: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  targetTab: TabType;
  subSections?: { id: string; label: string }[];
}

const CONFIG_SUBTABS: SubTabItem[] = [
  {
    id: 'cadastro_planos',
    label: 'Planos',
    category: 'Cadastros da Empresa',
    icon: Layers,
    description: 'Cadastro de planos de matrícula, periodicidade, valores promocionais e modalidades incluídas',
    targetTab: 'configuracoes'
  },
  {
    id: 'cadastro_contratos',
    label: 'Contratos',
    category: 'Cadastros da Empresa',
    icon: FileText,
    description: 'Modelos com variáveis dinâmicas, prévia lado a lado e geração/impressão de contratos de alunos',
    targetTab: 'configuracoes'
  },
  {
    id: 'cadastro_locais',
    label: 'Local',
    category: 'Cadastros da Empresa',
    icon: MapPin,
    description: 'Cadastro de unidades, salas, endereços, horários, capacidade e fotos',
    targetTab: 'configuracoes'
  },
  {
    id: 'cadastro_metas',
    label: 'Metas',
    category: 'Cadastros da Empresa',
    icon: Target,
    description: 'Metas financeiras e operacionais calculadas em tempo real sobre os dados reais da empresa',
    targetTab: 'configuracoes'
  },
  {
    id: 'cadastro_metodos_pagamento',
    label: 'Métodos de pagamento',
    category: 'Cadastros da Empresa',
    icon: CreditCard,
    description: 'Formas de pagamento ativas no PDV e Lanchonete, taxas, prazos e chave Pix protegida',
    targetTab: 'configuracoes'
  },
  {
    id: 'cadastro_modalidades',
    label: 'Modalidades',
    category: 'Cadastros da Empresa',
    icon: Dumbbell,
    description: 'Modalidades esportivas, duração, capacidade padrão e vínculo com professores e agenda',
    targetTab: 'configuracoes'
  },
  {
    id: 'cadastro_servicos',
    label: 'Serviços',
    category: 'Cadastros da Empresa',
    icon: Sparkles,
    description: 'Serviços avulsos e pacotes (personal, avaliações, day use) disponíveis na Venda Rápida',
    targetTab: 'configuracoes'
  },
  {
    id: 'cadastro_usuarios',
    label: 'Usuários & Equipe',
    category: 'Cadastros da Empresa',
    icon: Users,
    description: 'Cadastro de professores, auxiliares, secretários, demais usuários e permissões de acesso',
    targetTab: 'configuracoes'
  },
  {
    id: 'geral',
    label: 'Geral & Academia',
    category: 'Institucional',
    icon: Building2,
    description: 'Dados cadastrais da academia, CNPJ, Chave Pix, contatos e endereço',
    targetTab: 'inicio'
  },
  {
    id: 'notificacoes',
    label: 'Notificações',
    category: 'Alertas & Push',
    icon: Bell,
    description: 'Ativação e desativação de alertas push visuais para eventos do sistema',
    targetTab: 'configuracoes'
  },
  {
    id: 'usuarios',
    label: 'Usuários & Permissões',
    category: 'Acessos',
    icon: Users,
    description: 'Gestão de operadores, instrutores, recepcionistas e controle RBAC',
    targetTab: 'configuracoes'
  },
  {
    id: 'migracoes',
    label: 'Migrações',
    category: 'Inteligência & IA',
    icon: Sparkles,
    description: 'Upload de arquivos (planilhas, PDFs, fotos) com IA Gemini 3.5 Flash e vínculo automático com alunos',
    targetTab: 'configuracoes'
  },
  {
    id: 'backup',
    label: 'Backup & Dados',
    category: 'Segurança',
    icon: HardDrive,
    description: 'Exportação manual de todos os dados do aplicativo (alunos, transações, treinos) em arquivo JSON',
    targetTab: 'configuracoes'
  },
  {
    id: 'dashboards',
    label: 'Dashboards',
    category: 'Gestão',
    icon: TrendingUp,
    description: 'Metas mensais de faturamento, retenção, risco de churn e relatórios executivos',
    targetTab: 'dashboards',
    subSections: [
      { id: 'gerencial', label: 'Visão Gerencial' },
      { id: 'retencao', label: 'Retenção & Churn' }
    ]
  },
  {
    id: 'clientes',
    label: 'Clientes',
    category: 'Operacional',
    icon: UserCheck,
    description: 'Políticas de matrícula, validação de CPF, PAR-Q e carência de atraso',
    targetTab: 'clientes'
  },
  {
    id: 'professores',
    label: 'Professores',
    category: 'Equipe',
    icon: GraduationCap,
    description: 'Folha de ponto, tolerância CLT, banco de horas e escalas de turmas',
    targetTab: 'professores',
    subSections: [
      { id: 'folha_ponto', label: 'Folha de Ponto' },
      { id: 'tarefas', label: 'Tarefas & Checklists' },
      { id: 'agenda', label: 'Agenda & Escalas' }
    ]
  },
  {
    id: 'crm',
    label: 'CRM',
    category: 'Comercial',
    icon: Share2,
    description: 'Gestão de leads, SLA de primeiro contato, rodízio e automações',
    targetTab: 'crm',
    subSections: [
      { id: 'leads', label: 'Funil de Leads' }
    ]
  },
  {
    id: 'agenda',
    label: 'Agenda',
    category: 'Aulas & Eventos',
    icon: Calendar,
    description: 'Duração padrão das aulas, prazos de cancelamento e limites de turmas',
    targetTab: 'agenda',
    subSections: [
      { id: 'calendario', label: 'Grade & Calendário' }
    ]
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    category: 'Comunicação',
    icon: MessageCircle,
    description: 'Robô de atendimento, delay anti-spam e mensagens automáticas (Em breve • Fase 2)',
    targetTab: 'whatsapp'
  },
  {
    id: 'financeiro',
    label: 'Financeiro',
    category: 'Controladoria',
    icon: CircleDollarSign,
    description: 'Multas por atraso, juros diários de mora, régua de cobrança e GL Profit Pay',
    targetTab: 'financeiro',
    subSections: [
      { id: 'receber', label: 'Contas a Receber' },
      { id: 'gl_profit_pay', label: 'GL Profit Pay (Recorrência)' }
    ]
  },
  {
    id: 'treino',
    label: 'Treinos',
    category: 'Prescrição',
    icon: Dumbbell,
    description: 'Validade de fichas de treino, cálculo de 1RM e periodização esportiva',
    targetTab: 'treino',
    subSections: [
      { id: 'plano_treino', label: 'Plano de Treino' },
      { id: 'prescricao', label: 'Prescrição & Fichas' }
    ]
  },
  {
    id: 'bem_estar',
    label: 'Bem-Estar',
    category: 'Saúde & Prontidão',
    icon: HeartPulse,
    description: 'Limiares de dor na Escala EVA, pontuação do Índice Hooper e matriz do elenco',
    targetTab: 'bem_estar',
    subSections: [
      { id: 'checkin', label: 'Check-in & Prontidão' },
      { id: 'elenco_hooper', label: 'Matriz do Elenco' }
    ]
  },
  {
    id: 'avaliacoes',
    label: 'Avaliações Físicas',
    category: 'Saúde & Avaliação',
    icon: ClipboardCheck,
    description: 'Protocolos de dobras (Pollock), perimetria, bioimpedância, testes e biometria inicial',
    targetTab: 'avaliacoes',
    subSections: [
      { id: 'avaliacoes', label: 'Protocolos de Avaliação' }
    ]
  },
  {
    id: 'vendas',
    label: 'Vendas & PDV',
    category: 'Comercial',
    icon: Receipt,
    description: 'Políticas de desconto no caixa, comandas e limites de débito por aluno',
    targetTab: 'vendas',
    subSections: [
      { id: 'vendas', label: 'PDV & Balcão' },
      { id: 'comandas', label: 'Comandas & Lanchonete' }
    ]
  },
  {
    id: 'nutricao',
    label: 'Nutrição',
    category: 'Saúde',
    icon: Salad,
    description: 'Fórmulas de Taxa Metabólica Basal (TMB) e metas hídricas diárias',
    targetTab: 'nutricao'
  },
  {
    id: 'estoque',
    label: 'Estoque',
    category: 'Materiais',
    icon: Package,
    description: 'Estoque mínimo de alerta para reposição urgente e margens sobre custo',
    targetTab: 'estoque'
  },
  {
    id: 'relatorios',
    label: 'Relatórios',
    category: 'Auditoria',
    icon: FileText,
    description: 'Logotipos nos documentos PDF timbrados e dados fiscais no rodapé',
    targetTab: 'relatorios'
  }
];

export const getSubTabColors = (id: ConfigSubTab) => {
  switch (id) {
    case 'notificacoes':
      return {
        iconBg: 'bg-purple-100 text-purple-700 group-hover:bg-purple-600 group-hover:text-white',
        border: 'border-purple-200/90 hover:border-purple-500 hover:ring-2 hover:ring-purple-500/20',
        badgeBg: 'bg-purple-100 text-purple-800',
        badge: 'PUSH'
      };
    case 'migracoes':
      return {
        iconBg: 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
        border: 'border-emerald-300 hover:border-emerald-500 ring-1 ring-emerald-500/30 hover:ring-2 hover:ring-emerald-500/30',
        badgeBg: 'bg-emerald-600 text-white',
        badge: 'IA GEMINI 3.5'
      };
    case 'usuarios':
      return {
        iconBg: 'bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
        border: 'border-indigo-200/90 hover:border-indigo-500 hover:ring-2 hover:ring-indigo-500/20',
        badgeBg: 'bg-indigo-100 text-indigo-800',
        badge: 'EQUIPE'
      };
    case 'geral':
      return {
        iconBg: 'bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
        border: 'border-blue-200/90 hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20',
        badgeBg: 'bg-blue-100 text-blue-800',
        badge: 'ACADEMIA'
      };
    case 'backup':
      return {
        iconBg: 'bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white',
        border: 'border-slate-200/90 hover:border-slate-500 hover:ring-2 hover:ring-slate-500/20',
        badgeBg: 'bg-slate-100 text-slate-700',
        badge: 'JSON'
      };

    case 'financeiro':
      return {
        iconBg: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
        border: 'border-amber-200/90 hover:border-amber-500 hover:ring-2 hover:ring-amber-500/20',
        badgeBg: 'bg-amber-100 text-amber-800',
        badge: 'FINANÇAS'
      };
    case 'agenda':
      return {
        iconBg: 'bg-teal-100 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
        border: 'border-teal-200/90 hover:border-teal-500 hover:ring-2 hover:ring-teal-500/20',
        badgeBg: 'bg-teal-100 text-teal-800',
        badge: 'GRADE'
      };
    case 'treino':
      return {
        iconBg: 'bg-orange-100 text-orange-700 group-hover:bg-orange-600 group-hover:text-white',
        border: 'border-orange-200/90 hover:border-orange-500 hover:ring-2 hover:ring-orange-500/20',
        badgeBg: 'bg-orange-100 text-orange-800',
        badge: 'FICHAS'
      };
    case 'avaliacoes':
      return {
        iconBg: 'bg-lime-100 text-lime-700 group-hover:bg-lime-600 group-hover:text-white',
        border: 'border-lime-200/90 hover:border-lime-500 hover:ring-2 hover:ring-lime-500/20',
        badgeBg: 'bg-lime-100 text-lime-800',
        badge: 'LAUDOS'
      };
    case 'nutricao':
      return {
        iconBg: 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
        border: 'border-emerald-200/90 hover:border-emerald-500 hover:ring-2 hover:ring-emerald-500/20',
        badgeBg: 'bg-emerald-100 text-emerald-800',
        badge: 'DIETAS'
      };
    case 'dashboards':
      return {
        iconBg: 'bg-sky-100 text-sky-700 group-hover:bg-sky-600 group-hover:text-white',
        border: 'border-sky-200/90 hover:border-sky-500 hover:ring-2 hover:ring-sky-500/20',
        badgeBg: 'bg-sky-100 text-sky-800',
        badge: 'BI'
      };
    case 'clientes':
      return {
        iconBg: 'bg-teal-100 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
        border: 'border-teal-200/90 hover:border-teal-500 hover:ring-2 hover:ring-teal-500/20',
        badgeBg: 'bg-teal-100 text-teal-800',
        badge: 'ALUNOS'
      };
    case 'professores':
      return {
        iconBg: 'bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
        border: 'border-blue-200/90 hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20',
        badgeBg: 'bg-blue-100 text-blue-800',
        badge: 'EQUIPE'
      };
    case 'crm':
      return {
        iconBg: 'bg-violet-100 text-violet-700 group-hover:bg-violet-600 group-hover:text-white',
        border: 'border-violet-200/90 hover:border-violet-500 hover:ring-2 hover:ring-violet-500/20',
        badgeBg: 'bg-violet-100 text-violet-800',
        badge: 'LEADS'
      };
    case 'whatsapp':
      return {
        iconBg: 'bg-green-100 text-green-700 group-hover:bg-green-600 group-hover:text-white',
        border: 'border-green-200/90 hover:border-green-500 hover:ring-2 hover:ring-green-500/20',
        badgeBg: 'bg-green-100 text-green-800',
        badge: 'ROBÔ'
      };
    case 'bem_estar':
      return {
        iconBg: 'bg-rose-100 text-rose-700 group-hover:bg-rose-600 group-hover:text-white',
        border: 'border-rose-200/90 hover:border-rose-500 hover:ring-2 hover:ring-rose-500/20',
        badgeBg: 'bg-rose-100 text-rose-800',
        badge: 'HOOPER'
      };
    case 'vendas':
      return {
        iconBg: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
        border: 'border-amber-200/90 hover:border-amber-500 hover:ring-2 hover:ring-amber-500/20',
        badgeBg: 'bg-amber-100 text-amber-800',
        badge: 'PDV'
      };
    case 'estoque':
      return {
        iconBg: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
        border: 'border-amber-200/90 hover:border-amber-500 hover:ring-2 hover:ring-amber-500/20',
        badgeBg: 'bg-amber-100 text-amber-800',
        badge: 'ESTOQUE'
      };
    case 'relatorios':
      return {
        iconBg: 'bg-slate-100 text-slate-700 group-hover:bg-blue-600 group-hover:text-white',
        border: 'border-slate-200/90 hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20',
        badgeBg: 'bg-slate-100 text-slate-700',
        badge: 'RELATÓRIOS'
      };
    case 'cadastro_planos':
      return {
        iconBg: 'bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
        border: 'border-blue-200/90 hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20',
        badgeBg: 'bg-blue-100 text-blue-800',
        badge: 'PLANOS'
      };
    case 'cadastro_contratos':
      return {
        iconBg: 'bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
        border: 'border-indigo-200/90 hover:border-indigo-500 hover:ring-2 hover:ring-indigo-500/20',
        badgeBg: 'bg-indigo-100 text-indigo-800',
        badge: 'CONTRATOS'
      };
    case 'cadastro_locais':
      return {
        iconBg: 'bg-teal-100 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
        border: 'border-teal-200/90 hover:border-teal-500 hover:ring-2 hover:ring-teal-500/20',
        badgeBg: 'bg-teal-100 text-teal-800',
        badge: 'LOCAIS'
      };
    case 'cadastro_metas':
      return {
        iconBg: 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
        border: 'border-emerald-200/90 hover:border-emerald-500 hover:ring-2 hover:ring-emerald-500/20',
        badgeBg: 'bg-emerald-100 text-emerald-800',
        badge: 'METAS'
      };
    case 'cadastro_metodos_pagamento':
      return {
        iconBg: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
        border: 'border-amber-200/90 hover:border-amber-500 hover:ring-2 hover:ring-amber-500/20',
        badgeBg: 'bg-amber-100 text-amber-800',
        badge: 'PAGAMENTOS'
      };
    case 'cadastro_modalidades':
      return {
        iconBg: 'bg-orange-100 text-orange-700 group-hover:bg-orange-600 group-hover:text-white',
        border: 'border-orange-200/90 hover:border-orange-500 hover:ring-2 hover:ring-orange-500/20',
        badgeBg: 'bg-orange-100 text-orange-800',
        badge: 'AULAS'
      };
    case 'cadastro_servicos':
      return {
        iconBg: 'bg-purple-100 text-purple-700 group-hover:bg-purple-600 group-hover:text-white',
        border: 'border-purple-200/90 hover:border-purple-500 hover:ring-2 hover:ring-purple-500/20',
        badgeBg: 'bg-purple-100 text-purple-800',
        badge: 'SERVIÇOS'
      };
    case 'cadastro_usuarios':
      return {
        iconBg: 'bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
        border: 'border-indigo-200/90 hover:border-indigo-500 hover:ring-2 hover:ring-indigo-500/20',
        badgeBg: 'bg-indigo-100 text-indigo-800',
        badge: 'EQUIPE'
      };
    default:
      return {
        iconBg: 'bg-slate-100 text-slate-700 group-hover:bg-blue-600 group-hover:text-white',
        border: 'border-slate-200/90 hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20',
        badgeBg: 'bg-slate-100 text-slate-700',
        badge: undefined
      };
  }
};

interface ConfiguracoesTabProps {
  settings: GymSettings;
  plans: Plan[];
  onSaveSettings: (newSettings: GymSettings) => void;
  onResetToDemo: () => void;
  currentUser?: SystemUser | null;
  onUpdateCurrentUser?: (user: SystemUser) => void;
  initialSubTab?: ConfigSubTab;
  students?: Student[];
  transactions?: FinancialTransaction[];
  workouts?: WorkoutPlan[];
  classes?: ClassSession[];
  products?: Product[];
  comandas?: Comanda[];
  recurringCharges?: PayRecurringCharge[];
  paymentLinks?: PaymentLink[];
  onImportStudents?: (imported: Student[]) => void;
  onImportTransactions?: (imported: FinancialTransaction[]) => void;
  onImportWorkouts?: (imported: WorkoutPlan[]) => void;
  empresasClientes?: EmpresaCliente[];
  onOpenAccountModal?: () => void;
  onSaveEmpresaProfile?: (updatedEmpresa: EmpresaCliente) => Promise<void> | void;
  contractTemplates?: ContractTemplate[];
  studentContracts?: StudentContract[];
  locations?: CompanyLocation[];
  goals?: CompanyGoal[];
  paymentMethods?: CompanyPaymentMethod[];
  modalities?: CompanyModality[];
  companyServices?: CompanyService[];
  teachers?: TeacherProfile[];
  onSavePlan?: (plan: Plan) => Promise<void> | void;
  onSaveContractTemplate?: (template: ContractTemplate) => Promise<void> | void;
  onSaveStudentContract?: (contract: StudentContract) => Promise<void> | void;
  onSaveLocation?: (location: CompanyLocation, allCompanyLocations: CompanyLocation[]) => Promise<void> | void;
  onSaveGoal?: (goal: CompanyGoal) => Promise<void> | void;
  onSavePaymentMethod?: (method: CompanyPaymentMethod) => Promise<void> | void;
  onSaveModality?: (modality: CompanyModality) => Promise<void> | void;
  onSaveCompanyService?: (service: CompanyService) => Promise<void> | void;
}

export const ConfiguracoesTab: React.FC<ConfiguracoesTabProps> = ({
  settings,
  plans,
  onSaveSettings,
  onResetToDemo,
  currentUser,
  onUpdateCurrentUser,
  initialSubTab = 'geral',
  students,
  transactions,
  workouts,
  classes,
  products,
  comandas,
  recurringCharges,
  paymentLinks,
  onImportStudents,
  onImportTransactions,
  onImportWorkouts,
  empresasClientes = [],
  onOpenAccountModal,
  onSaveEmpresaProfile,
  contractTemplates = [],
  studentContracts = [],
  locations = [],
  goals = [],
  paymentMethods = [],
  modalities = [],
  companyServices = [],
  teachers = [],
  onSavePlan,
  onSaveContractTemplate,
  onSaveStudentContract,
  onSaveLocation,
  onSaveGoal,
  onSavePaymentMethod,
  onSaveModality,
  onSaveCompanyService,
}) => {
  const isMaster = isMasterAdminUser(currentUser);
  const isEmpresaClientScoped =
    !isMaster &&
    (isEmpresaRole(currentUser?.role) || isCompanyScopedUser(currentUser, empresasClientes));
  const [empresaSection, setEmpresaSection] = useState<'perfil' | 'cadastros'>(() =>
    initialSubTab && initialSubTab.startsWith('cadastro_') ? 'cadastros' : 'perfil'
  );

  const activeEmpresaRecord = useMemo<EmpresaCliente | undefined>(() => {
    if (!isEmpresaClientScoped) return undefined;
    const cid = currentUser?.companyId || currentUser?.empresaId;
    if (cid) {
      const direct = empresasClientes.find(e => e.id === cid);
      if (direct) return direct;
    }
    const cleanEmail = (currentUser?.email || '').trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = empresasClientes.find(e => e.email?.trim().toLowerCase() === cleanEmail);
      if (byEmail) return byEmail;
    }
    const resolved = resolveActiveEmpresaForUser(
      currentUser,
      empresasClientes,
      settings.tradeName || settings.gymName
    );
    return empresasClientes.find(e => e.id === resolved.id);
  }, [isEmpresaClientScoped, currentUser, empresasClientes, settings.tradeName, settings.gymName]);

  const [empresaProfileForm, setEmpresaProfileForm] = useState({
    name: '',
    ownerName: '',
    cnpj: '',
    phone: '',
    pixKey: '',
    address: '',
    city: '',
    state: '',
    welcomeMessage: '',
    notes: '',
    logoUrl: ''
  });
  const [isSavingEmpresaProfile, setIsSavingEmpresaProfile] = useState(false);
  const [empresaLogoError, setEmpresaLogoError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEmpresaClientScoped) return;
    setEmpresaProfileForm({
      name: activeEmpresaRecord?.name || currentUser?.empresaName || currentUser?.department || '',
      ownerName: activeEmpresaRecord?.ownerName || currentUser?.name || '',
      cnpj: activeEmpresaRecord?.cnpj || '',
      phone: activeEmpresaRecord?.phone || currentUser?.phone || '',
      pixKey: activeEmpresaRecord?.pixKey || '',
      address: activeEmpresaRecord?.address || '',
      city: activeEmpresaRecord?.city || '',
      state: activeEmpresaRecord?.state || '',
      welcomeMessage: activeEmpresaRecord?.welcomeMessage || '',
      notes: activeEmpresaRecord?.notes || '',
      logoUrl: activeEmpresaRecord?.logoUrl || currentUser?.avatar || ''
    });
  }, [isEmpresaClientScoped, activeEmpresaRecord, currentUser]);

  const [activeSubTab, setActiveSubTab] = useState<ConfigSubTab>(initialSubTab);
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState('');
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [isViewingModule, setIsViewingModule] = useState<boolean>(() => {
    return !!initialSubTab && initialSubTab !== 'geral';
  });
  
  // Gym Settings Form State
  const [formData, setFormData] = useState<GymSettings>({ ...settings });
  
  // Tab Configurations State (from tabSettingsService)
  const [currentConfig, setCurrentConfig] = useState<TabConfiguration | null>(null);
  
  // Feedback Messages
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' } | null>(null);
  
  // System Users State
  const [users, setUsers] = useState<SystemUser[]>(() => getSystemUsers());
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [userCargoFilter, setUserCargoFilter] = useState<
    'all' | 'professor' | 'auxiliar' | 'secretario' | 'recepcao' | 'financeiro' | 'gerente'
  >('all');
  const [novoUsuarioDefaultCargo, setNovoUsuarioDefaultCargo] = useState<CargoPresetKey>('professor');
  const [isNovoUsuarioModalOpen, setIsNovoUsuarioModalOpen] = useState(false);
  const [isEditarModalOpen, setIsEditarModalOpen] = useState(false);
  const [selectedUserToEdit, setSelectedUserToEdit] = useState<SystemUser | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  const openNovoUsuarioModal = (defaultCargo: CargoPresetKey = 'professor') => {
    setNovoUsuarioDefaultCargo(defaultCargo);
    setIsNovoUsuarioModalOpen(true);
  };

  useEffect(() => {
    saveSystemUsers(users);
  }, [users]);

  useEffect(() => {
    const handleUsersSync = (e: Event) => {
      const detail = (e as CustomEvent<SystemUser[]>).detail;
      const next = Array.isArray(detail) ? detail : getSystemUsers();
      setUsers(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    window.addEventListener('glprofit_system_users_updated', handleUsersSync);
    return () => window.removeEventListener('glprofit_system_users_updated', handleUsersSync);
  }, []);

  // Keep formData in sync if settings prop changes externally
  useEffect(() => {
    setFormData({ ...settings });
  }, [settings]);

  // Synchronize activeSubTab if initialSubTab prop changes
  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
      const subItem = CONFIG_SUBTABS.find(s => s.id === initialSubTab);
      setActiveSectionId(subItem?.subSections?.[0]?.id || '');
      if (initialSubTab !== 'geral') {
        setIsViewingModule(true);
      }
      if (initialSubTab.startsWith('cadastro_')) {
        setEmpresaSection('cadastros');
      }
    }
  }, [initialSubTab]);

  // Escape key returns to modules grid
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isViewingModule) {
        setIsViewingModule(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isViewingModule]);

  const handleSelectModule = (subId: ConfigSubTab) => {
    setActiveSubTab(subId);
    const subItem = CONFIG_SUBTABS.find(s => s.id === subId);
    setActiveSectionId(subItem?.subSections?.[0]?.id || '');
    setIsViewingModule(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToGrid = () => {
    setIsViewingModule(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibleSubTabs = useMemo(() => {
    if (isMaster) return CONFIG_SUBTABS;
    return CONFIG_SUBTABS.filter(sub => {
      if (sub.id === 'geral' || sub.targetTab === 'configuracoes') return true;
      return hasTabPermission(sub.targetTab, currentUser);
    });
  }, [isMaster, currentUser]);

  const filteredSubTabs = useMemo(() => {
    if (!searchFilter.trim()) return visibleSubTabs;
    const q = searchFilter.toLowerCase();
    return visibleSubTabs.filter(sub => {
      return (
        sub.label.toLowerCase().includes(q) ||
        sub.description.toLowerCase().includes(q) ||
        sub.category.toLowerCase().includes(q) ||
        (sub.subSections && sub.subSections.some(sec => sec.label.toLowerCase().includes(q)))
      );
    });
  }, [visibleSubTabs, searchFilter]);

  const activeSubTabItem = useMemo(() => {
    return visibleSubTabs.find(t => t.id === activeSubTab) || visibleSubTabs[0] || CONFIG_SUBTABS[0];
  }, [visibleSubTabs, activeSubTab]);

  // Load configuration for the selected sub-tab
  useEffect(() => {
    const subSection = activeSectionId || (activeSubTabItem.subSections?.[0]?.id);
    const targetTab = activeSubTabItem.targetTab;
    
    // For general/usuarios/backup/migracoes/notificacoes and Cadastros da Empresa, handled by dedicated forms
    if (
      activeSubTab === 'geral' ||
      activeSubTab === 'usuarios' ||
      activeSubTab === 'backup' ||
      activeSubTab === 'migracoes' ||
      activeSubTab === 'notificacoes' ||
      activeSubTab.startsWith('cadastro_')
    ) {
      setCurrentConfig(null);
      return;
    }

    if (activeSubTab === 'vendas' && subSection === 'comandas') {
      setCurrentConfig(getTabConfiguration('comandas'));
      return;
    }

    const cfg = getTabConfiguration(targetTab, subSection);
    setCurrentConfig(cfg);
  }, [activeSubTab, activeSectionId, activeSubTabItem]);

  const showNotification = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Handlers for Gym Identity Form
  const handleSaveGymSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    showNotification(`Dados da Academia (${formData.tradeName || formData.gymName || 'GL PRO FIT'}) salvos com sucesso!`);
  };

  const handleSettingsLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoUploadError(null);
    try {
      const optimized = await processCompanyLogoFile(file);
      setFormData(prev => ({ ...prev, logoUrl: optimized }));
    } catch (err: any) {
      setLogoUploadError(err?.message || 'Não foi possível carregar a imagem selecionada.');
    }
  };

  // Handlers for Tab Settings Config Fields
  const handleFieldChange = (groupId: string, fieldId: string, newValue: any) => {
    if (!currentConfig) return;
    
    const updatedGroups = currentConfig.groups.map(group => {
      if (group.id !== groupId) return group;
      return {
        ...group,
        fields: group.fields.map(field => {
          if (field.id !== fieldId) return field;
          return { ...field, value: newValue };
        })
      };
    });

    const updatedConfig = { ...currentConfig, groups: updatedGroups };
    setCurrentConfig(updatedConfig);


  };

  const handleSaveCurrentModuleConfig = () => {
    if (!currentConfig) return;
    saveTabConfiguration(currentConfig);



    showNotification(`Configurações de "${activeSubTabItem.label}" salvas com sucesso!`);
  };

  const handleResetCurrentModuleConfig = () => {
    const subSection = activeSectionId || (activeSubTabItem.subSections?.[0]?.id);
    const targetTab = activeSubTab === 'vendas' && subSection === 'comandas' ? 'comandas' : activeSubTabItem.targetTab;
    const restored = resetTabConfiguration(targetTab, subSection);
    setCurrentConfig(restored);
    showNotification(`Valores originais de "${activeSubTabItem.label}" restaurados.`, 'info');
  };

  const staffUsers = useMemo(
    () => getCompanyStaffUsers(currentUser, { includeInactive: true, allUsers: users }),
    [currentUser, users]
  );

  const activeStaffUsers = useMemo(
    () => staffUsers.filter(u => u.active !== false),
    [staffUsers]
  );

  const activeStaffCount = activeStaffUsers.length;

  const teamBreakdown = useMemo(() => {
    let professores = 0;
    let auxiliares = 0;
    let secretarios = 0;
    let outros = 0;
    staffUsers.forEach(u => {
      const cargo = (u.cargoLabel || '').toLowerCase();
      if (cargo.includes('auxiliar')) {
        auxiliares += 1;
      } else if (cargo.includes('secret')) {
        secretarios += 1;
      } else if (cargo.includes('professor') || u.role === 'treinador') {
        professores += 1;
      } else {
        outros += 1;
      }
    });
    return { professores, auxiliares, secretarios, outros };
  }, [staffUsers]);

  // User Management Handlers
  const handleAddUser = async (
    newUserData: Omit<SystemUser, 'id' | 'createdAt'>,
    options?: CreateUserSubmitOptions
  ): Promise<CreateUserResult> => {
    const cleanEmail = newUserData.email.trim().toLowerCase();
    const freshSystemUsers = getSystemUsers();
    if (
      users.some(u => u.email.trim().toLowerCase() === cleanEmail) ||
      freshSystemUsers.some(u => u.email.trim().toLowerCase() === cleanEmail)
    ) {
      return { ok: false, message: 'Já existe um usuário cadastrado com este e-mail.' };
    }

    const isNonStudent = !isStudentRole(newUserData.role);
    if (
      isEmpresaClientScoped &&
      isNonStudent &&
      typeof activeEmpresaRecord?.maxUsers === 'number' &&
      activeEmpresaRecord.maxUsers > 0 &&
      activeStaffCount >= activeEmpresaRecord.maxUsers
    ) {
      return {
        ok: false,
        message: `Limite do plano atingido (${activeEmpresaRecord.maxUsers} usuário(s) da equipe). Contate a administração para ampliar a cota.`
      };
    }

    const fbCurrentUser = auth?.currentUser;
    if (!fbCurrentUser) {
      return {
        ok: false,
        message: 'Sua sessão de autenticação no servidor expirou. Faça login novamente antes de cadastrar usuários.'
      };
    }

    const fbEmail = (fbCurrentUser.email || '').trim().toLowerCase();
    const activeUiEmail = (currentUser?.email || '').trim().toLowerCase();
    if (activeUiEmail && fbEmail && fbEmail !== activeUiEmail) {
      return {
        ok: false,
        message: `Sessão de autenticação divergente (${fbEmail} vs ${activeUiEmail}). Saia e entre novamente com e-mail e senha ou Google para cadastrar usuários.`
      };
    }

    const isMasterAuth = isMaster && fbEmail === MASTER_ADMIN_EMAIL;
    const { password: rawPassword, ...restUserData } = newUserData;
    const matchedByEmailEmpresa = !isMasterAuth && activeUiEmail
      ? empresasClientes.find(e => (e.email || '').trim().toLowerCase() === activeUiEmail)
      : undefined;

    const cleanCandidate = (v?: string) => {
      const trimmed = (v || '').trim();
      return trimmed && trimmed !== MATRIX_COMPANY_ID ? trimmed : '';
    };

    const targetCompanyId = isMasterAuth
      ? ((restUserData.companyId || restUserData.empresaId || MATRIX_COMPANY_ID).trim() || MATRIX_COMPANY_ID)
      : (
          matchedByEmailEmpresa?.id ||
          activeEmpresaRecord?.id ||
          cleanCandidate(restUserData.companyId) ||
          cleanCandidate(restUserData.empresaId) ||
          cleanCandidate(currentUser?.companyId) ||
          cleanCandidate(currentUser?.empresaId) ||
          ''
        );

    if (!isMasterAuth && (!targetCompanyId || targetCompanyId === MATRIX_COMPANY_ID)) {
      return {
        ok: false,
        message: 'Sua conta de gestor ainda não está vinculada a uma empresa válida. Recarregue a página ou entre novamente antes de cadastrar a equipe.'
      };
    }

    const targetEmpresaName = (
      restUserData.empresaName ||
      activeEmpresaRecord?.name ||
      matchedByEmailEmpresa?.name ||
      currentUser?.empresaName ||
      'GL PRO FIT'
    ).trim().slice(0, 128);

    const syncTeacherRate = typeof options?.hourlyRate === 'number' ? options.hourlyRate : 50;
    let newUser: SystemUser | null = null;
    let createdOnServer = false;

    // 1. Tenta provisionamento autoritativo via backend (/api/team/users) quando Admin SDK estiver ativo
    try {
      const idToken = await fbCurrentUser.getIdToken();
      const resp = await fetch('/api/team/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify({
          user: {
            ...restUserData,
            name: String(restUserData.name || '').trim().slice(0, 128),
            email: cleanEmail.slice(0, 128),
            companyId: targetCompanyId,
            empresaId: targetCompanyId,
            empresaName: targetEmpresaName
          },
          password: rawPassword || '',
          syncToFolha: Boolean(options?.syncToFolha),
          hourlyRate: syncTeacherRate
        })
      });
      const payload = await resp.json().catch(() => null);
      if (resp.status === 400 || resp.status === 403 || resp.status === 409) {
        return {
          ok: false,
          message: payload?.message || 'Não foi possível autorizar o cadastro deste usuário.'
        };
      }
      if (resp.ok && payload?.ok && payload?.user) {
        newUser = payload.user as SystemUser;
        createdOnServer = true;
      }
    } catch {
      // Segue fallback cliente abaixo caso a rota delegue ou rede local oscile
    }

    // 2. Fallback cliente direto via Firebase Auth + Firestore (pré-validação antes de criar conta no Auth)
    let folhaPersistedInCallback = false;
    if (!createdOnServer || !newUser) {
      if (!isMasterAuth && currentUser && targetCompanyId !== MATRIX_COMPANY_ID) {
        // 2a. Confirma existência da empresa no Firestore (ou sincroniza automaticamente se já estiver na sessão local)
        let empresaExistsInCloud = false;
        let isOwnerInCloud = Boolean(matchedByEmailEmpresa);
        try {
          const empSnap = await getDoc(doc(db, 'empresas_clientes', targetCompanyId));
          if (empSnap.exists()) {
            empresaExistsInCloud = true;
            const empData = empSnap.data() as Record<string, any>;
            const empEmail = String(empData?.email || '').trim().toLowerCase();
            isOwnerInCloud = (empEmail && empEmail === fbEmail) || empData?.authUid === fbCurrentUser.uid;
            if (empEmail && empEmail === fbEmail && empData?.authUid !== fbCurrentUser.uid) {
              await saveDocToFirestore('empresas_clientes', {
                id: targetCompanyId,
                authUid: fbCurrentUser.uid
              }).catch(err => {
                console.warn('[handleAddUser] Aviso ao vincular authUid na empresa:', err);
              });
            }
          } else {
            const localEmpresaCandidate = matchedByEmailEmpresa || activeEmpresaRecord;
            const candidateEmail = (localEmpresaCandidate?.email || fbEmail || activeUiEmail).trim().toLowerCase();
            if (candidateEmail && candidateEmail === fbEmail) {
              const bootstrapEmpresaDoc: EmpresaCliente = {
                id: targetCompanyId,
                name: localEmpresaCandidate?.name || targetEmpresaName,
                cnpj: localEmpresaCandidate?.cnpj || '',
                ownerName: localEmpresaCandidate?.ownerName || currentUser.name || targetEmpresaName,
                email: fbEmail,
                phone: localEmpresaCandidate?.phone || currentUser.phone || '',
                planName: localEmpresaCandidate?.planName || 'GL PRO FIT Enterprise',
                monthlyValue: typeof localEmpresaCandidate?.monthlyValue === 'number' ? localEmpresaCandidate.monthlyValue : 0,
                maxUsers: typeof localEmpresaCandidate?.maxUsers === 'number' ? localEmpresaCandidate.maxUsers : 20,
                status: 'ativo',
                dueDate: localEmpresaCandidate?.dueDate || new Date().toISOString().slice(0, 10),
                activatedAt: localEmpresaCandidate?.activatedAt || new Date().toISOString().slice(0, 10),
                allowedModules:
                  Array.isArray(localEmpresaCandidate?.allowedModules) && localEmpresaCandidate!.allowedModules.length > 0
                    ? localEmpresaCandidate!.allowedModules
                    : Array.isArray(currentUser.permissions) && currentUser.permissions.length > 0
                      ? currentUser.permissions
                      : ['inicio', 'dashboards', 'clientes', 'professores', 'crm', 'agenda', 'financeiro', 'relatorios', 'configuracoes'],
                authUid: fbCurrentUser.uid,
                authProvisioned: true
              };
              await saveDocToFirestore('empresas_clientes', bootstrapEmpresaDoc);
              empresaExistsInCloud = true;
              isOwnerInCloud = true;
            }
          }
        } catch (empCheckErr) {
          console.warn('[handleAddUser] Aviso ao verificar/sincronizar empresa no Firestore:', empCheckErr);
        }

        // 2b. Garante que users/{uid} E system_users/{uid} do operador existam, concordem entre si e apontem para targetCompanyId
        try {
          const [opUserSnap, opSysSnap] = await Promise.all([
            getDoc(doc(db, 'users', fbCurrentUser.uid)).catch(() => null),
            getDoc(doc(db, 'system_users', fbCurrentUser.uid)).catch(() => null)
          ]);
          const uData = opUserSnap?.exists() ? (opUserSnap.data() as Record<string, any>) : null;
          const sData = opSysSnap?.exists() ? (opSysSnap.data() as Record<string, any>) : null;

          const isDocAligned = (d: Record<string, any> | null) =>
            Boolean(d) &&
            (d!.role === 'empresa' || d!.role === 'gerente') &&
            d!.companyId === targetCompanyId &&
            d!.empresaId === targetCompanyId &&
            d!.active === true;

          if (!isDocAligned(uData) || !isDocAligned(sData)) {
            const safeOperatorRole: SystemUserRole = isOwnerInCloud
              ? 'empresa'
              : (currentUser.role === 'gerente' ? 'gerente' : (isEmpresaRole(currentUser.role) ? currentUser.role : 'empresa'));

            const operatorDoc: SystemUser = {
              id: fbCurrentUser.uid,
              name: String(currentUser.name || activeEmpresaRecord?.ownerName || targetEmpresaName || 'Gestor').trim().slice(0, 128),
              email: (fbEmail || activeUiEmail).slice(0, 128),
              role: safeOperatorRole,
              phone: currentUser.phone,
              department: currentUser.department || 'Gestão da Empresa',
              active: true,
              createdAt: currentUser.createdAt || new Date().toISOString().slice(0, 10),
              lastLogin: currentUser.lastLogin || 'Hoje',
              permissions:
                Array.isArray(currentUser.permissions) && currentUser.permissions.length > 0
                  ? currentUser.permissions
                  : activeEmpresaRecord?.allowedModules || ['inicio', 'configuracoes'],
              companyId: targetCompanyId,
              empresaId: targetCompanyId,
              empresaName: targetEmpresaName
            };

            if (!isDocAligned(uData)) {
              await saveDocToFirestore('users', operatorDoc);
            }
            if (!isDocAligned(sData)) {
              await saveDocToFirestore('system_users', operatorDoc);
            }
          }
        } catch (opErr: any) {
          console.warn('[handleAddUser] Aviso ao sincronizar perfil do operador:', opErr);
          if (!empresaExistsInCloud) {
            return {
              ok: false,
              message:
                'Sua conta de gestor não possui vínculo válido com a empresa no banco em nuvem (Firestore). Saia da conta e entre novamente com seu e-mail e senha de gestor.'
            };
          }
        }
      }

      // 2c. Verifica duplicidade diretamente no Firestore antes de criar conta no Firebase Auth
      try {
        const dupQuery = isMasterAuth
          ? query(collection(db, 'system_users'), where('email', '==', cleanEmail))
          : query(
              collection(db, 'system_users'),
              where('companyId', '==', targetCompanyId),
              where('email', '==', cleanEmail)
            );
        const dupSnap = await getDocs(dupQuery);
        if (!dupSnap.empty) {
          return { ok: false, message: 'Já existe um usuário cadastrado no banco em nuvem com este e-mail.' };
        }
      } catch {
        // Segue se índice/consulta não estiver disponível no momento
      }

      const createdAtStr = new Date().toISOString().slice(0, 10);
      const safeUserName = String(restUserData.name || 'Colaborador').trim().slice(0, 128);
      const safeUserEmail = cleanEmail.slice(0, 128);

      let uid = '';
      let recoveredExistingAuth = false;
      let persistedViaSecondary = false;

      try {
        const authResult = await registerFirebaseAuthAccount(
          cleanEmail,
          rawPassword || '',
          async ({ uid: createdUid, db: secondaryDb }) => {
            const { setDoc: fsSetDoc } = await import('firebase/firestore');
            const { sanitizeForFirestore: cleanPayload } = await import('../../services/firebaseDbService');

            const candidateUser: SystemUser = {
              ...restUserData,
              id: createdUid,
              name: safeUserName,
              email: safeUserEmail,
              active: restUserData.active !== false,
              companyId: targetCompanyId,
              empresaId: targetCompanyId,
              empresaName: targetEmpresaName,
              createdAt: createdAtStr,
              lastLogin: 'Nunca acessou'
            };

            try {
              await Promise.all([
                saveDocToFirestore('users', candidateUser),
                saveDocToFirestore('system_users', candidateUser)
              ]);
              persistedViaSecondary = true;
            } catch (primaryWriteErr) {
              console.warn('[handleAddUser] Tentando persistência de usuário via sessão autenticada secundária:', primaryWriteErr);
              const sanitized = cleanPayload(candidateUser);
              await Promise.all([
                fsSetDoc(doc(secondaryDb, 'users', createdUid), sanitized, { merge: true }),
                fsSetDoc(doc(secondaryDb, 'system_users', createdUid), sanitized, { merge: true })
              ]);
              persistedViaSecondary = true;
            }

            if (options?.syncToFolha && targetCompanyId) {
              const candidateTeacher: TeacherProfile = {
                id: createdUid,
                name: safeUserName,
                email: cleanEmail,
                role: 'teacher',
                hourlyRate: syncTeacherRate,
                phone: candidateUser.phone,
                department: candidateUser.department || 'Professores & Treinamento',
                companyId: targetCompanyId,
                active: true
              };
              try {
                await saveDocToFirestore('folha_teachers', candidateTeacher);
                folhaPersistedInCallback = true;
              } catch {
                try {
                  await fsSetDoc(doc(secondaryDb, 'folha_teachers', createdUid), cleanPayload(candidateTeacher), { merge: true });
                  folhaPersistedInCallback = true;
                } catch (secFolhaErr) {
                  console.warn('[handleAddUser] Aviso ao gravar folha_teachers via sessão secundária:', secFolhaErr);
                }
              }
            }
          },
          { preservePrimarySession: true, recoverOrphanedWithPassword: true }
        );
        uid = authResult.uid;
        recoveredExistingAuth = Boolean(authResult.recoveredExistingAuth);
      } catch (err: any) {
        if (err instanceof Error && err.message === 'ORPHAN_AUTH_PASSWORD_MISMATCH') {
          return {
            ok: false,
            message:
              'Este e-mail já existe no Firebase Auth (possivelmente de uma tentativa anterior incompleta). Use a mesma senha informada antes ou utilize outro e-mail.'
          };
        }
        const errCode = String(err?.code || '');
        if (errCode.startsWith('auth/')) {
          return { ok: false, message: mapFirebaseAuthError(err, 'register') };
        }
        console.error('[handleAddUser] Falha ao persistir usuário no Firestore:', err, {
          operatorUid: fbCurrentUser.uid,
          operatorEmail: fbEmail,
          operatorRole: currentUser?.role,
          targetCompanyId,
          newUserId: uid
        });
        const rawMsg = String(err?.message || '').toLowerCase();
        const friendlyMsg = rawMsg.includes('permission') || rawMsg.includes('insufficient')
          ? 'Permissão negada ao salvar o usuário no banco em nuvem (Firestore). Verifique se sua conta de gestor está autenticada e vinculada à empresa, e tente novamente.'
          : 'Não foi possível salvar o usuário no banco em nuvem (Firestore). Verifique sua conexão e tente novamente.';
        return { ok: false, message: friendlyMsg };
      }

      // Se recuperou conta Auth preexistente, confirma que não pertence a outra empresa no Firestore
      if (recoveredExistingAuth) {
        try {
          const existingSnap = await getDoc(doc(db, 'users', uid));
          if (existingSnap.exists()) {
            const ex = existingSnap.data() as Record<string, any>;
            const exCid = String(ex?.companyId || ex?.empresaId || '').trim();
            if (exCid && exCid !== targetCompanyId) {
              return {
                ok: false,
                message: 'Este e-mail já está vinculado a outra empresa no sistema.'
              };
            }
          }
        } catch {
          // Segue gravação sujeita às regras do Firestore
        }
      }

      newUser = {
        ...restUserData,
        id: uid,
        name: safeUserName,
        email: safeUserEmail,
        active: restUserData.active !== false,
        companyId: targetCompanyId,
        empresaId: targetCompanyId,
        empresaName: targetEmpresaName,
        createdAt: createdAtStr,
        lastLogin: 'Nunca acessou'
      };

      if (!persistedViaSecondary) {
        try {
          await Promise.all([
            saveDocToFirestore('users', newUser),
            saveDocToFirestore('system_users', newUser)
          ]);
        } catch (err: any) {
          console.error('[handleAddUser] Falha ao persistir usuário no Firestore:', err, {
            operatorUid: fbCurrentUser.uid,
            operatorEmail: fbEmail,
            operatorRole: currentUser?.role,
            targetCompanyId,
            newUserId: uid
          });
          const rawMsg = String(err?.message || '').toLowerCase();
          const friendlyMsg = rawMsg.includes('permission') || rawMsg.includes('insufficient')
            ? 'Permissão negada ao salvar o usuário no banco em nuvem (Firestore). Verifique se sua conta de gestor está autenticada e vinculada à empresa, e tente novamente.'
            : 'Não foi possível salvar o usuário no banco em nuvem (Firestore). Verifique sua conexão e tente novamente.';
          return { ok: false, message: friendlyMsg };
        }
      }
    }

    let folhaSyncWarning = false;
    if (options?.syncToFolha && targetCompanyId && newUser) {
      const currentTeachers = getFolhaTeachers(targetCompanyId);
      const alreadyInFolha = currentTeachers.some(
        t => t.email.trim().toLowerCase() === cleanEmail || t.id === newUser!.id
      );
      const newTeacher: TeacherProfile = {
        id: newUser.id,
        name: newUser.name,
        email: cleanEmail,
        role: 'teacher',
        hourlyRate: syncTeacherRate,
        phone: newUser.phone,
        department: newUser.department || 'Professores & Treinamento',
        companyId: targetCompanyId,
        active: true
      };
      if (!alreadyInFolha && !createdOnServer && !folhaPersistedInCallback) {
        try {
          await saveDocToFirestore('folha_teachers', newTeacher);
        } catch (err) {
          folhaSyncWarning = true;
          console.warn('[handleAddUser] Aviso ao salvar professor em folha_teachers:', err);
        }
      }
      if (!alreadyInFolha) {
        saveFolhaTeachers([...currentTeachers, newTeacher], targetCompanyId, { skipFirestoreSync: true });
      }
    }

    const baseUsers = users.length >= freshSystemUsers.length ? users : freshSystemUsers;
    const nextUsers = [
      newUser,
      ...baseUsers.filter(u => u.id !== newUser!.id && u.email.trim().toLowerCase() !== cleanEmail)
    ];
    saveSystemUsers(nextUsers);
    setUsers(nextUsers);
    window.dispatchEvent(
      new CustomEvent('glprofit_staff_user_mutated', {
        detail: { action: 'create', user: newUser }
      })
    );
    showNotification(
      folhaSyncWarning
        ? `Usuário "${newUser.name}" salvo no Firebase, mas houve um aviso ao vincular na Folha de Ponto.`
        : `Usuário "${newUser.name}" (${newUser.cargoLabel || getRoleBadge(newUser.role).label}) cadastrado e salvo no Firebase!`,
      folhaSyncWarning ? 'info' : 'success'
    );
    return { ok: true };
  };

  const handleSaveEditedUser = async (updatedUser: SystemUser) => {
    const previousUser = users.find(u => u.id === updatedUser.id) || null;
    const cleanEmail = updatedUser.email.trim().toLowerCase().slice(0, 128);
    const targetCompanyId =
      updatedUser.companyId ||
      updatedUser.empresaId ||
      activeEmpresaRecord?.id ||
      currentUser?.companyId ||
      currentUser?.empresaId ||
      undefined;
    const sanitizedUpdatedUser: SystemUser = {
      ...updatedUser,
      name: String(updatedUser.name || 'Usuário').trim().slice(0, 128),
      email: cleanEmail,
      active: updatedUser.active !== false,
      ...(targetCompanyId ? { companyId: targetCompanyId, empresaId: targetCompanyId } : {})
    };

    updateSystemUser(sanitizedUpdatedUser.id, sanitizedUpdatedUser);
    setUsers(prev => prev.map(u => u.id === sanitizedUpdatedUser.id ? sanitizedUpdatedUser : u));

    let cloudSyncFailed = false;
    try {
      await Promise.all([
        saveDocToFirestore('users', sanitizedUpdatedUser),
        saveDocToFirestore('system_users', sanitizedUpdatedUser)
      ]);
    } catch (err) {
      cloudSyncFailed = true;
      console.error('[handleSaveEditedUser] Falha ao sincronizar usuário editado no Firestore:', err);
    }

    const prevNameLower = (previousUser?.name || '').trim().toLowerCase();

    if (targetCompanyId) {
      const existingTeachers = getFolhaTeachers(targetCompanyId);
      let matchedTeacherId: string | null = null;
      let teachersChanged = false;
      let updatedTeacherDoc: TeacherProfile | null = null;
      const updatedTeachers = existingTeachers.map(t => {
        const isMatch =
          t.id === sanitizedUpdatedUser.id ||
          (cleanEmail && t.email.trim().toLowerCase() === cleanEmail);
        if (!isMatch) return t;
        matchedTeacherId = t.id;
        teachersChanged = true;
        updatedTeacherDoc = {
          ...t,
          name: sanitizedUpdatedUser.name,
          email: cleanEmail,
          phone: sanitizedUpdatedUser.phone || t.phone,
          department: sanitizedUpdatedUser.department || t.department,
          companyId: targetCompanyId,
          active: sanitizedUpdatedUser.active !== false && sanitizedUpdatedUser.role === 'treinador'
        };
        return updatedTeacherDoc;
      });

      const isProfessorCargo =
        sanitizedUpdatedUser.role === 'treinador' &&
        !(sanitizedUpdatedUser.cargoLabel || '').toLowerCase().includes('auxiliar');

      if (!matchedTeacherId && isProfessorCargo && sanitizedUpdatedUser.active !== false) {
        updatedTeacherDoc = {
          id: sanitizedUpdatedUser.id,
          name: sanitizedUpdatedUser.name,
          email: cleanEmail,
          role: 'teacher',
          hourlyRate: 50,
          phone: sanitizedUpdatedUser.phone,
          department: sanitizedUpdatedUser.department || 'Professores & Treinamento',
          companyId: targetCompanyId,
          active: true
        };
        updatedTeachers.push(updatedTeacherDoc);
        teachersChanged = true;
      }

      if (teachersChanged) {
        if (updatedTeacherDoc) {
          await saveDocToFirestore('folha_teachers', updatedTeacherDoc).catch(err => {
            console.warn('[handleSaveEditedUser] Aviso ao sincronizar folha_teachers:', err);
          });
        }
        saveFolhaTeachers(updatedTeachers, targetCompanyId, { skipFirestoreSync: true });
      }

      if (previousUser && previousUser.name !== sanitizedUpdatedUser.name) {
        const turmas = getFolhaTurmas(targetCompanyId);
        let turmasChanged = false;
        const nextTurmas = turmas.map(turma => {
          if (
            turma.teacherId === sanitizedUpdatedUser.id ||
            (matchedTeacherId && turma.teacherId === matchedTeacherId) ||
            (prevNameLower && (turma.teacherName || '').trim().toLowerCase() === prevNameLower)
          ) {
            turmasChanged = true;
            return { ...turma, teacherName: sanitizedUpdatedUser.name };
          }
          return turma;
        });
        if (turmasChanged) {
          saveFolhaTurmas(nextTurmas, targetCompanyId);
        }

        const eventos = getFolhaEventos(targetCompanyId);
        let eventosChanged = false;
        const nextEventos = eventos.map(ev => {
          if (
            ev.teacherId === sanitizedUpdatedUser.id ||
            (matchedTeacherId && ev.teacherId === matchedTeacherId) ||
            (prevNameLower && (ev.teacherName || '').trim().toLowerCase() === prevNameLower)
          ) {
            eventosChanged = true;
            return { ...ev, teacherName: sanitizedUpdatedUser.name };
          }
          return ev;
        });
        if (eventosChanged) {
          saveFolhaEventos(nextEventos, targetCompanyId);
        }
      }
    }

    syncTaskAssigneeName(sanitizedUpdatedUser.id, sanitizedUpdatedUser.name, targetCompanyId, previousUser?.name);
    window.dispatchEvent(
      new CustomEvent('glprofit_staff_user_mutated', {
        detail: { action: 'update', user: sanitizedUpdatedUser, previousUser }
      })
    );

    if (onUpdateCurrentUser && currentUser && (currentUser.id === sanitizedUpdatedUser.id || currentUser.email.toLowerCase() === sanitizedUpdatedUser.email.toLowerCase())) {
      onUpdateCurrentUser(sanitizedUpdatedUser);
    }
    showNotification(
      cloudSyncFailed
        ? `Dados de "${sanitizedUpdatedUser.name}" atualizados localmente, mas houve falha ao sincronizar no banco em nuvem.`
        : `Permissões e dados de "${sanitizedUpdatedUser.name}" atualizados em todo o sistema!`,
      cloudSyncFailed ? 'info' : 'success'
    );
  };

  const handleToggleUserStatus = async (userId: string) => {
    const target = users.find(u => u.id === userId);
    if (!target) return;
    if (!isMaster && currentUser && (target.id === currentUser.id || target.role === 'empresa')) {
      showNotification('Não é permitido bloquear a conta principal da empresa.', 'info');
      return;
    }
    const nextStatus = !target.active;
    const targetCompanyId =
      target.companyId ||
      target.empresaId ||
      activeEmpresaRecord?.id ||
      currentUser?.companyId ||
      currentUser?.empresaId ||
      undefined;
    const updatedTarget: SystemUser = {
      ...target,
      name: String(target.name || 'Usuário').trim().slice(0, 128),
      email: target.email.trim().toLowerCase().slice(0, 128),
      active: nextStatus,
      ...(targetCompanyId ? { companyId: targetCompanyId, empresaId: targetCompanyId } : {})
    };
    updateSystemUser(userId, { active: nextStatus });
    setUsers(prev => prev.map(u => (u.id === userId ? updatedTarget : u)));

    let cloudSyncFailed = false;
    try {
      await Promise.all([
        saveDocToFirestore('users', updatedTarget),
        saveDocToFirestore('system_users', updatedTarget)
      ]);
    } catch (err) {
      cloudSyncFailed = true;
      console.error('[handleToggleUserStatus] Falha ao atualizar status no Firestore:', err);
    }

    if (targetCompanyId) {
      const cleanEmail = target.email.trim().toLowerCase();
      const currentTeachers = getFolhaTeachers(targetCompanyId);
      let changed = false;
      let updatedTeacherDoc: TeacherProfile | null = null;
      const nextTeachers = currentTeachers.map(t => {
        if (t.id === userId || (cleanEmail && t.email.trim().toLowerCase() === cleanEmail)) {
          changed = true;
          updatedTeacherDoc = {
            ...t,
            companyId: targetCompanyId,
            active: nextStatus && target.role === 'treinador'
          };
          return updatedTeacherDoc;
        }
        return t;
      });
      if (changed) {
        if (updatedTeacherDoc) {
          await saveDocToFirestore('folha_teachers', updatedTeacherDoc).catch(err => {
            console.warn('[handleToggleUserStatus] Aviso ao sincronizar folha_teachers:', err);
          });
        }
        saveFolhaTeachers(nextTeachers, targetCompanyId, { skipFirestoreSync: true });
      }
    }

    window.dispatchEvent(
      new CustomEvent('glprofit_staff_user_mutated', {
        detail: { action: 'toggle', user: updatedTarget, previousUser: target }
      })
    );
    showNotification(
      cloudSyncFailed
        ? `Status de "${target.name}" alterado localmente para ${nextStatus ? 'Ativo' : 'Inativo'}, mas houve falha ao sincronizar no banco em nuvem.`
        : `Status de "${target.name}" alterado para ${nextStatus ? 'Ativo' : 'Inativo'}.`,
      'info'
    );
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (userId === 'admin-master-01') return;
    const target = users.find(u => u.id === userId) || null;
    const targetCompanyId =
      target?.companyId ||
      target?.empresaId ||
      activeEmpresaRecord?.id ||
      currentUser?.companyId ||
      currentUser?.empresaId ||
      undefined;

    setConfirmDeleteUserId(null);
    setUsers(prev => prev.filter(u => u.id !== userId));
    await Promise.all([
      deleteSystemUser(userId),
      deleteFolhaTeacher(userId, target?.email, targetCompanyId)
    ]);
    window.dispatchEvent(
      new CustomEvent('glprofit_staff_user_mutated', {
        detail: { action: 'delete', userId, userName, previousUser: target }
      })
    );
    showNotification(`Usuário "${userName}" removido da equipe e dos filtros do sistema.`, 'info');
  };

  const matchesCargoFilter = (u: SystemUser): boolean => {
    if (userCargoFilter === 'all') return true;
    const cargo = (u.cargoLabel || '').toLowerCase();
    switch (userCargoFilter) {
      case 'professor':
        return cargo.includes('professor') || (u.role === 'treinador' && !cargo.includes('auxiliar'));
      case 'auxiliar':
        return cargo.includes('auxiliar');
      case 'secretario':
        return cargo.includes('secret');
      case 'recepcao':
        return u.role === 'recepcao' && !cargo.includes('secret');
      case 'financeiro':
        return u.role === 'financeiro';
      case 'gerente':
        return u.role === 'gerente' || u.role === 'empresa';
      default:
        return true;
    }
  };

  const filteredUsers = staffUsers.filter(u => {
    if (!matchesCargoFilter(u)) return false;
    if (!userSearchTerm.trim()) return true;
    const q = userSearchTerm.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      (u.cargoLabel && u.cargoLabel.toLowerCase().includes(q)) ||
      (u.department && u.department.toLowerCase().includes(q))
    );
  });

  const getRoleBadge = (role: SystemUserRole) => {
    switch (role) {
      case 'admin':
        return { label: 'ADMINISTRADOR', bg: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'empresa':
        return { label: 'EMPRESA CLIENTE', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'gerente':
        return { label: 'GERENTE', bg: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'treinador':
        return { label: 'TREINADOR / PROFESSOR', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'recepcao':
        return { label: 'RECEPÇÃO / PDV', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'financeiro':
        return { label: 'FINANCEIRO', bg: 'bg-cyan-50 text-cyan-700 border-cyan-200' };
      case 'student':
      case 'aluno':
        return { label: 'ALUNO', bg: 'bg-sky-50 text-sky-700 border-sky-200' };
      default:
        return { label: 'OPERADOR', bg: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  // Filtered configurations for search box
  const filteredGroups = useMemo(() => {
    if (!currentConfig) return [];
    if (!searchFilter.trim()) return currentConfig.groups;

    const term = searchFilter.toLowerCase();
    return currentConfig.groups
      .map(group => {
        const matchesGroup = group.title.toLowerCase().includes(term) || group.description.toLowerCase().includes(term);
        const matchedFields = group.fields.filter(
          f => f.label.toLowerCase().includes(term) || f.description.toLowerCase().includes(term)
        );

        if (matchesGroup) return group;
        if (matchedFields.length > 0) return { ...group, fields: matchedFields };
        return null;
      })
      .filter((g): g is TabConfigGroup => g !== null);
  }, [currentConfig, searchFilter]);

  const handleEmpresaLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setEmpresaLogoError(null);
    try {
      const optimized = await processCompanyLogoFile(file);
      setEmpresaProfileForm(prev => ({ ...prev, logoUrl: optimized }));
    } catch (err: any) {
      setEmpresaLogoError(err?.message || 'Não foi possível carregar a logomarca selecionada.');
    }
  };

  const handleSaveEmpresaProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEmpresaRecord || !onSaveEmpresaProfile) return;
    if (!empresaProfileForm.name.trim()) {
      showNotification('Informe o nome fantasia / razão social da empresa.', 'info');
      return;
    }
    setIsSavingEmpresaProfile(true);
    try {
      const updatedEmpresa: EmpresaCliente = {
        ...activeEmpresaRecord,
        name: empresaProfileForm.name.trim(),
        ownerName: empresaProfileForm.ownerName.trim() || activeEmpresaRecord.ownerName,
        cnpj: empresaProfileForm.cnpj.trim() || activeEmpresaRecord.cnpj,
        phone: empresaProfileForm.phone.trim(),
        pixKey: empresaProfileForm.pixKey.trim() || undefined,
        address: empresaProfileForm.address.trim() || undefined,
        city: empresaProfileForm.city.trim() || undefined,
        state: empresaProfileForm.state.trim().toUpperCase() || undefined,
        welcomeMessage: empresaProfileForm.welcomeMessage.trim() || undefined,
        notes: empresaProfileForm.notes.trim() || undefined,
        logoUrl: empresaProfileForm.logoUrl || undefined
      };
      await onSaveEmpresaProfile(updatedEmpresa);
      showNotification(`Perfil da empresa "${updatedEmpresa.name}" atualizado com sucesso!`);
    } finally {
      setIsSavingEmpresaProfile(false);
    }
  };

  const activeCompanyId =
    activeEmpresaRecord?.id || currentUser?.companyId || currentUser?.empresaId || 'matriz-gl-pro-fit';
  const actorId = currentUser?.id || currentUser?.email || 'system';
  const actorName = currentUser?.name || currentUser?.email || 'Operador';

  const [folhaTeachersLive, setFolhaTeachersLive] = useState<TeacherProfile[]>(() =>
    getFolhaTeachers(activeCompanyId)
  );

  useEffect(() => {
    const syncFolha = () => {
      setFolhaTeachersLive(getFolhaTeachers(activeCompanyId));
    };
    syncFolha();
    window.addEventListener('glprofit_folha_updated', syncFolha);
    return () => window.removeEventListener('glprofit_folha_updated', syncFolha);
  }, [activeCompanyId]);

  const effectiveTeachers = useMemo(() => {
    const baseSource = folhaTeachersLive.length > 0 ? folhaTeachersLive : teachers;
    const activeBase = baseSource.filter(t => t.active !== false);
    const merged: TeacherProfile[] = [...activeBase];
    activeStaffUsers.forEach(u => {
      if (u.role !== 'treinador') return;
      const cleanEmail = u.email.trim().toLowerCase();
      const exists = merged.some(
        t => t.id === u.id || (cleanEmail && t.email.trim().toLowerCase() === cleanEmail)
      );
      if (!exists) {
        merged.push({
          id: u.id,
          name: u.name,
          email: cleanEmail,
          role: 'teacher',
          hourlyRate: 50,
          phone: u.phone,
          department: u.department || 'Professores & Treinamento',
          companyId: u.companyId || u.empresaId || activeCompanyId,
          active: true
        });
      }
    });
    return merged;
  }, [folhaTeachersLive, teachers, activeStaffUsers, activeCompanyId]);

  const cadastrosSubTabs = useMemo(
    () => CONFIG_SUBTABS.filter((s) => CADASTROS_EMPRESA_IDS.includes(s.id)),
    []
  );

  const renderCadastroSubTabContent = () => {
    switch (activeSubTab) {
      case 'cadastro_planos':
        return (
          <CadastroPlanosView
            plans={plans}
            modalities={modalities}
            students={students || []}
            companyId={activeCompanyId}
            actorId={actorId}
            onSavePlan={async (plan) => {
              if (onSavePlan) await onSavePlan(plan);
            }}
            onShowToast={showNotification}
          />
        );
      case 'cadastro_contratos':
        return (
          <CadastroContratosView
            templates={contractTemplates}
            studentContracts={studentContracts}
            plans={plans}
            students={students || []}
            settings={settings}
            activeEmpresa={activeEmpresaRecord}
            companyId={activeCompanyId}
            actorId={actorId}
            actorName={actorName}
            onSaveTemplate={async (tpl) => {
              if (onSaveContractTemplate) await onSaveContractTemplate(tpl);
            }}
            onSaveStudentContract={async (sc) => {
              if (onSaveStudentContract) await onSaveStudentContract(sc);
            }}
            onShowToast={showNotification}
          />
        );
      case 'cadastro_locais':
        return (
          <CadastroLocaisView
            locations={locations}
            classes={classes || []}
            companyId={activeCompanyId}
            actorId={actorId}
            onSaveLocation={async (loc, all) => {
              if (onSaveLocation) await onSaveLocation(loc, all);
            }}
            onShowToast={showNotification}
          />
        );
      case 'cadastro_metas':
        return (
          <CadastroMetasView
            goals={goals}
            locations={locations}
            users={activeStaffUsers}
            students={students || []}
            transactions={transactions || []}
            classes={classes || []}
            companyId={activeCompanyId}
            actorId={actorId}
            onSaveGoal={async (g) => {
              if (onSaveGoal) await onSaveGoal(g);
            }}
            onShowToast={showNotification}
          />
        );
      case 'cadastro_metodos_pagamento':
        return (
          <CadastroMetodosPagamentoView
            paymentMethods={paymentMethods}
            currentUser={currentUser || null}
            companyId={activeCompanyId}
            actorId={actorId}
            onSavePaymentMethod={async (pm) => {
              if (onSavePaymentMethod) await onSavePaymentMethod(pm);
            }}
            onShowToast={showNotification}
          />
        );
      case 'cadastro_modalidades':
        return (
          <CadastroModalidadesView
            modalities={modalities}
            locations={locations}
            teachers={effectiveTeachers}
            companyId={activeCompanyId}
            actorId={actorId}
            onSaveModality={async (mod) => {
              if (onSaveModality) await onSaveModality(mod);
            }}
            onShowToast={showNotification}
          />
        );
      case 'cadastro_servicos':
        return (
          <CadastroServicosView
            services={companyServices}
            companyId={activeCompanyId}
            actorId={actorId}
            onSaveService={async (srv) => {
              if (onSaveCompanyService) await onSaveCompanyService(srv);
            }}
            onShowToast={showNotification}
          />
        );
      case 'cadastro_usuarios':
        return renderUsuariosManagementSection();
      default:
        return null;
    }
  };

  const renderUsuariosManagementSection = () => (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Usuários, Equipe & Permissões
              </h2>
              <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold">
                {activeStaffCount} ativos
              </span>
              {isEmpresaClientScoped && typeof activeEmpresaRecord?.maxUsers === 'number' && activeEmpresaRecord.maxUsers > 0 && (
                <span className="rounded-full bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold">
                  Equipe: {activeStaffCount} / {activeEmpresaRecord.maxUsers}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Cadastre professores, auxiliares, secretários, recepção e gerentes e defina exatamente quais abas cada usuário pode acessar (alunos são gerenciados exclusivamente em Clientes)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={userCargoFilter}
            onChange={(e) => setUserCargoFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Todas as Funções</option>
            <option value="professor">Professores</option>
            <option value="auxiliar">Auxiliares</option>
            <option value="secretario">Secretários(as)</option>
            <option value="recepcao">Recepção / PDV</option>
            <option value="financeiro">Financeiro</option>
            <option value="gerente">Gerentes</option>
          </select>

          <div className="relative">
            <input
              type="text"
              value={userSearchTerm}
              onChange={(e) => setUserSearchTerm(e.target.value)}
              placeholder="Buscar usuário..."
              className="w-40 sm:w-48 rounded-xl border border-slate-200 pl-7 pr-2.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
            />
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          </div>

          <button
            type="button"
            onClick={() => openNovoUsuarioModal('professor')}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            <span>Novo Usuário</span>
          </button>
        </div>
      </div>

      {/* Atalhos rápidos por função */}
      <div className="flex flex-wrap items-center gap-2 pb-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
          Cadastro rápido:
        </span>
        {(
          [
            { key: 'professor', label: '+ Professor' },
            { key: 'auxiliar', label: '+ Auxiliar' },
            { key: 'secretario', label: '+ Secretário(a)' },
            { key: 'recepcao', label: '+ Recepção / PDV' },
            { key: 'financeiro', label: '+ Financeiro' },
            { key: 'gerente', label: '+ Gerente' }
          ] as { key: CargoPresetKey; label: string }[]
        ).map(item => (
          <button
            key={item.key}
            type="button"
            onClick={() => openNovoUsuarioModal(item.key)}
            className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="divide-y divide-slate-100">
        {filteredUsers.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            {userSearchTerm
              ? `Nenhum usuário encontrado para "${userSearchTerm}".`
              : 'Nenhum usuário encontrado para o filtro selecionado.'}
          </div>
        ) : (
          filteredUsers.map((u, index) => {
            const badge = getRoleBadge(u.role);
            const displayRoleLabel = (u.cargoLabel || badge.label).toUpperCase();
            const isCurrentSession = currentUser
              ? (u.id === currentUser.id || u.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase())
              : false;
            const canToggleOrDelete =
              !isCurrentSession &&
              u.id !== 'admin-master-01' &&
              u.email.trim().toLowerCase() !== MASTER_ADMIN_EMAIL &&
              (isMaster || u.role !== 'empresa');

            return (
              <div key={u.id || `usr-${index}`} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 rounded-xl px-2 transition-colors">
                <div className="flex items-start sm:items-center gap-3">
                  {u.avatar ? (
                    <img
                      src={u.avatar}
                      alt={u.name}
                      className="h-10 w-10 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700 shrink-0">
                      {u.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-900">
                        {u.name}
                      </span>
                      <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${badge.bg}`}>
                        {displayRoleLabel}
                      </span>
                      {isCurrentSession && (
                        <span className="rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 font-bold text-[10px]">
                          Sessão Atual
                        </span>
                      )}
                      <span className={`rounded-full px-2 py-0.5 font-bold text-[10px] ${u.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                        {u.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-xs text-slate-500">
                      <span className="font-mono text-slate-600">{u.email}</span>
                      {u.phone && (
                        <span className="flex items-center gap-1 text-slate-500">
                          <Phone className="h-3 w-3" />
                          {u.phone}
                        </span>
                      )}
                      {u.department && (
                        <span className="text-slate-400">
                          • {u.department}
                        </span>
                      )}
                      {u.empresaName && (
                        <span className="rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          {u.empresaName}
                        </span>
                      )}
                      <span className="text-blue-700 font-semibold">
                        • {u.permissions?.includes('all')
                          ? 'Acesso Total (Todos os módulos)'
                          : `${u.permissions?.length || 0} módulos liberados`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUserToEdit(u);
                      setIsEditarModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
                    title="Editar permissões modulares do usuário"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Editar Permissões</span>
                  </button>

                  {canToggleOrDelete && (
                    <button
                      type="button"
                      onClick={() => handleToggleUserStatus(u.id)}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors border cursor-pointer ${
                        u.active
                          ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                      title={u.active ? 'Desativar acesso temporariamente' : 'Ativar acesso'}
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>{u.active ? 'Desativar' : 'Ativar'}</span>
                    </button>
                  )}

                  {canToggleOrDelete && (
                    confirmDeleteUserId === u.id ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u.id, u.name)}
                          className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUserId(null)}
                          className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUserId(u.id)}
                        className="flex items-center gap-1 rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Excluir usuário"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  if (isEmpresaClientScoped) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200 max-w-6xl mx-auto">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 text-white px-4 py-3 shadow-2xl border border-slate-700 animate-in slide-in-from-bottom-3 duration-200 no-print">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold">{toastMessage.text}</span>
          </div>
        )}

        {/* Cabeçalho exclusivo do perfil da Empresa Cliente */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs no-print">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Configurações da Empresa
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Gerencie os dados cadastrais da empresa, os cadastros operacionais, equipe e permissões da unidade.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setEmpresaSection('perfil');
                  setIsViewingModule(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  empresaSection === 'perfil' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Perfil da Empresa
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmpresaSection('cadastros');
                  setIsViewingModule(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  empresaSection === 'cadastros' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Cadastros da Empresa
              </button>
            </div>

            {onOpenAccountModal && (
              <button
                type="button"
                onClick={onOpenAccountModal}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Alterar E-mail da Conta</span>
              </button>
            )}
          </div>
        </div>

        {empresaSection === 'cadastros' ? (
          isViewingModule && activeSubTab.startsWith('cadastro_') ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs no-print">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleBackToGrid}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Voltar aos Cadastros</span>
                  </button>
                  <div>
                    <h2 className="text-sm font-black text-slate-900">{activeSubTabItem.label}</h2>
                    <p className="text-[11px] text-slate-500">{activeSubTabItem.category}</p>
                  </div>
                </div>
              </div>
              {renderCadastroSubTabContent()}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {cadastrosSubTabs.map((sub) => {
                  const Icon = sub.icon;
                  const colors = getSubTabColors(sub.id);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectModule(sub.id)}
                      className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between items-center text-center group bg-white shadow-2xs hover:shadow-xl hover:-translate-y-1 ${colors.border}`}
                    >
                      <div className="w-full flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 truncate">
                          {sub.category}
                        </span>
                        {colors.badge && (
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${colors.badgeBg}`}>
                            {colors.badge}
                          </span>
                        )}
                      </div>
                      <div className="my-4 flex flex-col items-center">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-110 shadow-xs ${colors.iconBg}`}>
                          <Icon className="w-6 h-6 shrink-0" />
                        </div>
                        <h3 className="mt-2.5 text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">
                          {sub.label}
                        </h3>
                        <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{sub.description}</p>
                      </div>
                      <div className="w-full flex items-center justify-between text-[10px] font-bold text-slate-400 group-hover:text-blue-600 pt-2 border-t border-slate-100">
                        <span>Gerenciar</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )
        ) : (
          <>

        {/* Resumo Somente Leitura da Licença Contratada */}
        {activeEmpresaRecord && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">
                  Plano Contratado: {activeEmpresaRecord.planName}
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Licença gerenciada pela administração do sistema •{' '}
                  <span className="font-mono tabular-nums font-semibold">
                    {activeEmpresaRecord.allowedModules?.length || 0} módulo(s) contratado(s)
                  </span>
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border bg-white text-emerald-700 border-emerald-200">
              Status: {activeEmpresaRecord.status}
            </span>
          </div>
        )}

        {/* Formulário Exclusivo do Perfil da Empresa Cliente */}
        <form
          onSubmit={handleSaveEmpresaProfileSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-6"
        >
          {/* Identidade Visual (Logomarca) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-slate-100">
            <div className="h-20 w-20 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
              {empresaProfileForm.logoUrl ? (
                <img
                  src={empresaProfileForm.logoUrl}
                  alt={empresaProfileForm.name || 'Logomarca da Empresa'}
                  className="h-full w-full object-contain p-1.5"
                />
              ) : (
                <Building2 className="h-8 w-8 text-slate-300" />
              )}
            </div>

            <div className="space-y-2 flex-1">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Logomarca da Empresa</h2>
                <p className="text-xs text-slate-500">
                  Exibida no cabeçalho e no link de cadastro enviado aos seus alunos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Enviar Logomarca</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleEmpresaLogoUpload}
                    className="hidden"
                  />
                </label>
                {empresaProfileForm.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setEmpresaProfileForm(prev => ({ ...prev, logoUrl: '' }))}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Remover
                  </button>
                )}
              </div>
              {empresaLogoError && (
                <p className="text-xs font-medium text-rose-600">{empresaLogoError}</p>
              )}
            </div>
          </div>

          {/* Dados Cadastrais da Própria Empresa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Nome Fantasia / Empresa *
              </label>
              <input
                type="text"
                required
                value={empresaProfileForm.name}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, name: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Nome da sua empresa"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Nome do Responsável
              </label>
              <input
                type="text"
                value={empresaProfileForm.ownerName}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, ownerName: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Responsável pela unidade"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                CNPJ
              </label>
              <input
                type="text"
                value={empresaProfileForm.cnpj}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, cnpj: formatCnpj(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 font-mono tabular-nums focus:border-blue-500 focus:outline-hidden"
                placeholder="00.000.000/0001-00"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                E-mail Corporativo (Somente Leitura)
              </label>
              <input
                type="email"
                readOnly
                value={activeEmpresaRecord?.email || currentUser?.email || ''}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Telefone / WhatsApp
              </label>
              <input
                type="text"
                value={empresaProfileForm.phone}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, phone: formatPhone(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="(00) 00000-0000"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Chave PIX para Recebimentos
              </label>
              <input
                type="text"
                value={empresaProfileForm.pixKey}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, pixKey: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="CNPJ, e-mail, telefone ou chave aleatória"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Endereço Completo
              </label>
              <input
                type="text"
                value={empresaProfileForm.address}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, address: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Rua, número, bairro e complemento"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Cidade
              </label>
              <input
                type="text"
                value={empresaProfileForm.city}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, city: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Cidade"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Estado (UF)
              </label>
              <input
                type="text"
                maxLength={2}
                value={empresaProfileForm.state}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, state: e.target.value.toUpperCase() }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 uppercase focus:border-blue-500 focus:outline-hidden"
                placeholder="SP"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Mensagem de Boas-vindas para os Alunos
              </label>
              <textarea
                rows={2}
                value={empresaProfileForm.welcomeMessage}
                onChange={(e) => setEmpresaProfileForm(prev => ({ ...prev, welcomeMessage: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Mensagem exibida aos alunos vinculados à sua empresa..."
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={isSavingEmpresaProfile || !activeEmpresaRecord}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingEmpresaProfile ? 'Salvando...' : 'Salvar Perfil da Empresa'}</span>
            </button>
          </div>
        </form>

        {/* Card de Cadastro de Equipe, Professores, Auxiliares, Secretários & Permissões */}
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-white via-indigo-50/30 to-blue-50/40 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-xs shrink-0">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-black text-slate-900">
                    Equipe, Professores, Auxiliares, Secretários & Permissões
                  </h2>
                  <span className="rounded-full bg-indigo-100 text-indigo-800 px-2.5 py-0.5 text-[11px] font-bold">
                    {activeStaffCount}
                    {typeof activeEmpresaRecord?.maxUsers === 'number' && activeEmpresaRecord.maxUsers > 0
                      ? ` / ${activeEmpresaRecord.maxUsers}`
                      : ''}{' '}
                    ativo(s)
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Cadastre professores, auxiliares, secretários, recepção, financeiro e gerentes da sua unidade com login próprio e controle granular das abas permitidas.
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                    {teamBreakdown.professores} Professor(es)
                  </span>
                  <span className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800">
                    {teamBreakdown.auxiliares} Auxiliar(es)
                  </span>
                  <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                    {teamBreakdown.secretarios} Secretário(a)s
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700">
                    {teamBreakdown.outros} Gestão / Outros
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => openNovoUsuarioModal('professor')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                <span>Cadastrar Novo Usuário</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmpresaSection('cadastros');
                  setActiveSubTab('cadastro_usuarios');
                  setIsViewingModule(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Gerenciar Equipe & Permissões</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
          </>
        )}

        {/* Modals for User Management inside Empresa Client Scoped View */}
        <NovoUsuarioModal
          isOpen={isNovoUsuarioModalOpen}
          onClose={() => setIsNovoUsuarioModalOpen(false)}
          onAddUser={handleAddUser}
          empresasClientes={empresasClientes}
          currentUser={currentUser}
          defaultCargo={novoUsuarioDefaultCargo}
          activeCompanyId={activeEmpresaRecord?.id}
        />

        <EditarUsuarioModal
          isOpen={isEditarModalOpen}
          user={selectedUserToEdit}
          onClose={() => {
            setIsEditarModalOpen(false);
            setSelectedUserToEdit(null);
          }}
          onSaveUser={handleSaveEditedUser}
          empresasClientes={empresasClientes}
          currentUser={currentUser}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 text-white px-4 py-3 shadow-2xl border border-slate-700 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{toastMessage.text}</span>
        </div>
      )}

      {!isViewingModule ? (
        <>
          {/* Main Settings Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 font-black shadow-inner">
                  <Settings className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                    Central de Configurações
                    <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full">
                      {visibleSubTabs.length} Módulos
                    </span>
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Controle integral de parâmetros, regras de negócios, tolerâncias e permissões de todas as abas
                  </p>
                </div>
              </div>
            </div>

            {/* Global Search across square blocks */}
            <div className="flex items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Buscar nos módulos..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden transition-all shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* CATEGORIA DEDICADA: CADASTROS DA EMPRESA */}
          {filteredSubTabs.some((s) => CADASTROS_EMPRESA_IDS.includes(s.id)) && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">
                    Cadastros da Empresa
                  </h2>
                  <p className="text-xs text-slate-500">
                    Planos, Contratos, Local, Metas, Métodos de pagamento, Modalidades, Serviços e Usuários & Equipe
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                  {CADASTROS_EMPRESA_IDS.length} Módulos
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {filteredSubTabs
                  .filter((s) => CADASTROS_EMPRESA_IDS.includes(s.id))
                  .map((sub) => {
                    const Icon = sub.icon;
                    const colors = getSubTabColors(sub.id);
                    const isLastActive = activeSubTab === sub.id;

                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectModule(sub.id)}
                        className={`aspect-square p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between items-center text-center group relative overflow-hidden bg-white shadow-2xs hover:shadow-xl hover:-translate-y-1 ${
                          isLastActive
                            ? 'border-blue-500 ring-2 ring-blue-500/20 bg-gradient-to-b from-blue-50/40 via-white to-white'
                            : colors.border
                        }`}
                      >
                        <div className="w-full flex items-center justify-between gap-1">
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 truncate max-w-[65%]">
                            Empresa
                          </span>
                          {colors.badge && (
                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${colors.badgeBg}`}>
                              {colors.badge}
                            </span>
                          )}
                        </div>

                        <div className="my-auto flex flex-col items-center">
                          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-110 shadow-xs ${colors.iconBg}`}>
                            <Icon className="w-5 h-5 shrink-0" />
                          </div>
                          <h3 className="mt-2 text-xs sm:text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors leading-tight line-clamp-2">
                            {sub.label}
                          </h3>
                        </div>

                        <div className="w-full flex items-center justify-between text-[10px] font-bold text-slate-400 group-hover:text-blue-600 transition-colors pt-1 border-t border-slate-100">
                          <span>{isLastActive ? 'Ativo' : 'Abrir'}</span>
                          <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform text-slate-400 group-hover:text-blue-600" />
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* GRID EXCLUSIVO DE BLOCOS QUADRADOS (SISTEMA & ABAS) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4.5">
            {filteredSubTabs
              .filter((s) => !CADASTROS_EMPRESA_IDS.includes(s.id))
              .map((sub) => {
              const Icon = sub.icon;
              const colors = getSubTabColors(sub.id);
              const isLastActive = activeSubTab === sub.id;

              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleSelectModule(sub.id)}
                  className={`aspect-square p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl border transition-all duration-200 cursor-pointer flex flex-col justify-between items-center text-center group relative overflow-hidden bg-white shadow-2xs hover:shadow-xl hover:-translate-y-1 text-left ${
                    isLastActive 
                      ? 'border-blue-500 ring-2 ring-blue-500/20 bg-gradient-to-b from-blue-50/40 via-white to-white' 
                      : colors.border
                  }`}
                >
                  {/* Top: Category Tag + Badge */}
                  <div className="w-full flex items-center justify-between gap-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 truncate max-w-[70%]">
                      {sub.category}
                    </span>
                    {colors.badge && (
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${colors.badgeBg}`}>
                        {colors.badge}
                      </span>
                    )}
                  </div>

                  {/* Center: Icon and Title */}
                  <div className="my-auto flex flex-col items-center">
                    <div className={`w-11 h-11 sm:w-13 sm:h-13 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-110 shadow-xs ${colors.iconBg}`}>
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                    </div>
                    <h3 className="mt-2 text-xs sm:text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors leading-tight line-clamp-2">
                      {sub.label}
                    </h3>
                  </div>

                  {/* Bottom: Action CTA */}
                  <div className="w-full flex items-center justify-between text-[10px] font-bold text-slate-400 group-hover:text-blue-600 transition-colors pt-1 border-t border-slate-100">
                    <span>{isLastActive ? 'Ativo' : 'Configurar'}</span>
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform text-slate-400 group-hover:text-blue-600" />
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        /* TELA PRINCIPAL DO MÓDULO SELECIONADO (ATUALIZA A TELA PRINCIPAL INTEIRA, SEM CARD SOBREPOSTO) */
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Header da Tela do Módulo com Botões de Voltar */}
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleBackToGrid}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all hover:-translate-x-0.5 cursor-pointer active:scale-98"
                title="Voltar para a grade de configurações (Esc)"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar aos Módulos</span>
              </button>
              
              <div className="h-6 w-px bg-slate-200 hidden sm:block" />
              
              <div className="flex items-center gap-2.5">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold shadow-xs ${getSubTabColors(activeSubTab).iconBg}`}>
                  <activeSubTabItem.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-slate-900">
                      {activeSubTabItem.label}
                    </h2>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      {activeSubTabItem.category}
                    </span>
                    {getSubTabColors(activeSubTab).badge && (
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${getSubTabColors(activeSubTab).badgeBg}`}>
                        {getSubTabColors(activeSubTab).badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    {activeSubTabItem.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleBackToGrid}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer text-xs font-bold shadow-2xs"
                title="Voltar para a grade de configurações (Esc)"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar</span>
              </button>
            </div>
          </div>

          {/* Sub-divisões se o módulo possuir */}
          {activeSubTabItem.subSections && activeSubTabItem.subSections.length > 1 && (
            <div className="no-print flex items-center gap-2 p-2 bg-slate-100/90 rounded-2xl border border-slate-200 overflow-x-auto custom-scrollbar">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider pl-2 shrink-0">
                Divisões:
              </span>
              {activeSubTabItem.subSections.map(sec => {
                const isSecActive = (activeSectionId || activeSubTabItem.subSections![0].id) === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSectionId(sec.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                      isSecActive ? 'bg-blue-600 text-white shadow-2xs' : 'bg-white text-slate-700 hover:bg-slate-200/70 border border-slate-200/80'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Conteúdo Central do Módulo */}
          <div className="space-y-6">

      {/* 0. CADASTROS DA EMPRESA (7 MÓDULOS) */}
      {activeSubTab.startsWith('cadastro_') && renderCadastroSubTabContent()}

      {/* 1. GERAL & ACADEMIA */}
      {activeSubTab === 'geral' && (
        <form onSubmit={handleSaveGymSettings} className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Dados Cadastrais da Academia ({formData.tradeName || formData.gymName || 'GL PRO FIT'})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Informações institucionais emitidas em contratos, recibos e canais de cobrança
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nome Fantasia (Exibição no Sistema)
                </label>
                <input
                  type="text"
                  value={formData.tradeName}
                  onChange={(e) => setFormData({ ...formData, tradeName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Razão Social Completa
                </label>
                <input
                  type="text"
                  value={formData.gymName}
                  onChange={(e) => setFormData({ ...formData, gymName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  CNPJ
                </label>
                <input
                  type="text"
                  value={formData.cnpj}
                  onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-mono text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Chave PIX Oficial (Recebimentos)
                </label>
                <input
                  type="text"
                  value={formData.pixKey}
                  onChange={(e) => setFormData({ ...formData, pixKey: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-mono text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Telefone / WhatsApp Comercial
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Endereço da Unidade
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="md:col-span-2 space-y-2 pt-2">
                <label className="block text-xs font-bold text-slate-700">
                  Logomarca da Empresa / Unidade (PNG, JPG, WEBP — máx. 2MB)
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  {formData.logoUrl ? (
                    <img
                      src={formData.logoUrl}
                      alt="Logomarca cadastrada"
                      className="h-14 w-auto max-w-[140px] rounded-xl object-contain border border-slate-200 bg-white p-1.5 shrink-0"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl border border-dashed border-slate-300 bg-white text-slate-400 flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6" />
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Anexar Logomarca</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleSettingsLogoUpload}
                          className="hidden"
                        />
                      </label>
                      {formData.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, logoUrl: '' }))}
                          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          Remover Logo
                        </button>
                      )}
                    </div>
                    {logoUploadError && (
                      <p className="text-[11px] font-semibold text-rose-600">{logoUploadError}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {onOpenAccountModal && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shrink-0">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Credenciais da Sua Conta ({currentUser?.email})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Altere o e-mail de login desta conta com confirmação obrigatória da senha atual.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAccountModal}
                className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-4 py-2.5 text-xs font-bold cursor-pointer shrink-0"
              >
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Alterar E-mail da Conta</span>
              </button>
            </div>
          )}

          {/* Card de Acesso Rápido ao Backup Manual */}
          <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/70 via-indigo-50/30 to-slate-50 p-5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shrink-0 shadow-xs">
                  <HardDrive className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Backup Manual do Aplicativo (Arquivo JSON)
                    </h3>
                    <span className="text-[10px] font-black uppercase bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                      Exportação
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Permite aos administradores gerar e baixar um arquivo JSON com todos os dados da academia (alunos, transações, treinos e cadastros).
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveSubTab('backup')}
                className="flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-xs shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Central de Backup JSON</span>
              </button>
            </div>
          </div>

          {/* Action Buttons for Geral */}
          <div className="flex items-center justify-between pt-2">
            {isMaster ? (
              <button
                type="button"
                onClick={onResetToDemo}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
              >
                <RotateCcw className="h-4 w-4 text-slate-500" />
                Restaurar Dados Padrão (Demo)
              </button>
            ) : <div />}

            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-blue-700 shadow-sm transition-all cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Salvar Dados da Academia
            </button>
          </div>
        </form>
      )}

      {/* 2. NOTIFICAÇÕES & ALERTAS PUSH */}
      {activeSubTab === 'notificacoes' && (
        <NotificacoesConfigView />
      )}

      {/* 3. USUÁRIOS & PERMISSÕES */}
      {activeSubTab === 'usuarios' && renderUsuariosManagementSection()}



      {/* 4. MIGRAÇÕES & IMPORTAÇÃO DE ARQUIVOS (IA GEMINI 3.5 FLASH) */}
      {activeSubTab === 'migracoes' && (
        <MigracoesConfigView
          students={students || []}
          plans={plans || []}
          currentUser={currentUser}
          onImportStudents={onImportStudents}
          onImportTransactions={onImportTransactions}
          onImportWorkouts={onImportWorkouts}
          onShowNotification={showNotification}
        />
      )}

      {/* 5. BACKUP MANUAL & EXPORTAÇÃO JSON (ÁREA DO ADMINISTRADOR) */}
      {activeSubTab === 'backup' && (
        <BackupManualConfigView
          currentUser={currentUser}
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
          onShowNotification={showNotification}
        />
      )}

      {/* DYNAMIC CONFIGURATION GROUPS (FOR ALL MODULES) */}
      {currentConfig && (
        <div className="space-y-6">
          {/* Header of Active Tab Module */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-bold">
                <activeSubTabItem.icon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {currentConfig.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {currentConfig.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={handleResetCurrentModuleConfig}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                title="Restaurar valores de fábrica deste módulo"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>Restaurar Padrões</span>
              </button>

              <button
                type="button"
                onClick={handleSaveCurrentModuleConfig}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-sm active:scale-98 cursor-pointer"
                title="Salvar alterações deste módulo"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Configurações</span>
              </button>
            </div>
          </div>

          {/* Groups list */}
          {filteredGroups.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-white border border-slate-200 text-slate-400 text-xs">
              Nenhum parâmetro encontrado para o filtro "{searchFilter}".
            </div>
          ) : (
            filteredGroups.map((group) => (
              <div key={group.id} className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-5 sm:p-6 space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    <span>{group.title}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {group.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 pt-1">
                  {group.fields.map((field) => (
                    <div 
                      key={field.id}
                      className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <label className="text-xs font-bold text-slate-800 block">
                            {field.label}
                          </label>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            {field.description}
                          </p>
                        </div>

                        {/* TOGGLE INPUT */}
                        {field.type === 'toggle' && (
                          <button
                            type="button"
                            onClick={() => handleFieldChange(group.id, field.id, !field.value)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                              field.value ? 'bg-blue-600' : 'bg-slate-300'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                                field.value ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        )}
                      </div>



                      {/* NUMBER INPUT */}
                      {field.type === 'number' && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="number"
                            value={field.value}
                            onChange={(e) => handleFieldChange(group.id, field.id, Number(e.target.value))}
                            className="w-32 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                          />
                          {field.unit && (
                            <span className="text-xs font-semibold text-slate-500 bg-slate-200/60 px-2 py-1 rounded-md">
                              {field.unit}
                            </span>
                          )}
                        </div>
                      )}

                      {/* SELECT INPUT */}
                      {field.type === 'select' && (
                        <div className="pt-1 space-y-2">
                          <select
                            value={field.value}
                            onChange={(e) => handleFieldChange(group.id, field.id, e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden cursor-pointer"
                          >
                            {field.options?.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          {/* Preview Interativo para Modo de Chamada da Turma */}
                          {field.id === 'modo_chamada_professor' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleFieldChange(group.id, field.id, 'dedao')}
                                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                  field.value === 'dedao'
                                    ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/30'
                                    : 'bg-white border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    <ThumbsUp className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
                                    <span>Sinal de Dedão</span>
                                  </span>
                                  {field.value === 'dedao' && (
                                    <span className="text-[9px] bg-emerald-600 text-white font-bold px-1.5 py-0.2 rounded-full">
                                      Ativo
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 mt-2">
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1">
                                    <ThumbsUp className="w-2.5 h-2.5 fill-white" /> Presença
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold flex items-center gap-1">
                                    <ThumbsDown className="w-2.5 h-2.5 fill-white" /> Falta
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-500 mt-1.5 leading-snug">
                                  Professor avalia com dedão pra cima (presença) ou pra baixo (falta).
                                </p>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleFieldChange(group.id, field.id, 'tradicional')}
                                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                  field.value === 'tradicional'
                                    ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/30'
                                    : 'bg-white border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Tradicional</span>
                                  </span>
                                  {field.value === 'tradicional' && (
                                    <span className="text-[9px] bg-blue-600 text-white font-bold px-1.5 py-0.2 rounded-full">
                                      Ativo
                                    </span>
                                  )}
                                </div>
                                <div className="mt-2">
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold inline-block">
                                    Confirmar Presença
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-500 mt-1.5 leading-snug">
                                  Botão clássico de check-in para marcar presença na turma.
                                </p>
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* TEXT INPUT */}
                      {field.type === 'text' && (
                        <div className="pt-1">
                          <input
                            type="text"
                            value={field.value}
                            onChange={(e) => handleFieldChange(group.id, field.id, e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}

          {/* Bottom Save Bar */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <span className="text-xs text-slate-500">
              Módulo ativo: <strong className="text-slate-800">{activeSubTabItem.label}</strong>
            </span>

            <button
              type="button"
              onClick={handleSaveCurrentModuleConfig}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-sm active:scale-98 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Alterações de {activeSubTabItem.label}</span>
            </button>
          </div>
        </div>
      )}

          </div>

          {/* Rodapé da Tela do Módulo com Botão de Voltar aos Módulos */}
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs mt-6">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="hidden sm:inline">Configurações sincronizadas em tempo real com o sistema GL PRO FIT.</span>
              <span className="sm:hidden">Sincronizado em tempo real.</span>
            </div>
            
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleBackToGrid}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-300 shadow-2xs transition-all active:scale-98 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar aos Módulos</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals for User Management */}
      <NovoUsuarioModal
        isOpen={isNovoUsuarioModalOpen}
        onClose={() => setIsNovoUsuarioModalOpen(false)}
        onAddUser={handleAddUser}
        empresasClientes={empresasClientes}
        currentUser={currentUser}
        defaultCargo={novoUsuarioDefaultCargo}
        activeCompanyId={activeEmpresaRecord?.id}
      />

      <EditarUsuarioModal
        isOpen={isEditarModalOpen}
        user={selectedUserToEdit}
        onClose={() => {
          setIsEditarModalOpen(false);
          setSelectedUserToEdit(null);
        }}
        onSaveUser={handleSaveEditedUser}
        empresasClientes={empresasClientes}
        currentUser={currentUser}
      />
    </div>
  );
};
