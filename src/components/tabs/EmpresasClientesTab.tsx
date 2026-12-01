import React, { useState } from 'react';
import { 
  Building2, 
  TrendingUp, 
  ShieldCheck, 
  ShieldAlert, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  Settings, 
  Users, 
  DollarSign, 
  Search, 
  Sliders, 
  Lock, 
  Unlock, 
  Check, 
  X, 
  Edit3, 
  Trash2, 
  Activity,
  Layers,
  Mail,
  Link2,
  Upload,
  AlertTriangle,
  KeyRound,
  Eye,
  EyeOff,
  Copy
} from 'lucide-react';
import { EmpresaCliente, EmpresasClientesSubTab, LinkedStudentInfo, Plan, Student, SystemUser, TabType } from '../../types';
import { formatCurrency, formatDate } from '../../utils';
import { isMasterAdminUser, MATRIX_COMPANY_ID, DEFAULT_EMPRESA_ALLOWED_MODULES } from '../../services/userService';
import { processCompanyLogoFile } from '../../lib/imageUpload';
import { EnviarLinkCadastroModal } from '../modals/EnviarLinkCadastroModal';

interface EmpresasClientesTabProps {
  subTab: EmpresasClientesSubTab;
  onSubTabChange: (sub: EmpresasClientesSubTab) => void;
  empresas: EmpresaCliente[];
  onAddEmpresa: (empresa: EmpresaCliente, initialPassword?: string) => Promise<void> | void;
  onUpdateEmpresa: (empresa: EmpresaCliente) => Promise<void> | void;
  onDeleteEmpresa: (id: string) => Promise<void> | void;
  onResendWelcomeEmail?: (empresa: EmpresaCliente) => Promise<void> | void;
  onSetEmpresaPassword?: (
    empresa: EmpresaCliente,
    password: string
  ) => Promise<{ ok: boolean; authUid?: string; alreadyExists?: boolean; message: string }>;
  activeCompanyId?: string;
  students?: Student[];
  plans?: Plan[];
  currentUser?: SystemUser | null;
  onOpenCadastroPreview?: (url: string) => void;
}

const ALL_MODULES: { id: TabType; label: string; category: string }[] = [
  { id: 'inicio', label: 'Início & Visão Geral', category: 'Geral' },
  { id: 'dashboards', label: 'Dashboards & BI', category: 'Gestão' },
  { id: 'clientes', label: 'Gestão de Clientes / Alunos', category: 'Operacional' },
  { id: 'professores', label: 'Professores & Folha de Ponto', category: 'Equipe' },
  { id: 'crm', label: 'CRM & Funil de Vendas', category: 'Comercial' },
  { id: 'agenda', label: 'Agenda & Turmas', category: 'Operacional' },
  { id: 'financeiro', label: 'Financeiro & DRE', category: 'Financeiro' },
  { id: 'relatorios', label: 'Relatórios Executivos', category: 'Gestão' },
  { id: 'configuracoes', label: 'Configurações da Unidade', category: 'Geral' },
  { id: 'whatsapp', label: 'WhatsApp & Atendimento', category: 'Comercial' },
  { id: 'pay', label: 'GL Profit Pay (Recorrência)', category: 'Financeiro' },
  { id: 'vendas', label: 'Vendas & PDV', category: 'Financeiro' },
  { id: 'estoque', label: 'Controle de Estoque', category: 'Operacional' },
  { id: 'comandas', label: 'Lanchonete da Empresa', category: 'Operacional' },
  { id: 'treino', label: 'Prescrição de Treinos', category: 'Técnico' },
  { id: 'bem_estar', label: 'Bem-Estar & Prontidão', category: 'Técnico' },
  { id: 'avaliacoes', label: 'Avaliações Físicas', category: 'Técnico' },
  { id: 'nutricao', label: 'Nutrição & Dietas', category: 'Técnico' }
];

export const INITIAL_EMPRESAS_CLIENTES: EmpresaCliente[] = [];

