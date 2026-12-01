import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import * as fs from 'fs';
import * as path from 'path';
import { initializeApp as initializeAdminApp, getApps as getAdminApps } from 'firebase-admin/app';
import type { App as AdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';

const MASTER_ADMIN_EMAIL = 'glprofit.adm@gmail.com';
const MATRIX_COMPANY_ID = 'matriz-gl-pro-fit';

export type ServerLogLevel = 'INFO' | 'WARN' | 'ERROR';

const LOG_BASE_DIR = path.resolve(process.cwd(), 'log');

export function ensureLogDirectoryExists(baseDir: string = LOG_BASE_DIR): string {
  const resolvedBase = path.resolve(baseDir);
  if (!fs.existsSync(resolvedBase)) {
    fs.mkdirSync(resolvedBase, { recursive: true });
  }
  return resolvedBase;
}

export function getBrasiliaDateParts(date: Date = new Date()): {
  day: string;
  month: string;
  year: string;
  hours: string;
  minutes: string;
  seconds: string;
  fileName: string;
  timestamp: string;
} {
  const formatter = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const lookup: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = part.value;
    }
  }
  const day = (lookup.day || '01').padStart(2, '0');
  const month = (lookup.month || '01').padStart(2, '0');
  const year = lookup.year || '1970';
  const hours = (lookup.hour === '24' ? '00' : lookup.hour || '00').padStart(2, '0');
  const minutes = (lookup.minute || '00').padStart(2, '0');
  const seconds = (lookup.second || '00').padStart(2, '0');

  return {
    day,
    month,
    year,
    hours,
    minutes,
    seconds,
    fileName: `${day}-${month}-${year}.log`,
    timestamp: `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`,
  };
}

function sanitizeLogSegment(raw: unknown, maxLen: number = 300): string {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function resolveDailyLogFilePath(date: Date = new Date(), baseDir: string = LOG_BASE_DIR): string {
  const safeBaseDir = ensureLogDirectoryExists(baseDir);
  const { fileName } = getBrasiliaDateParts(date);
  const safeFileName = path.basename(fileName);
  const resolvedPath = path.resolve(safeBaseDir, safeFileName);
  if (!resolvedPath.startsWith(safeBaseDir + path.sep)) {
    throw new Error('Caminho de arquivo de log inválido.');
  }
  return resolvedPath;
}

export function formatServerLogLine(params: {
  level: ServerLogLevel;
  moduleOrRoute: string;
  description: string;
  userOrIp: string;
  date?: Date;
}): string {
  const { timestamp } = getBrasiliaDateParts(params.date || new Date());
  const level = params.level;
  const route = sanitizeLogSegment(params.moduleOrRoute || 'SERVER', 120);
  const description = sanitizeLogSegment(params.description || 'Evento registrado', 400);
  const actor = sanitizeLogSegment(params.userOrIp || 'IP: interno', 180);
  return `[${timestamp}] [${level}] [${route}] - ${description} | ${actor}\n`;
}

export function writeServerLog(params: {
  level: ServerLogLevel;
  moduleOrRoute: string;
  description: string;
  userOrIp: string;
  date?: Date;
  baseDir?: string;
}): void {
  try {
    const filePath = resolveDailyLogFilePath(params.date || new Date(), params.baseDir || LOG_BASE_DIR);
    const line = formatServerLogLine(params);
    fs.appendFile(filePath, line, { encoding: 'utf8' }, (err) => {
      if (err) {
        console.error('[server-logger] Falha ao gravar log físico:', err.message);
      }
    });
  } catch (err: any) {
    console.error('[server-logger] Erro ao preparar diretório/arquivo de log:', err?.message || err);
  }
}

export function writeServerLogSync(params: {
  level: ServerLogLevel;
  moduleOrRoute: string;
  description: string;
  userOrIp: string;
  date?: Date;
  baseDir?: string;
}): void {
  try {
    const filePath = resolveDailyLogFilePath(params.date || new Date(), params.baseDir || LOG_BASE_DIR);
    const line = formatServerLogLine(params);
    fs.appendFileSync(filePath, line, { encoding: 'utf8' });
  } catch (err: any) {
    console.error('[server-logger] Erro síncrono ao gravar log físico:', err?.message || err);
  }
}

// Garante criação imediata da pasta log/ na inicialização do backend
ensureLogDirectoryExists();

interface FirebaseAppletConfig {
  projectId: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as FirebaseAppletConfig;
    }
  } catch (err) {
    console.error('[server] Falha ao ler firebase-applet-config.json:', err);
  }
  return {
    projectId: process.env.GOOGLE_CLOUD_PROJECT || 'articulate-balm-vn2tx',
    authDomain: 'articulate-balm-vn2tx.firebaseapp.com',
  };
}

const firebaseConfig = loadFirebaseAppletConfig();

function getAdminServices() {
  let adminApp: AdminApp;
  const existing = getAdminApps();
  if (existing.length > 0) {
    adminApp = existing[0];
  } else {
    adminApp = initializeAdminApp({
      projectId: firebaseConfig.projectId,
    });
  }
  const adminAuth = getAdminAuth(adminApp);
  const adminDb = firebaseConfig.firestoreDatabaseId
    ? getAdminFirestore(adminApp, firebaseConfig.firestoreDatabaseId)
    : getAdminFirestore(adminApp);
  return { adminApp, adminAuth, adminDb };
}

interface AuthenticatedRequest extends Request {
  authUser?: DecodedIdToken;
  logDescription?: string;
  logActor?: string;
}

function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : req.socket?.remoteAddress || req.ip || '127.0.0.1';
  return sanitizeLogSegment(rawIp, 64) || '127.0.0.1';
}

function resolveRequestActor(req: AuthenticatedRequest, responseBody?: any): string {
  const ip = extractClientIp(req);
  const uid = req.authUser?.uid || responseBody?.uid || responseBody?.authUid || req.body?.empresa?.id || req.body?.user?.id;
  const email = req.authUser?.email || req.body?.email || req.body?.empresa?.email || req.body?.user?.email;
  const parts: string[] = [];
  if (uid) parts.push(`ID: ${sanitizeLogSegment(uid, 64)}`);
  if (email) parts.push(`Usuário: ${sanitizeLogSegment(email, 80)}`);
  parts.push(`IP: ${ip}`);
  return parts.join(' | ');
}

