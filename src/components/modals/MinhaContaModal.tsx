import React, { useState, useEffect } from 'react';
import { X, Mail, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ShieldCheck, User as UserIcon } from 'lucide-react';
import { SystemUser } from '../../types';
import { reauthenticateAndUpdateEmail, mapFirebaseAuthError } from '../../lib/firebase';
import { isMasterAdminUser, isStudentRole } from '../../services/userService';

interface MinhaContaModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: SystemUser;
  onEmailUpdated?: (newEmail: string) => void;
}

export const MinhaContaModal: React.FC<MinhaContaModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onEmailUpdated
}) => {
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNewEmail('');
      setCurrentPassword('');
      setShowPassword(false);
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isMaster = isMasterAdminUser(currentUser);
  const roleLabel = isMaster
    ? 'Administrador Master'
    : isStudentRole(currentUser.role)
      ? 'Portal do Aluno'
      : 'Empresa Cliente';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanNewEmail = newEmail.trim().toLowerCase();
    const currentEmail = (currentUser.email || '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanNewEmail || !emailRegex.test(cleanNewEmail)) {
      setErrorMessage('Informe um novo endereço de e-mail válido.');
      return;
    }

    if (cleanNewEmail === 'marinho.gianluca@gmail.com') {
      setErrorMessage('Este endereço de e-mail não pode ser utilizado.');
      return;
    }

    if (cleanNewEmail === currentEmail) {
      setErrorMessage('O novo e-mail precisa ser diferente do e-mail atual.');
      return;
    }

    if (!currentPassword) {
      setErrorMessage('Informe sua senha atual para confirmar a alteração com segurança.');
      return;
    }

    setIsLoading(true);
    try {
      await reauthenticateAndUpdateEmail(currentPassword, cleanNewEmail);
      setCurrentPassword('');
      setSuccessMessage(
        `Enviamos um link de confirmação para "${cleanNewEmail}". Confirme pelo e-mail recebido para concluir a alteração do login.`
      );
      onEmailUpdated?.(cleanNewEmail);
    } catch (err: any) {
      console.error('Erro ao solicitar alteração de e-mail:', err);
      const code = String(err?.code || '');
      if (code.startsWith('auth/')) {
        setErrorMessage(mapFirebaseAuthError(err, 'login'));
      } else {
        setErrorMessage('Não foi possível solicitar a alteração de e-mail agora. Tente novamente em instantes.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 md:pt-12 pb-8 p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <UserIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Minha Conta</h2>
              <p className="text-[11px] text-slate-500">{roleLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1">
            <div className="font-bold text-slate-900">{currentUser.name}</div>
            <div className="text-slate-600 font-mono">{currentUser.email}</div>
            {currentUser.empresaName && !isMaster && (
              <div className="text-[11px] text-blue-700 font-semibold">{currentUser.empresaName}</div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-3">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Alterar E-mail da Conta</span>
            </h3>

            {errorMessage && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Novo E-mail de Acesso *
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="novo.email@exemplo.com"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Senha Atual (Confirmação de Segurança) *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Digite sua senha atual"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-9 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Por segurança, enviaremos um link de validação para o novo e-mail antes de efetivar a troca.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-60"
                >
                  {isLoading ? 'Enviando...' : 'Solicitar Alteração'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
