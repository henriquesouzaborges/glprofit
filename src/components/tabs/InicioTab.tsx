import React, { useState, useMemo } from 'react';
import { 
  Users, 
  TrendingUp, 
  Bell, 
  HelpCircle, 
  Lightbulb, 
  UserPlus, 
  DollarSign, 
  Check, 
  Clock, 
  ShieldAlert, 
  Sparkles, 
  ChevronRight, 
  Gift, 
  MessageCircle, 
  Building2,
  ShieldCheck,
  Eye,
  EyeOff,
  Settings,
  Calendar,
  AlertTriangle,
  Dumbbell,
  ClipboardCheck,
  HeartPulse,
  Salad,
  Mail,
  User,
  Phone,
  FileText
} from 'lucide-react';
import { EmpresaCliente, Student, SystemUser } from '../../types';
import { GLProFitLogo } from '../GLProFitLogo';
import { hasTabPermission, isMasterAdminUser, isStudentRole, MATRIX_COMPANY_ID } from '../../services/userService';
import { 
  getPartnerSchoolLicenses, 
  calculateContractCountdown, 
  getLicenseForUser, 
  PartnerSchoolLicense 
} from '../../services/partnerSchoolLicenseService';

interface InicioTabProps {
  students?: Student[];
  empresasClientes?: EmpresaCliente[];
  transactions?: any[];
  onOpenNewStudent?: () => void;
  onOpenQuickSale?: () => void;
  onOpenNewOpportunity?: () => void;
  onNavigateToTab?: (tab: string) => void;
  onSelectStudent?: (student: Student) => void;
  currentUser?: SystemUser | null;
  onOpenAccountModal?: () => void;
}

