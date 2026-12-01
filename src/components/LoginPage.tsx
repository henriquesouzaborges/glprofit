import React, { useState, useEffect } from 'react';
import {
  Check,
  UserCircle2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  UserPlus,
  Fingerprint,
  Trophy,
  Dumbbell,
  UserCheck,
  Activity
} from 'lucide-react';
import { GLProFitLogo } from './GLProFitLogo';
import loginBg from '../assets/images/login-bg.jpg';
import { signOut, User as FirebaseUser } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { SystemUser, SystemUserRole } from '../types';
import {
  INITIAL_SYSTEM_USERS,
  MASTER_ADMIN_EMAIL,
  MATRIX_COMPANY_ID,
  getSystemUsers,
  saveSystemUsers,
  setActiveSessionUser,
  isMasterAdminUser,
  isStudentRole,
  isEmpresaRole,
  isPrimaryEmpresaRole,
  isModuleEnabledInCompany,
  DEFAULT_STUDENT_PERMISSIONS,
  DEFAULT_EMPRESA_ALLOWED_MODULES,
  resolveEffectiveStudentPermissions
} from '../services/userService';
import {
  checkLoginLockout,
  recordFailedLoginAttempt,
  clearFailedAttempts,
  logSecurityEvent
} from '../services/securityService';
import {
  mapFirebaseAuthError,
  signInWithFirebaseEmail,
  signInWithOfficialGoogle
} from '../lib/firebase';
import { auth, db, saveDocToFirestore, deleteDocFromFirestore } from '../services/firebaseDbService';
import { BiometricAuthModal } from './modals/BiometricAuthModal';
import { EsqueciSenhaModal } from './modals/EsqueciSenhaModal';
import { SegurancaDadosModal } from './modals/SegurancaDadosModal';

interface LoginPageProps {
  onLoginSuccess: (data: {
    email: string;
    role: SystemUserRole;
    provider: string;
    name?: string;
    user?: SystemUser;
  }) => void;
  onBypass?: () => void;
  onOpenCadastro?: () => void;
}

