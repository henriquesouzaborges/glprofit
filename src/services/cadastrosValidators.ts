import { PixKeyType } from '../types';

export const CONTRACT_TEMPLATE_VARIABLES = [
  'empresa.nome',
  'empresa.cnpj',
  'empresa.endereco',
  'aluno.nome',
  'aluno.cpf',
  'aluno.dataNascimento',
  'aluno.telefone',
  'plano.nome',
  'plano.valor',
  'plano.duracao',
  'data.hoje',
  'data.vencimento',
] as const;

export type ContractTemplateVariable = (typeof CONTRACT_TEMPLATE_VARIABLES)[number];

const ALLOWED_VARIABLES_SET = new Set<string>(CONTRACT_TEMPLATE_VARIABLES);

export function normalizeDigits(value: string): string {
  return String(value || '').replace(/\D+/g, '');
}

export function isValidEmail(email: string): boolean {
  const clean = String(email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

export function isValidPhone(phone: string): boolean {
  const digits = normalizeDigits(phone);
  return digits.length === 10 || digits.length === 11;
}

export function isValidCep(cep: string): boolean {
  return /^\d{5}-\d{3}$/.test(String(cep || '').trim());
}

export function formatCep(value: string): string {
  const digits = normalizeDigits(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function isValidCpf(cpf: string): boolean {
  const digits = normalizeDigits(cpf);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev >= 10) rev = 0;
  if (rev !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(digits[i]) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev >= 10) rev = 0;
  return rev === Number(digits[10]);
}

export function isValidCnpj(cnpj: string): boolean {
  const digits = normalizeDigits(cnpj);
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;

  const calcDigit = (base: string, weights: number[]) => {
    const sum = weights.reduce((acc, w, idx) => acc + Number(base[idx]) * w, 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };

  const d1 = calcDigit(digits.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (d1 !== Number(digits[12])) return false;
  const d2 = calcDigit(digits.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d2 === Number(digits[13]);
}

export function validatePixKey(type: PixKeyType | undefined, value: string | undefined): { valid: boolean; reason?: string } {
  const raw = String(value || '').trim();
  if (!type) return { valid: false, reason: 'Selecione o tipo da chave Pix.' };
  if (!raw) return { valid: false, reason: 'Informe a chave Pix.' };

  switch (type) {
    case 'cpf':
      return isValidCpf(raw) ? { valid: true } : { valid: false, reason: 'Chave Pix CPF inválida.' };
    case 'cnpj':
      return isValidCnpj(raw) ? { valid: true } : { valid: false, reason: 'Chave Pix CNPJ inválida.' };
    case 'email':
      return isValidEmail(raw) ? { valid: true } : { valid: false, reason: 'Chave Pix de e-mail inválida.' };
    case 'telefone':
      return isValidPhone(raw)
        ? { valid: true }
        : { valid: false, reason: 'Chave Pix de telefone deve conter DDD + 8 ou 9 dígitos.' };
    case 'aleatoria':
      return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(raw) || raw.length >= 16
        ? { valid: true }
        : { valid: false, reason: 'Chave Pix aleatória inválida (informe UUID ou mínimo de 16 caracteres).' };
    default:
      return { valid: false, reason: 'Tipo de chave Pix desconhecido.' };
  }
}

export function maskPixKey(value: string | undefined): string {
  const raw = String(value || '').trim();
  if (!raw) return '••••';
  if (raw.length <= 4) return `${'•'.repeat(Math.max(4, raw.length))}`;
  const visible = raw.slice(-4);
  return `${'•'.repeat(Math.min(10, Math.max(4, raw.length - 4)))}${visible}`;
}

export function isValidImageUrlOrBase64(value: string): { valid: boolean; reason?: string } {
  const raw = String(value || '').trim();
  if (!raw) return { valid: false, reason: 'URL ou imagem vazia.' };
  if (raw.startsWith('https://')) {
    try {
      new URL(raw);
      return { valid: true };
    } catch {
      return { valid: false, reason: 'URL HTTPS inválida.' };
    }
  }
  if (raw.startsWith('data:image/')) {
    const commaIdx = raw.indexOf(',');
    if (commaIdx === -1) return { valid: false, reason: 'Imagem base64 malformada.' };
    const base64Payload = raw.slice(commaIdx + 1);
    const decodedBytes = Math.ceil((base64Payload.length * 3) / 4);
    if (decodedBytes > 800 * 1024) {
      return { valid: false, reason: 'Imagem base64 excede o limite de 800 KB.' };
    }
    return { valid: true };
  }
  return { valid: false, reason: 'A imagem deve ser uma URL https:// ou arquivo em imagem até 800 KB.' };
}

export function isUniqueNameInCompany<T extends { id?: string; nome?: string; name?: string; companyId?: string }>(
  candidateName: string,
  items: T[],
  companyId: string,
  excludeId?: string
): boolean {
  const normalizedTarget = String(candidateName || '').trim().toLowerCase();
  if (!normalizedTarget) return false;
  return !items.some((item) => {
    if (excludeId && item.id === excludeId) return false;
    const itemCompany = String(item.companyId || '').trim();
    if (companyId && itemCompany && itemCompany !== companyId) return false;
    const existingName = String(item.nome || item.name || '').trim().toLowerCase();
    return existingName === normalizedTarget;
  });
}

export function extractTemplateVariables(body: string): string[] {
  const matches = new Set<string>();
  const regex = /\{\{\s*([^}]+?)\s*\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(String(body || ''))) !== null) {
    matches.add(match[1].trim());
  }
  return Array.from(matches);
}

export function findUnknownTemplateVariables(body: string): string[] {
  return extractTemplateVariables(body).filter((v) => !ALLOWED_VARIABLES_SET.has(v));
}

export interface ContractRenderContext {
  empresa: {
    nome: string;
    cnpj: string;
    endereco: string;
  };
  aluno: {
    nome: string;
    cpf: string;
    dataNascimento: string;
    telefone: string;
  };
  plano: {
    nome: string;
    valor: string;
    duracao: string;
  };
  data: {
    hoje: string;
    vencimento: string;
  };
}

export function renderContractTemplateText(body: string, context: ContractRenderContext): string {
  const lookup: Record<ContractTemplateVariable, string> = {
    'empresa.nome': context.empresa.nome,
    'empresa.cnpj': context.empresa.cnpj,
    'empresa.endereco': context.empresa.endereco,
    'aluno.nome': context.aluno.nome,
    'aluno.cpf': context.aluno.cpf,
    'aluno.dataNascimento': context.aluno.dataNascimento,
    'aluno.telefone': context.aluno.telefone,
    'plano.nome': context.plano.nome,
    'plano.valor': context.plano.valor,
    'plano.duracao': context.plano.duracao,
    'data.hoje': context.data.hoje,
    'data.vencimento': context.data.vencimento,
  };

  return String(body || '').replace(/\{\{\s*([^}]+?)\s*\}\}/g, (full, varName) => {
    const clean = String(varName).trim() as ContractTemplateVariable;
    if (clean in lookup) {
      return lookup[clean] || '—';
    }
    return full;
  });
}
