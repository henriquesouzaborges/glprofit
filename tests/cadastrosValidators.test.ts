import { describe, it, expect } from 'vitest';
import {
  isValidCpf,
  isValidCnpj,
  isValidEmail,
  isValidPhone,
  isValidCep,
  validatePixKey,
  maskPixKey,
  findUnknownTemplateVariables,
  isUniqueNameInCompany,
  isValidImageUrlOrBase64,
} from '../src/services/cadastrosValidators';

describe('Validadores dos Cadastros da Empresa (v4.0.15)', () => {
  it('Valida CPF, CNPJ, e-mail, telefone e CEP corretamente', () => {
    expect(isValidCpf('52998224725')).toBe(true);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('00.000.000/0000-00')).toBe(false);
    expect(isValidEmail('financeiro@academia.com.br')).toBe(true);
    expect(isValidEmail('invalido')).toBe(false);
    expect(isValidPhone('(11) 98765-4321')).toBe(true);
    expect(isValidPhone('1234')).toBe(false);
    expect(isValidCep('01310-100')).toBe(true);
    expect(isValidCep('01310100')).toBe(false);
  });

  it('Valida e mascara chaves Pix por tipo', () => {
    expect(validatePixKey('cpf', '529.982.247-25').valid).toBe(true);
    expect(validatePixKey('cpf', '123.456.789-00').valid).toBe(false);
    expect(validatePixKey('email', 'pix@empresa.com').valid).toBe(true);
    expect(validatePixKey('aleatoria', '550e8400-e29b-41d4-a716-446655440000').valid).toBe(true);
    expect(maskPixKey('pix@empresa.com')).toMatch(/•+\.com$/);
    expect(maskPixKey('550e8400-e29b-41d4-a716-446655440000').endsWith('0000')).toBe(true);
  });

  it('Detecta variáveis desconhecidas em modelos de contrato e garante unicidade por empresa', () => {
    const okVars = findUnknownTemplateVariables('Olá {{aluno.nome}}, plano {{plano.nome}} em {{data.hoje}}.');
    expect(okVars).toEqual([]);

    const badVars = findUnknownTemplateVariables('Olá {{aluno.nome}}, campo {{aluno.inexistente}}.');
    expect(badVars).toEqual(['aluno.inexistente']);

    const plans = [
      { id: 'p1', nome: 'Plano Gold', companyId: 'emp-1' },
      { id: 'p2', nome: 'Plano Gold', companyId: 'emp-2' },
    ];
    expect(isUniqueNameInCompany('plano gold', plans, 'emp-1')).toBe(false);
    expect(isUniqueNameInCompany('plano gold', plans, 'emp-1', 'p1')).toBe(true);
    expect(isUniqueNameInCompany('Plano Silver', plans, 'emp-1')).toBe(true);
  });

  it('Valida URL HTTPS e limite de 800 KB para fotos base64 de locais', () => {
    expect(isValidImageUrlOrBase64('https://cdn.academia.com/foto.jpg').valid).toBe(true);
    expect(isValidImageUrlOrBase64('http://insecure.com/foto.jpg').valid).toBe(false);

    const smallBase64 = 'data:image/png;base64,' + 'A'.repeat(1000);
    expect(isValidImageUrlOrBase64(smallBase64).valid).toBe(true);

    const hugeBase64 = 'data:image/png;base64,' + 'A'.repeat(1_200_000);
    expect(isValidImageUrlOrBase64(hugeBase64).valid).toBe(false);
  });
});