function describeApiEvent(req: AuthenticatedRequest, statusCode: number, responseBody?: any): string {
  if (req.logDescription) {
    return req.logDescription;
  }
  const method = req.method.toUpperCase();
  const routePath = (req.originalUrl || req.url || '').split('?')[0];
  const msg = typeof responseBody?.message === 'string' ? responseBody.message : typeof responseBody?.error === 'string' ? responseBody.error : '';

  if (statusCode >= 500) {
    return msg ? `Erro interno na operação (${statusCode}): ${msg}` : `Falha interna na requisição (${statusCode})`;
  }
  if (statusCode === 401 || statusCode === 403) {
    return msg ? `Acesso negado (${statusCode}): ${msg}` : `Tentativa de acesso negado (${statusCode})`;
  }
  if (statusCode >= 400) {
    return msg ? `Alerta de validação/requisição (${statusCode}): ${msg}` : `Requisição rejeitada (${statusCode})`;
  }

  if (routePath === '/api/empresas/provision') {
    return responseBody?.fallbackToClient
      ? 'Provisionamento de empresa delegado ao cliente autenticado'
      : `Novo cadastro de empresa realizado (${sanitizeLogSegment(req.body?.empresa?.name || req.body?.empresa?.id || 'Empresa', 80)})`;
  }
  if (routePath === '/api/empresas/resend-welcome') {
    return `Reenvio de acesso/boas-vindas solicitado para empresa (${sanitizeLogSegment(req.body?.email || '', 80)})`;
  }
  if (routePath.includes('/set-password')) {
    return `Definição/atualização de senha de empresa realizada`;
  }
  if (routePath === '/api/team/users') {
    return responseBody?.fallbackToClient
      ? 'Cadastro de usuário da equipe delegado ao cliente autenticado'
      : `Novo cadastro de usuário da equipe realizado (${sanitizeLogSegment(req.body?.user?.role || 'colaborador', 40)})`;
  }
  if (routePath.endsWith('/status') && routePath.startsWith('/api/empresas/')) {
    return `Alteração de status de empresa para "${sanitizeLogSegment(req.body?.status || '', 24)}"`;
  }
  if (routePath === '/api/cadastro/validate-link') {
    return responseBody?.valid
      ? `Validação de link de convite de aluno concluída (${sanitizeLogSegment(req.query?.companyId || '', 64)})`
      : `Alerta na validação de link de convite: ${sanitizeLogSegment(responseBody?.reason || 'INVÁLIDO', 64)}`;
  }
  if (routePath === '/api/ai/dashboard-report') {
    return `Relatório analítico gerado para sub-aba "${sanitizeLogSegment(req.body?.subTab || 'gerencial', 40)}"`;
  }
  if (routePath === '/api/health') {
    return 'Verificação de integridade da API realizada';
  }
  if (method === 'POST') return msg || 'Novo registro/ação criado via API';
  if (method === 'PUT' || method === 'PATCH') return msg || 'Atualização de registro realizada via API';
  if (method === 'DELETE') return msg || 'Exclusão de registro realizada via API';
  return msg || 'Operação concluída com sucesso';
}

function sanitizeForServerFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForServerFirestore(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined && k !== 'password') {
        clean[k] = sanitizeForServerFirestore(v);
      }
    }
    return clean as T;
  }
  return value;
}

