import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  onSnapshot, 
  writeBatch,
  query,
  QueryConstraint,
  DocumentData,
  Unsubscribe
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
export { db, auth };

export const FRIENDLY_CONNECTION_ERROR = 'Não conseguimos carregar os dados agora. Verifique sua conexão.';

export interface DatabaseStatus {
  connected: boolean;
  syncing: boolean;
  lastSync: string | null;
  error: string | null;
  collectionsCount: Record<string, number>;
}

// Global listener for sync status
type StatusListener = (status: DatabaseStatus) => void;
const statusListeners = new Set<StatusListener>();

let currentDbStatus: DatabaseStatus = {
  connected: false,
  syncing: false,
  lastSync: null,
  error: null,
  collectionsCount: {},
};

export function subscribeDatabaseStatus(listener: StatusListener): () => void {
  statusListeners.add(listener);
  listener(currentDbStatus);
  return () => {
    statusListeners.delete(listener);
  };
}

function updateStatus(patch: Partial<DatabaseStatus>) {
  currentDbStatus = { ...currentDbStatus, ...patch };
  statusListeners.forEach(listener => listener(currentDbStatus));
}

// Remove undefined fields and forbidden plaintext credentials recursively before writing to cloud database
export function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => sanitizeForFirestore(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const clean: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (v !== undefined && k !== 'password') {
        clean[k] = sanitizeForFirestore(v);
      }
    }
    return clean as T;
  }
  return value;
}

export function isConnectivityError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();

  if (
    code === 'permission-denied' ||
    code === 'unauthenticated' ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission_denied')
  ) {
    return false;
  }

  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'aborted' ||
    msg.includes('the client is offline') ||
    msg.includes('client is offline') ||
    msg.includes('unavailable') ||
    msg.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('timeout')
  );
}

