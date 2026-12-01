import React, { useState } from 'react';
import { CreditCard, Save, AlertCircle, Shield } from 'lucide-react';
import {
  CompanyPaymentMethod,
  PaymentMethodType,
  PixKeyType,
  SystemUser,
} from '../../../../types';
import {
  isUniqueNameInCompany,
  maskPixKey,
  validatePixKey,
} from '../../../../services/cadastrosValidators';
import {
  buildAuditFieldsForCreate,
  buildAuditFieldsForUpdate,
  generateCadastroId,
} from '../../../../services/cadastrosService';
import { CadastroColumn, CadastroListaBase } from './CadastroListaBase';

interface CadastroMetodosPagamentoViewProps {
  paymentMethods: CompanyPaymentMethod[];
  currentUser: SystemUser | null;
  companyId: string;
  actorId: string;
  onSavePaymentMethod: (method: CompanyPaymentMethod) => Promise<void> | void;
  onShowToast: (text: string, type?: 'success' | 'info') => void;
}

const METHOD_TYPE_LABELS: Record<PaymentMethodType, string> = {
  pix: 'PIX',
  cartao_credito: 'Cartão de Crédito',
  cartao_debito: 'Cartão de Débito',
  dinheiro: 'Dinheiro',
  boleto: 'Boleto Bancário',
  transferencia: 'Transferência Bancária',
  link_cartao: 'Link de Pagamento (Cartão)',
};

const PIX_KEY_LABELS: Record<PixKeyType, string> = {
  cpf: 'CPF',
  cnpj: 'CNPJ',
  email: 'E-mail',
  telefone: 'Telefone',
  aleatoria: 'Chave Aleatória',
};