const STUDENT_PORTAL_PERMISSIONS = DEFAULT_STUDENT_PERMISSIONS;

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onOpenCadastro }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isDarkMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Modals & Biometrics
  const [isBiometricModalOpen, setIsBiometricModalOpen] = useState(false);
  const [selectedBiometricUser, setSelectedBiometricUser] = useState<SystemUser | null>(null);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);

  const [systemUsers, setSystemUsers] = useState<SystemUser[]>([]);

  useEffect(() => {
    setSystemUsers(getSystemUsers());
    const handleSync = () => setSystemUsers(getSystemUsers());
    window.addEventListener('glprofit_system_users_updated', handleSync);
    return () => window.removeEventListener('glprofit_system_users_updated', handleSync);
  }, []);

  /**
   * Resolve o perfil autenticado utilizando exclusivamente a identidade (UID e e-mail) do serviço de autenticação
   * na ordem: Master Admin -> Firestore (/users/{uid}, /system_users/{uid}) -> empresas_clientes -> students -> cache local.
   */
  const resolveAndSignInAuthenticatedUser = async (
    fbUser: FirebaseUser,
    provider: 'email' | 'google'
  ) => {
    const authUid = fbUser.uid;
    const cleanEmail = (fbUser.email || '').trim().toLowerCase();

    if (!cleanEmail || cleanEmail === 'marinho.gianluca@gmail.com') {
      await signOut(auth).catch(() => {});
      setErrorMessage('E-mail ou senha incorretos. Verifique suas credenciais e tente novamente.');
      return;
    }

    let resolvedUser: SystemUser | undefined;

    // 1. Master Admin exclusivo
    if (cleanEmail === MASTER_ADMIN_EMAIL) {
      resolvedUser = { ...INITIAL_SYSTEM_USERS[0] };
    }

    // 2. Consulta direta por UID no Firestore (/users/{uid} e /system_users/{uid})
    if (!resolvedUser) {
      try {
        const userSnap = await getDoc(doc(db, 'users', authUid));
        if (userSnap.exists()) {
          resolvedUser = userSnap.data() as SystemUser;
        } else {
          const sysSnap = await getDoc(doc(db, 'system_users', authUid));
          if (sysSnap.exists()) {
            resolvedUser = sysSnap.data() as SystemUser;
          }
        }
      } catch (err) {
        console.warn('Lookup por UID indisponível temporariamente:', err);
      }
    }

    // 3. Verificar Empresa Cliente B2B cadastrada por e-mail ou companyId
    let matchedEmpresa: any = null;
    try {
      const savedEmpresas = localStorage.getItem('vbsport_empresas_clientes');
      if (savedEmpresas) {
        const empresasList = JSON.parse(savedEmpresas);
        matchedEmpresa = empresasList.find(
          (emp: any) =>
            (emp.email && emp.email.trim().toLowerCase() === cleanEmail) ||
            (resolvedUser?.companyId && emp.id === resolvedUser.companyId) ||
            (resolvedUser?.empresaId && emp.id === resolvedUser.empresaId)
        );
      }
      if (!matchedEmpresa) {
        const targetCid = resolvedUser?.companyId || resolvedUser?.empresaId;
        if (targetCid && targetCid !== MATRIX_COMPANY_ID) {
          const empDoc = await getDoc(doc(db, 'empresas_clientes', targetCid));
          if (empDoc.exists()) {
            matchedEmpresa = empDoc.data();
          }
        }
      }
      if (!matchedEmpresa) {
        const empSnap = await getDocs(
          query(collection(db, 'empresas_clientes'), where('email', '==', cleanEmail))
        );
        if (!empSnap.empty) {
          matchedEmpresa = empSnap.docs[0].data();
        }
      }
    } catch (empErr) {
      console.warn('Lookup de empresa:', empErr);
    }

    const isMatchedEmpresaOwner = Boolean(
      matchedEmpresa &&
      (matchedEmpresa.email || '').trim().toLowerCase() === cleanEmail
    );

    if (
      matchedEmpresa &&
      (!resolvedUser || (isMatchedEmpresaOwner && (resolvedUser.role !== 'empresa' || (resolvedUser.companyId || resolvedUser.empresaId) !== matchedEmpresa.id)))
    ) {
      const empModules =
        matchedEmpresa.allowedModules && matchedEmpresa.allowedModules.length > 0
          ? matchedEmpresa.allowedModules
          : DEFAULT_EMPRESA_ALLOWED_MODULES;
      resolvedUser = {
        id: authUid,
        name: matchedEmpresa.ownerName || matchedEmpresa.name,
        email: cleanEmail,
        role: 'empresa',
        phone: matchedEmpresa.phone || undefined,
        avatar: matchedEmpresa.logoUrl || undefined,
        department: matchedEmpresa.name,
        active: matchedEmpresa.status === 'ativo',
        createdAt: matchedEmpresa.activatedAt || new Date().toISOString().slice(0, 10),
        permissions: empModules.includes('configuracoes') ? empModules : [...empModules, 'configuracoes'],
        companyId: matchedEmpresa.id,
        empresaId: matchedEmpresa.id,
        empresaName: matchedEmpresa.name
      };
    }

    // 4. Verificar Aluno Matriculado por UID ou e-mail
    if (!resolvedUser) {
      let matchedStudent: any = null;
      try {
        const studentByUid = await getDocs(
          query(collection(db, 'students'), where('registeredUserId', '==', authUid))
        );
        if (!studentByUid.empty) {
          matchedStudent = studentByUid.docs[0].data();
        } else {
          const studentByEmail = await getDocs(
            query(collection(db, 'students'), where('email', '==', cleanEmail))
          );
          if (!studentByEmail.empty) {
            matchedStudent = studentByEmail.docs[0].data();
          }
        }
      } catch (err) {
        console.warn('Lookup de aluno:', err);
      }

      if (!matchedStudent) {
        try {
          const savedStudents = localStorage.getItem('vbsport_students');
          if (savedStudents) {
            const studentsList = JSON.parse(savedStudents);
            matchedStudent = studentsList.find(
              (s: any) =>
                s.registeredUserId === authUid ||
                (s.email && s.email.trim().toLowerCase() === cleanEmail)
            );
          }
        } catch {
          matchedStudent = null;
        }
      }

      if (matchedStudent) {
        if (matchedStudent.status === 'cancelado') {
          await signOut(auth).catch(() => {});
          setErrorMessage(`A matrícula de "${matchedStudent.name}" está inativa ou cancelada. Contate a recepção.`);
          return;
        }
        const studentCompanyId = matchedStudent.companyId || matchedStudent.empresaId || MATRIX_COMPANY_ID;
        if (!matchedEmpresa && studentCompanyId && studentCompanyId !== MATRIX_COMPANY_ID) {
          try {
            const empDoc = await getDoc(doc(db, 'empresas_clientes', studentCompanyId));
            if (empDoc.exists()) {
              matchedEmpresa = empDoc.data();
            }
          } catch {
            // Segue fallback padrão do aluno
          }
        }
        const effectiveStudentPerms = resolveEffectiveStudentPermissions(
          matchedStudent.allowedModules,
          matchedEmpresa?.allowedModules
        );
        resolvedUser = {
          id: authUid,
          name: matchedStudent.name,
          email: cleanEmail,
          role: 'student',
          active: matchedStudent.status === 'ativo',
          createdAt: matchedStudent.startDate || matchedStudent.joinDate || new Date().toISOString().slice(0, 10),
          department: 'Aluno Matriculado',
          avatar: matchedStudent.photo,
          permissions: effectiveStudentPerms,
          companyId: studentCompanyId,
          empresaId: studentCompanyId,
          empresaName: matchedStudent.empresaName,
          consentLgpd: Boolean(matchedStudent.consentLgpd),
          consentLgpdDate: matchedStudent.consentLgpdDate,
          consentLgpdVersion: matchedStudent.consentLgpdVersion
        };
      }
    }

    // 5. Fallback no cache local apenas por UID ou e-mail exato (excluindo ADM Master se não for o e-mail master)
    if (!resolvedUser) {
      const currentUsers = getSystemUsers();
      const localMatch = currentUsers.find(
        u =>
          !isMasterAdminUser(u) &&
          (u.id === authUid || u.email.trim().toLowerCase() === cleanEmail)
      );
      if (localMatch) {
        resolvedUser = { ...localMatch, id: authUid, email: cleanEmail };
      }
    }

    if (matchedEmpresa && matchedEmpresa.status === 'bloqueado') {
      await signOut(auth).catch(() => {});
      setErrorMessage(`Acesso Suspenso: A empresa "${matchedEmpresa.name}" está temporariamente bloqueada. Contate a administração.`);
      return;
    }

    if (!resolvedUser) {
      await signOut(auth).catch(() => {});
      logSecurityEvent({
        eventType: 'LOGIN_FAILED',
        userEmail: cleanEmail,
        provider: provider === 'google' ? 'google' : 'email_password',
        details: 'Conta autenticada sem perfil ativo vinculado.',
        status: 'danger'
      });
      setErrorMessage('Esta conta ainda não possui perfil cadastrado no sistema. Clique em "Realizar cadastro" abaixo.');
      return;
    }

    if (!resolvedUser.active) {
      await signOut(auth).catch(() => {});
      setErrorMessage('Seu acesso está desativado no momento. Entre em contato com a administração.');
      return;
    }

    const nowLabel = 'Hoje, ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const resolvedCompanyId =
      resolvedUser.companyId ||
      resolvedUser.empresaId ||
      matchedEmpresa?.id ||
      MATRIX_COMPANY_ID;

    const normalizedRole: SystemUserRole = isStudentRole(resolvedUser.role)
      ? 'student'
      : resolvedUser.role;

    const { password: _removedPassword, ...safeBaseUser } = resolvedUser;
    const resolvedPerms = isStudentRole(normalizedRole)
      ? resolveEffectiveStudentPermissions(
          resolvedUser.permissions,
          matchedEmpresa?.allowedModules
        )
      : (() => {
          if (isPrimaryEmpresaRole(normalizedRole)) {
            const base = matchedEmpresa?.allowedModules || resolvedUser.permissions || ['inicio'];
            return base.includes('configuracoes') ? base : [...base, 'configuracoes'];
          }
          const userBase =
            Array.isArray(resolvedUser.permissions) && resolvedUser.permissions.length > 0
              ? resolvedUser.permissions
              : ['inicio'];
          if (matchedEmpresa?.allowedModules && matchedEmpresa.allowedModules.length > 0) {
            const filtered = userBase.filter(p =>
              p === 'all' ? false : isModuleEnabledInCompany(p, matchedEmpresa.allowedModules)
            );
            return filtered.length > 0 ? filtered : ['inicio'];
          }
          return userBase;
        })();

    const sanitizedSessionUser: SystemUser = {
      ...safeBaseUser,
      id: isMasterAdminUser(resolvedUser) ? INITIAL_SYSTEM_USERS[0].id : authUid,
      name: String(safeBaseUser.name || 'Usuário').trim().slice(0, 128),
      email: cleanEmail.slice(0, 128),
      role: normalizedRole,
      active: true,
      lastLogin: nowLabel,
      permissions: resolvedPerms,
      companyId: resolvedCompanyId,
      empresaId: resolvedCompanyId,
      empresaName: resolvedUser.empresaName || matchedEmpresa?.name
    };

    // Garante vínculo UID <-> perfil no Firestore ao logar (inclusive após redefinição de senha e vínculo da empresa)
    if (!isMasterAdminUser(sanitizedSessionUser)) {
      const userDocToSync: SystemUser = {
        ...sanitizedSessionUser,
        id: authUid,
        createdAt: sanitizedSessionUser.createdAt || new Date().toISOString().slice(0, 10)
      };
      const syncTasks: Promise<unknown>[] = [
        saveDocToFirestore('users', userDocToSync).catch(err => {
          console.warn('[LoginSyncUsers]', err?.message || err);
        }),
        saveDocToFirestore('system_users', userDocToSync).catch(err => {
          console.warn('[LoginSyncSystemUsers]', err?.message || err);
        })
      ];
      if (
        isPrimaryEmpresaRole(sanitizedSessionUser.role) &&
        matchedEmpresa &&
        matchedEmpresa.id &&
        matchedEmpresa.id !== MATRIX_COMPANY_ID
      ) {
        if (matchedEmpresa.authUid !== authUid) {
          syncTasks.push(
            saveDocToFirestore('empresas_clientes', {
              id: matchedEmpresa.id,
              authUid
            }).catch(err => {
              console.warn('[LoginSyncEmpresaAuthUid]', err?.message || err);
            })
          );
        }
        syncTasks.push(
          deleteDocFromFirestore('system_users', `emp-usr-${matchedEmpresa.id}`).catch(() => {})
        );
      }
      await Promise.all(syncTasks);
    }

    const currentUsers = getSystemUsers().filter(u =>
      isMasterAdminUser(sanitizedSessionUser) ? true : !isMasterAdminUser(u)
    );
    const existsInList = currentUsers.some(
      u => u.id === sanitizedSessionUser.id || u.email.trim().toLowerCase() === cleanEmail
    );
    const updatedUsers = existsInList
      ? currentUsers.map(u =>
          u.id === sanitizedSessionUser.id || u.email.trim().toLowerCase() === cleanEmail
            ? { ...u, ...sanitizedSessionUser }
            : u
        )
      : [sanitizedSessionUser, ...currentUsers];

    saveSystemUsers(updatedUsers);
    setActiveSessionUser(sanitizedSessionUser);

    logSecurityEvent({
      eventType: provider === 'google' ? 'GOOGLE_AUTH_SUCCESS' : 'LOGIN_SUCCESS',
      userEmail: sanitizedSessionUser.email,
      userName: sanitizedSessionUser.name,
      provider: provider === 'google' ? 'google' : 'email_password',
      details: `Acesso autorizado para ${sanitizedSessionUser.name}.`,
      status: 'success'
    });

    onLoginSuccess({
      email: sanitizedSessionUser.email,
      role: sanitizedSessionUser.role,
      provider,
      name: sanitizedSessionUser.name,
      user: sanitizedSessionUser
    });
  };

  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanEmail) {
      setErrorMessage('Por favor, informe seu e-mail cadastrado.');
      return;
    }

    if (!emailRegex.test(cleanEmail)) {
      setErrorMessage('Formato de e-mail inválido. Verifique o endereço informado.');
      return;
    }

    if (!password) {
      setErrorMessage('Por favor, digite sua senha de acesso.');
      return;
    }

    if (cleanEmail === 'marinho.gianluca@gmail.com') {
      setErrorMessage('E-mail ou senha incorretos. Verifique suas credenciais e tente novamente.');
      return;
    }

    const lockout = checkLoginLockout(cleanEmail);
    if (lockout.isLocked) {
      setErrorMessage(`Acesso temporariamente bloqueado por segurança. Aguarde ${lockout.remainingSeconds}s antes de tentar novamente.`);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    (async () => {
      try {
        let firebaseCred;
        try {
          firebaseCred = await signInWithFirebaseEmail(cleanEmail, password);
        } catch (authError: any) {
          const authCode = String(authError?.code || '');
          const mappedError = mapFirebaseAuthError(authError, 'login');

          if (
            authCode === 'auth/too-many-requests' ||
            authCode === 'auth/user-disabled' ||
            authCode === 'auth/invalid-email' ||
            authCode === 'auth/network-request-failed' ||
            authCode === 'auth/operation-not-allowed'
          ) {
            logSecurityEvent({
              eventType: authCode === 'auth/too-many-requests' ? 'LOGIN_BLOCKED' : 'LOGIN_FAILED',
              userEmail: cleanEmail,
              provider: 'email_password',
              details: 'Tentativa de acesso bloqueada ou recusada.',
              status: 'warning'
            });
            setErrorMessage(mappedError);
            setIsLoading(false);
            return;
          }

          const attemptResult = recordFailedLoginAttempt(cleanEmail);
          logSecurityEvent({
            eventType: 'LOGIN_FAILED',
            userEmail: cleanEmail,
            provider: 'email_password',
            details: 'Credenciais inválidas recusadas.',
            status: 'danger'
          });

          if (attemptResult.isLocked) {
            setErrorMessage(`Limite de tentativas excedido. Aguarde ${attemptResult.remainingSeconds}s para tentar novamente.`);
          } else {
            setErrorMessage(`${mappedError} Restam ${attemptResult.attemptsLeft} tentativa(s).`);
          }
          setIsLoading(false);
          return;
        }

        clearFailedAttempts(cleanEmail);
        await resolveAndSignInAuthenticatedUser(firebaseCred.user, 'email');
      } catch (err) {
        console.error('Erro inesperado na autenticação:', err);
        setErrorMessage('Não foi possível entrar agora. Tente novamente em instantes.');
      } finally {
        setIsLoading(false);
      }
    })();
  };

  const handleOfficialGoogleLogin = async () => {
    setErrorMessage(null);
    setSuccessToast(null);
    setIsGoogleLoading(true);
    try {
      const result = await signInWithOfficialGoogle();
      if (result.user) {
        await resolveAndSignInAuthenticatedUser(result.user, 'google');
      }
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err, 'google'));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleBiometricSuccess = (user: SystemUser) => {
    setSuccessToast(`Autenticado por biometria como ${user.name}!`);
    setActiveSessionUser(user);
    onLoginSuccess({
      email: user.email,
      role: user.role,
      provider: 'biometrics',
      name: user.name,
      user
    });
  };

  const inputCls = `w-full rounded-xl px-4 py-3 pr-11 text-[15px] transition-all focus:outline-hidden focus:ring-4 focus:ring-blue-500/20 ${
    isDarkMode
      ? 'bg-white/5 border border-white/15 text-white placeholder:text-slate-500 focus:border-blue-400'
      : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-blue-600'
  }`;
  const labelCls = `block text-[11px] font-semibold uppercase tracking-[0.12em] mb-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`;
  const secondaryActionCls = isDarkMode
    ? 'bg-white/5 hover:bg-white/10 text-slate-100 border-white/15 hover:border-blue-400/60'
    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300 hover:border-blue-400';

  return (
    <div className="min-h-screen w-full relative overflow-hidden font-body text-white flex flex-col selection:bg-blue-600 selection:text-white">
      <div className="absolute inset-0 z-0">
        <img src={loginBg} alt="" className="w-full h-full object-cover" draggable={false} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040a1c]/95 via-[#07122e]/80 to-[#0b1f52]/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040a1c]/70 via-transparent to-transparent" />
      </div>

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-14 py-6 grid lg:grid-cols-[1.15fr_0.85fr] items-center gap-12 z-10 relative">
        <section className="hidden lg:block">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-md px-4 py-1.5 text-xs font-semibold tracking-[0.16em] uppercase text-blue-100">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" /> Plataforma de gestão esportiva
          </span>
          <h2 className="font-display font-extrabold italic uppercase leading-[0.92] tracking-tight mt-6 text-6xl xl:text-7xl">
            Performance<br />Análise<br /><span className="text-blue-400">& Controle</span>
          </h2>
          <p className="mt-6 max-w-md text-lg text-slate-200/90 leading-relaxed">
            Alunos, treinos, avaliações, financeiro e acessos da sua academia em um único painel.
          </p>
          <ul className="mt-8 flex flex-wrap gap-3 text-sm font-semibold tracking-wide text-slate-100">
            {[
              { icon: Trophy, text: 'ESCOLAS DE FUTEBOL' },
              { icon: Dumbbell, text: 'ACADEMIA' },
              { icon: UserCheck, text: 'PERSONAL' },
              { icon: Activity, text: 'QUALQUER SEGMENTO ESPORTIVO/FITNESS' }
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 backdrop-blur-md px-4 py-2">
                <Icon className="w-4 h-4 text-blue-300" /> {text}
              </li>
            ))}
          </ul>
        </section>

        <div className="w-full max-w-[440px] justify-self-center lg:justify-self-end rounded-[28px] p-7 sm:p-9 bg-white text-slate-900 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)]">
          <div className="mx-auto mb-6 w-fit">
            <GLProFitLogo size="md" />
          </div>

          <div className="text-center mb-6">
            <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-slate-900">
              Acesse sua conta
            </h1>
            <p className="text-sm mt-1 text-slate-500">
              Entre com seu e-mail e senha para continuar.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successToast && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-xs flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4 shrink-0" />
              <span>{successToast}</span>
            </div>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label className={labelCls}>E-mail</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@gmail.com"
                  required
                  className={inputCls}
                />
                <UserCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] pointer-events-none text-slate-400" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className={labelCls}>Senha</label>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setIsForgotPasswordOpen(true);
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-500 hover:underline transition-colors mb-1.5"
                >
                  Esqueci minha senha
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="submit"
                disabled={isLoading || isGoogleLoading}
                className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-blue-700 to-blue-500 hover:from-blue-600 hover:to-blue-400 text-white font-display text-lg font-bold uppercase tracking-[0.1em] transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 active:scale-[0.98] disabled:opacity-70"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Entrar</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenCadastro?.()}
                className="w-full py-3 px-6 rounded-full text-sm font-semibold transition-all flex items-center justify-center gap-2 border active:scale-[0.98] bg-transparent text-blue-700 border-blue-600/40 hover:bg-blue-50"
              >
                <UserPlus className="w-4 h-4" />
                <span>Realizar cadastro</span>
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="shrink mx-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  ou acesse com
                </span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              <div className="space-y-2.5">
                {/* Botão Oficial Google Sign-In */}
                <button
                  type="button"
                  onClick={handleOfficialGoogleLogin}
                  disabled={isLoading || isGoogleLoading}
                  className="w-full h-[40px] px-4 rounded-full bg-white hover:bg-[#f8f9fa] text-[#1f1f1f] border border-[#747775] text-sm font-medium transition-all flex items-center justify-center gap-2.5 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  title="Continuar com o Google"
                >
                  {isGoogleLoading ? (
                    <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
                  ) : (
                    <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.27 21.36 7.35 24 12 24z" />
                      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.96 0 12s.46 3.84 1.26 5.42l4.02-3.15z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.27 2.64 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                    </svg>
                  )}
                  <span>Continuar com o Google</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const matched = systemUsers.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
                    setSelectedBiometricUser(matched || null);
                    setIsBiometricModalOpen(true);
                  }}
                  disabled={isLoading || isGoogleLoading}
                  className={`w-full h-[40px] px-4 rounded-full text-sm font-semibold transition-all flex items-center justify-center gap-2 border active:scale-[0.99] cursor-pointer ${secondaryActionCls}`}
                  title="Autenticação biométrica (Touch ID, Face ID, Windows Hello)"
                >
                  <Fingerprint className="w-4 h-4 text-blue-500 shrink-0" />
                  <span>Acessar com Biometria</span>
                </button>
              </div>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setIsSecurityModalOpen(true)}
              className="text-xs font-medium transition-colors inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
              <span>Segurança & Proteção de Dados • LGPD</span>
            </button>
          </div>
        </div>
      </main>

      <BiometricAuthModal
        isOpen={isBiometricModalOpen}
        onClose={() => {
          setIsBiometricModalOpen(false);
          setSelectedBiometricUser(null);
        }}
        targetUser={selectedBiometricUser || systemUsers.find(u => u.email.toLowerCase() === email.trim().toLowerCase())}
        availableUsers={systemUsers}
        onSuccess={handleBiometricSuccess}
        isDarkMode={isDarkMode}
      />

      <EsqueciSenhaModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        defaultEmail={email}
        onSuccess={(recoveredEmail) => {
          setEmail(recoveredEmail);
          setSuccessToast('Se este e-mail estiver cadastrado, você receberá as instruções em instantes.');
        }}
        isDarkMode={isDarkMode}
      />

      <SegurancaDadosModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        isDarkMode={isDarkMode}
      />

      <footer className="w-full py-4 text-center text-xs z-10 relative text-slate-300/80">
        GL PRO FIT • Performance • Análise • Controle © 2026
      </footer>
    </div>
  );
};