const VALID_ENTITY_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function isValidEntityId(id: string): boolean {
  return VALID_ENTITY_ID_RE.test(id);
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendTransactionalWelcomeEmail(params: {
  to: string;
  companyName: string;
  ownerName?: string;
  resetLink: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return { sent: false, reason: 'NO_EMAIL_PROVIDER' };
  }
  try {
    const fromEmail = process.env.WELCOME_EMAIL_FROM || 'GL PRO FIT <no-reply@glprofit.com.br>';
    const safeCompany = escapeHtml(params.companyName);
    const safeOwner = escapeHtml(params.ownerName || '');
    const safeTo = escapeHtml(params.to);
    const safeResetLink = escapeHtml(params.resetLink);
    const html = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #0284c7;">Bem-vindo ao GL PRO FIT</h2>
        <p>Olá${safeOwner ? `, ${safeOwner}` : ''}!</p>
        <p>A conta da empresa <strong>${safeCompany}</strong> foi criada com sucesso no GL PRO FIT Enterprise Suite.</p>
        <p><strong>E-mail de acesso:</strong> ${safeTo}</p>
        <p>Para definir sua senha inicial e acessar o sistema, clique no botão abaixo:</p>
        <p style="margin: 24px 0;">
          <a href="${safeResetLink}" style="background: #0284c7; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: bold;">
            Definir Minha Senha
          </a>
        </p>
        <p style="font-size: 12px; color: #64748b;">Se você não solicitou este cadastro, ignore esta mensagem.</p>
      </div>
    `;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject: `Acesso liberado — ${params.companyName} | GL PRO FIT`,
        html,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('[server] Resend welcome email failed:', response.status, detail);
      writeServerLog({
        level: 'ERROR',
        moduleOrRoute: 'EMAIL/RESEND',
        description: `Falha no envio de e-mail transacional (HTTP ${response.status})`,
        userOrIp: `Destinatário: ${params.to}`,
      });
      return { sent: false, reason: 'PROVIDER_ERROR' };
    }
    return { sent: true };
  } catch (err: any) {
    console.error('[server] Transactional email error:', err);
    writeServerLog({
      level: 'ERROR',
      moduleOrRoute: 'EMAIL/RESEND',
      description: `Exceção no serviço de e-mail: ${err?.message || 'erro desconhecido'}`,
      userOrIp: `Destinatário: ${params.to}`,
    });
    return { sent: false, reason: 'PROVIDER_EXCEPTION' };
  }
}

export const AI_ALLOWED_ROLES = new Set(['admin', 'empresa', 'gerente', 'financeiro']);
export const AI_RATE_LIMIT_MAX_CALLS = 30;
export const AI_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

const aiUsageWindows = new Map<string, number[]>();

export function resetAiRateLimitStore() {
  aiUsageWindows.clear();
}

export function checkAndConsumeAiQuota(
  uid: string,
  nowMs: number = Date.now(),
  maxCalls: number = AI_RATE_LIMIT_MAX_CALLS,
  windowMs: number = AI_RATE_LIMIT_WINDOW_MS
): { allowed: boolean; remaining: number; countInWindow: number } {
  const cutoff = nowMs - windowMs;
  const previous = aiUsageWindows.get(uid) || [];
  const activeTimestamps = previous.filter((ts) => ts > cutoff);
  if (activeTimestamps.length >= maxCalls) {
    aiUsageWindows.set(uid, activeTimestamps);
    return { allowed: false, remaining: 0, countInWindow: activeTimestamps.length };
  }
  activeTimestamps.push(nowMs);
  aiUsageWindows.set(uid, activeTimestamps);
  return {
    allowed: true,
    remaining: Math.max(0, maxCalls - activeTimestamps.length),
    countInWindow: activeTimestamps.length,
  };
}

function isDecodedMasterAdmin(decoded?: DecodedIdToken): boolean {
  if (!decoded) return false;
  const email = (decoded.email || '').trim().toLowerCase();
  return email === MASTER_ADMIN_EMAIL || decoded.role === 'admin';
}

async function resolveUserRoleForAi(decoded?: DecodedIdToken): Promise<string> {
  if (!decoded) return '';
  const email = (decoded.email || '').trim().toLowerCase();
  if (email === MASTER_ADMIN_EMAIL) return 'admin';
  const claimRole = typeof decoded.role === 'string' ? decoded.role.trim().toLowerCase() : '';
  if (claimRole) return claimRole;
  try {
    const { adminDb } = getAdminServices();
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    if (userSnap.exists) {
      const data = userSnap.data() || {};
      if (data.active === false) return '';
      const r = String(data.role || '').trim().toLowerCase();
      if (r) return r;
    }
    const sysSnap = await adminDb.collection('system_users').doc(decoded.uid).get();
    if (sysSnap.exists) {
      const data = sysSnap.data() || {};
      if (data.active === false) return '';
      const r = String(data.role || '').trim().toLowerCase();
      if (r) return r;
    }
  } catch {
    // Fallback silencioso quando Admin DB não possui ADC local
  }
  return '';
}

export interface ServerAppOptions {
  verifyIdToken?: (token: string) => Promise<DecodedIdToken>;
  resolveUserRole?: (decoded: DecodedIdToken) => Promise<string>;
  recordAiUsage?: (uid: string, timestampMs: number, countInWindow: number) => Promise<void>;
  generateAiDashboardContent?: (params: {
    apiKey: string;
    prompt: string;
    schema: Record<string, unknown>;
  }) => Promise<string>;
  skipViteMiddleware?: boolean;
  logBaseDir?: string;
}

export async function createServerApp(options: ServerAppOptions = {}) {
  const activeLogDir = ensureLogDirectoryExists(options.logBaseDir || LOG_BASE_DIR);
  const app = express();
  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  // Interceptor / Middleware Global de Logs Físicos Diários (log/dd-mm-aaaa.log)
  app.use((req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const rawPath = (req.originalUrl || req.url || '').split('?')[0];
    if (!rawPath.startsWith('/api/')) {
      return next();
    }

    let capturedBody: any;
    const originalJson = res.json.bind(res);
    res.json = ((body?: any) => {
      capturedBody = body;
      return originalJson(body);
    }) as typeof res.json;

    res.on('finish', () => {
      const status = res.statusCode;
      const isInvalidInviteCheck =
        rawPath === '/api/cadastro/validate-link' && capturedBody && capturedBody.valid === false;

      const level: ServerLogLevel =
        status >= 500 || capturedBody?.errorCode === 'AI_GENERATION_FAILED'
          ? 'ERROR'
          : status >= 400 || isInvalidInviteCheck
            ? 'WARN'
            : 'INFO';

      const moduleOrRoute = `${req.method.toUpperCase()} ${rawPath}`;
      const description = describeApiEvent(req, status, capturedBody);
      const userOrIp = req.logActor || resolveRequestActor(req, capturedBody);

      writeServerLog({
        level,
        moduleOrRoute,
        description,
        userOrIp,
        baseDir: activeLogDir,
      });
    });

    return next();
  });

  const verifyBearerToken = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({ ok: false, message: 'Sessão expirada ou não autenticada.' });
    }
    try {
      let decoded: DecodedIdToken;
      if (options.verifyIdToken) {
        decoded = await options.verifyIdToken(match[1]);
      } else {
        const { adminAuth } = getAdminServices();
        decoded = await adminAuth.verifyIdToken(match[1]);
      }
      req.authUser = decoded;
      return next();
    } catch {
      return res.status(401).json({ ok: false, message: 'Sessão inválida. Faça login novamente.' });
    }
  };

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, status: 'healthy' });
  });

  // 1. Provisionar Empresa Cliente + Auth UID + Link/E-mail de Boas-Vindas (Exclusivo ADM Master)
  app.post('/api/empresas/provision', verifyBearerToken, async (req: AuthenticatedRequest, res: Response) => {
    if (!isDecodedMasterAdmin(req.authUser)) {
      return res.status(403).json({
        ok: false,
        message: 'Acesso negado. Apenas o Administrador Master pode cadastrar empresas.',
      });
    }

    const empresaInput = req.body?.empresa;
    const initialPasswordRaw = typeof req.body?.initialPassword === 'string' ? req.body.initialPassword.trim() : '';
    const hasInitialPassword = initialPasswordRaw.length >= 6;
    if (!empresaInput || !empresaInput.id || !empresaInput.name || !empresaInput.email) {
      return res.status(400).json({
        ok: false,
        message: 'Preencha os campos obrigatórios da empresa (nome e e-mail corporativo).',
      });
    }

    const cleanEmail = String(empresaInput.email).trim().toLowerCase();
    const empresaId = String(empresaInput.id).trim();
    const empresaName = String(empresaInput.name).trim();
    const ownerName = String(empresaInput.ownerName || empresaName).trim();
    if (!isValidEntityId(empresaId)) {
      return res.status(400).json({ ok: false, message: 'Identificador da empresa inválido.' });
    }

    try {
      const { adminAuth, adminDb } = getAdminServices();

      // Garantir unicidade de conta no Firebase Auth para o e-mail (sem duplicação)
      let authUid = '';
      try {
        const existingUser = await adminAuth.getUserByEmail(cleanEmail);
        authUid = existingUser.uid;
        if (hasInitialPassword) {
          await adminAuth.updateUser(authUid, {
            password: initialPasswordRaw,
            displayName: ownerName,
            disabled: empresaInput.status === 'bloqueado',
          });
        }
      } catch (lookupErr: any) {
        if (lookupErr?.code === 'auth/user-not-found') {
          const createdUser = await adminAuth.createUser({
            email: cleanEmail,
            ...(hasInitialPassword ? { password: initialPasswordRaw } : {}),
            displayName: ownerName,
            emailVerified: false,
            disabled: empresaInput.status === 'bloqueado',
          });
          authUid = createdUser.uid;
        } else {
          throw lookupErr;
        }
      }

      // Definir custom claims para alinhar role/companyId com o Firestore Rules
      if (cleanEmail !== MASTER_ADMIN_EMAIL) {
        await adminAuth.setCustomUserClaims(authUid, {
          role: 'empresa',
          companyId: empresaId,
        });
      }

      const sanitizedEmpresa = sanitizeForServerFirestore({
        ...empresaInput,
        id: empresaId,
        name: empresaName,
        ownerName,
        email: cleanEmail,
        status: empresaInput.status || 'ativo',
        authUid,
        authProvisioned: true,
        allowedModules: Array.isArray(empresaInput.allowedModules) && empresaInput.allowedModules.length > 0
          ? empresaInput.allowedModules
          : ['inicio', 'dashboards', 'clientes', 'professores', 'crm', 'agenda', 'financeiro', 'relatorios', 'configuracoes'],
        maxUsers: Number(empresaInput.maxUsers || 10),
        monthlyValue: Number(empresaInput.monthlyValue || 0),
        dueDate: String(empresaInput.dueDate || new Date().toISOString().split('T')[0]),
        activatedAt: String(empresaInput.activatedAt || new Date().toISOString().split('T')[0]),
      });

      await adminDb.collection('empresas_clientes').doc(empresaId).set(sanitizedEmpresa, { merge: true });

      if (cleanEmail !== MASTER_ADMIN_EMAIL) {
        const companyUserDoc = sanitizeForServerFirestore({
          id: authUid,
          name: ownerName,
          email: cleanEmail,
          role: 'empresa',
          phone: String(empresaInput.phone || ''),
          department: 'Gestão da Empresa',
          active: sanitizedEmpresa.status !== 'bloqueado',
          createdAt: new Date().toISOString().split('T')[0],
          mustChangePassword: true,
          permissions: sanitizedEmpresa.allowedModules,
          companyId: empresaId,
          empresaId,
          empresaName,
        });

        await adminDb.collection('users').doc(authUid).set(companyUserDoc, { merge: true });
        await adminDb.collection('system_users').doc(authUid).set(companyUserDoc, { merge: true });
      }

      const resetLink = await adminAuth.generatePasswordResetLink(cleanEmail, {
        url: req.headers.origin ? `${req.headers.origin}/?view=login` : `https://${firebaseConfig.authDomain}/`,
      });

      const emailDispatch = await sendTransactionalWelcomeEmail({
        to: cleanEmail,
        companyName: empresaName,
        ownerName,
        resetLink,
      });

      return res.json({
        ok: true,
        authUid,
        empresaId,
        emailSent: emailDispatch.sent,
        needsClientReset: !emailDispatch.sent,
      });
    } catch (err: any) {
      console.warn('[server] /api/empresas/provision delegando ao cliente:', err?.message || err);
      return res.status(200).json({
        ok: false,
        fallbackToClient: true,
        message: 'Provisionamento delegado ao Firebase Auth/Firestore no cliente.',
      });
    }
  });

  // 2. Reenviar E-mail de Boas-Vindas / Definição de Senha da Empresa (Exclusivo ADM Master)
  app.post('/api/empresas/resend-welcome', verifyBearerToken, async (req: AuthenticatedRequest, res: Response) => {
    if (!isDecodedMasterAdmin(req.authUser)) {
      return res.status(403).json({
        ok: false,
        message: 'Acesso negado.',
      });
    }

    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const companyName = String(req.body?.name || 'Empresa GL PRO FIT').trim();
    const ownerName = String(req.body?.ownerName || '').trim();
    const empresaId = String(req.body?.empresaId || '').trim();

    if (!cleanEmail) {
      return res.status(400).json({ ok: false, message: 'Informe um e-mail válido.' });
    }

    try {
      const { adminAuth } = getAdminServices();
      try {
        await adminAuth.getUserByEmail(cleanEmail);
      } catch (lookupErr: any) {
        if (lookupErr?.code === 'auth/user-not-found') {
          const created = await adminAuth.createUser({
            email: cleanEmail,
            displayName: ownerName || companyName,
          });
          if (empresaId) {
            await adminAuth.setCustomUserClaims(created.uid, {
              role: 'empresa',
              companyId: empresaId,
            });
          }
        } else {
          throw lookupErr;
        }
      }

      const resetLink = await adminAuth.generatePasswordResetLink(cleanEmail, {
        url: req.headers.origin ? `${req.headers.origin}/?view=login` : `https://${firebaseConfig.authDomain}/`,
      });
      const emailDispatch = await sendTransactionalWelcomeEmail({
        to: cleanEmail,
        companyName,
        ownerName,
        resetLink,
      });

      return res.json({
        ok: true,
        emailSent: emailDispatch.sent,
        needsClientReset: !emailDispatch.sent,
      });
    } catch (err: any) {
      console.warn('[server] /api/empresas/resend-welcome delegando ao cliente:', err?.message || err);
      return res.status(200).json({
        ok: false,
        fallbackToClient: true,
        message: 'Envio delegado ao Firebase Auth no cliente.',
      });
    }
  });

  // 2b. Definir ou Atualizar Senha de Acesso de Empresa Cliente no Firebase Auth (Exclusivo ADM Master)
  app.post('/api/empresas/:empresaId/set-password', verifyBearerToken, async (req: AuthenticatedRequest, res: Response) => {
    if (!isDecodedMasterAdmin(req.authUser)) {
      return res.status(403).json({
        ok: false,
        message: 'Acesso negado. Apenas o Administrador Master pode definir senhas de acesso.',
      });
    }

    const empresaId = String(req.params.empresaId || '').trim();
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '').trim();
    const companyName = String(req.body?.name || 'Empresa GL PRO FIT').trim();
    const ownerName = String(req.body?.ownerName || companyName).trim();
    const allowedModules = Array.isArray(req.body?.allowedModules) && req.body.allowedModules.length > 0
      ? req.body.allowedModules
      : ['inicio', 'dashboards', 'clientes', 'professores', 'crm', 'agenda', 'financeiro', 'relatorios', 'configuracoes'];
    const isActive = req.body?.status !== 'bloqueado';

    if (!empresaId || !isValidEntityId(empresaId) || !cleanEmail || cleanEmail === MASTER_ADMIN_EMAIL) {
      return res.status(400).json({ ok: false, message: 'Dados da empresa inválidos para definir acesso.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, message: 'A senha deve ter no mínimo 6 caracteres.' });
    }

    try {
      const { adminAuth, adminDb } = getAdminServices();
      let authUid = '';
      try {
        const existingUser = await adminAuth.getUserByEmail(cleanEmail);
        authUid = existingUser.uid;
        await adminAuth.updateUser(authUid, {
          password,
          displayName: ownerName,
          disabled: !isActive,
        });
      } catch (lookupErr: any) {
        if (lookupErr?.code === 'auth/user-not-found') {
          const createdUser = await adminAuth.createUser({
            email: cleanEmail,
            password,
            displayName: ownerName,
            emailVerified: false,
            disabled: !isActive,
          });
          authUid = createdUser.uid;
        } else {
          throw lookupErr;
        }
      }

      await adminAuth.setCustomUserClaims(authUid, {
        role: 'empresa',
        companyId: empresaId,
      });

      const companyUserDoc = sanitizeForServerFirestore({
        id: authUid,
        name: ownerName,
        email: cleanEmail,
        role: 'empresa',
        department: companyName,
        active: isActive,
        createdAt: new Date().toISOString().split('T')[0],
        permissions: allowedModules,
        companyId: empresaId,
        empresaId,
        empresaName: companyName,
      });

      await adminDb.collection('users').doc(authUid).set(companyUserDoc, { merge: true });
      await adminDb.collection('system_users').doc(authUid).set(companyUserDoc, { merge: true });
      await adminDb.collection('empresas_clientes').doc(empresaId).set(
        {
          authUid,
          authProvisioned: true,
          welcomeEmailFailed: false,
        },
        { merge: true }
      );

      return res.json({ ok: true, authUid, empresaId });
    } catch (err: any) {
      console.warn('[server] /api/empresas/:empresaId/set-password delegando ao cliente:', err?.message || err);
      return res.status(200).json({
        ok: false,
        fallbackToClient: true,
        message: 'Provisionamento delegado ao Firebase Auth no cliente.',
      });
    }
  });

  // 2c. Cadastrar Usuário da Equipe / Professor com Firebase Auth + Custom Claims + Firestore (users, system_users, folha_teachers)
  app.post('/api/team/users', verifyBearerToken, async (req: AuthenticatedRequest, res: Response) => {
    const caller = req.authUser;
    if (!caller || !caller.uid) {
      return res.status(401).json({ ok: false, message: 'Sessão expirada ou não autenticada.' });
    }

    const userInput = req.body?.user;
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const syncToFolha = Boolean(req.body?.syncToFolha);
    const hourlyRateRaw = Number(req.body?.hourlyRate);
    const hourlyRate = Number.isFinite(hourlyRateRaw) && hourlyRateRaw >= 0 ? hourlyRateRaw : 50;

    if (!userInput || !userInput.name || !userInput.email || !userInput.role) {
      return res.status(400).json({ ok: false, message: 'Preencha nome, e-mail e cargo do usuário.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, message: 'A senha deve conter no mínimo 6 caracteres.' });
    }

    const cleanEmail = String(userInput.email).trim().toLowerCase();
    const cleanName = String(userInput.name).trim().slice(0, 128);
    const requestedRole = String(userInput.role).trim().toLowerCase();
    const allowedStaffRoles = new Set(['admin', 'empresa', 'gerente', 'treinador', 'recepcao', 'financeiro']);
    if (!allowedStaffRoles.has(requestedRole) || cleanEmail === MASTER_ADMIN_EMAIL) {
      return res.status(400).json({ ok: false, message: 'Cargo ou e-mail inválido para cadastro da equipe.' });
    }

    const isMaster = isDecodedMasterAdmin(caller);
    const requestedCompanyId = String(userInput.companyId || userInput.empresaId || '').trim() || MATRIX_COMPANY_ID;
    if (!isValidEntityId(requestedCompanyId)) {
      return res.status(400).json({ ok: false, message: 'Identificador da empresa inválido.' });
    }
    const tokenRole = String(caller.role || '').trim().toLowerCase();
    const tokenCompanyId = String(caller.companyId || '').trim();

    if (!isMaster) {
      if (requestedRole === 'admin') {
        return res.status(403).json({
          ok: false,
          message: 'Apenas o Administrador Master pode conceder perfil Administrador.',
        });
      }
      if (tokenRole && tokenRole !== 'empresa' && tokenRole !== 'gerente') {
        return res.status(403).json({
          ok: false,
          message: 'Acesso negado. Apenas gestores podem cadastrar usuários da equipe.',
        });
      }
      if (tokenCompanyId && requestedCompanyId !== tokenCompanyId) {
        return res.status(403).json({
          ok: false,
          message: 'Não é permitido cadastrar usuários para outra empresa.',
        });
      }
    }

    try {
      const { adminAuth, adminDb } = getAdminServices();
      const callerEmail = String(caller.email || '').trim().toLowerCase();

      let callerRole = isMaster ? 'admin' : await resolveUserRoleForAi(caller);
      let callerCompanyId = isMaster
        ? MATRIX_COMPANY_ID
        : String(caller.companyId || '').trim();

      if (!isMaster) {
        const callerSnap = await adminDb.collection('users').doc(caller.uid).get();
        if (callerSnap.exists) {
          const d = callerSnap.data() || {};
          if (d.active === false) {
            return res.status(403).json({
              ok: false,
              message: 'Sua conta está desativada e não pode cadastrar usuários.',
            });
          }
          callerRole = String(d.role || callerRole).trim().toLowerCase();
          callerCompanyId = String(d.companyId || d.empresaId || callerCompanyId).trim();
        }
        if (!callerCompanyId && callerEmail) {
          const empByEmail = await adminDb
            .collection('empresas_clientes')
            .where('email', '==', callerEmail)
            .limit(1)
            .get();
          if (!empByEmail.empty) {
            callerRole = 'empresa';
            callerCompanyId = empByEmail.docs[0].id;
          }
        }
        if (callerRole !== 'empresa' && callerRole !== 'gerente') {
          return res.status(403).json({
            ok: false,
            message: 'Acesso negado. Apenas gestores podem cadastrar usuários da equipe.',
          });
        }
        if (requestedRole === 'admin') {
          return res.status(403).json({
            ok: false,
            message: 'Apenas o Administrador Master pode conceder perfil Administrador.',
          });
        }
        if (!callerCompanyId || requestedCompanyId !== callerCompanyId) {
          return res.status(403).json({
            ok: false,
            message: 'Não é permitido cadastrar usuários para outra empresa.',
          });
        }
      }

      const targetCompanyId = isMaster ? requestedCompanyId : callerCompanyId;

      const existingSysSnap = await adminDb
        .collection('system_users')
        .where('email', '==', cleanEmail)
        .limit(1)
        .get();
      if (!existingSysSnap.empty) {
        return res.status(409).json({
          ok: false,
          message: 'Já existe um usuário cadastrado com este e-mail.',
        });
      }

      let authUid = '';
      try {
        const existingAuth = await adminAuth.getUserByEmail(cleanEmail);
        authUid = existingAuth.uid;
        const [existingUserDoc, existingSysDoc] = await Promise.all([
          adminDb.collection('users').doc(authUid).get(),
          adminDb.collection('system_users').doc(authUid).get(),
        ]);
        const existingProfile = (existingUserDoc.exists ? existingUserDoc.data() : existingSysDoc.data()) || {};
        const existingRole = String(existingProfile.role || '').trim().toLowerCase();
        const existingCompanyId = String(existingProfile.companyId || existingProfile.empresaId || '').trim();
        if (
          existingRole === 'admin' ||
          (existingCompanyId && existingCompanyId !== targetCompanyId)
        ) {
          return res.status(409).json({
            ok: false,
            message: 'Este e-mail já pertence a uma conta vinculada a outro ambiente.',
          });
        }
        await adminAuth.updateUser(authUid, {
          password,
          displayName: cleanName,
          disabled: userInput.active === false,
        });
      } catch (lookupErr: any) {
        if (lookupErr?.code === 'auth/user-not-found') {
          const created = await adminAuth.createUser({
            email: cleanEmail,
            password,
            displayName: cleanName,
            emailVerified: false,
            disabled: userInput.active === false,
          });
          authUid = created.uid;
        } else {
          throw lookupErr;
        }
      }

      await adminAuth.setCustomUserClaims(authUid, {
        role: requestedRole,
        companyId: targetCompanyId,
      });

      const createdAt = new Date().toISOString().slice(0, 10);
      const userDoc = sanitizeForServerFirestore({
        ...userInput,
        id: authUid,
        name: cleanName,
        email: cleanEmail,
        role: requestedRole,
        active: userInput.active !== false,
        companyId: targetCompanyId,
        empresaId: targetCompanyId,
        createdAt,
        lastLogin: 'Nunca acessou',
      });

      await Promise.all([
        adminDb.collection('users').doc(authUid).set(userDoc, { merge: true }),
        adminDb.collection('system_users').doc(authUid).set(userDoc, { merge: true }),
      ]);

      let teacherDoc: Record<string, unknown> | undefined;
      if (syncToFolha) {
        teacherDoc = sanitizeForServerFirestore({
          id: authUid,
          name: cleanName,
          email: cleanEmail,
          role: 'teacher',
          hourlyRate,
          phone: userDoc.phone || '',
          department: userDoc.department || 'Professores & Treinamento',
          companyId: targetCompanyId,
          active: true,
        });
        await adminDb.collection('folha_teachers').doc(authUid).set(teacherDoc, { merge: true });
      }

      return res.json({
        ok: true,
        uid: authUid,
        user: userDoc,
        teacher: teacherDoc,
      });
    } catch (err: any) {
      console.warn('[server] /api/team/users delegando ao cliente:', err?.message || err);
      return res.status(200).json({
        ok: false,
        fallbackToClient: true,
        message: 'Cadastro delegado ao Firebase Auth/Firestore no cliente.',
      });
    }
  });

  // 3. Alteração de Status Ativo/Bloqueado de Empresa (Exclusivo ADM Master, bloqueia auto-alteração com HTTP 403)
  app.patch('/api/empresas/:empresaId/status', verifyBearerToken, async (req: AuthenticatedRequest, res: Response) => {
    const targetEmpresaId = String(req.params.empresaId || '').trim();
    const nextStatus = req.body?.status;

    if (!targetEmpresaId || (nextStatus !== 'ativo' && nextStatus !== 'bloqueado')) {
      return res.status(400).json({
        ok: false,
        message: 'Dados inválidos para atualização de status.',
      });
    }

    const callerCompanyId = String(req.authUser?.companyId || '').trim();
    const isMaster = isDecodedMasterAdmin(req.authUser);

    // Bloqueio obrigatório (403) para não-ADM Master ou tentativa de alterar a própria empresa logada
    if (!isMaster || (callerCompanyId && callerCompanyId === targetEmpresaId) || targetEmpresaId === MATRIX_COMPANY_ID) {
      return res.status(403).json({
        ok: false,
        message: 'Ação não permitida. Apenas o Administrador Master pode ativar ou desativar empresas terceiras.',
      });
    }

    try {
      const { adminDb } = getAdminServices();
      await adminDb.collection('empresas_clientes').doc(targetEmpresaId).set(
        { status: nextStatus },
        { merge: true }
      );
      return res.json({ ok: true, empresaId: targetEmpresaId, status: nextStatus });
    } catch (err: any) {
      console.warn('[server] /api/empresas/:empresaId/status delegando ao cliente:', err?.message || err);
      return res.status(200).json({
        ok: false,
        fallbackToClient: true,
        message: 'Atualização delegada ao Firestore no cliente.',
      });
    }
  });

  // 4. Validação de Link B2B de Convite de Aluno
  app.get('/api/cadastro/validate-link', async (req: Request, res: Response) => {
    const inviteId = String(req.query.invite || '').trim();
    const companyId = String(req.query.companyId || '').trim();

    if (!companyId || !/^[a-zA-Z0-9_-]{2,128}$/.test(companyId)) {
      return res.json({ valid: false, reason: 'INVALID_COMPANY_ID' });
    }

    try {
      const { adminDb } = getAdminServices();
      if (inviteId) {
        const invSnap = await adminDb.collection('student_invites').doc(inviteId).get();
        if (!invSnap.exists) {
          return res.json({ valid: false, reason: 'INVITE_NOT_FOUND' });
        }
        const invData = invSnap.data() as Record<string, any>;
        const invCompanyId = String(invData.companyId || invData.empresaId || '').trim();
        if (invData.status !== 'pendente' || (invCompanyId && invCompanyId !== companyId)) {
          return res.json({ valid: false, reason: 'INVITE_INVALID_OR_EXPIRED' });
        }
      }

      if (companyId !== MATRIX_COMPANY_ID) {
        const empSnap = await adminDb.collection('empresas_clientes').doc(companyId).get();
        if (!empSnap.exists) {
          return res.json({ valid: false, reason: 'COMPANY_NOT_FOUND' });
        }
        const empData = empSnap.data() as Record<string, any>;
        if (empData.status === 'bloqueado') {
          return res.json({ valid: false, reason: 'COMPANY_BLOCKED' });
        }
        return res.json({
          valid: true,
          companyId,
          companyName: empData.name || 'Academia Parceira',
        });
      }

      return res.json({ valid: true, companyId });
    } catch (err: any) {
      // Caso o Admin SDK local não tenha credenciais ADC no sandbox, delega validação ao Firestore client
      console.warn('[server] /api/cadastro/validate-link fallback to client check:', err?.message || err);
      return res.json({ valid: true, checkClientSide: true, companyId });
    }
  });

  // 5. Relatório Analítico IA (Server-Side @google/genai + Schema Estruturado + Auth + RBAC + Rate Limit)
  app.post('/api/ai/dashboard-report', verifyBearerToken, async (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser;
    if (!authUser || !authUser.uid) {
      return res.status(401).json({ ok: false, message: 'Sessão expirada ou não autenticada.' });
    }

    const roleResolver = options.resolveUserRole || resolveUserRoleForAi;
    const callerRole = await roleResolver(authUser);
    if (!AI_ALLOWED_ROLES.has(callerRole)) {
      return res.status(403).json({
        ok: false,
        error: 'Acesso negado para análise de IA.',
        message: 'Seu perfil não possui permissão para gerar relatórios de IA.',
      });
    }

    const nowMs = Date.now();
    const quota = checkAndConsumeAiQuota(authUser.uid, nowMs);
    if (!quota.allowed) {
      return res.status(429).json({
        error: 'Limite de uso de IA atingido. Tente mais tarde.',
      });
    }

    // Sincronização best-effort do contador em ai_usage/{uid} (nunca bloqueia ou loga segredos)
    try {
      if (options.recordAiUsage) {
        await options.recordAiUsage(authUser.uid, nowMs, quota.countInWindow);
      } else {
        const { adminDb } = getAdminServices();
        await adminDb.collection('ai_usage').doc(authUser.uid).set(
          {
            uid: authUser.uid,
            lastCallAt: new Date(nowMs).toISOString(),
            countInWindow: quota.countInWindow,
          },
          { merge: true }
        );
      }
    } catch {
      // Sem impacto caso o sandbox não possua credenciais ADC para Admin Firestore
    }

    const body = (req.body || {}) as {
      subTab?: string;
      subTabTitle?: string;
      metricsData?: Record<string, unknown>;
      goalsConfig?: {
        focusMode?: string;
        customNotes?: string;
        goals?: Array<{ id?: string; label?: string; targetValue?: string; unit?: string }>;
      };
      focusMode?: string;
      customNotes?: string;
    };

    const subTab = String(body.subTab || 'gerencial').trim();
    const subTabTitle = String(body.subTabTitle || subTab.toUpperCase()).trim();
    const metricsData = body.metricsData && typeof body.metricsData === 'object' ? body.metricsData : {};
    const goalsList = Array.isArray(body.goalsConfig?.goals) ? body.goalsConfig!.goals! : [];
    const focusMode = String(body.focusMode || body.goalsConfig?.focusMode || 'equilibrado');
    const customNotes = String(body.customNotes || body.goalsConfig?.customNotes || '');

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!options.generateAiDashboardContent && (!apiKey || apiKey === 'AIzaSy...' || apiKey.toLowerCase().includes('your_'))) {
      return res.status(503).json({
        ok: false,
        errorCode: 'MISSING_API_KEY',
        message: 'Chave da API Gemini não configurada. Verifique ou selecione uma chave válida em Settings > Secrets.',
      });
    }

    try {
      const prompt = [
        `Você é um consultor executivo especialista em gestão de academias e centros de treinamento (GL PRO FIT).`,
        `Analise os indicadores reais da sub-aba "${subTabTitle}" (${subTab}) com foco estratégico "${focusMode}".`,
        customNotes ? `Diretrizes do gestor: ${customNotes}` : '',
        `Métricas atuais (JSON): ${JSON.stringify(metricsData)}`,
        `Metas configuradas (JSON): ${JSON.stringify(goalsList)}`,
        `Retorne um diagnóstico objetivo, pontos fortes, riscos críticos, confrontação das metas, 3 ações práticas priorizadas e uma simulação preditiva em português do Brasil.`,
        `Para targetTab nas ações, use apenas identificadores válidos entre: inicio, dashboards, clientes, professores, crm, agenda, whatsapp, financeiro, estoque, comandas, treino, avaliacoes, nutricao, bem_estar, relatorios, configuracoes.`,
      ].filter(Boolean).join('\n');

      const responseSchema: Record<string, unknown> = {
        type: Type.OBJECT,
        properties: {
          healthScore: { type: Type.INTEGER, description: 'Pontuação de saúde operacional de 0 a 100.' },
          status: { type: Type.STRING, description: 'otimo, atencao ou critico' },
          statusSummary: { type: Type.STRING },
          executiveSummary: { type: Type.STRING },
          goalsComparison: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                goalId: { type: Type.STRING },
                goalName: { type: Type.STRING },
                targetValue: { type: Type.STRING },
                currentValue: { type: Type.STRING },
                status: { type: Type.STRING, description: 'atingida, em_progresso, em_risco ou abaixo' },
                deviation: { type: Type.STRING },
                comment: { type: Type.STRING },
              },
            },
          },
          keyStrengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          criticalRisks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          actionableSuggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                priority: { type: Type.STRING, description: 'alta, media ou baixa' },
                timeframe: { type: Type.STRING },
                expectedImpact: { type: Type.STRING },
                suggestedAction: { type: Type.STRING },
                targetTab: { type: Type.STRING },
              },
            },
          },
          decisionSimulation: {
            type: Type.OBJECT,
            properties: {
              scenario: { type: Type.STRING },
              ifActionTaken: { type: Type.STRING },
              ifNoAction: { type: Type.STRING },
            },
          },
        },
      };

      let rawText = '';
      if (options.generateAiDashboardContent) {
        rawText = (await options.generateAiDashboardContent({ apiKey, prompt, schema: responseSchema })).trim();
      } else {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction: 'Responda exclusivamente em JSON válido em português do Brasil seguindo o schema fornecido, com valores concisos e acionáveis.',
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        rawText = (response.text || '').trim();
      }

      const parsed = rawText ? JSON.parse(rawText) : {};

      const validStatuses = new Set(['otimo', 'atencao', 'critico']);
      const normalizedStatus = validStatuses.has(parsed.status) ? parsed.status : 'atencao';
      const nowFormatted = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

      const reportPayload = {
        subTab,
        subTabTitle,
        generatedAt: nowFormatted,
        model: 'gemini-4-hydrogen',
        healthScore: typeof parsed.healthScore === 'number' ? Math.max(0, Math.min(100, Math.round(parsed.healthScore))) : 80,
        status: normalizedStatus,
        statusSummary: typeof parsed.statusSummary === 'string' && parsed.statusSummary ? parsed.statusSummary : 'Análise concluída.',
        executiveSummary: typeof parsed.executiveSummary === 'string' && parsed.executiveSummary ? parsed.executiveSummary : 'Diagnóstico operacional gerado.',
        goalsComparison: Array.isArray(parsed.goalsComparison) ? parsed.goalsComparison : [],
        keyStrengths: Array.isArray(parsed.keyStrengths) ? parsed.keyStrengths : [],
        criticalRisks: Array.isArray(parsed.criticalRisks) ? parsed.criticalRisks : [],
        actionableSuggestions: Array.isArray(parsed.actionableSuggestions) ? parsed.actionableSuggestions : [],
        decisionSimulation: parsed.decisionSimulation && typeof parsed.decisionSimulation === 'object'
          ? {
              scenario: String(parsed.decisionSimulation.scenario || 'Execução do plano recomendado'),
              ifActionTaken: String(parsed.decisionSimulation.ifActionTaken || 'Melhora progressiva nos indicadores do setor.'),
              ifNoAction: String(parsed.decisionSimulation.ifNoAction || 'Manutenção dos gargalos atuais.'),
            }
          : {
              scenario: 'Execução do plano recomendado',
              ifActionTaken: 'Melhora progressiva nos indicadores do setor.',
              ifNoAction: 'Manutenção dos gargalos atuais.',
            },
        keyMetricsSnapshot: metricsData,
      };

      return res.json({ ok: true, report: reportPayload });
    } catch (error: any) {
      const errStatus = Number(error?.status || error?.statusCode || 500);
      const errMessage = String(error?.message || error || '');

      if (errStatus === 400 || errMessage.includes('API_KEY_INVALID') || errMessage.includes('API key not valid')) {
        console.warn('[AI Report] Chave Gemini inválida ou rejeitada (400 API_KEY_INVALID).');
        return res.status(400).json({
          ok: false,
          errorCode: 'API_KEY_INVALID',
          message: 'A chave de API do Gemini é inválida ou precisa ser atualizada. Verifique em Settings > Secrets.',
        });
      }
      if (errStatus === 403 || errMessage.includes('PERMISSION_DENIED')) {
        console.warn('[AI Report] Permissão negada na API Gemini (403 PERMISSION_DENIED).');
        return res.status(403).json({
          ok: false,
          errorCode: 'PERMISSION_DENIED',
          message: 'Permissão negada para a chave de API do Gemini. Verifique em Settings > Secrets.',
        });
      }
      if (errStatus === 429 || errMessage.includes('RESOURCE_EXHAUSTED') || errMessage.includes('Quota')) {
        console.warn('[AI Report] Limite de cota atingido (429 RESOURCE_EXHAUSTED).');
        return res.status(429).json({
          ok: false,
          errorCode: 'RESOURCE_EXHAUSTED',
          message: 'Limite de requisições da API Gemini atingido. Aguarde alguns instantes ou verifique sua chave em Settings > Secrets.',
        });
      }
      if (errStatus === 404 || errMessage.includes('NOT_FOUND')) {
        console.warn('[AI Report] Modelo Gemini não encontrado (404).');
        return res.status(404).json({
          ok: false,
          errorCode: 'NOT_FOUND',
          message: 'O modelo de IA solicitado não está disponível no momento.',
        });
      }

      console.warn('[AI Report] Falha ao gerar relatório IA.');
      return res.status(500).json({
        ok: false,
        errorCode: 'AI_GENERATION_FAILED',
        message: 'Não foi possível gerar o relatório com IA no momento. Tente novamente em instantes.',
      });
    }
  });

  // Tratamento explícito de payload acima do limite (1 MB) -> HTTP 413 e captura global de exceções não tratadas
  app.use((err: any, req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const rawPath = (req.originalUrl || req.url || '').split('?')[0];
    if (err?.type === 'entity.too.large' || err?.status === 413 || err?.statusCode === 413) {
      return res.status(413).json({
        ok: false,
        error: 'O corpo da requisição excede o limite máximo de 1 MB.',
        message: 'O corpo da requisição excede o limite máximo de 1 MB.',
      });
    }
    if (err) {
      writeServerLog({
        level: 'ERROR',
        moduleOrRoute: `${req.method.toUpperCase()} ${rawPath || '/api/unknown'}`,
        description: `Exceção não tratada no servidor: ${err?.message || 'Erro interno'}`,
        userOrIp: resolveRequestActor(req),
        baseDir: activeLogDir,
      });
      if (!res.headersSent) {
        return res.status(500).json({
          ok: false,
          message: 'Erro interno do servidor.',
        });
      }
    }
    return next(err);
  });

  if (!options.skipViteMiddleware) {
    const isProduction = process.env.NODE_ENV === 'production';
    const distDir = path.join(process.cwd(), 'dist');

    if (isProduction && fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true, hmr: false },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }
  }

  return app;
}