export const CadastroMetodosPagamentoView: React.FC<CadastroMetodosPagamentoViewProps> = ({
  paymentMethods,
  currentUser,
  companyId,
  actorId,
  onSavePaymentMethod,
  onShowToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CompanyPaymentMethod | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Chave Pix completa no modal de edição somente para admin e gerente
  const canViewFullPixInEdit = currentUser?.role === 'admin' || currentUser?.role === 'gerente';

  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<PaymentMethodType>('pix');
  const [chavePixTipo, setChavePixTipo] = useState<PixKeyType>('cnpj');
  const [chavePix, setChavePix] = useState('');
  const [replaceHiddenPix, setReplaceHiddenPix] = useState(false);
  const [taxaPercentual, setTaxaPercentual] = useState('0');
  const [diasRecebimento, setDiasRecebimento] = useState('0');
  const [parcelasMaximas, setParcelasMaximas] = useState('12');
  const [contaDestino, setContaDestino] = useState('');
  const [ordem, setOrdem] = useState('1');

  const openCreate = () => {
    setEditingItem(null);
    setNome('');
    setTipo('pix');
    setChavePixTipo('cnpj');
    setChavePix('');
    setReplaceHiddenPix(true);
    setTaxaPercentual('0');
    setDiasRecebimento('0');
    setParcelasMaximas('12');
    setContaDestino('');
    setOrdem(String(paymentMethods.length + 1));
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: CompanyPaymentMethod) => {
    setEditingItem(item);
    setNome(item.nome);
    setTipo(item.tipo);
    setChavePixTipo(item.chavePixTipo || 'cnpj');
    setChavePix(canViewFullPixInEdit ? item.chavePix || '' : '');
    setReplaceHiddenPix(canViewFullPixInEdit || !item.chavePix);
    setTaxaPercentual(String(item.taxaPercentual ?? 0));
    setDiasRecebimento(String(item.diasRecebimento ?? 0));
    setParcelasMaximas(String(item.parcelasMaximas ?? 1));
    setContaDestino(item.contaDestino || '');
    setOrdem(String(item.ordem ?? 1));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNome = nome.trim();
    if (!cleanNome) {
      setFormError('Informe o nome do método de pagamento.');
      return;
    }
    if (!isUniqueNameInCompany(cleanNome, paymentMethods, companyId, editingItem?.id)) {
      setFormError('Já existe um método de pagamento com este nome na empresa.');
      return;
    }

    let finalPixKey: string | undefined;
    let finalPixType: PixKeyType | undefined;

    if (tipo === 'pix') {
      if (editingItem && !replaceHiddenPix && editingItem.chavePix) {
        finalPixKey = editingItem.chavePix;
        finalPixType = editingItem.chavePixTipo || chavePixTipo;
      } else {
        const pixCheck = validatePixKey(chavePixTipo, chavePix);
        if (!pixCheck.valid) {
          setFormError(pixCheck.reason || 'Chave Pix inválida.');
          return;
        }
        finalPixKey = chavePix.trim();
        finalPixType = chavePixTipo;
      }
    }

    const taxa = Number(taxaPercentual);
    if (!Number.isFinite(taxa) || taxa < 0 || taxa > 100) {
      setFormError('A taxa percentual deve estar entre 0% e 100%.');
      return;
    }

    const dias = Number(diasRecebimento);
    if (!Number.isFinite(dias) || dias < 0) {
      setFormError('Os dias de recebimento devem ser maiores ou iguais a zero.');
      return;
    }

    const parcelas = tipo === 'cartao_credito' ? Number(parcelasMaximas) : undefined;
    if (tipo === 'cartao_credito' && (!parcelas || !Number.isInteger(parcelas) || parcelas < 1 || parcelas > 12)) {
      setFormError('Informe de 1 a 12 parcelas máximas para Cartão de Crédito.');
      return;
    }

    const parsedOrdem = Number(ordem || 1);

    const ctx = { companyId, actorId };
    const audit = editingItem
      ? buildAuditFieldsForUpdate(editingItem, ctx)
      : buildAuditFieldsForCreate(ctx, true);

    const nextMethod: CompanyPaymentMethod = {
      ...(editingItem || {}),
      id: editingItem?.id || generateCadastroId('pm'),
      nome: cleanNome,
      tipo,
      chavePixTipo: tipo === 'pix' ? finalPixType : undefined,
      chavePix: tipo === 'pix' ? finalPixKey : undefined,
      taxaPercentual: taxa,
      diasRecebimento: dias,
      parcelasMaximas: tipo === 'cartao_credito' ? parcelas : undefined,
      contaDestino: contaDestino.trim() || undefined,
      ordem: Number.isFinite(parsedOrdem) ? parsedOrdem : 1,
      ...audit,
    };

    setSaving(true);
    try {
      await onSavePaymentMethod(nextMethod);
      setModalOpen(false);
      onShowToast(
        editingItem
          ? `Método "${cleanNome}" atualizado com sucesso!`
          : `Método "${cleanNome}" cadastrado com sucesso!`
      );
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar o método de pagamento.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (item: CompanyPaymentMethod) => {
    const baseName = `${item.nome} (cópia)`;
    const duplicated: CompanyPaymentMethod = {
      ...item,
      id: generateCadastroId('pm'),
      nome: baseName,
      ...buildAuditFieldsForCreate({ companyId, actorId }, true),
    };
    await onSavePaymentMethod(duplicated);
    onShowToast(`Método duplicado como "${baseName}".`);
  };

  const handleToggleActive = async (item: CompanyPaymentMethod) => {
    const nextAtivo = item.ativo === false;
    const updated: CompanyPaymentMethod = {
      ...item,
      ...buildAuditFieldsForUpdate(item, { companyId, actorId }, nextAtivo),
    };
    await onSavePaymentMethod(updated);
    onShowToast(
      nextAtivo
        ? `Método "${item.nome}" reativado.`
        : `Método "${item.nome}" desativado. Vendas passadas preservam o nome histórico.`,
      'info'
    );
  };

  const columns: CadastroColumn<CompanyPaymentMethod>[] = [
    {
      key: 'nome',
      label: 'Forma de Pagamento',
      render: (item) => (
        <div>
          <div className="font-bold text-slate-900">{item.nome}</div>
          <div className="text-[11px] text-slate-500">
            {METHOD_TYPE_LABELS[item.tipo] || item.tipo}
            {item.tipo === 'pix' && item.chavePix && (
              <span className="ml-1.5 font-mono text-slate-600">
                • Pix: {maskPixKey(item.chavePix)}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'taxa',
      label: 'Taxa / Prazo',
      render: (item) => (
        <div className="text-slate-700 font-semibold tabular-nums">
          {item.taxaPercentual}% • D+{item.diasRecebimento}
          {item.tipo === 'cartao_credito' && item.parcelasMaximas && (
            <div className="text-[10px] text-slate-500">Até {item.parcelasMaximas}x</div>
          )}
        </div>
      ),
    },
    {
      key: 'ordem',
      label: 'Ordem',
      align: 'center',
      render: (item) => <span className="font-mono font-bold text-slate-600">#{item.ordem}</span>,
    },
  ];

  return (
    <CadastroListaBase<CompanyPaymentMethod>
      title="Cadastro de Métodos de Pagamento"
      subtitle="Métodos ativos alimentam exclusivamente os caixas de Vendas (PDV) e Lanchonete (Comandas)."
      icon={<CreditCard className="w-5 h-5" />}
      addButtonLabel="Novo Método"
      items={paymentMethods}
      columns={columns}
      getItemName={(m) => m.nome}
      getItemSearchText={(m) => `${METHOD_TYPE_LABELS[m.tipo] || m.tipo} ${m.contaDestino || ''}`}
      onAddNew={openCreate}
      onEdit={openEdit}
      onDuplicate={handleDuplicate}
      onToggleActive={handleToggleActive}
      modalOpen={modalOpen}
      modalTitle={editingItem ? `Editar Método: ${editingItem.nome}` : 'Novo Método de Pagamento'}
      modalSubtitle="Chaves Pix são mascaradas na listagem e protegidas por perfil."
      onCloseModal={() => setModalOpen(false)}
      modalContent={
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nome de Exibição *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: PIX Recepção Principal"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tipo *</label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value as PaymentMethodType)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                {Object.entries(METHOD_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {tipo === 'pix' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo da Chave PIX *</label>
                  <select
                    value={chavePixTipo}
                    onChange={(e) => setChavePixTipo(e.target.value as PixKeyType)}
                    disabled={!!editingItem && !replaceHiddenPix}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 disabled:bg-slate-100 focus:border-blue-500 focus:outline-hidden"
                  >
                    {Object.entries(PIX_KEY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Chave PIX *</label>
                  {editingItem && !replaceHiddenPix ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                      <span className="font-mono font-bold text-slate-700 flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-slate-400" />
                        {maskPixKey(editingItem.chavePix)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReplaceHiddenPix(true)}
                        className="text-blue-600 font-bold hover:underline cursor-pointer"
                      >
                        Substituir
                      </button>
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      value={chavePix}
                      onChange={(e) => setChavePix(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                      placeholder="Informe a chave Pix válida"
                    />
                  )}
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Taxa (0% a 100%) *</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={100}
                required
                value={taxaPercentual}
                onChange={(e) => setTaxaPercentual(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Prazo de Recebimento (dias) *</label>
              <input
                type="number"
                min={0}
                required
                value={diasRecebimento}
                onChange={(e) => setDiasRecebimento(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            {tipo === 'cartao_credito' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Parcelas Máximas (1 a 12) *</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={parcelasMaximas}
                  onChange={(e) => setParcelasMaximas(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Conta Destino (opcional)</label>
              <input
                type="text"
                value={contaDestino}
                onChange={(e) => setContaDestino(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: Conta Banco Inter"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Ordem de Exibição</label>
              <input
                type="number"
                min={1}
                value={ordem}
                onChange={(e) => setOrdem(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Salvando...' : 'Salvar Método'}</span>
            </button>
          </div>
        </form>
      }
    />
  );
};