export const EmpresasClientesTab: React.FC<EmpresasClientesTabProps> = ({
  subTab,
  onSubTabChange,
  empresas,
  onAddEmpresa,
  onUpdateEmpresa,
  onDeleteEmpresa,
  onResendWelcomeEmail,
  onSetEmpresaPassword,
  activeCompanyId,
  students = [],
  plans = [],
  currentUser,
  onOpenCadastroPreview
}) => {
  const isMaster = isMasterAdminUser(currentUser);
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [editingEmpresa, setEditingEmpresa] = useState<EmpresaCliente | null>(null);
  const [managingModulesEmpresa, setManagingModulesEmpresa] = useState<EmpresaCliente | null>(null);
  const [viewingLinkedEmpresa, setViewingLinkedEmpresa] = useState<EmpresaCliente | null>(null);
  const [inviteEmpresaId, setInviteEmpresaId] = useState<string | null>(null);
  const [deletingEmpresaTarget, setDeletingEmpresaTarget] = useState<EmpresaCliente | null>(null);
  const [isDeletingEmpresa, setIsDeletingEmpresa] = useState(false);
  const [passwordModalEmpresa, setPasswordModalEmpresa] = useState<EmpresaCliente | null>(null);
  const [accessPassword, setAccessPassword] = useState('');
  const [showAccessPassword, setShowAccessPassword] = useState(true);
  const [isSettingPassword, setIsSettingPassword] = useState(false);
  const [passwordModalFeedback, setPasswordModalFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    alreadyExists?: boolean;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [isSavingEmpresa, setIsSavingEmpresa] = useState(false);
  const [initialPassword, setInitialPassword] = useState('');
  const [showInitialPassword, setShowInitialPassword] = useState(false);
  const [editModalPasswordError, setEditModalPasswordError] = useState<string | null>(null);
  const [editModalPasswordAlreadyExists, setEditModalPasswordAlreadyExists] = useState(false);

  const getLinkedStudentsForEmpresa = (emp: EmpresaCliente): LinkedStudentInfo[] => {
    const map = new Map<string, LinkedStudentInfo>();
    (emp.linkedStudents || []).forEach(item => {
      map.set(item.userId || item.email.toLowerCase(), item);
    });
    students
      .filter(s => s.empresaId === emp.id)
      .forEach(s => {
        const key = s.registeredUserId || s.email?.toLowerCase() || s.id;
        if (!map.has(key)) {
          map.set(key, {
            userId: s.registeredUserId || s.id,
            studentId: s.id,
            email: s.email,
            name: s.name,
            registeredAt: s.startDate || '',
            inviteId: s.inviteToken
          });
        }
      });
    return Array.from(map.values());
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Form State for New / Edit Empresa
  const [formData, setFormData] = useState({
    name: '',
    cnpj: '',
    ownerName: '',
    email: '',
    phone: '',
    planName: '',
    monthlyValue: 0,
    maxUsers: 10,
    dueDate: new Date().toISOString().slice(0, 10),
    notes: '',
    logoUrl: ''
  });

  const handleOpenNew = () => {
    setFormData({
      name: '',
      cnpj: '',
      ownerName: '',
      email: '',
      phone: '',
      planName: '',
      monthlyValue: 0,
      maxUsers: 10,
      dueDate: new Date().toISOString().slice(0, 10),
      notes: '',
      logoUrl: ''
    });
    setEditingEmpresa(null);
    setInitialPassword('');
    setShowInitialPassword(false);
    setEditModalPasswordError(null);
    setEditModalPasswordAlreadyExists(false);
    setLogoUploadError(null);
    setShowNewModal(true);
  };

  const generateStrongTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#';
    let pwd = 'GL';
    for (let i = 0; i < 8; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pwd;
  };

  const handleOpenPasswordModal = (emp: EmpresaCliente) => {
    setPasswordModalEmpresa(emp);
    setAccessPassword('');
    setShowAccessPassword(true);
    setPasswordModalFeedback(null);
  };

  const handleOpenEdit = (emp: EmpresaCliente) => {
    setEditingEmpresa(emp);
    setInitialPassword('');
    setShowInitialPassword(false);
    setEditModalPasswordError(null);
    setEditModalPasswordAlreadyExists(false);
    setFormData({
      name: emp.name,
      cnpj: emp.cnpj,
      ownerName: emp.ownerName,
      email: emp.email,
      phone: emp.phone,
      planName: emp.planName,
      monthlyValue: emp.monthlyValue,
      maxUsers: emp.maxUsers,
      dueDate: emp.dueDate,
      notes: emp.notes || '',
      logoUrl: emp.logoUrl || ''
    });
    setLogoUploadError(null);
    setShowNewModal(true);
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoUploadError(null);
    try {
      const optimizedLogo = await processCompanyLogoFile(file);
      setFormData(prev => ({ ...prev, logoUrl: optimizedLogo }));
    } catch (err: any) {
      setLogoUploadError(err?.message || 'Não foi possível carregar a imagem selecionada.');
    }
  };

  const handleSaveEmpresa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingEmpresa) return;
    const trimmedPassword = initialPassword.trim();
    if (trimmedPassword.length > 0 && trimmedPassword.length < 6) {
      setEditModalPasswordError('A senha deve conter no mínimo 6 caracteres.');
      return;
    }
    setEditModalPasswordError(null);
    setEditModalPasswordAlreadyExists(false);
    setIsSavingEmpresa(true);
    try {
      if (editingEmpresa) {
        const updated: EmpresaCliente = {
          ...editingEmpresa,
          name: formData.name.trim(),
          cnpj: formData.cnpj.trim(),
          ownerName: formData.ownerName.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          planName: formData.planName.trim(),
          monthlyValue: Number(formData.monthlyValue) || 0,
          maxUsers: Number(formData.maxUsers) || 10,
          dueDate: formData.dueDate,
          notes: formData.notes,
          logoUrl: formData.logoUrl.trim() || undefined
        };
        await onUpdateEmpresa(updated);
        if (trimmedPassword.length >= 6 && onSetEmpresaPassword) {
          const pwdRes = await onSetEmpresaPassword(updated, trimmedPassword);
          if (!pwdRes.ok) {
            setEditModalPasswordError(pwdRes.message);
            setEditModalPasswordAlreadyExists(Boolean(pwdRes.alreadyExists));
            return;
          }
        }
      } else {
        const newEmp: EmpresaCliente = {
          id: `emp-${Date.now()}`,
          name: formData.name.trim(),
          cnpj: formData.cnpj.trim(),
          ownerName: formData.ownerName.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          planName: formData.planName.trim(),
          monthlyValue: Number(formData.monthlyValue) || 0,
          status: 'ativo',
          dueDate: formData.dueDate,
          activatedAt: new Date().toISOString().slice(0, 10),
          allowedModules: [...DEFAULT_EMPRESA_ALLOWED_MODULES],
          maxUsers: Number(formData.maxUsers) || 25,
          notes: formData.notes,
          logoUrl: formData.logoUrl.trim() || undefined
        };
        await onAddEmpresa(newEmp, trimmedPassword || undefined);
      }
      setShowNewModal(false);
      setInitialPassword('');
    } finally {
      setIsSavingEmpresa(false);
    }
  };

  const canToggleEmpresaStatus = (emp: EmpresaCliente): boolean => {
    if (!isMaster) return false;
    if (emp.id === MATRIX_COMPANY_ID) return false;
    if (activeCompanyId && emp.id === activeCompanyId) return false;
    if (currentUser?.companyId && emp.id === currentUser.companyId) return false;
    if (currentUser?.empresaId && emp.id === currentUser.empresaId) return false;
    return true;
  };

  const toggleEmpresaStatus = async (emp: EmpresaCliente) => {
    if (!canToggleEmpresaStatus(emp)) {
      showToast('Ação restrita ao Administrador Master em empresas terceiras.');
      return;
    }
    const nextStatus = emp.status === 'ativo' ? 'bloqueado' : 'ativo';
    await onUpdateEmpresa({ ...emp, status: nextStatus });
  };

  const toggleModuleForEmpresa = (emp: EmpresaCliente, moduleId: TabType) => {
    const current = emp.allowedModules || [];
    const exists = current.includes(moduleId);
    const updatedModules = exists 
      ? current.filter(m => m !== moduleId)
      : [...current, moduleId];

    const updated: EmpresaCliente = {
      ...emp,
      allowedModules: updatedModules
    };
    onUpdateEmpresa(updated);
    setManagingModulesEmpresa(updated);
  };

  const filteredEmpresas = empresas.filter(e => 
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.cnpj.includes(searchTerm) ||
    e.ownerName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Cálculos do Dashboard B2B SaaS
  const totalEmpresas = empresas.length;
  const empresasAtivas = empresas.filter(e => e.status === 'ativo').length;
  const empresasBloqueadas = empresas.filter(e => e.status === 'bloqueado').length;
  const mrrTotal = empresas.filter(e => e.status === 'ativo').reduce((acc, e) => acc + e.monthlyValue, 0);
  const totalLicencas = empresas.filter(e => e.status === 'ativo').reduce((acc, e) => acc + e.maxUsers, 0);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      
      {/* Toast Notificação */}
      {toastMsg && (
        <div className="fixed top-6 right-6 z-50 rounded-2xl bg-slate-900 text-white px-5 py-3 text-xs font-bold shadow-2xl border border-slate-700 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Cabeçalho da Aba */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Building2 className="h-6 w-6 text-blue-600" />
            Empresas Clientes (B2B SaaS)
          </h1>
          <p className="text-sm text-slate-500">
            Controle central de contratos, ativações, licenciamento e liberação de funcionalidades por empresa cliente
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenNew}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nova Empresa Cliente
          </button>
        </div>
      </div>

      {/* Sub-abas Internas */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'dashboard', label: 'Dashboard de Operação B2B', icon: TrendingUp },
          { id: 'licencas', label: 'Licenças, Acessos & Módulos', icon: Settings }
        ].map(({ id, label, icon: Icon }) => {
          const isActive = subTab === id;
          return (
            <button
              key={id}
              onClick={() => onSubTabChange(id as EmpresasClientesSubTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* CONTEÚDO DA SUB-ABA: DASHBOARD */}
      {subTab === 'dashboard' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Cards de Métricas B2B */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider">Empresas Clientes</span>
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-3xl font-black text-slate-900">{totalEmpresas}</div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-emerald-600 font-bold">{empresasAtivas} ativas</span>
                <span className="text-slate-300">•</span>
                <span className="text-rose-600 font-bold">{empresasBloqueadas} bloqueadas</span>
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider">MRR B2B (Receita Mensal)</span>
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-emerald-600">{formatCurrency(mrrTotal)}</div>
              <p className="text-xs text-slate-500">Projeção anual: {formatCurrency(mrrTotal * 12)}</p>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider">Licenças Ativas Totais</span>
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <div className="text-3xl font-black text-slate-900">{totalLicencas} usuários</div>
              <p className="text-xs text-purple-600 font-semibold">Capacidade total contratada</p>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase tracking-wider">Taxa de Renovação</span>
                <ShieldCheck className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-3xl font-black text-slate-900">
                {totalEmpresas > 0 ? `${Math.round((empresasAtivas / totalEmpresas) * 100)}%` : '0%'}
              </div>
              <p className="text-xs text-slate-500 font-semibold">
                {totalEmpresas > 0 ? 'Baixo churn no trimestre' : 'Nenhum contrato ativo'}
              </p>
            </div>
          </div>

          {/* Resumo de Contratos Ativos */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <span>Visão Geral dos Contratos Ativos</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Empresa Cliente</th>
                    <th className="py-3 px-4">Plano SaaS</th>
                    <th className="py-3 px-4">Valor Mensal</th>
                    <th className="py-3 px-4">Licenças</th>
                    <th className="py-3 px-4">Módulos Liberados</th>
                    <th className="py-3 px-4 text-right">Status do Contrato</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {empresas.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 px-4 text-center">
                        <div className="max-w-md mx-auto space-y-2.5">
                          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
                          <div className="text-sm font-bold text-slate-700">Nenhuma empresa cliente cadastrada</div>
                          <p className="text-xs text-slate-500">
                            Os contratos B2B cadastrados são sincronizados em tempo real na nuvem.
                          </p>
                          <button
                            type="button"
                            onClick={handleOpenNew}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Cadastrar Primeira Empresa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    empresas.map((emp) => (
                      <tr key={emp.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{emp.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">CNPJ: {emp.cnpj} • Resp: {emp.ownerName}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{emp.planName}</td>
                        <td className="py-3 px-4 font-bold text-emerald-600">{formatCurrency(emp.monthlyValue)}</td>
                        <td className="py-3 px-4 font-mono">{emp.maxUsers} usuários</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold">
                            {emp.allowedModules?.length || 0} de {ALL_MODULES.length} módulos
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            emp.status === 'ativo'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {emp.status === 'ativo' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            {emp.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA SUB-ABA: LICENÇAS, ACESSOS & MÓDULOS */}
      {subTab === 'licencas' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Barra de Pesquisa */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar por nome da empresa, CNPJ ou responsável..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="text-xs text-slate-500 font-semibold">
              Exibindo {filteredEmpresas.length} de {empresas.length} empresas cadastradas
            </div>
          </div>

          {/* Cards de Empresas Clientes */}
          {filteredEmpresas.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {empresas.length === 0 ? 'Nenhuma empresa cliente cadastrada' : 'Nenhuma empresa encontrada para a busca'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {empresas.length === 0
                    ? 'Cadastre a primeira academia ou empresa parceira para gerenciar acessos, módulos e cobranças SaaS.'
                    : 'Tente outro termo de pesquisa por nome, CNPJ ou responsável.'}
                </p>
              </div>
              {empresas.length === 0 && (
                <button
                  type="button"
                  onClick={handleOpenNew}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nova Empresa Cliente</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredEmpresas.map((emp) => (
                <div key={emp.id} className="rounded-3xl bg-white border border-slate-200 shadow-xs p-6 space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {emp.logoUrl ? (
                          <img
                            src={emp.logoUrl}
                            alt={emp.name}
                            className="w-11 h-11 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                            <Building2 className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-slate-900 truncate">{emp.name}</h3>
                          <p className="text-xs text-slate-400 font-mono">CNPJ: {emp.cnpj}</p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold uppercase ${
                          emp.status === 'ativo'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {emp.status === 'ativo' ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          {emp.status}
                        </span>
                        {emp.welcomeEmailFailed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <AlertTriangle className="w-3 h-3" />
                            E-mail pendente
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Responsável</span>
                        <strong className="text-slate-800">{emp.ownerName}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Contato</span>
                        <span className="text-slate-700">{emp.phone}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Plano SaaS</span>
                        <strong className="text-blue-700">{emp.planName}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase font-bold">Valor / Licenças</span>
                        <strong className="text-emerald-600">{formatCurrency(emp.monthlyValue)} ({emp.maxUsers} usuais)</strong>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 flex items-center justify-between pt-1">
                      <span>Módulos Contratados e Liberados:</span>
                      <strong className="text-blue-700">{emp.allowedModules?.length || 0} de {ALL_MODULES.length} ativados</strong>
                    </div>

                    {(() => {
                      const linked = getLinkedStudentsForEmpresa(emp);
                      return (
                        <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3 py-2 text-xs">
                          <span className="text-emerald-900 font-semibold flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{linked.length} {linked.length === 1 ? 'aluno vinculado' : 'alunos vinculados'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setViewingLinkedEmpresa(emp)}
                            className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                          >
                            Ver e-mails & IDs
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Botões de Ação do Card */}
                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setManagingModulesEmpresa(emp)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 cursor-pointer transition-colors"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Configurar Módulos & Funcionalidades</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setInviteEmpresaId(emp.id)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200 cursor-pointer transition-colors"
                        title="Gerar link de cadastro de aluno vinculado automaticamente a esta empresa"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Link de Cadastro (Aluno)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenPasswordModal(emp)}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs border cursor-pointer transition-colors ${
                          emp.authProvisioned
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                            : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                        }`}
                        title="Definir ou criar senha de login exclusiva para esta empresa cliente"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>{emp.authProvisioned ? 'Acesso Configurado' : 'Definir Senha'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (onResendWelcomeEmail) {
                            onResendWelcomeEmail(emp);
                          } else {
                            showToast(`E-mail de acesso enviado para ${emp.email}.`);
                          }
                        }}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs border cursor-pointer transition-colors ${
                          emp.welcomeEmailFailed
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                        title="Enviar ou reenviar e-mail para definir senha de primeiro acesso da empresa cliente"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{emp.welcomeEmailFailed ? 'Reenviar e-mail' : 'Enviar Acesso por E-mail'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {canToggleEmpresaStatus(emp) && (
                        <button
                          type="button"
                          onClick={() => toggleEmpresaStatus(emp)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                            emp.status === 'ativo'
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                              : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs'
                          }`}
                          title={emp.status === 'ativo' ? 'Bloquear Acesso da Empresa' : 'Ativar Acesso da Empresa'}
                        >
                          {emp.status === 'ativo' ? 'Bloquear' : 'Ativar Acesso'}
                        </button>
                      )}

                      <button
                        onClick={() => handleOpenEdit(emp)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        title="Editar Dados do Contrato"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingEmpresaTarget(emp)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer transition-colors"
                        title="Excluir Empresa Cliente e Alunos Vinculados"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: NOVA / EDITAR EMPRESA CLIENTE */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 pb-8 p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4 shrink-0">
              <h3 className="text-base font-bold text-slate-900">
                {editingEmpresa ? 'Editar Contrato de Empresa Cliente' : 'Cadastrar Nova Empresa Cliente'}
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmpresa} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome da Empresa / Academia *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Arena Fitness Club"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">CNPJ *</label>
                  <input
                    type="text"
                    required
                    value={formData.cnpj}
                    onChange={(e) => setFormData(prev => ({ ...prev, cnpj: e.target.value }))}
                    placeholder="00.000.000/0001-00"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Responsável / Proprietário *</label>
                  <input
                    type="text"
                    required
                    value={formData.ownerName}
                    onChange={(e) => setFormData(prev => ({ ...prev, ownerName: e.target.value }))}
                    placeholder="Nome do gestor"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">E-mail Corporativo *</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="contato@empresa.com"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-bold text-indigo-950 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span>{editingEmpresa ? 'Senha de Acesso (opcional)' : 'Senha de Login (opcional)'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setInitialPassword(generateStrongTempPassword());
                          setShowInitialPassword(true);
                          setEditModalPasswordError(null);
                        }}
                        className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer shrink-0"
                      >
                        Gerar senha
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showInitialPassword ? 'text' : 'password'}
                        value={initialPassword}
                        onChange={(e) => {
                          setInitialPassword(e.target.value);
                          if (editModalPasswordError) setEditModalPasswordError(null);
                        }}
                        placeholder={editingEmpresa ? 'Definir/criar senha (mín. 6 caracteres)' : 'Mín. 6 caracteres'}
                        className="w-full rounded-xl border border-indigo-200 bg-white pl-3 pr-9 py-2 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowInitialPassword(v => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showInitialPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-[10px] text-indigo-800/80 leading-snug">
                      Vinculada exclusivamente a esta empresa no Firebase Auth.
                    </p>
                    {editModalPasswordError && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-800 space-y-1.5">
                        <p className="font-semibold">{editModalPasswordError}</p>
                        {editModalPasswordAlreadyExists && editingEmpresa && onResendWelcomeEmail && (
                          <button
                            type="button"
                            onClick={() => onResendWelcomeEmail(editingEmpresa)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Enviar Link de Redefinição</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Telefone / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(11) 99999-9999"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Plano SaaS</label>
                  <input
                    type="text"
                    value={formData.planName}
                    onChange={(e) => setFormData(prev => ({ ...prev, planName: e.target.value }))}
                    placeholder="Ex: Plano Enterprise"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Valor Mensal (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.monthlyValue}
                    onChange={(e) => setFormData(prev => ({ ...prev, monthlyValue: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono font-bold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Limite de Usuários</label>
                  <input
                    type="number"
                    value={formData.maxUsers}
                    onChange={(e) => setFormData(prev => ({ ...prev, maxUsers: parseInt(e.target.value) || 10 }))}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono font-bold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Logomarca da empresa (PNG, JPG, WEBP — máx. 2MB)
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  {formData.logoUrl ? (
                    <img
                      src={formData.logoUrl}
                      alt="Pré-visualização da logomarca"
                      className="w-16 h-16 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl border border-dashed border-slate-300 bg-white text-slate-400 flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Selecionar Imagem</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleLogoFileChange}
                          className="hidden"
                        />
                      </label>
                      {formData.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, logoUrl: '' }))}
                          className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={formData.logoUrl.startsWith('data:') ? '' : formData.logoUrl}
                      onChange={(e) => setFormData(prev => ({ ...prev, logoUrl: e.target.value }))}
                      placeholder="Ou informe a URL da imagem (opcional)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-[11px] focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                    {logoUploadError && (
                      <p className="text-[11px] font-semibold text-rose-600">{logoUploadError}</p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Vencimento da Mensalidade</label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEmpresa}
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isSavingEmpresa ? 'Salvando...' : (editingEmpresa ? 'Salvar Alterações' : 'Cadastrar Empresa')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: GESTÃO GRANULAR DE MÓDULOS E FUNCIONALIDADES */}
      {managingModulesEmpresa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-blue-600" />
                  <span>Funcionalidades Contratadas: {managingModulesEmpresa.name}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Marque ou desmarque os módulos que aparecerão para esta empresa cliente no sistema
                </p>
              </div>
              <button
                onClick={() => setManagingModulesEmpresa(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 p-3.5 rounded-2xl text-xs text-blue-900">
                <div>
                  <strong>Controle de Acesso Modular SaaS: </strong>
                  <span>{managingModulesEmpresa.allowedModules?.length || 0} de {ALL_MODULES.length} módulos habilitados.</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const all = ALL_MODULES.map(m => m.id);
                      const updated = { ...managingModulesEmpresa, allowedModules: all };
                      onUpdateEmpresa(updated);
                      setManagingModulesEmpresa(updated);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] hover:bg-blue-700 cursor-pointer"
                  >
                    Habilitar Todos
                  </button>
                  <button
                    onClick={() => {
                      const updated = { ...managingModulesEmpresa, allowedModules: [...DEFAULT_EMPRESA_ALLOWED_MODULES] };
                      onUpdateEmpresa(updated);
                      setManagingModulesEmpresa(updated);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-blue-300 text-blue-700 font-bold text-[10px] hover:bg-slate-50 cursor-pointer"
                  >
                    Padrão Empresa (9 módulos)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ALL_MODULES.map((mod) => {
                  const isChecked = managingModulesEmpresa.allowedModules?.includes(mod.id);
                  return (
                    <div
                      key={mod.id}
                      onClick={() => toggleModuleForEmpresa(managingModulesEmpresa, mod.id)}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer select-none ${
                        isChecked
                          ? 'border-blue-600 bg-blue-50/50 text-slate-900 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center border ${
                          isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'
                        }`}>
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div>
                          <span className="text-xs font-bold block">{mod.label}</span>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">{mod.category}</span>
                        </div>
                      </div>

                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isChecked ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {isChecked ? 'Liberado' : 'Bloqueado'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500">As alterações são aplicadas instantaneamente para a empresa.</span>
              <button
                onClick={() => setManagingModulesEmpresa(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer shadow-sm"
              >
                Concluir & Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ALUNOS VINCULADOS À EMPRESA (E-MAIL + USER ID) */}
      {viewingLinkedEmpresa && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 md:pt-12 pb-8 p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingLinkedEmpresa(null);
          }}
        >
          <div className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <span>Alunos Vinculados — {viewingLinkedEmpresa.name}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  E-mails e IDs de usuários registrados automaticamente via link de cadastro desta empresa
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingLinkedEmpresa(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[65vh] overflow-y-auto">
              {(() => {
                const linkedList = getLinkedStudentsForEmpresa(viewingLinkedEmpresa);
                if (linkedList.length === 0) {
                  return (
                    <div className="text-center py-8 space-y-3">
                      <Users className="w-9 h-9 text-slate-300 mx-auto" />
                      <div className="text-sm font-bold text-slate-700">
                        Nenhum aluno vinculado por link ainda
                      </div>
                      <p className="text-xs text-slate-500">
                        Gere e envie o link de cadastro desta empresa para vincular automaticamente os alunos que se registrarem.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const targetId = viewingLinkedEmpresa.id;
                          setViewingLinkedEmpresa(null);
                          setInviteEmpresaId(targetId);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Gerar Link desta Empresa</span>
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="space-y-2.5">
                    {linkedList.map((item, idx) => (
                      <div
                        key={`${item.userId}-${idx}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900">{item.name}</div>
                          <div className="text-slate-600 flex items-center gap-1.5 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span className="font-mono">{item.email}</span>
                          </div>
                        </div>
                        <div className="text-left sm:text-right">
                          <div className="font-mono text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded-md inline-block">
                            UID: {item.userId}
                          </div>
                          {item.registeredAt && (
                            <div className="text-[10px] text-slate-400 mt-1">
                              Vinculado em {new Date(item.registeredAt).toLocaleDateString('pt-BR')}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  const targetId = viewingLinkedEmpresa.id;
                  setViewingLinkedEmpresa(null);
                  setInviteEmpresaId(targetId);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Enviar Novo Link</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingLinkedEmpresa(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ENVIAR LINK DE CADASTRO PARA EMPRESA SELECIONADA */}
      <EnviarLinkCadastroModal
        isOpen={Boolean(inviteEmpresaId)}
        onClose={() => setInviteEmpresaId(null)}
        currentUser={currentUser}
        empresasClientes={empresas}
        plans={plans}
        preselectedEmpresaId={inviteEmpresaId || undefined}
        onOpenCadastroPreview={onOpenCadastroPreview}
      />

      {/* MODAL: CONFIRMAÇÃO DE EXCLUSÃO DE EMPRESA CLIENTE + ALUNOS VINCULADOS */}
      {deletingEmpresaTarget && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-16 p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingEmpresa) {
              setDeletingEmpresaTarget(null);
            }
          }}
        >
          <div className="w-full max-w-md rounded-3xl bg-white border border-rose-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-rose-100 bg-rose-50/80 px-6 py-4">
              <h3 className="text-base font-bold text-rose-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>Excluir Empresa Cliente</span>
              </h3>
              <button
                type="button"
                disabled={isDeletingEmpresa}
                onClick={() => setDeletingEmpresaTarget(null)}
                className="p-1.5 rounded-xl text-rose-400 hover:bg-rose-100 hover:text-rose-700 cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const linked = getLinkedStudentsForEmpresa(deletingEmpresaTarget);
              const previewNames = linked.slice(0, 3).map(s => s.name).filter(Boolean).join(', ');
              return (
                <div className="p-6 space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Empresa selecionada
                    </span>
                    <strong className="text-sm font-bold text-slate-900 block mt-0.5">
                      {deletingEmpresaTarget.name}
                    </strong>
                    {deletingEmpresaTarget.cnpj && (
                      <span className="text-[11px] text-slate-500 font-mono">
                        CNPJ: {deletingEmpresaTarget.cnpj}
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs text-rose-900 space-y-1.5">
                    <p className="font-bold leading-relaxed">
                      Atenção: ao remover esta empresa cliente, todos os alunos que estão vinculados a ela também serão removidos do sistema.
                    </p>
                    <p className="text-[11px] text-rose-800 leading-relaxed">
                      {linked.length > 0
                        ? `${linked.length} ${linked.length === 1 ? 'aluno vinculado' : 'alunos vinculados'} (${previewNames}${linked.length > 3 ? ` e mais ${linked.length - 3}` : ''}) serão excluídos permanentemente da aba Clientes, dos vínculos e dos acessos desta empresa.`
                        : 'Todos os vínculos, convites de cadastro e acessos associados a esta empresa também serão excluídos permanentemente.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={isDeletingEmpresa}
                      onClick={() => setDeletingEmpresaTarget(null)}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={isDeletingEmpresa}
                      onClick={async () => {
                        setIsDeletingEmpresa(true);
                        try {
                          await onDeleteEmpresa(deletingEmpresaTarget.id);
                          setDeletingEmpresaTarget(null);
                        } finally {
                          setIsDeletingEmpresa(false);
                        }
                      }}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isDeletingEmpresa ? 'Removendo...' : 'Confirmar Exclusão'}</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL: DEFINIR SENHA DE ACESSO EXCLUSIVA DA EMPRESA CLIENTE */}
      {passwordModalEmpresa && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-16 p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSettingPassword) {
              setPasswordModalEmpresa(null);
            }
          }}
        >
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-indigo-600 shrink-0" />
                <span>Acesso da Empresa Cliente</span>
              </h3>
              <button
                type="button"
                disabled={isSettingPassword}
                onClick={() => setPasswordModalEmpresa(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-200 cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!onSetEmpresaPassword || isSettingPassword) return;
                if (accessPassword.trim().length < 6) {
                  setPasswordModalFeedback({
                    type: 'error',
                    message: 'Informe uma senha com no mínimo 6 caracteres.'
                  });
                  return;
                }
                setIsSettingPassword(true);
                setPasswordModalFeedback(null);
                try {
                  const res = await onSetEmpresaPassword(passwordModalEmpresa, accessPassword.trim());
                  setPasswordModalFeedback({
                    type: res.ok ? 'success' : 'error',
                    message: res.message,
                    alreadyExists: res.alreadyExists
                  });
                } finally {
                  setIsSettingPassword(false);
                }
              }}
              className="p-6 space-y-4"
            >
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 space-y-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Empresa vinculada
                </span>
                <strong className="text-sm font-bold text-slate-900 block">
                  {passwordModalEmpresa.name}
                </strong>
                <div className="text-xs text-slate-600 flex items-center justify-between gap-2">
                  <span className="font-mono truncate">{passwordModalEmpresa.email}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(passwordModalEmpresa.email);
                      showToast('E-mail copiado!');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copiar</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    Senha de Login (mín. 6 caracteres)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAccessPassword(generateStrongTempPassword());
                      setShowAccessPassword(true);
                    }}
                    className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Gerar senha segura
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showAccessPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={accessPassword}
                      onChange={(e) => setAccessPassword(e.target.value)}
                      placeholder="Digite ou gere a senha de acesso"
                      className="w-full rounded-xl border border-slate-300 pl-3.5 pr-10 py-2 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAccessPassword(v => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showAccessPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {accessPassword && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(accessPassword);
                        showToast('Senha copiada para a área de transferência!');
                      }}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      title="Copiar senha"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  A credencial é gravada com criptografia no Firebase Authentication e vinculada exclusivamente ao perfil da empresa <strong>{passwordModalEmpresa.name}</strong>.
                </p>
              </div>

              {passwordModalFeedback && (
                <div
                  className={`rounded-2xl border px-4 py-3 text-xs space-y-2 ${
                    passwordModalFeedback.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-900'
                  }`}
                >
                  <p className="font-semibold leading-relaxed">{passwordModalFeedback.message}</p>
                  {passwordModalFeedback.alreadyExists && onResendWelcomeEmail && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onResendWelcomeEmail(passwordModalEmpresa);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Enviar Link de Redefinição de Senha</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSettingPassword}
                  onClick={() => setPasswordModalEmpresa(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={isSettingPassword || accessPassword.trim().length < 6}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isSettingPassword ? 'Provisionando...' : 'Criar Acesso com Senha'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
