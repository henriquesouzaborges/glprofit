import React, { useState } from 'react';
import { X, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';
import { signInWithOfficialGoogle, mapFirebaseAuthError } from '../../lib/firebase';
import { SystemUser } from '../../types';

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: { email: string; name: string; avatar?: string; uid?: string }) => void;
  availableUsers?: SystemUser[];
  onOpenCadastro?: () => void;
  isDarkMode: boolean;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  isDarkMode
}) => {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePopupLogin = async () => {
    setErrorMessage(null);
    setIsAuthenticating(true);
    try {
      const result = await signInWithOfficialGoogle();
      const user = result.user;
      if (user && user.email) {
        onSuccess({
          email: user.email,
          name: user.displayName || user.email.split('@')[0],
          avatar: user.photoURL || undefined,
          uid: user.uid
        });
        onClose();
      }
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err, 'google'));
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 md:pt-12 pb-8 p-3 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
      <div className={`w-full max-w-md rounded-2xl p-6 shadow-2xl relative border ${
        isDarkMode
          ? 'bg-[#15151a] border-[#2d2d38] text-white'
          : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <button
          type="button"
          onClick={onClose}
          className={`absolute top-4 right-4 p-2 rounded-xl transition-colors ${
            isDarkMode ? 'hover:bg-[#23232b] text-zinc-400' : 'hover:bg-slate-100 text-slate-500'
          }`}
          title="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <h2 className="text-lg font-black tracking-tight">Acessar com o Google</h2>
          <p className={`text-xs mt-1 ${isDarkMode ? 'text-zinc-400' : 'text-slate-500'}`}>
            Autenticação oficial e criptografada via Conta Google.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handlePopupLogin}
          disabled={isAuthenticating}
          className="w-full h-[40px] px-4 rounded-full bg-white hover:bg-[#f8f9fa] text-[#1f1f1f] border border-[#747775] text-sm font-medium transition-all flex items-center justify-center gap-2.5 shadow-xs disabled:opacity-70"
        >
          {isAuthenticating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-slate-700" />
              <span>Conectando...</span>
            </>
          ) : (
            <>
              <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.27 21.36 7.35 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.96 0 12s.46 3.84 1.26 5.42l4.02-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.27 2.64 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>Continuar com o Google</span>
            </>
          )}
        </button>

        <div className="mt-4 p-3 rounded-xl bg-blue-500/5 border border-blue-500/15 flex items-start gap-2 text-[11px] text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <span>Seus dados são protegidos em conformidade com a LGPD.</span>
        </div>
      </div>
    </div>
  );
};
