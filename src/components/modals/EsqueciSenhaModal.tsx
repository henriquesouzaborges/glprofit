import React, { useState } from 'react';
import {
  KeyRound,
  Mail,
  ArrowRight,
  AlertCircle,
  X
} from 'lucide-react';
import { sendFirebasePasswordReset } from '../../lib/firebase';
import { logSecurityEvent } from '../../services/securityService';

interface EsqueciSenhaModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEmail?: string;
  onSuccess: (email: string, newPassword?: string) => void;
  isDarkMode: boolean;
}

const NEUTRAL_RECOVERY_MESSAGE = 'Se este e-mail estiver cadastrado, você receberá as instruções em instantes.';

export const EsqueciSenhaModal: React.FC<EsqueciSenhaModalProps> = ({
  isOpen,
  onClose,
  defaultEmail = '',
  onSuccess,
  isDarkMode
}) => {
  const [step, setStep] = useState<'email' | 'email_sent'>('email');
  const [email, setEmail] = useState(defaultEmail);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSendResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setErrorMessage('Por favor, informe um endereço de e-mail válido.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      await sendFirebasePasswordReset(cleanEmail);
      logSecurityEvent({
        eventType: 'PASSWORD_RESET_REQUEST',
        userEmail: cleanEmail,
        provider: 'email_password',
        details: 'Solicitação de redefinição de senha processada.',
        status: 'success'
      });
      setStep('email_sent');
      onSuccess(cleanEmail);
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/network-request-failed') {
        setErrorMessage('Não foi possível processar sua solicitação agora. Verifique sua conexão e tente novamente.');
      } else {
        // Mantém resposta neutra para proteção contra enumeração de contas
        console.warn('Password reset dispatch notice:', code || err?.message);
        setStep('email_sent');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setStep('email');
    setErrorMessage(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 md:pt-12 pb-8 p-3 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className={`w-full max-w-md rounded-2xl p-6 shadow-2xl relative border transition-all ${
        isDarkMode
          ? 'bg-[#16161b] border-[#2c2c36] text-white'
          : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <button
          type="button"
          onClick={handleClose}
          className={`absolute top-4 right-4 p-2 rounded-xl transition-colors ${
            isDarkMode ? 'hover:bg-[#23232b] text-zinc-400' : 'hover:bg-slate-100 text-slate-500'
          }`}
          title="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="inline-flex p-3 rounded-2xl bg-amber-500/10 text-amber-500 mb-2 border border-amber-500/20 shadow-inner">
            <KeyRound className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-black tracking-tight">
            Recuperação de Senha
          </h2>
          <p className={`text-xs mt-1 ${isDarkMode ? 'text-zinc-400' : 'text-slate-500'}`}>
            Proteção de Acesso & Redefinição Segura GL PRO FIT
          </p>
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        {step === 'email' && (
          <form onSubmit={handleSendResetEmail} className="space-y-4">
            <div>
              <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-zinc-400' : 'text-slate-500'}`}>
                E-mail cadastrado
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@gmail.com"
                  required
                  className={`w-full rounded-xl px-3.5 py-2.5 pr-10 text-xs sm:text-sm font-semibold transition-colors focus:outline-hidden ${
                    isDarkMode
                      ? 'bg-[#0f0f13] border border-[#2e2e38] text-white focus:border-blue-500'
                      : 'bg-slate-50 border border-slate-300 text-slate-900 focus:border-blue-600'
                  }`}
                />
                <Mail className="w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <p className={`text-[11px] mt-1.5 leading-relaxed ${isDarkMode ? 'text-zinc-400' : 'text-slate-500'}`}>
                Informe o e-mail da sua conta para receber o link seguro de criação de nova senha.
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 disabled:opacity-70"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Enviar Instruções por E-mail</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {step === 'email_sent' && (
          <div className="text-center py-4 space-y-4">
            <div className="inline-flex p-3 rounded-full bg-blue-500/15 text-blue-500 border border-blue-500/25 animate-in zoom-in">
              <Mail className="w-10 h-10" />
            </div>
            <div>
              <h3 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Solicitação Recebida
              </h3>
              <p className={`text-xs mt-1.5 leading-relaxed ${isDarkMode ? 'text-zinc-300' : 'text-slate-600'}`}>
                {NEUTRAL_RECOVERY_MESSAGE}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm transition-all shadow-lg shadow-blue-900/20"
            >
              Voltar ao Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
