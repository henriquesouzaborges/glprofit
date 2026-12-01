import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  UserPlus,
  Shield,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Check,
  Building,
  GraduationCap,
  Loader2
} from 'lucide-react';
import { EmpresaCliente, SystemUser, SystemUserRole } from '../../types';
import {
  ALL_SYSTEM_MODULES,
  DEFAULT_EMPRESA_ALLOWED_MODULES,
  isMasterAdminUser,
  isModuleEnabledInCompany
} from '../../services/userService';

export type CargoPresetKey =
  | 'professor'
  | 'auxiliar'
  | 'secretario'
  | 'recepcao'
  | 'financeiro'
  | 'gerente'
  | 'admin';

export interface CargoPresetConfig {
  key: CargoPresetKey;
  label: string;
  role: SystemUserRole;
  cargoLabel: string;
  defaultDepartment: string;
  defaultPermissions: string[];
}

export const CARGO_PRESETS: CargoPresetConfig[] = [
  {
    key: 'professor',
    label: 'Professor / Treinador',
    role: 'treinador',
    cargoLabel: 'Professor',
    defaultDepartment: 'Professores & Treinamento',
    defaultPermissions: ['inicio', 'alunos', 'professores', 'agenda', 'treinos', 'avaliacoes', 'bem_estar']
  },
  {
    key: 'auxiliar',
    label: 'Auxiliar Técnico / Sala',
    role: 'treinador',
    cargoLabel: 'Auxiliar',
    defaultDepartment: 'Auxiliar Técnico',
    defaultPermissions: ['inicio', 'alunos', 'professores', 'agenda', 'treinos']
  },
  {
    key: 'secretario',
    label: 'Secretário(a)',
    role: 'recepcao',
    cargoLabel: 'Secretário(a)',
    defaultDepartment: 'Secretaria & Atendimento',
    defaultPermissions: ['inicio', 'alunos', 'crm', 'agenda']
  },
  {
    key: 'recepcao',
    label: 'Recepção / Atendente PDV',
    role: 'recepcao',
    cargoLabel: 'Recepção / PDV',
    defaultDepartment: 'Recepção & Balcão',
    defaultPermissions: ['inicio', 'alunos', 'crm', 'agenda', 'vendas', 'comandas']
  },
  {
    key: 'financeiro',
    label: 'Financeiro / Controladoria',
    role: 'financeiro',
    cargoLabel: 'Financeiro',
    defaultDepartment: 'Controladoria & Caixa',
    defaultPermissions: ['inicio', 'alunos', 'financeiro', 'pay', 'relatorios']
  },
  {
    key: 'gerente',
    label: 'Gerente de Unidade',
    role: 'gerente',
    cargoLabel: 'Gerente de Unidade',
    defaultDepartment: 'Gerência de Unidade',
    defaultPermissions: [...DEFAULT_EMPRESA_ALLOWED_MODULES]
  },
  {
    key: 'admin',
    label: 'Administrador (Acesso Total)',
    role: 'admin',
    cargoLabel: 'Administrador',
    defaultDepartment: 'Diretoria / Gestão',
    defaultPermissions: ALL_SYSTEM_MODULES.map(m => m.id)
  }
];

export interface CreateUserSubmitOptions {
  syncToFolha?: boolean;
  hourlyRate?: number;
}

export interface CreateUserResult {
  ok: boolean;
  message?: string;
}

interface NovoUsuarioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddUser: (
    newUser: Omit<SystemUser, 'id' | 'createdAt'>,
    options?: CreateUserSubmitOptions
  ) => Promise<CreateUserResult | void> | CreateUserResult | void;
  empresasClientes?: EmpresaCliente[];
  currentUser?: SystemUser | null;
  defaultCargo?: CargoPresetKey;
  activeCompanyId?: string;
}

