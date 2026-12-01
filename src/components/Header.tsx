import React, { useState, useRef, useEffect } from 'react';
import { Bell, ChevronDown, User, LogOut, Mail } from 'lucide-react';
import { GLProFitLogo } from './GLProFitLogo';
import { hasTabPermission, isMasterAdminUser, isStudentRole } from '../services/userService';

interface HeaderProps {
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
  adminName?: string;
  onOpenNewStudent?: () => void;
  onOpenQuickSale?: () => void;
  onOpenNewOpportunity?: () => void;
  onSelectStudent?: (student: any) => void;
  students?: any[];
  onLogout?: () => void;
  currentUser?: any;
  onNavigateTab?: (tab: any) => void;
  clientLogo?: string;
  clientCompanyName?: string;
  onOpenAccountModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  setActiveTab, 
  adminName, 
  onLogout, 
  currentUser,
  onNavigateTab,
  clientLogo,
  clientCompanyName,
  onOpenAccountModal
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifNotice, setShowNotifNotice] = useState(false);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLogoLoadError(false);
  }, [clientLogo]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const canAccessConfig = hasTabPermission('configuracoes', currentUser);

  const handleEditProfile = () => {
    setShowDropdown(false);
    if (!canAccessConfig && onOpenAccountModal) {
      onOpenAccountModal();
      return;
    }
    if (onNavigateTab && canAccessConfig) {
      onNavigateTab('configuracoes');
    } else if (setActiveTab && canAccessConfig) {
      setActiveTab('configuracoes');
    } else if (onOpenAccountModal) {
      onOpenAccountModal();
    }
  };

  const handleOpenEmailSettings = () => {
    setShowDropdown(false);
    if (onOpenAccountModal) {
      onOpenAccountModal();
    }
  };

  const handleUserLogout = () => {
    setShowDropdown(false);
    if (onLogout) {
      onLogout();
    } else {
      window.location.reload();
    }
  };

  const isMaster = isMasterAdminUser(currentUser);
  const isStudent = isStudentRole(currentUser?.role);
  const displayName = currentUser?.name || adminName || (isMaster ? 'GL PRO FIT ADM' : 'Usuário');
  const displayRole = isMaster
    ? 'Administrador Master'
    : isStudent
      ? 'Portal do Aluno'
      : currentUser?.role === 'empresa' || currentUser?.role === 'gerente'
        ? (currentUser?.empresaName || 'Empresa Cliente')
        : (currentUser?.role ? currentUser.role.toUpperCase() : 'Operador');
  const displayEmail = currentUser?.email || '';
  const hasValidClientLogo = Boolean(clientLogo && clientLogo.trim() && !logoLoadError);
  const studentCompanyDisplayName = clientCompanyName || currentUser?.empresaName || 'Academia';

  return (
    <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30 px-6 py-3 flex items-center justify-between shadow-xs">
      <div className="flex items-center gap-4">
        {isStudent ? (
          <div className="flex items-center gap-3.5" data-testid="student-header-branding">
            {/* Logomarca da Empresa Cliente em destaque principal (68px x 189px) */}
            {hasValidClientLogo ? (
              <img
                src={clientLogo}
                alt={studentCompanyDisplayName}
                onError={() => setLogoLoadError(true)}
                className="h-[68px] w-auto max-w-[189px] object-contain rounded-lg select-none"
                style={{ height: '68px', maxWidth: '189px' }}
              />
            ) : (
              <div
                className="h-[68px] px-4 rounded-xl bg-blue-50/80 border border-blue-200/80 flex items-center justify-center select-none"
                style={{ height: '68px', maxWidth: '189px' }}
              >
                <span className="text-sm font-extrabold text-slate-900 tracking-tight truncate">
                  {studentCompanyDisplayName}
                </span>
              </div>
            )}

            <div className="h-10 w-[1px] bg-slate-200 hidden sm:block"></div>

            {/* Logomarca GL PRO FIT com 1/4 do tamanho da logomarca da empresa cliente (17px x 47.25px) */}
            <div className="flex flex-col items-start justify-center">
              <GLProFitLogo
                size="xs"
                theme="light"
                variant="official"
                className="h-[17px] w-auto max-w-[47.25px] object-contain opacity-90"
                style={{ height: '17px', width: 'auto', maxWidth: '47.25px' }}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <GLProFitLogo size="sm" theme="light" variant="official" className="h-8 w-auto" />
            {hasValidClientLogo && (
              <>
                <div className="h-12 w-[1px] bg-slate-300 hidden sm:block"></div>
                <img
                  src={clientLogo}
                  alt={clientCompanyName || 'Logomarca da empresa'}
                  onError={() => setLogoLoadError(true)}
                  className="h-[68px] w-auto max-w-[189px] object-contain rounded-lg select-none"
                />
              </>
            )}
          </div>
        )}
        <div className="hidden lg:flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">| Sistema de Gestão Profissional para Performance, Análise e Controle</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <button 
            type="button"
            onClick={() => {
              setShowNotifNotice(prev => !prev);
              setTimeout(() => setShowNotifNotice(false), 3000);
            }}
            className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Notificações"
          >
            <Bell className="w-5 h-5" />
          </button>
          {showNotifNotice && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl bg-slate-900 text-white px-3.5 py-2.5 text-xs font-medium shadow-xl border border-slate-700 z-50">
              Nenhuma notificação operacional pendente.
            </div>
          )}
        </div>

        <div className="h-6 w-[1px] bg-slate-200"></div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-700 font-bold text-sm">
              {displayName.charAt(0)}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-semibold text-slate-900 leading-none">{displayName}</p>
              <p className="text-xs text-blue-600 font-semibold mt-1">{displayRole}</p>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2 border-b border-slate-100 mb-1">
                <p className="text-xs font-bold text-slate-900">{displayName}</p>
                <p className="text-[11px] text-slate-500 truncate">{displayEmail}</p>
              </div>

              {canAccessConfig && (
                <button
                  onClick={handleEditProfile}
                  className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <User className="w-4 h-4 text-blue-600" />
                  <span>Editar Cadastro</span>
                </button>
              )}

              {onOpenAccountModal && (
                <button
                  onClick={handleOpenEmailSettings}
                  className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <Mail className="w-4 h-4 text-blue-600" />
                  <span>Alterar E-mail da Conta</span>
                </button>
              )}

              <button
                onClick={handleUserLogout}
                className="w-full text-left px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer transition-colors border-t border-slate-100 mt-1"
              >
                <LogOut className="w-4 h-4 text-rose-600" />
                <span>Sair (Logout)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
