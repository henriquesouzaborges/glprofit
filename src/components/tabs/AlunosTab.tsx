import React, { useMemo, useState } from 'react';
import { 
  Users, 
  User,
  Search, 
  Plus, 
  Filter, 
  MessageSquare, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ChevronRight,
  Phone,
  Mail,
  Download,
  MoreVertical,
  Link2,
  Building2,
  Trash2,
  SlidersHorizontal
} from 'lucide-react';
import { 
  CompanyPaymentMethod,
  CompanyService,
  EmpresaCliente,
  FinancialTransaction, 
  PhysicalAssessmentData, 
  Plan, 
  Product, 
  Student, 
  StudentContract,
  StudentStatus, 
  SystemUser, 
  TabType,
  WellnessCheckin, 
  WorkoutPlan 
} from '../../types';
import { formatCurrency, formatDate, sendWhatsAppMessage } from '../../utils';
import { FichaCompletaAlunoView } from './alunos/FichaCompletaAlunoView';
import { EnviarLinkCadastroModal } from '../modals/EnviarLinkCadastroModal';
import { GerenciarModulosAlunoModal } from '../modals/GerenciarModulosAlunoModal';
import { isCompanyScopedUser, resolveActiveEmpresaForUser } from '../../services/studentInviteService';
import { resolveStudentPlan } from '../../services/studentService';

interface AlunosTabProps {
  students: Student[];
  plans?: Plan[];
  products?: Product[];
  companyServices?: CompanyService[];
  paymentMethods?: CompanyPaymentMethod[];
  studentContracts?: StudentContract[];
  onOpenNewStudent: () => void;
  onSelectStudent?: (student: Student) => void;
  transactions?: FinancialTransaction[];
  workouts?: WorkoutPlan[];
  checkins?: WellnessCheckin[];
  assessments?: PhysicalAssessmentData[];
  onUpdateStudentStatus?: (studentId: string, status: StudentStatus) => void;
  onSettleStudentPayment?: (studentId: string) => void;
  onNavigateToTab?: (tab: string) => void;
  initialSelectedStudent?: Student | null;
  onUpdateStudent?: (student: Student) => void;
  onAddSaleTransaction?: (transaction: FinancialTransaction, updatedStudent?: Student) => void;
  currentUser?: SystemUser | null;
  empresasClientes?: EmpresaCliente[];
  gymName?: string;
  onOpenCadastroPreview?: (url: string) => void;
  onDeleteStudent?: (student: Student) => Promise<void> | void;
  onUpdateStudentModules?: (student: Student, allowedModules: TabType[]) => Promise<void> | void;
}

