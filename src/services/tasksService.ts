import { SystemUser } from '../types';
import { getFolhaTeachers } from './folhaPontoService';
import { getCompanyStaffUsers, getStaffRoleLabel, isEmpresaRole, isMasterAdminUser } from './userService';

export type TaskPriority = 'alta' | 'media' | 'baixa';
export type TaskCategory = 'geral' | 'rotina' | 'manutencao' | 'aula' | 'avaliacao' | 'administrativo';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface GoogleTask {
  id: string;
  assignedUserId: string; // ID of the teacher/user whose column this belongs to
  assignedUserName: string;
  creatorUserId: string;
  creatorUserName: string;
  title: string;
  notes?: string;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  priority: TaskPriority;
  category: TaskCategory;
  starred?: boolean;
  completed: boolean;
  completedAt?: string;
  subtasks?: SubTask[];
  createdAt: string;
  companyId?: string;
}

export interface TaskUserColumn {
  id: string;
  name: string;
  role: string;
  department: string;
  avatar?: string;
  companyId?: string;
}

export const TASK_COLUMNS: TaskUserColumn[] = [];

export function getColumnsForTenant(currentUser?: SystemUser | null): TaskUserColumn[] {
  const isMaster = isMasterAdminUser(currentUser);
  const callerCompanyId = isMaster ? '' : (currentUser?.companyId || currentUser?.empresaId || '');

  const rawTeachers = getFolhaTeachers(callerCompanyId || undefined).filter(t => {
    if (t.active === false) return false;
    if (isMaster) return true;
    const isLegacyMaster =
      t.id === 'prof-admin' ||
      t.id === 'admin' ||
      /gianluca/i.test(t.name || '') ||
      /marinho\.gianluca|glprofit\.adm/i.test(t.email || '');
    return !isLegacyMaster;
  });

  const columns: TaskUserColumn[] = rawTeachers.map(t => ({
    id: t.id,
    name: t.name,
    role: t.role === 'coordinator' ? 'Coordenador' : 'Professor(a)',
    department: t.department || 'Equipe Técnica',
    avatar: t.avatar || '',
    companyId: t.companyId || callerCompanyId || undefined
  }));

  const staffUsers = getCompanyStaffUsers(currentUser, { includeInactive: false });
  staffUsers.forEach(u => {
    const uEmail = (u.email || '').trim().toLowerCase();
    const uName = (u.name || '').trim().toLowerCase();
    const matchedTeacher = rawTeachers.find(
      t =>
        t.id === u.id ||
        (uEmail && (t.email || '').trim().toLowerCase() === uEmail) ||
        (uName && (t.name || '').trim().toLowerCase() === uName)
    );
    if (!matchedTeacher) {
      columns.push({
        id: u.id,
        name: u.name,
        role: getStaffRoleLabel(u.role, u.department),
        department: u.department || u.empresaName || 'Equipe da Unidade',
        avatar: u.avatar || '',
        companyId: u.companyId || u.empresaId || callerCompanyId || undefined
      });
    }
  });

  if (currentUser && currentUser.name) {
    const currentId = currentUser.id || 'unidade-gestao';
    const cleanEmail = (currentUser.email || '').trim().toLowerCase();
    const alreadyInList = columns.some(
      c =>
        c.id === currentId ||
        (cleanEmail && staffUsers.some(s => (s.email || '').trim().toLowerCase() === cleanEmail && c.id === s.id)) ||
        c.name.trim().toLowerCase() === currentUser.name.trim().toLowerCase()
    );
    if (!alreadyInList && (columns.length === 0 || isMaster || isEmpresaRole(currentUser.role))) {
      columns.unshift({
        id: currentId,
        name: currentUser.name,
        role: isMaster
          ? 'Administrador Master'
          : isEmpresaRole(currentUser.role)
          ? 'Gestão da Unidade'
          : (currentUser.department || 'Equipe'),
        department: currentUser.empresaName || currentUser.department || 'Unidade',
        avatar: currentUser.avatar || '',
        companyId: callerCompanyId || undefined
      });
    }
  }

  return columns;
}

const STORAGE_KEY = 'vbsport_google_tasks';

export const INITIAL_TASKS: GoogleTask[] = [];

