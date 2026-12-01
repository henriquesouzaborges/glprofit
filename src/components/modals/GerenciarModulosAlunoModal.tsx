import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  User,
  X
} from 'lucide-react';
import { EmpresaCliente, Student, SystemUser, TabType } from '../../types';
import {
  DEFAULT_EMPRESA_ALLOWED_MODULES,
  DEFAULT_STUDENT_PERMISSIONS,
  MATRIX_COMPANY_ID,
  STUDENT_ASSIGNABLE_MODULES,
  isMasterAdminUser,
  isModuleEnabledInCompany,
  resolveEffectiveStudentPermissions
} from '../../services/userService';

interface GerenciarModulosAlunoModalProps {
  isOpen: boolean;
  student: Student | null;
  onClose: () => void;
  onSaveModules: (student: Student, allowedModules: TabType[]) => Promise<void> | void;
  empresasClientes?: EmpresaCliente[];
  currentUser?: SystemUser | null;
}

export const GerenciarModulosAlunoModal: React.FC<GerenciarModulosAlunoModalProps> = ({
  isOpen,
  student,
  onClose,
  onSaveModules,
  empresasClientes = [],
  currentUser
}) => {
  const isMaster = isMasterAdminUser(currentUser);

  const studentCompany = useMemo(() => {
    if (!student) return undefined;
    const targetCompanyId =
      student.empresaId ||
      student.companyId ||
      currentUser?.empresaId ||
      currentUser?.companyId ||
      '';
    return empresasClientes.find(e => e.id === targetCompanyId);
  }, [student, empresasClientes, currentUser]);

  const companyAllowedModules = useMemo<string[]>(() => {
    const cid =
      student?.empresaId ||
      student?.companyId ||
      currentUser?.empresaId ||
      currentUser?.companyId ||
      '';

    if (studentCompany?.allowedModules && studentCompany.allowedModules.length > 0) {
      return studentCompany.allowedModules;
    }

    if (cid === MATRIX_COMPANY_ID || isMaster) {
      return ['all'];
    }

    if (currentUser?.permissions && currentUser.permissions.length > 0) {
      return currentUser.permissions;
    }

    return DEFAULT_EMPRESA_ALLOWED_MODULES as string[];
  }, [studentCompany, student, currentUser, isMaster]);

  const isContractedByCompany = (companyModuleIds: string[]): boolean => {
    if (companyAllowedModules.includes('all')) return true;
    return companyModuleIds.some(cid => isModuleEnabledInCompany(cid, companyAllowedModules));
  };

  const contractedModules = useMemo(() => {
    return STUDENT_ASSIGNABLE_MODULES.filter(
      mod => mod.required || isContractedByCompany(mod.companyModuleIds)
    );
  }, [companyAllowedModules]);

  const [selectedModules, setSelectedModules] = useState<TabType[]>(['inicio']);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !student) return;
    const effective = resolveEffectiveStudentPermissions(
      student.allowedModules,
      companyAllowedModules
    );
    setSelectedModules(effective);
    setIsSaving(false);
  }, [isOpen, student, companyAllowedModules]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen || !student) return null;

  const toggleModule = (modId: TabType, required?: boolean, contracted?: boolean) => {
    if (required || !contracted) return;
    setSelectedModules(prev => {
      const next = prev.includes(modId)
        ? prev.filter(m => m !== modId)
        : [...prev, modId];
      return next.includes('inicio') ? next : ['inicio', ...next];
    });
  };

  const handleApplyDefault = () => {
    const defaultResolved = resolveEffectiveStudentPermissions(
      DEFAULT_STUDENT_PERMISSIONS,
      companyAllowedModules
    );
    setSelectedModules(defaultResolved);
  };

  const handleSelectAllContracted = () => {
    setSelectedModules(contractedModules.map(m => m.id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const sanitized = resolveEffectiveStudentPermissions(
        selectedModules,
        companyAllowedModules
      );
      await onSaveModules(student, sanitized);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const companyDisplayName =
    studentCompany?.name ||
    student.empresaName ||
    currentUser?.empresaName ||
    'Unidade Contratante';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 md:pt-12 pb-8 p-3 sm:p-4 overflow-y-auto bg-slate-900/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden mb-8 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                Módulos Disponíveis para o Aluno
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {student.name} {student.email ? `(${student.email})` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
            title="Fechar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Info Banner de Contrato da Empresa */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">
                Direcionamento vinculado ao contrato de {companyDisplayName}
              </div>
              <p className="text-[11px] text-blue-800/90 leading-relaxed">
                Libere ou restrinja os módulos que este aluno poderá acessar em seu portal exclusivo. Apenas módulos ativos na contratação da empresa ficam disponíveis para atribuição.
              </p>
            </div>
          </div>

          {/* Controles rápidos + Contador */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <User className="w-4 h-4 text-blue-600" />
              <span>Módulos Liberados</span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono tabular-nums text-[11px]">
                {selectedModules.length} de {contractedModules.length} disponíveis
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleApplyDefault}
                className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Padrão Básico
              </button>
              <span className="text-slate-300">•</span>
              <button
                type="button"
                onClick={handleSelectAllContracted}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                Liberar Todos Contratados
              </button>
            </div>
          </div>

          {/* Lista de Módulos do Aluno */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {STUDENT_ASSIGNABLE_MODULES.map((mod) => {
              const contracted = mod.required || isContractedByCompany(mod.companyModuleIds);
              const isChecked = contracted && (mod.required || selectedModules.includes(mod.id));

              return (
                <button
                  key={mod.id}
                  type="button"
                  disabled={mod.required || !contracted}
                  onClick={() => toggleModule(mod.id, mod.required, contracted)}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                    !contracted
                      ? 'border-slate-200 bg-slate-50/80 opacity-65 cursor-not-allowed'
                      : mod.required
                      ? 'border-blue-300 bg-blue-50/40 cursor-default'
                      : isChecked
                      ? 'border-blue-400 bg-white shadow-xs ring-1 ring-blue-500/20 cursor-pointer'
                      : 'border-slate-200 bg-slate-50/40 hover:bg-white cursor-pointer'
                  }`}
                >
                  <div
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border mt-0.5 transition-colors ${
                      !contracted
                        ? 'border-slate-300 bg-slate-200 text-slate-500'
                        : isChecked
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {!contracted ? (
                      <Lock className="h-3 w-3" />
                    ) : (
                      isChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold leading-tight ${
                          !contracted
                            ? 'text-slate-500'
                            : isChecked
                            ? 'text-slate-900'
                            : 'text-slate-700'
                        }`}
                      >
                        {mod.label}
                      </span>
                      {mod.required && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 shrink-0">
                          Obrigatório
                        </span>
                      )}
                      {!contracted && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 shrink-0">
                          Não contratado
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {mod.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Footer Actions */}
          <div className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              <span>{isSaving ? 'Salvando...' : 'Salvar Módulos do Aluno'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