export const NovoUsuarioModal: React.FC<NovoUsuarioModalProps> = ({
  isOpen,
  onClose,
  onAddUser,
  empresasClientes = [],
  currentUser,
  defaultCargo = 'professor',
  activeCompanyId = ''
}) => {
  const isMaster = isMasterAdminUser(currentUser);
  const callerCompanyId = currentUser?.companyId || currentUser?.empresaId || activeCompanyId || '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cargoKey, setCargoKey] = useState<CargoPresetKey>(defaultCargo);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [department, setDepartment] = useState(() => {
    const preset = CARGO_PRESETS.find(c => c.key === defaultCargo) || CARGO_PRESETS[0];
    return preset.defaultDepartment;
  });
  const [empresaId, setEmpresaId] = useState(() => (!isMaster ? callerCompanyId : ''));
  const [syncToFolha, setSyncToFolha] = useState(true);
  const [hourlyRate, setHourlyRate] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCompanyId = isMaster ? empresaId : callerCompanyId;
  const targetCompany = useMemo(
    () => empresasClientes.find(emp => emp.id === selectedCompanyId),
    [empresasClientes, selectedCompanyId]
  );

  const companyAllowedModules = useMemo(() => {
    if (isMaster && !selectedCompanyId) {
      return ALL_SYSTEM_MODULES.map(m => m.id);
    }
    if (targetCompany?.allowedModules && targetCompany.allowedModules.length > 0) {
      return targetCompany.allowedModules;
    }
    if (!isMaster && currentUser?.permissions && currentUser.permissions.length > 0) {
      return currentUser.permissions;
    }
    return DEFAULT_EMPRESA_ALLOWED_MODULES as string[];
  }, [isMaster, selectedCompanyId, targetCompany, currentUser]);

  const AVAILABLE_MODULES = useMemo(() => {
    if (isMaster && !selectedCompanyId) return ALL_SYSTEM_MODULES;
    return ALL_SYSTEM_MODULES.filter(
      m => m.id !== 'empresas_clientes' && isModuleEnabledInCompany(m.id, companyAllowedModules)
    );
  }, [isMaster, selectedCompanyId, companyAllowedModules]);

  const filterForCompany = (perms: string[]) => {
    if (isMaster && !selectedCompanyId) return perms;
    return perms.filter(
      p => p !== 'empresas_clientes' && isModuleEnabledInCompany(p, companyAllowedModules)
    );
  };

  const [permissions, setPermissions] = useState<string[]>(() => {
    const preset = CARGO_PRESETS.find(c => c.key === defaultCargo) || CARGO_PRESETS[0];
    return filterForCompany(preset.defaultPermissions);
  });

  useEffect(() => {
    if (isOpen) {
      const preset = CARGO_PRESETS.find(c => c.key === defaultCargo) || CARGO_PRESETS[0];
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setCargoKey(preset.key);
      setDepartment(preset.defaultDepartment);
      setEmpresaId(!isMaster ? callerCompanyId : '');
      setPermissions(filterForCompany(preset.defaultPermissions));
      setSyncToFolha(preset.key === 'professor');
      setHourlyRate('50');
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, defaultCargo, isMaster, callerCompanyId]);

  const selectableCargos = useMemo(
    () => CARGO_PRESETS.filter(c => (c.key === 'admin' ? isMaster : true)),
    [isMaster]
  );

  const handleCargoChange = (nextKey: CargoPresetKey) => {
    const safeKey: CargoPresetKey = !isMaster && nextKey === 'admin' ? 'gerente' : nextKey;
    const preset = CARGO_PRESETS.find(c => c.key === safeKey) || CARGO_PRESETS[0];
    setCargoKey(safeKey);
    setDepartment(preset.defaultDepartment);
    setPermissions(filterForCompany(preset.defaultPermissions));
    if (safeKey === 'professor') {
      setSyncToFolha(true);
    } else if (safeKey === 'auxiliar') {
      setSyncToFolha(false);
    }
  };

  const togglePermission = (moduleId: string) => {
    if (!(isMaster && !selectedCompanyId) && !isModuleEnabledInCompany(moduleId, companyAllowedModules)) {
      return;
    }
    setPermissions(prev =>
      prev.includes(moduleId) ? prev.filter(p => p !== moduleId) : [...prev, moduleId]
    );
  };

  const selectAllPermissions = () => {
    setPermissions(AVAILABLE_MODULES.map(m => m.id));
  };

  const clearPermissions = () => {
    setPermissions(['inicio']);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Por favor, informe o nome completo do usuário.');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Por favor, informe um endereço de e-mail válido.');
      return;
    }

    if (!password.trim() || password.length < 6) {
      setError('A senha deve conter no mínimo 6 caracteres.');
      return;
    }

    const safeCargo: CargoPresetKey = !isMaster && cargoKey === 'admin' ? 'gerente' : cargoKey;
    const preset = CARGO_PRESETS.find(c => c.key === safeCargo) || CARGO_PRESETS[0];
    const effectiveRole: SystemUserRole = preset.role;
    const effectiveCompanyId = isMaster ? empresaId : callerCompanyId;
    const matchedEmpresa = empresasClientes.find(emp => emp.id === effectiveCompanyId);
    const effectivePermissions = filterForCompany(
      permissions.length > 0 ? permissions : preset.defaultPermissions
    );

    const parsedRate = Number(String(hourlyRate).replace(',', '.'));
    const validHourlyRate = Number.isFinite(parsedRate) && parsedRate >= 0 ? parsedRate : 50;

    setIsSubmitting(true);
    try {
      const result = await onAddUser(
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          role: effectiveRole,
          cargoLabel: preset.cargoLabel,
          phone: phone.trim() || undefined,
          department: department.trim() || preset.defaultDepartment,
          active: true,
          permissions: effectivePermissions.length > 0 ? effectivePermissions : ['inicio'],
          password: password.trim(),
          companyId: matchedEmpresa?.id || effectiveCompanyId || undefined,
          empresaId: matchedEmpresa?.id || effectiveCompanyId || undefined,
          empresaName: matchedEmpresa?.name || currentUser?.empresaName || undefined
        },
        {
          syncToFolha: safeCargo === 'professor' || safeCargo === 'auxiliar' ? syncToFolha : false,
          hourlyRate: safeCargo === 'professor' || safeCargo === 'auxiliar' ? validHourlyRate : undefined
        }
      );

      if (result && result.ok === false) {
        setError(result.message || 'Não foi possível concluir o cadastro do usuário.');
        return;
      }

      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setCargoKey(defaultCargo);
      setDepartment(preset.defaultDepartment);
      setEmpresaId(!isMaster ? callerCompanyId : '');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Erro inesperado ao cadastrar usuário.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 md:pt-12 pb-8 p-3 sm:p-4 overflow-y-auto bg-slate-900/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden mb-8 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Cadastrar Novo Usuário da Equipe
              </h2>
              <p className="text-xs text-slate-500">
                Cadastre professores, auxiliares, secretários, recepção ou gestores com login próprio e permissões por módulo
              </p>
            </div>
          </div>
          <button
            id="btn-fechar-modal-novo-usuario"
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors cursor-pointer disabled:opacity-50"
            title="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mx-6 mt-4 rounded-lg bg-rose-50 border border-rose-200/80 px-3.5 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Nome Completo */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome Completo <span className="text-rose-500">*</span>
              </label>
              <input
                id="input-usuario-nome"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Amanda Silva Castro"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            {/* E-mail */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                E-mail de Acesso <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="input-usuario-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="colaborador@empresa.com.br"
                  className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
                />
                <Mail className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              </div>
            </div>

            {/* Telefone / WhatsApp */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Telefone / WhatsApp
              </label>
              <div className="relative">
                <input
                  id="input-usuario-telefone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 98765-4321"
                  className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
                />
                <Phone className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              </div>
            </div>

            {/* Função / Cargo */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Função / Cargo na Empresa <span className="text-rose-500">*</span>
              </label>
              <select
                id="select-usuario-cargo"
                value={cargoKey}
                onChange={(e) => handleCargoChange(e.target.value as CargoPresetKey)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 bg-white focus:border-blue-500 focus:outline-hidden cursor-pointer"
              >
                {selectableCargos.map(c => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Departamento / Setor */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Setor / Turno de Trabalho
              </label>
              <div className="relative">
                <input
                  id="input-usuario-departamento"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Ex: Secretaria Manhã / Sala de Treino"
                  className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
                />
                <Building className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              </div>
            </div>

            {/* Opção de vínculo automático à Folha de Ponto para Professores e Auxiliares */}
            {(cargoKey === 'professor' || cargoKey === 'auxiliar') && (
              <div className="sm:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2.5">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncToFolha}
                    onChange={(e) => setSyncToFolha(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                      <GraduationCap className="h-3.5 w-3.5 text-emerald-700" />
                      Vincular automaticamente à Folha de Ponto / Professores
                    </span>
                    <span className="text-[11px] text-emerald-800 block mt-0.5">
                      Cria o registro deste professor na aba Professores para controle de aulas, horários e fechamento de horas.
                    </span>
                  </div>
                </label>

                {syncToFolha && (
                  <div className="pl-6 flex flex-wrap items-center gap-3">
                    <label className="text-[11px] font-semibold text-emerald-900">
                      Valor Hora/Aula (R$):
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      className="w-28 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-hidden"
                    />
                  </div>
                )}
              </div>
            )}

            {isMaster && empresasClientes.length > 0 && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vincular à Empresa Cliente (Opcional)
                </label>
                <select
                  value={empresaId}
                  onChange={(e) => setEmpresaId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 bg-white focus:border-blue-500 focus:outline-hidden"
                >
                  <option value="">Unidade Principal / Matriz (Sem empresa específica)</option>
                  {empresasClientes.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Senha Provisória */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Senha Inicial de Acesso <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="input-usuario-senha"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo de 6 caracteres (ex: Senha@2026)"
                  className="w-full rounded-lg border border-slate-200 pl-8 pr-10 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
                />
                <Lock className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2 text-slate-400 hover:text-slate-600 focus:outline-hidden cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                A conta de login será criada imediatamente no sistema e este usuário poderá entrar com e-mail e senha.
              </p>
            </div>
          </div>

          {/* Permissões de Acesso por Módulo */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-blue-600" />
                <span className="text-xs font-semibold text-slate-900">
                  Módulos e Telas com Acesso Permitido
                </span>
                <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                  {permissions.length} de {AVAILABLE_MODULES.length} liberados
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllPermissions}
                  className="text-[11px] font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  Marcar Todos
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={clearPermissions}
                  className="text-[11px] font-medium text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Limpar
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 max-h-60 overflow-y-auto pr-1">
              {AVAILABLE_MODULES.map((mod) => {
                const isChecked = permissions.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => togglePermission(mod.id)}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      isChecked
                        ? 'border-blue-200 bg-blue-50/70 text-blue-900 font-medium'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`h-4 w-4 shrink-0 rounded flex items-center justify-center ${isChecked ? 'bg-blue-600 text-white' : 'border border-slate-300'}`}>
                      {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                    <span className="truncate">{mod.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              id="btn-cancelar-cadastro-usuario"
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              id="btn-salvar-novo-usuario"
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Cadastrando...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Cadastrar Usuário</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