const isMasterLeakedTask = (t: GoogleTask): boolean => {
  const creator = `${t.creatorUserName || ''} ${t.assignedUserName || ''}`.toLowerCase();
  return (
    t.assignedUserId === 'prof-admin' ||
    t.creatorUserId === 'admin-master-01' ||
    creator.includes('gianluca') ||
    creator.includes('administrador master')
  );
};

export function getStoredTasks(companyId?: string): GoogleTask[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: GoogleTask[] = saved ? JSON.parse(saved) : INITIAL_TASKS;
    if (!Array.isArray(parsed)) return INITIAL_TASKS;
    if (!companyId) return parsed;
    return parsed.filter(t => t.companyId === companyId && !isMasterLeakedTask(t));
  } catch {
    return INITIAL_TASKS;
  }
}

export function saveStoredTasks(tasks: GoogleTask[], companyId?: string): void {
  try {
    const resolvedCompanyId = companyId || undefined;
    if (!resolvedCompanyId) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } else {
      const saved = localStorage.getItem(STORAGE_KEY);
      const existingAll: GoogleTask[] = saved ? JSON.parse(saved) : [];
      const otherTenants = Array.isArray(existingAll)
        ? existingAll.filter(t => t.companyId !== resolvedCompanyId)
        : [];
      const stamped = tasks.map(t => ({ ...t, companyId: resolvedCompanyId }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...otherTenants, ...stamped]));
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_tasks_updated'));
    }

    const toSync = resolvedCompanyId
      ? tasks.map(t => ({ ...t, companyId: resolvedCompanyId }))
      : tasks;
    if (toSync.length > 0) {
      import('./firebaseDbService')
        .then(({ syncCollectionToFirestore, auth }) => {
          if (auth?.currentUser) {
            syncCollectionToFirestore('team_tasks', toSync).catch(() => {});
          }
        })
        .catch(() => {});
    }
  } catch (e) {
    console.error('Error saving tasks:', e);
  }
}

export async function deleteStoredTask(taskId: string, companyId?: string): Promise<void> {
  if (!taskId) return;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: GoogleTask[] = saved ? JSON.parse(saved) : [];
    const remaining = Array.isArray(parsed)
      ? parsed.filter(t => !(t.id === taskId && (!companyId || !t.companyId || t.companyId === companyId)))
      : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_tasks_updated'));
    }
    const { deleteDocFromFirestore, auth } = await import('./firebaseDbService');
    if (auth?.currentUser) {
      await deleteDocFromFirestore('team_tasks', taskId).catch(() => {});
    }
  } catch (e) {
    console.error('Error deleting task:', e);
  }
}

export async function deleteCompletedTasksForColumn(columnId: string, companyId?: string): Promise<void> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed: GoogleTask[] = saved ? JSON.parse(saved) : [];
    const idsToDelete: string[] = [];
    const remaining = Array.isArray(parsed)
      ? parsed.filter(t => {
          const sameTenant = !companyId || !t.companyId || t.companyId === companyId;
          const shouldDelete = sameTenant && t.assignedUserId === columnId && t.completed;
          if (shouldDelete && t.id) idsToDelete.push(t.id);
          return !shouldDelete;
        })
      : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('glprofit_tasks_updated'));
    }
    if (idsToDelete.length > 0) {
      const { deleteDocFromFirestore, auth } = await import('./firebaseDbService');
      if (auth?.currentUser) {
        await Promise.all(idsToDelete.map(id => deleteDocFromFirestore('team_tasks', id).catch(() => {})));
      }
    }
  } catch (e) {
    console.error('Error clearing completed tasks:', e);
  }
}

export function syncTaskAssigneeName(
  userId: string,
  newName: string,
  companyId?: string,
  previousName?: string
): void {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    const parsed: GoogleTask[] = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0) return;

    const cleanPrev = (previousName || '').trim().toLowerCase();
    let changed = false;
    const modifiedTasks: GoogleTask[] = [];
    const updated = parsed.map(t => {
      if (companyId && t.companyId && t.companyId !== companyId) return t;
      let next = t;
      let itemChanged = false;
      const matchesAssigned =
        t.assignedUserId === userId ||
        (cleanPrev && (t.assignedUserName || '').trim().toLowerCase() === cleanPrev);
      if (matchesAssigned && t.assignedUserName !== newName) {
        next = { ...next, assignedUserName: newName };
        changed = true;
        itemChanged = true;
      }
      if (t.creatorUserId === userId && t.creatorUserName !== newName) {
        next = { ...next, creatorUserName: newName };
        changed = true;
        itemChanged = true;
      }
      if (itemChanged) modifiedTasks.push(next);
      return next;
    });

    if (changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('glprofit_tasks_updated'));
      }
      if (modifiedTasks.length > 0) {
        import('./firebaseDbService')
          .then(({ syncCollectionToFirestore, auth }) => {
            if (auth?.currentUser) {
              syncCollectionToFirestore('team_tasks', modifiedTasks).catch(() => {});
            }
          })
          .catch(() => {});
      }
    }
  } catch (e) {
    console.error('Error syncing task assignee name:', e);
  }
}