// Save or update a single document
export async function saveDocToFirestore<T extends { id: string }>(
  collectionName: string, 
  data: T
): Promise<void> {
  if (!data || !data.id || !auth?.currentUser) return;
  const path = `${collectionName}/${data.id}`;
  updateStatus({ syncing: true });
  
  try {
    const docRef = doc(db, collectionName, String(data.id));
    await setDoc(docRef, sanitizeForFirestore(data), { merge: true });
    updateStatus({ 
      connected: true,
      syncing: false, 
      lastSync: new Date().toLocaleTimeString('pt-BR'),
      error: null 
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    if (isConnectivityError(error)) {
      updateStatus({ connected: false, syncing: false, error: FRIENDLY_CONNECTION_ERROR });
      throw new Error(FRIENDLY_CONNECTION_ERROR);
    }
    updateStatus({ syncing: false });
    throw error;
  }
}

// Delete a document
export async function deleteDocFromFirestore(
  collectionName: string, 
  id: string
): Promise<void> {
  if (!id || !auth?.currentUser) return;
  const path = `${collectionName}/${id}`;
  updateStatus({ syncing: true });

  try {
    const docRef = doc(db, collectionName, String(id));
    await deleteDoc(docRef);
    updateStatus({ 
      connected: true,
      syncing: false, 
      lastSync: new Date().toLocaleTimeString('pt-BR'),
      error: null 
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    if (isConnectivityError(error)) {
      updateStatus({ connected: false, syncing: false, error: FRIENDLY_CONNECTION_ERROR });
      throw new Error(FRIENDLY_CONNECTION_ERROR);
    }
    updateStatus({ syncing: false });
    throw error;
  }
}

// Save or sync an entire collection (Batch writes)
export async function syncCollectionToFirestore<T extends { id: string }>(
  collectionName: string, 
  items: T[]
): Promise<void> {
  if (!items || items.length === 0 || !auth?.currentUser) return;
  updateStatus({ syncing: true });

  try {
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += 400) {
      chunks.push(items.slice(i, i + 400));
    }

    for (const chunk of chunks) {
      const batch = writeBatch(db);
      for (const item of chunk) {
        if (item && item.id) {
          const docRef = doc(db, collectionName, String(item.id));
          batch.set(docRef, sanitizeForFirestore(item), { merge: true });
        }
      }
      await batch.commit();
    }

    updateStatus({ 
      connected: true,
      syncing: false, 
      lastSync: new Date().toLocaleTimeString('pt-BR'),
      error: null,
      collectionsCount: {
        ...currentDbStatus.collectionsCount,
        [collectionName]: items.length
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, collectionName);
    if (isConnectivityError(error)) {
      updateStatus({ connected: false, syncing: false, error: FRIENDLY_CONNECTION_ERROR });
    } else {
      updateStatus({ syncing: false });
    }
  }
}

// Fetch all documents from a collection once
export async function fetchCollectionFromFirestore<T extends { id: string }>(
  collectionName: string
): Promise<T[]> {
  try {
    const colRef = collection(db, collectionName);
    const snapshot = await getDocs(colRef);
    const results: T[] = [];
    snapshot.forEach(docSnap => {
      results.push(docSnap.data() as T);
    });
    updateStatus({ 
      connected: true,
      error: null,
      collectionsCount: {
        ...currentDbStatus.collectionsCount,
        [collectionName]: results.length
      }
    });
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, collectionName);
    if (isConnectivityError(error)) {
      updateStatus({ connected: false, error: FRIENDLY_CONNECTION_ERROR });
      throw new Error(FRIENDLY_CONNECTION_ERROR);
    }
    throw error;
  }
}

// Subscribe to real-time changes with silent background retry before surfacing a friendly error
export function subscribeToFirestoreCollection<T extends { id: string }>(
  collectionName: string,
  onData: (data: T[]) => void,
  initialSeedFallback?: T[],
  onError?: (error: Error) => void,
  constraints?: QueryConstraint[]
): Unsubscribe {
  const MAX_SILENT_RETRIES = 3;
  const RETRY_DELAYS_MS = [1200, 2500, 5000];

  let cancelled = false;
  let retryCount = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let activeUnsub: Unsubscribe | null = null;

  const startListener = () => {
    if (cancelled) return;
    const colRef = collection(db, collectionName);
    const targetRef = constraints && constraints.length > 0 ? query(colRef, ...constraints) : colRef;

    activeUnsub = onSnapshot(
      targetRef,
      (snapshot) => {
        retryCount = 0;
        if (snapshot.empty && initialSeedFallback && initialSeedFallback.length > 0) {
          syncCollectionToFirestore(collectionName, initialSeedFallback);
          onData(initialSeedFallback);
          return;
        }

        const items: T[] = [];
        snapshot.forEach((docSnap: DocumentData) => {
          items.push(docSnap.data() as T);
        });

        updateStatus({
          connected: true,
          error: null,
          lastSync: new Date().toLocaleTimeString('pt-BR'),
          collectionsCount: {
            ...currentDbStatus.collectionsCount,
            [collectionName]: items.length
          }
        });

        onData(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, collectionName);
        if (cancelled) return;

        if (retryCount < MAX_SILENT_RETRIES) {
          const delay = RETRY_DELAYS_MS[retryCount] ?? 5000;
          retryCount += 1;
          if (activeUnsub) {
            activeUnsub();
            activeUnsub = null;
          }
          retryTimer = setTimeout(() => {
            startListener();
          }, delay);
          return;
        }

        if (isConnectivityError(error)) {
          updateStatus({ connected: false, error: FRIENDLY_CONNECTION_ERROR });
          onError?.(new Error(FRIENDLY_CONNECTION_ERROR));
        } else {
          onError?.(error instanceof Error ? error : new Error('Não foi possível sincronizar este módulo.'));
        }
      }
    );
  };

  startListener();

  return () => {
    cancelled = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (activeUnsub) {
      activeUnsub();
      activeUnsub = null;
    }
  };
}

let bootProbeInFlight: Promise<boolean> | null = null;

// Boot initializer: verify connection with silent retries before surfacing connectivity alert
export async function initializeDatabase(): Promise<boolean> {
  if (bootProbeInFlight) return bootProbeInFlight;

  bootProbeInFlight = (async () => {
    const delays = [0, 1200, 2500];
    let isHealthy = false;
    for (let i = 0; i < delays.length; i++) {
      if (delays[i] > 0) {
        await new Promise(resolve => setTimeout(resolve, delays[i]));
      }
      isHealthy = await testConnection();
      if (isHealthy) break;
    }

    updateStatus({
      connected: isHealthy,
      lastSync: isHealthy ? new Date().toLocaleTimeString('pt-BR') : currentDbStatus.lastSync,
      error: isHealthy ? null : FRIENDLY_CONNECTION_ERROR
    });
    return isHealthy;
  })().finally(() => {
    bootProbeInFlight = null;
  });

  return bootProbeInFlight;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (currentDbStatus.error) {
      initializeDatabase().catch(() => {});
    }
  });
}

export function getDatabaseStatus(): DatabaseStatus {
  return currentDbStatus;
}

export interface MasterSyncResult {
  success: boolean;
  timestamp: string;
  syncedCollections: Record<string, number>;
  totalRecords: number;
  error?: string;
}

export async function syncAllSystemDataToCloud(customData?: Record<string, any[]>): Promise<MasterSyncResult> {
  updateStatus({ syncing: true });
  const result: MasterSyncResult = {
    success: false,
    timestamp: new Date().toISOString(),
    syncedCollections: {},
    totalRecords: 0
  };

  try {
    const collectionsToSync: Record<string, any[]> = customData || {};

    const readLocal = (key: string): any[] => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        return [];
      }
    };

    if (!collectionsToSync['system_settings']) {
      const settings = localStorage.getItem('vbsport_settings');
      if (settings) {
        collectionsToSync['system_settings'] = [{ id: 'general', ...JSON.parse(settings) }];
      }
    }

    const defaultMappings: Record<string, string> = {
      students: 'vbsport_students',
      plans: 'vbsport_plans',
      additional_services: 'glprofit_additional_services',
      exercises_catalog: 'glprofit_exercises_catalog',
      empresas_clientes: 'vbsport_empresas_clientes',
      financial_transactions: 'vbsport_transactions',
      classes: 'vbsport_classes',
      workouts: 'vbsport_workouts',
      leads: 'vbsport_leads',
      products: 'vbsport_products',
      comandas: 'vbsport_comandas',
      stock_movements: 'vbsport_stock_movements',
      suppliers: 'vbsport_suppliers',
      recurring_charges: 'vbsport_recurring',
      payment_links: 'vbsport_payment_links',
      crm_activities: 'vbsport_crm_activities',
      crm_automations: 'vbsport_crm_automations',
      satisfaction_surveys: 'vbsport_crm_surveys',
      calendar_events: 'vbsport_calendar_events',
      system_users: 'vbsport_system_users',
      team_tasks: 'vbsport_google_tasks',
      folha_teachers: 'vbsport_folha_teachers',
      folha_turmas: 'vbsport_folha_turmas',
      folha_eventos: 'vbsport_folha_eventos',
      folha_records: 'vbsport_folha_records',
      professor_commitments: 'vbsport_user_agenda_commitments',
      elenco_groups: 'glfit_elenco_groups',
      wellness_checkins: 'glprofit_wellness_checkins',
      physical_assessments: 'glprofit_physical_assessments',
      lesson_plans: 'glprofit_lesson_plans',
      whatsapp_chats: 'vbsport_whatsapp_chats',
      security_audit_logs: 'glprofit_security_audit_logs',
      student_invites: 'glprofit_student_invites',
      company_student_links: 'glprofit_company_student_links'
    };

    for (const [col, storageKey] of Object.entries(defaultMappings)) {
      if (!collectionsToSync[col]) {
        const data = readLocal(storageKey);
        if (data.length > 0) {
          collectionsToSync[col] = data;
        }
      }
    }

    const tabConfigs = localStorage.getItem('vbsport_tab_configurations');
    if (tabConfigs) {
      try {
        const parsed = JSON.parse(tabConfigs);
        const tabList = Object.entries(parsed).map(([key, val]: [string, any]) => ({
          id: key,
          ...val
        }));
        if (tabList.length > 0) {
          collectionsToSync['tab_settings'] = tabList;
        }
      } catch (err) {
        console.warn('Erro ao mapear tab_settings:', err);
      }
    }

    for (const [colName, items] of Object.entries(collectionsToSync)) {
      if (Array.isArray(items) && items.length > 0) {
        await syncCollectionToFirestore(colName, items);
        result.syncedCollections[colName] = items.length;
        result.totalRecords += items.length;
      }
    }

    result.success = true;
    updateStatus({
      connected: true,
      syncing: false,
      lastSync: new Date().toLocaleTimeString('pt-BR'),
      error: null
    });

    return result;
  } catch (error) {
    console.error('Sync all data warning:', error);
    result.error = FRIENDLY_CONNECTION_ERROR;
    updateStatus({ syncing: false, error: FRIENDLY_CONNECTION_ERROR });
    return result;
  }
}