async function startServer() {
  const app = await createServerApp();
  const getCliArg = (name: string): string | undefined => {
    const args = process.argv.slice(2);
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === name && args[i + 1]) return args[i + 1];
      if (arg.startsWith(`${name}=`)) return arg.slice(name.length + 1);
    }
    return undefined;
  };

  const isProduction = process.env.NODE_ENV === 'production';
  const cliPort = Number(getCliArg('--port'));
  const envPort = Number(process.env.PORT);
  const port =
    Number.isFinite(cliPort) && cliPort > 0
      ? cliPort
      : !isProduction
        ? 3000
        : Number.isFinite(envPort) && envPort > 0
          ? envPort
          : 3000;
  const host = getCliArg('--host') || '0.0.0.0';

  const server = app.listen(port, host, () => {
    console.log(`GL PRO FIT server running on http://${host}:${port}`);
    writeServerLog({
      level: 'INFO',
      moduleOrRoute: 'SYSTEM/BOOT',
      description: `Servidor backend inicializado na porta ${port}`,
      userOrIp: `Host: ${host}`,
    });
  });
  server.on('error', (err) => {
    console.error('[server] HTTP listen error:', err);
    writeServerLogSync({
      level: 'ERROR',
      moduleOrRoute: 'SYSTEM/BOOT',
      description: `Falha ao iniciar servidor HTTP: ${err?.message || err}`,
      userOrIp: `Host: ${host}`,
    });
    process.exit(1);
  });
}

process.on('uncaughtException', (err) => {
  writeServerLogSync({
    level: 'ERROR',
    moduleOrRoute: 'PROCESS/UNCAUGHT_EXCEPTION',
    description: `Exceção crítica não tratada: ${err?.message || err}`,
    userOrIp: 'PID: ' + process.pid,
  });
});

process.on('unhandledRejection', (reason: any) => {
  writeServerLog({
    level: 'ERROR',
    moduleOrRoute: 'PROCESS/UNHANDLED_REJECTION',
    description: `Promise rejeitada não tratada: ${reason?.message || String(reason)}`,
    userOrIp: 'PID: ' + process.pid,
  });
});

if (!process.env.VITEST) {
  startServer();
}