// Assinatura em tempo real da coleção team_tasks do Firestore após login Firebase
if (typeof window !== 'undefined') {
  Promise.all([
    import('firebase/auth'),
    import('firebase/firestore'),
    import('./firebaseDbService')
  ]).then(([{ onAuthStateChanged }, { doc, getDoc, where }, { db, subscribeToFirestoreCollection, auth }]) => {
    let activeUnsub: (() => void) | null = null;
    onAuthStateChanged(auth, async (fbUser) => {
      if (activeUnsub) {
        activeUnsub();
        activeUnsub = null;
      }
      if (!fbUser) return;

      const cleanEmail = (fbUser.email || '').trim().toLowerCase();
      const isMaster = cleanEmail === 'glprofit.adm@gmail.com';
      let role: string | undefined = isMaster ? 'admin' : undefined;
      let resolvedCompanyId = isMaster ? 'matriz-gl-pro-fit' : '';

      if (!isMaster) {
        try {
          const snap = await getDoc(doc(db, 'users', fbUser.uid));
          if (snap.exists()) {
            const d = snap.data() as any;
            role = d?.role;
            resolvedCompanyId = d?.companyId || d?.empresaId || '';
          } else {
            const sysSnap = await getDoc(doc(db, 'system_users', fbUser.uid));
            if (sysSnap.exists()) {
              const d = sysSnap.data() as any;
              role = d?.role;
              resolvedCompanyId = d?.companyId || d?.empresaId || '';
            }
          }
        } catch {
          // Ignore transient fetch failure
        }
      }

      if (!role || !resolvedCompanyId) {
        try {
          const raw = localStorage.getItem('vbsport_active_user');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.email?.trim().toLowerCase() === cleanEmail) {
              role = role || parsed.role;
              resolvedCompanyId = resolvedCompanyId || parsed.companyId || parsed.empresaId || '';
            }
          }
        } catch {
          // Ignore
        }
      }

      if (!role || !['admin', 'empresa', 'gerente', 'treinador', 'recepcao', 'financeiro'].includes(role)) {
        return;
      }
      if (!isMaster && !resolvedCompanyId) {
        return;
      }

      const constraints = !isMaster && resolvedCompanyId ? [where('companyId', '==', resolvedCompanyId)] : undefined;
      activeUnsub = subscribeToFirestoreCollection<GoogleTask>(
        'team_tasks',
        (remote) => {
          const scoped = isMaster
            ? (remote || [])
            : (remote || []).filter(item => !item.companyId || item.companyId === resolvedCompanyId);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(scoped));
          window.dispatchEvent(new CustomEvent('glprofit_tasks_updated'));
        },
        undefined,
        undefined,
        constraints
      );
    });
  }).catch(() => {});
}

export const CATEGORY_LABELS: Record<TaskCategory, { label: string; bg: string; text: string }> = {
  geral: { label: 'Geral', bg: 'bg-slate-100', text: 'text-slate-700' },
  rotina: { label: 'Rotina', bg: 'bg-blue-50', text: 'text-blue-700' },
  manutencao: { label: 'Manutenção', bg: 'bg-amber-50', text: 'text-amber-700' },
  aula: { label: 'Aula / Treino', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  avaliacao: { label: 'Avaliação', bg: 'bg-purple-50', text: 'text-purple-700' },
  administrativo: { label: 'Administrativo', bg: 'bg-indigo-50', text: 'text-indigo-700' }
};

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string; border: string }> = {
  alta: { label: 'Alta', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' },
  media: { label: 'Média', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
  baixa: { label: 'Baixa', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' }
};