export const AlunosTab: React.FC<AlunosTabProps> = ({
  students,
  plans = [],
  products = [],
  companyServices = [],
  paymentMethods = [],
  studentContracts = [],
  onOpenNewStudent,
  onSelectStudent,
  transactions = [],
  workouts = [],
  checkins,
  assessments,
  onUpdateStudentStatus,
  onSettleStudentPayment,
  onNavigateToTab,
  initialSelectedStudent,
  onUpdateStudent,
  onAddSaleTransaction,
  currentUser,
  empresasClientes = [],
  gymName,
  onOpenCadastroPreview,
  onDeleteStudent,
  onUpdateStudentModules
}) => {
  const [selectedStudentForFullView, setSelectedStudentForFullView] = useState<Student | null>(initialSelectedStudent || null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [companyFilter, setCompanyFilter] = useState<string>('todas');
  const [isInviteLinkModalOpen, setIsInviteLinkModalOpen] = useState(false);
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null);
  const [managingModulesStudent, setManagingModulesStudent] = useState<Student | null>(null);

  const companyLocked = isCompanyScopedUser(currentUser, empresasClientes);
  const activeCompany = useMemo(
    () => resolveActiveEmpresaForUser(currentUser, empresasClientes, gymName),
    [currentUser, empresasClientes, gymName]
  );

  const companyStudents = useMemo(() => {
    if (!companyLocked) return students;
    return students.filter((s) => {
      if (s.empresaId && s.empresaId === activeCompany.id) return true;
      if (
        activeCompany.empresaRecord?.linkedStudents?.some(
          (ls) =>
            (s.registeredUserId && ls.userId === s.registeredUserId) ||
            (s.email && ls.email.toLowerCase() === s.email.toLowerCase()) ||
            ls.studentId === s.id
        )
      ) {
        return true;
      }
      return false;
    });
  }, [students, companyLocked, activeCompany]);

  // Se houver um aluno selecionado para visualização completa, exibe a Nova Tela Central
  if (selectedStudentForFullView) {
    const currentStudent = students.find(s => s.id === selectedStudentForFullView.id) || selectedStudentForFullView;
    return (
      <FichaCompletaAlunoView
        student={currentStudent}
        plans={plans}
        products={products}
        companyServices={companyServices}
        paymentMethods={paymentMethods}
        studentContracts={studentContracts}
        onBack={() => {
          setSelectedStudentForFullView(null);
        }}
        transactions={transactions}
        workouts={workouts}
        checkins={checkins}
        assessments={assessments}
        onUpdateStudentStatus={onUpdateStudentStatus || (() => {})}
        onSettleStudentPayment={onSettleStudentPayment || (() => {})}
        onNavigateToTab={onNavigateToTab}
        onUpdateStudent={onUpdateStudent}
        onAddSaleTransaction={onAddSaleTransaction}
      />
    );
  }

  const filteredStudents = companyStudents.filter(student => {
    const matchesSearch = 
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      student.cpf.includes(search) ||
      student.code.includes(search) ||
      student.phone.includes(search) ||
      (student.email && student.email.toLowerCase().includes(search.toLowerCase())) ||
      (student.empresaName && student.empresaName.toLowerCase().includes(search.toLowerCase()));

    const matchesCompany =
      companyLocked ||
      companyFilter === 'todas' ||
      student.empresaId === companyFilter;

    if (!matchesCompany) return false;
    if (statusFilter === 'todos') return matchesSearch;
    return matchesSearch && student.status === statusFilter;
  });

  const getStatusBadge = (status: StudentStatus) => {
    switch (status) {
      case 'ativo':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/60 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
            Ativo
          </span>
        );
      case 'inadimplente':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200/60 px-2.5 py-0.5 text-xs font-medium text-rose-700">
            <AlertCircle className="h-3 w-3 text-rose-600" />
            Inadimplente
          </span>
        );
      case 'trancado':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/60 px-2.5 py-0.5 text-xs font-medium text-amber-700">
            <Clock className="h-3 w-3 text-amber-600" />
            Trancado
          </span>
        );
      case 'cancelado':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            Cancelado
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5 flex-wrap">
            <Users className="h-5 w-5 text-blue-600" />
            <span>Gestão de Alunos</span>
            {companyLocked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                <Building2 className="h-3.5 w-3.5" />
                {activeCompany.name}
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-500">
            Cadastros, contratos, situação cadastral e fichas técnicas ({companyStudents.length} {companyStudents.length === 1 ? 'aluno vinculado' : 'alunos cadastrados'})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              const csvData = companyStudents.map(s => `${s.code},${s.name},${s.cpf},${s.phone},${s.planName},${s.status},${s.empresaName || 'Matriz'}`).join('\n');
              const blob = new Blob([`Matrícula,Nome,CPF,Telefone,Plano,Status,Empresa\n${csvData}`], { type: 'text/csv' });
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `alunos-glprofit-${new Date().toISOString().slice(0, 10)}.csv`;
              a.click();
            }}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
          >
            <Download className="h-4 w-4 text-slate-400" />
            Exportar CSV
          </button>

          <button
            id="btn-enviar-link-cadastro-aluno"
            type="button"
            onClick={() => setIsInviteLinkModalOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors shadow-xs cursor-pointer"
          >
            <Link2 className="h-4 w-4 text-emerald-600" />
            <span>Enviar Link de Cadastro</span>
          </button>

          <button
            onClick={onOpenNewStudent}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Cadastrar Novo Aluno
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, e-mail, CPF, código ou empresa..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 transition-colors"
            />
          </div>

          {!companyLocked && empresasClientes.length > 0 && (
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="w-full sm:w-auto rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-hidden cursor-pointer"
            >
              <option value="todas">Todas as Empresas</option>
              {empresasClientes.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {[
            { id: 'todos', label: `Todos (${companyStudents.length})` },
            { id: 'ativo', label: `Ativos (${companyStudents.filter(s => s.status === 'ativo').length})` },
            { id: 'inadimplente', label: `Inadimplentes (${companyStudents.filter(s => s.status === 'inadimplente').length})` },
            { id: 'trancado', label: `Trancados (${companyStudents.filter(s => s.status === 'trancado').length})` }
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setStatusFilter(pill.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === pill.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Students Data Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Aluno</th>
                <th className="py-3 px-4">Contato</th>
                <th className="py-3 px-4">Plano Contratado</th>
                <th className="py-3 px-4">Vencimento</th>
                <th className="py-3 px-4">Situação</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student) => (
                  <tr 
                    key={student.id} 
                    className="hover:bg-slate-50 transition-colors group"
                  >
                    {/* Student Info */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {student.photo ? (
                          <img
                            src={student.photo}
                            alt={student.name}
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                              const sibling = (e.target as HTMLElement).nextElementSibling;
                              if (sibling) (sibling as HTMLElement).style.display = 'flex';
                            }}
                            className="h-9 w-9 rounded-full object-cover border border-slate-200 shadow-xs"
                          />
                        ) : null}
                        <div className={`h-9 w-9 rounded-full bg-slate-800 text-slate-200 border border-slate-300 flex items-center justify-center shrink-0 ${student.photo ? 'hidden' : 'flex'}`}>
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <div 
                            onClick={() => {
                              setSelectedStudentForFullView(student);
                              onSelectStudent?.(student);
                            }}
                            className="font-semibold text-slate-900 hover:text-blue-600 cursor-pointer"
                            title="Abrir Ficha Completa 360°"
                          >
                            {student.name}
                          </div>
                          <div className="text-xs text-slate-400 font-mono flex flex-wrap items-center gap-1.5">
                            <span>Cód: {student.code} • CPF: {student.cpf}</span>
                            {student.empresaName && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 text-[10px] font-sans font-bold text-blue-700">
                                <Building2 className="h-2.5 w-2.5" />
                                {student.empresaName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="py-3 px-4">
                      <div className="text-xs text-slate-700 font-medium flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-400" />
                        {student.phone}
                      </div>
                      <div className="text-xs text-slate-400 truncate max-w-[180px] flex items-center gap-1">
                        <Mail className="h-3 w-3 text-slate-400" />
                        {student.email}
                      </div>
                    </td>

                    {/* Plan */}
                    <td className="py-3 px-4">
                      {(() => {
                        const resolvedPlan = resolveStudentPlan(student, plans);
                        const cycleLabel = resolvedPlan.billingCycle === 'diaria' ? 'dia' : resolvedPlan.billingCycle;
                        return (
                          <>
                            <div className="font-medium text-slate-900 text-xs">
                              {resolvedPlan.hasPlan ? resolvedPlan.planName : 'Sem Plano Definido'}
                            </div>
                            <div className="text-xs text-slate-500 font-medium">
                              {resolvedPlan.hasPlan
                                ? `${formatCurrency(resolvedPlan.planPrice)} / ${cycleLabel}`
                                : 'Nenhum plano cadastrado'}
                            </div>
                          </>
                        );
                      })()}
                    </td>

                    {/* Due Date */}
                    <td className="py-3 px-4">
                      <div className="text-xs font-medium text-slate-800">
                        {formatDate(student.dueDate)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Último acesso: {student.lastAccess || 'Sem registro'}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      {getStatusBadge(student.status)}
                      {student.pendingAmount > 0 && (
                        <div className="text-[11px] font-medium text-rose-600 mt-1">
                          Pendente: {formatCurrency(student.pendingAmount)}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            const message = student.status === 'inadimplente'
                              ? `Olá ${student.name}, tudo bem? Notamos que sua mensalidade de ${formatCurrency(student.pendingAmount)} na GL PRO FIT está em aberto. Podemos enviar a chave PIX para regularização?`
                              : `Olá ${student.name}, passando para desejar ótimos treinos na GL PRO FIT! Conte conosco para o que precisar.`;
                            sendWhatsAppMessage(student.phone, message, student.name, student.id);
                          }}
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-emerald-600 transition-colors"
                          title="Abrir Contato no WhatsApp Interno"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>



                        {onUpdateStudentModules && (
                          <button
                            type="button"
                            onClick={() => setManagingModulesStudent(student)}
                            className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50 hover:text-indigo-800 hover:border-indigo-300 transition-all shadow-xs cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                            title="Gerenciar Módulos Disponíveis para este Aluno"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
                            <span>Módulos</span>
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setSelectedStudentForFullView(student);
                            onSelectStudent?.(student);
                          }}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-all shadow-xs cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                          title="Abrir Tela Central da Ficha do Aluno"
                        >
                          <FileText className="h-3.5 w-3.5 text-blue-600" />
                          <span>Ficha</span>
                        </button>

                        {onDeleteStudent && (
                          confirmDeleteStudentId === student.id ? (
                            <div className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 shadow-xs">
                              <button
                                type="button"
                                disabled={deletingStudentId === student.id}
                                onClick={async () => {
                                  setDeletingStudentId(student.id);
                                  try {
                                    await onDeleteStudent(student);
                                  } finally {
                                    setDeletingStudentId(null);
                                    setConfirmDeleteStudentId(null);
                                  }
                                }}
                                className="text-[11px] font-bold text-rose-700 hover:underline cursor-pointer px-1 disabled:opacity-50"
                              >
                                {deletingStudentId === student.id ? 'Excluindo...' : 'Confirmar'}
                              </button>
                              <button
                                type="button"
                                disabled={deletingStudentId === student.id}
                                onClick={() => setConfirmDeleteStudentId(null)}
                                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer px-1 disabled:opacity-50"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStudentId(student.id)}
                              className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 transition-all shadow-xs cursor-pointer active:scale-95"
                              title="Remover / Excluir Aluno"
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                              <span>Excluir</span>
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-slate-400">
                    {companyStudents.length === 0 ? (
                      <div className="max-w-md mx-auto space-y-2.5">
                        <Users className="w-9 h-9 text-slate-300 mx-auto" />
                        <div className="text-sm font-bold text-slate-700">Nenhum aluno cadastrado no sistema</div>
                        <p className="text-xs text-slate-500">
                          Cadastre manualmente ou envie o link de cadastro para vincular alunos automaticamente à empresa.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setIsInviteLinkModalOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            <span>Enviar Link de Cadastro</span>
                          </button>
                          <button
                            type="button"
                            onClick={onOpenNewStudent}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Cadastrar Primeiro Aluno</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span>Nenhum aluno encontrado para os filtros selecionados.</span>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Enviar Link de Cadastro para o Aluno */}
      <EnviarLinkCadastroModal
        isOpen={isInviteLinkModalOpen}
        onClose={() => setIsInviteLinkModalOpen(false)}
        currentUser={currentUser}
        empresasClientes={empresasClientes}
        plans={plans}
        gymName={gymName}
        onOpenCadastroPreview={onOpenCadastroPreview}
      />

      {/* Modal: Gerenciar Módulos Disponíveis do Aluno */}
      {onUpdateStudentModules && (
        <GerenciarModulosAlunoModal
          isOpen={Boolean(managingModulesStudent)}
          student={managingModulesStudent}
          onClose={() => setManagingModulesStudent(null)}
          onSaveModules={onUpdateStudentModules}
          empresasClientes={empresasClientes}
          currentUser={currentUser}
        />
      )}
    </div>
  );
};
