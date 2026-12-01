import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  verifyBeforeUpdateEmail,
  signOut,
  Auth,
  UserCredential
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
export const app = initializeApp(firebaseConfig);

// Initialize Firestore with explicit Database ID as required by AI Studio
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Initialize Firebase Auth
export const auth = getAuth(app);

export function mapFirebaseAuthError(error: unknown, context: 'login' | 'register' | 'google' | 'email_update' = 'login'): string {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code || '')
    : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos. Verifique suas credenciais e tente novamente.';
    case 'auth/invalid-email':
      return 'Formato de e-mail inválido. Informe um endereço de e-mail válido.';
    case 'auth/too-many-requests':
      return 'Acesso temporariamente bloqueado devido a múltiplas tentativas. Aguarde alguns minutos ou redefina sua senha.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada no sistema. Entre em contato com a administração.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já possui uma conta cadastrada no sistema. Faça login ou utilize "Esqueci minha senha".';
    case 'auth/weak-password':
      return 'A senha informada é muito fraca. Utilize pelo menos 6 caracteres combinando letras e números.';
    case 'auth/missing-password':
    case 'auth/missing-email':
      return 'Preencha todos os campos obrigatórios.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'A janela de login com o Google foi fechada antes da conclusão.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela de autenticação. Autorize pop-ups para continuar.';
    case 'auth/requires-recent-login':
      return 'Por segurança, informe sua senha atual para confirmar a alteração de e-mail.';
    case 'auth/operation-not-allowed':
      return 'Método de autenticação indisponível no momento. Contate a administração.';
    case 'auth/network-request-failed':
      return 'Falha de conexão com o servidor. Verifique sua internet e tente novamente.';
    default: {
      if (context === 'register') {
        return 'Não foi possível concluir o cadastro. Tente novamente em instantes.';
      }
      if (context === 'google') {
        return 'Não foi possível entrar com o Google agora. Tente novamente em instantes.';
      }
      if (context === 'email_update') {
        return 'Não foi possível atualizar seu e-mail agora. Verifique sua senha atual e tente novamente.';
      }
      return 'Não foi possível validar suas credenciais no momento. Tente novamente.';
    }
  }
}

export async function signInWithFirebaseEmail(email: string, password: string): Promise<UserCredential> {
  const cleanEmail = email.trim().toLowerCase();
  return signInWithEmailAndPassword(auth, cleanEmail, password);
}

export async function signInWithOfficialGoogle(): Promise<UserCredential> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function reauthenticateAndUpdateEmail(currentPassword: string, newEmail: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('USER_NOT_AUTHENTICATED');
  }
  const cleanNewEmail = newEmail.trim().toLowerCase();
  const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
  await reauthenticateWithCredential(currentUser, credential);
  await verifyBeforeUpdateEmail(currentUser, cleanNewEmail);
}

// Creates a Firebase Auth account cleanly and allows executing authenticated Firestore writes under the new UID
// without disrupting an active primary session when an operator tests an invite link in the same browser.
export async function registerFirebaseAuthAccount(
  email: string,
  password: string,
  onAuthenticatedWrite?: (ctx: { uid: string; db: Firestore; auth: Auth }) => Promise<void>,
  options?: { preservePrimarySession?: boolean; recoverOrphanedWithPassword?: boolean }
): Promise<{ uid: string; usedPrimaryAuth: boolean; recoveredExistingAuth?: boolean }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!auth.currentUser && !options?.preservePrimarySession) {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (onAuthenticatedWrite) {
      await onAuthenticatedWrite({ uid: cred.user.uid, db, auth });
    }
    return { uid: cred.user.uid, usedPrimaryAuth: true };
  }
  const secondaryApp =
    getApps().find(a => a.name === 'glprofit-student-signup') ||
    initializeApp(firebaseConfig, 'glprofit-student-signup');
  const secondaryAuth = getAuth(secondaryApp);
  try {
    let uid = '';
    let recoveredExistingAuth = false;
    try {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, password);
      uid = cred.user.uid;
    } catch (createErr: any) {
      if (
        options?.recoverOrphanedWithPassword &&
        createErr?.code === 'auth/email-already-in-use' &&
        password.trim().length >= 6
      ) {
        try {
          const recoveredCred = await signInWithEmailAndPassword(secondaryAuth, cleanEmail, password);
          uid = recoveredCred.user.uid;
          recoveredExistingAuth = true;
        } catch {
          throw new Error('ORPHAN_AUTH_PASSWORD_MISMATCH');
        }
      } else {
        throw createErr;
      }
    }
    if (onAuthenticatedWrite) {
      const secondaryDb = getFirestore(secondaryApp, firebaseConfig.firestoreDatabaseId);
      await onAuthenticatedWrite({ uid, db: secondaryDb, auth: secondaryAuth });
    }
    return { uid, usedPrimaryAuth: false, recoveredExistingAuth };
  } finally {
    await signOut(secondaryAuth).catch(() => {});
  }
}

// Error Handling according to Firebase Integration Guidelines
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.warn('Database operation warning:', JSON.stringify(errInfo));
  return errInfo;
}

// Validate connection on boot
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Client offline, local cache active.');
    } else {
      console.warn('Connection check warning:', error);
    }
    return false;
  }
}