export const InicioTab: React.FC<InicioTabProps> = ({
  students = [],
  empresasClientes = [],
  onNavigateToTab = (_tab: string) => {},
  currentUser,
  onOpenAccountModal
}) => {
  const [notificationRead, setNotificationRead] = useState(false);
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [previewSchoolId, setPreviewSchoolId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const isAdmin = isMasterAdminUser(currentUser);
  const isStudent = isStudentRole(currentUser?.role);
  const greetingName = currentUser?.name ? currentUser.name.split(' ')[0] : 'Bem-vindo';

  if (isStudent) {
    const cleanUserEmail = (currentUser?.email || '').trim().toLowerCase();
    const studentProfile = students.find(
      s =>
        (currentUser?.id && s.registeredUserId === currentUser.id) ||
        (cleanUserEmail && s.email?.trim().toLowerCase() === cleanUserEmail)
    );

    const studentCompanyId =
      studentProfile?.empresaId ||
      studentProfile?.companyId ||
      currentUser?.empresaId ||
      currentUser?.companyId;
    const studentCompany = empresasClientes.find(
      e =>
        (studentCompanyId && e.id === studentCompanyId) ||
        (currentUser?.id && e.linkedStudentIds?.includes(currentUser.id)) ||
        (e.linkedStudents || []).some(
          ls =>
            (currentUser?.id && ls.userId === currentUser.id) ||
            (cleanUserEmail && (ls.email || '').trim().toLowerCase() === cleanUserEmail)
        )
    ) || empresasClientes.find(e => Boolean(e.logoUrl));

    const displayName = studentProfile?.name || currentUser?.name || 'Aluno';
    const displayEmail = studentProfile?.email || currentUser?.email || '-';
    const displayPhone = studentProfile?.phone || currentUser?.phone || 'Não informado';
    const displayCompany = studentCompany?.name || studentProfile?.empresaName || currentUser?.empresaName || 'GL PRO FIT';
    const studentCompanyLogo = studentCompany?.logoUrl || '';
    const displayPlan = studentProfile?.planName || 'Sem Plano Definido';
    const displayStatus = studentProfile?.status || (currentUser?.active ? 'ativo' : 'inadimplente');
    const displayCode = studentProfile?.code || studentProfile?.enrollmentNumber || 'Ativa';

    const studentCards = [
      { id: 'treino', title: 'Treino do Dia', desc: 'Acesse sua ficha prescrita, séries e cronômetro de descanso', icon: Dumbbell, color: 'bg-blue-50 text-blue-600' },
      { id: 'agenda', title: 'Agenda', desc: 'Consulte o calendário da academia e a grade de horários das turmas', icon: Calendar, color: 'bg-emerald-50 text-emerald-600' },
      { id: 'avaliacoes', title: 'Avaliações Físicas', desc: 'Consulte suas avaliações físicas, bioimpedância e evolução corporal', icon: ClipboardCheck, color: 'bg-lime-50 text-lime-700' },
      { id: 'bem_estar', title: 'Bem-Estar & Prontidão', desc: 'Registre seu check-in diário de recuperação, sono e prontidão', icon: HeartPulse, color: 'bg-rose-50 text-rose-600' },
      { id: 'nutricao', title: 'Nutrição & Dietas', desc: 'Veja seu plano alimentar e metas diárias de hidratação', icon: Salad, color: 'bg-teal-50 text-teal-600' },
      { id: 'financeiro', title: 'Minhas Faturas', desc: 'Acompanhe o histórico das suas mensalidades e faturas em aberto', icon: DollarSign, color: 'bg-amber-50 text-amber-700' }
    ].filter(card => hasTabPermission(card.id, currentUser));

    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {studentProfile?.photoUrl || studentProfile?.photo || currentUser?.avatar ? (
              <img
                src={studentProfile?.photoUrl || studentProfile?.photo || currentUser?.avatar}
                alt={displayName}
                className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
                <User className="w-7 h-7" />
              </div>
            )}
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                Sistema Exclusivo do Aluno • {displayCompany}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mt-1.5">
                Meu Perfil — Olá, {greetingName}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Seus dados cadastrais e módulos liberados pela sua academia em um só lugar.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Bloco de Identidade Visual: Empresa Cliente em destaque (68px x 189px) + GL PRO FIT com 1/4 do tamanho (17px x 47.25px) */}
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              {studentCompanyLogo ? (
                <img
                  src={studentCompanyLogo}
                  alt={displayCompany}
                  className="h-[68px] w-auto max-w-[189px] object-contain rounded-lg select-none"
                  style={{ height: '68px', maxWidth: '189px' }}
                />
              ) : (
                <div
                  className="h-[68px] px-4 rounded-xl bg-white border border-slate-200 flex items-center justify-center select-none"
                  style={{ height: '68px', maxWidth: '189px' }}
                >
                  <span className="text-sm font-extrabold text-slate-900 tracking-tight truncate">
                    {displayCompany}
                  </span>
                </div>
              )}
              <div className="h-10 w-[1px] bg-slate-200"></div>
              <GLProFitLogo
                size="xs"
                theme="light"
                variant="official"
                className="h-[17px] w-auto max-w-[47.25px] object-contain opacity-90"
                style={{ height: '17px', width: 'auto', maxWidth: '47.25px' }}
              />
            </div>

            {onOpenAccountModal && (
              <button
                type="button"
                onClick={onOpenAccountModal}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0"
              >
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Alterar E-mail da Conta</span>
              </button>
            )}
          </div>
        </div>

        {/* Dados Cadastrais do Próprio Perfil */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">Dados do Meu Perfil</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                displayStatus === 'ativo'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                Matrícula: {displayStatus}
              </span>
              {(studentProfile?.consentLgpd || currentUser?.consentLgpd) && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  LGPD Aceita
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nome Completo</span>
              <p className="font-bold text-slate-900 mt-1">{displayName}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">E-mail de Acesso</span>
              <p className="font-semibold text-slate-800 mt-1 flex items-center gap-1.5 break-all">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {displayEmail}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Telefone / WhatsApp</span>
              <p className="font-semibold text-slate-800 mt-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {displayPhone}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Academia / Unidade</span>
              <p className="font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                {displayCompany}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Plano / Modalidade</span>
              <p className="font-semibold text-slate-800 mt-1 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {displayPlan}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Matrícula / Código</span>
              <p className="font-semibold text-slate-800 mt-1">
                #{displayCode}
                {studentProfile?.birthDate ? ` • Nasc.: ${studentProfile.birthDate.split('-').reverse().join('/')}` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Atalhos dos módulos liberados para o aluno */}
        {studentCards.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {studentCards.map((card) => {
              const CardIcon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onNavigateToTab(card.id)}
                  className="text-left rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group flex items-start gap-4"
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                    <CardIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-slate-900 group-hover:text-blue-700">
                        {card.title}
                      </h2>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{card.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const canAccessCrm = hasTabPermission('crm', currentUser);
  const canAccessAlunos = hasTabPermission('alunos', currentUser);
  const canAccessVendas = hasTabPermission('vendas', currentUser);

  // Dados 100% reais regulados com base na base cadastrada
  const activeStudentsCount = useMemo(() => {
    return students.filter(s => s.status === 'ativo').length;
  }, [students]);

  const overdueStudents = useMemo(() => {
    return students.filter(s => s.status === 'inadimplente');
  }, [students]);

  const lockedStudentsCount = useMemo(() => {
    return students.filter(s => s.status === 'trancado').length;
  }, [students]);

  const clientCompanies = useMemo(() => {
    return empresasClientes.filter(e => e.id !== MATRIX_COMPANY_ID);
  }, [empresasClientes]);

  const activeClientCompaniesCount = useMemo(() => {
    return clientCompanies.filter(e => e.status === 'ativo').length;
  }, [clientCompanies]);

  const blockedClientCompaniesCount = useMemo(() => {
    return clientCompanies.filter(e => e.status === 'bloqueado').length;
  }, [clientCompanies]);

  // Licença ativa para exibição do banner de contrato (apenas para empresas terceirizadas)
  const licenses = getPartnerSchoolLicenses();
  const previewLicense = previewSchoolId ? licenses.find(l => l.id === previewSchoolId) : null;
  const userLicense = getLicenseForUser(currentUser);
  
  // O banner de contrato NUNCA é exibido para o Administrador Master (GL PRO FIT ADM), 
  // exceto se ele acionar voluntariamente a simulação de pré-visualização
  const activeLicenseForBanner: PartnerSchoolLicense | null = previewLicense || (!isAdmin ? userLicense : null);

  const countdown = activeLicenseForBanner 
    ? calculateContractCountdown(activeLicenseForBanner.expirationDate)
    : { days: 0, hours: 0, minutes: 0, formattedDays: '00', formattedHours: '00', formattedMinutes: '00', isExpired: false, isUrgent: false };

  // Notificações operacionais reais
  const realNotifications = useMemo(() => {
    const list: Array<{ id: string; title: string; desc: string; date: string; tag: string; isAlert?: boolean }> = [];

    // Alerta de aluno inadimplente real
    if (overdueStudents.length > 0) {
      const firstOverdue = overdueStudents[0];
      list.push({
        id: 'notif-1',
        title: 'Mensalidade Pendente',
        desc: `${firstOverdue.name} está com mensalidade pendente de R$ ${(firstOverdue.pendingAmount || 169.90).toFixed(2).replace('.', ',')}. Régua de cobrança preventiva ativa.`,
        date: 'Hoje, 08:30',
        tag: 'Cobrança Financeira',
        isAlert: true
      });
    }

    // Alerta para o Administrador sobre empresas clientes com vencimento próximo ou expirado
    if (isAdmin) {
      const expiringCompany = clientCompanies.find(emp => {
        if (!emp.dueDate || emp.status !== 'ativo') return false;
        const cd = calculateContractCountdown(emp.dueDate);
        return cd.isUrgent || cd.isExpired;
      });
      if (expiringCompany) {
        const cd = calculateContractCountdown(expiringCompany.dueDate);
        list.push({
          id: `notif-empresa-${expiringCompany.id}`,
          title: cd.isExpired ? 'Licença de Empresa Cliente Vencida' : 'Licença de Empresa Cliente a Vencer',
          desc: cd.isExpired
            ? `O contrato da empresa cliente "${expiringCompany.name}" venceu em ${expiringCompany.dueDate.split('-').reverse().join('/')}.`
            : `O contrato da empresa cliente "${expiringCompany.name}" vence em ${cd.days} dia(s).`,
          date: 'Hoje',
          tag: 'Empresas Clientes',
          isAlert: true
        });
      }
    }

    // Aluno aniversariante
    const birthdayStudent = students.find(s => s.birthDate && s.birthDate.includes('-10-') || s.birthDate?.includes('-09-'));
    if (birthdayStudent) {
      list.push({
        id: 'notif-2',
        title: 'Aniversariante do Mês',
        desc: `${birthdayStudent.name} comemora aniversário neste mês! Envie um cupom ou mensagem de parabéns pelo WhatsApp.`,
        date: 'Hoje, 09:15',
        tag: 'Relacionamento & Retenção',
        isAlert: false
      });
    }

    return list;
  }, [overdueStudents, isAdmin, clientCompanies, students]);

  return (
    <div className="space-y-5">
      
      {/* 1. BARRA EXCLUSIVA DO ADMINISTRADOR: GESTÃO REAL DE EMPRESAS CLIENTES */}
      {isAdmin && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 shadow-2xs shrink-0">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Painel do Administrador Master
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  Acesso Ilimitado
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Gerencie licenças, contratos, módulos e acessos de{' '}
                <strong>
                  {clientCompanies.length} {clientCompanies.length === 1 ? 'Empresa Cliente' : 'Empresas Clientes'}
                </strong>
                {clientCompanies.length > 0 && (
                  <span className="text-slate-400">
                    {' '}• {activeClientCompaniesCount} {activeClientCompaniesCount === 1 ? 'ativa' : 'ativas'}
                    {blockedClientCompaniesCount > 0
                      ? ` • ${blockedClientCompaniesCount} ${blockedClientCompaniesCount === 1 ? 'bloqueada' : 'bloqueadas'}`
                      : ''}
                  </span>
                )}
                .
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {previewSchoolId && (
              <button
                type="button"
                onClick={() => setPreviewSchoolId(null)}
                className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer hover:bg-slate-50"
                title="Encerrar pré-visualização"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Encerrar Simulação</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigateToTab('empresas_clientes')}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Gerenciar Empresas Clientes</span>
            </button>
          </div>
        </div>
      )}

      {/* Banner de Aviso quando Simulação está ativa para o administrador */}
      {previewSchoolId && previewLicense && (
        <div className="rounded-xl bg-amber-500 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-between shadow-xs">
          <span className="flex items-center gap-2">
            <Eye className="w-4 h-4" />
            Modo de Simulação Ativo: Visualizando o Início como escola parceira <strong>"{previewLicense.schoolName}"</strong>
          </span>
          <button
            onClick={() => setPreviewSchoolId(null)}
            className="underline hover:opacity-80 cursor-pointer"
          >
            Sair do modo de simulação
          </button>
        </div>
      )}

      {/* 2. BANNER DE VENCIMENTO DE CONTRATO (EXIBIDO APENAS PARA ESCOLAS PARCEIRAS COM AVISO ATIVO) */}
      {activeLicenseForBanner && activeLicenseForBanner.isWarningBannerActive && (
        <div className="rounded-xl border border-red-200 bg-white p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-slate-700">
            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-red-600" />
              Seu contrato vence em
            </span>
            
            <div className="flex items-center gap-3 font-mono">
              <div className="flex flex-col items-center leading-none">
                <span className="text-base sm:text-lg font-extrabold text-red-600">
                  {countdown.formattedDays}
                </span>
                <span className="text-[10px] text-slate-500 font-sans font-medium">Dias</span>
              </div>
              <div className="flex flex-col items-center leading-none">
                <span className="text-base sm:text-lg font-extrabold text-red-600">
                  {countdown.formattedHours}
                </span>
                <span className="text-[10px] text-slate-500 font-sans font-medium">Horas</span>
              </div>
              <div className="flex flex-col items-center leading-none">
                <span className="text-base sm:text-lg font-extrabold text-red-600">
                  {countdown.formattedMinutes}
                </span>
                <span className="text-[10px] text-slate-500 font-sans font-medium">Minutos</span>
              </div>
            </div>

            <span className="hidden lg:inline text-slate-600 pl-2 border-l border-slate-200 text-xs">
              {activeLicenseForBanner.customWarningMessage || 'Evite a perda dos benefícios e interrupção do acesso ao sistema.'}
            </span>
          </div>

          <button
            onClick={() => setShowRenewModal(true)}
            className="w-full md:w-auto px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>RENOVAR AGORA</span>
          </button>
        </div>
      )}

      {/* 3. SAUDAÇÃO */}
      <div className="sticky top-0 z-10 -mx-3 -mt-3 sm:-mx-5 sm:-mt-5 md:-mx-6 md:-mt-6 px-3 sm:px-5 md:px-6 py-2.5 bg-slate-100/95 backdrop-blur-xs border-b border-slate-200/80 flex items-center justify-between gap-3 shadow-2xs mb-2">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          Bom dia, {greetingName}.
        </h1>
      </div>

      {/* 4. GRID PRINCIPAL: CARDS COM NÚMEROS REAIS & NOTIFICAÇÕES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Coluna Esquerda: Estatísticas Reais */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* CLIENTES ATIVOS (NÚMERO REAL REGULADO) */}
          <div 
            onClick={() => onNavigateToTab('clientes')}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300 transition-colors group"
          >
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span className="flex items-center gap-1.5">
                CLIENTES ATIVOS
                <span title="Clientes ativos com matrícula e contrato regular">
                  <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
                </span>
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Regular
              </span>
            </div>
            
            <div className="mt-3 flex items-center justify-between">
              {/* NÚMERO REAL: Mostra a quantidade real de clientes ativos cadastrados */}
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">
                  {activeStudentsCount}
                </span>
                <span className="text-xs text-slate-400 font-semibold">
                  de {students.length} matriculados
                </span>
              </div>
              <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
              <span>{overdueStudents.length} pendente • {lockedStudentsCount} trancado</span>
              <span className="text-blue-600 font-bold group-hover:underline flex items-center">
                Ver clientes <ChevronRight className="h-3 w-3" />
              </span>
            </div>
          </div>

          {/* NOVOS CLIENTES */}
          <div 
            onClick={() => onNavigateToTab('clientes')}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-emerald-300 transition-colors group"
          >
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>BASE DE CLIENTES</span>
              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                Total
              </span>
            </div>
            
            <div className="mt-3 flex items-center justify-between">
              <span className="text-3xl font-black text-slate-900">
                {students.length}
              </span>
              <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
              <span>Cadastrados no sistema</span>
              <span className="text-emerald-600 font-bold group-hover:underline flex items-center">
                Ver matrículas <ChevronRight className="h-3 w-3" />
              </span>
            </div>
          </div>
        </div>

        {/* Coluna Direita: Notificações Reais do Sistema */}
        <div className="lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-600" />
                  NOTIFICAÇÕES OPERACIONAIS ({realNotifications.length})
                </span>
                <button 
                  onClick={() => onNavigateToTab('relatorios')}
                  className="text-xs font-bold text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
                >
                  Ver relatórios
                </button>
              </div>

              {!notificationRead && realNotifications.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {realNotifications.map(notif => (
                    <div key={notif.id} className="flex items-start gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        notif.isAlert ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                      }`}>
                        {notif.isAlert ? <AlertTriangle className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                      </div>
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center justify-between">
                          <h5 className="text-xs font-extrabold text-slate-900">{notif.title}</h5>
                          <span className="text-[10px] text-slate-400 font-mono">{notif.date}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed font-normal">
                          {notif.desc}
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {notif.tag}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-end pt-1">
                    <button
                      onClick={() => setNotificationRead(true)}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-900 transition-colors cursor-pointer"
                    >
                      Marcar todas como lidas
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-8 text-center py-6 text-slate-400 text-xs">
                  <Check className="h-6 w-6 text-emerald-500 mx-auto mb-2" />
                  Todas as notificações principais foram visualizadas.
                </div>
              )}
            </div>

            {/* Status do Sistema em Tempo Real */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Servidor & Banco de Dados em Nuvem Online</span>
              </div>
              <span className="text-slate-400 font-medium">Sincronização Ativa</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. BANNERS INFERIORES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Novidades Banner (8 cols) */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 text-white shadow-xs overflow-hidden relative">
          <div className="flex items-center gap-2 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            NOVIDADES GL PRO FIT
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
                SUAS LOCAÇÕES RECORRENTES
              </h2>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                Agora você pode automatizar a locação de quadras, estúdios, salas de pilates e armários diretamente pela agenda com cobrança recorrente no cartão!
              </p>
              <button
                onClick={() => onNavigateToTab('agenda')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition-colors shadow-xs cursor-pointer"
              >
                Conhecer Locações na Agenda
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="hidden sm:block">
              <div className="rounded-lg bg-slate-800/80 border border-slate-700/80 p-3 shadow-lg backdrop-blur-xs text-xs space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Agenda de Locação</span>
                  <span className="text-emerald-400 font-bold">R$ 150,00 / hora</span>
                </div>
                <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
                  <div className="h-full bg-blue-500 w-3/4"></div>
                </div>
                <div className="text-[10px] text-slate-400 flex justify-between">
                  <span>Quadra Poliesportiva / Box</span>
                  <span>14h - 18h Reservado</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Indique e Ganhe Banner (4 cols) */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-gradient-to-br from-blue-50 via-white to-red-50 p-6 shadow-xs flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-blue-900 text-xs font-black tracking-wider">
                <span className="font-mono text-blue-900">GL PRO FIT</span>
              </div>
              <Gift className="h-5 w-5 text-red-600" />
            </div>

            <h3 className="text-lg font-black text-slate-900 tracking-tight leading-snug">
              INDIQUE E GANHE
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Indique outros donos de academia ou personais e ganhe mensalidades gratuitas e créditos de comissão no GL Profit Pay.
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  navigator.clipboard.writeText(window.location.origin).catch(() => {});
                }
                showToast("Link de indicação copiado! Compartilhe com outros gestores esportivos.");
              }}
              className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              Indicar Academia
            </button>
            <div className="h-8 w-8 rounded-full bg-red-100 text-red-700 flex items-center justify-center">
              <MessageCircle className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE RENOVAÇÃO DE CONTRATO (QUANDO ACIONADO PELA ESCOLA PARCEIRA) */}
      {showRenewModal && activeLicenseForBanner && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 md:pt-12 pb-8 p-3 sm:p-4 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-2.5 text-red-600 border-b border-slate-100 pb-3">
              <ShieldAlert className="h-5 w-5" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Renovação de Licença • {activeLicenseForBanner.schoolName}
                </h2>
                <span className="text-[10px] text-slate-400">GL PRO FIT Enterprise Partner</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              A licença de uso do sistema para <strong>{activeLicenseForBanner.schoolName}</strong> está no período de renovação. Garanta a continuidade dos acessos ao sistema, app do aluno e financeiro.
            </p>

            <div className="rounded-xl bg-blue-50 p-4 border border-blue-100 text-xs space-y-2">
              <div className="flex justify-between font-bold text-slate-800">
                <span>{activeLicenseForBanner.planName}</span>
                <span className="text-blue-900 font-black">
                  R$ {activeLicenseForBanner.planPrice.toFixed(2).replace('.', ',')} / mês
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Chave PIX de Renovação: <strong className="text-slate-800">{activeLicenseForBanner.pixKey || 'glprofit.adm@gmail.com'}</strong>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowRenewModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Lembrar depois
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRenewModal(false);
                  showToast('Solicitação de renovação enviada para o administrador! Em breve você receberá a confirmação.');
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                Confirmar Renovação
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-xs font-bold shadow-2xl border border-slate-700">
          {toastMsg}
        </div>
      )}
    </div>
  );
};
