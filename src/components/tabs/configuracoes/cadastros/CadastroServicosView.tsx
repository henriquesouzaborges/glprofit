import React, { useState } from 'react';
import { Sparkles, Save, AlertCircle } from 'lucide-react';
import { CompanyService, ServiceBillingUnit, ServiceCategory } from '../../../../types';
import { formatCurrency } from '../../../../utils';
import {
  buildAuditFieldsForCreate,
  buildAuditFieldsForUpdate,
  generateCadastroId,
} from '../../../../services/cadastrosService';
import { CadastroColumn, CadastroListaBase } from './CadastroListaBase';

interface CadastroServicosViewProps {
  services: CompanyService[];
  companyId: string;
  actorId: string;
  onSaveService: (service: CompanyService) => Promise<void> | void;
  onShowToast: (text: string, type?: 'success' | 'info') => void;
}

const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  personal: 'Personal Trainer',
  avaliacao: 'Avaliação Física',
  consulta_nutricional: 'Consulta Nutricional',
  locacao: 'Locação de Espaço',
  day_use: 'Day Use / Diária',
  outro: 'Outro Serviço',
};

const BILLING_UNIT_LABELS: Record<ServiceBillingUnit, string> = {
  sessao: 'Por Sessão',
  pacote: 'Pacote fechado',
  mensal: 'Mensal',
  unico: 'Avulso / Único',
};

export const CadastroServicosView: React.FC<CadastroServicosViewProps> = ({
  services,
  companyId,
  actorId,
  onSaveService,
  onShowToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CompanyService | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<ServiceCategory>('personal');
  const [precoBase, setPrecoBase] = useState('');
  const [unidadeCobranca, setUnidadeCobranca] = useState<ServiceBillingUnit>('sessao');
  const [quantidadePacote, setQuantidadePacote] = useState('4');
  const [duracaoMinutos, setDuracaoMinutos] = useState('60');
  const [exigeProfessor, setExigeProfessor] = useState(true);
  const [comissaoProfessorPercentual, setComissaoProfessorPercentual] = useState('50');
  const [descricao, setDescricao] = useState('');

  const openCreate = () => {
    setEditingItem(null);
    setNome('');
    setCategoria('personal');
    setPrecoBase('');
    setUnidadeCobranca('sessao');
    setQuantidadePacote('4');
    setDuracaoMinutos('60');
    setExigeProfessor(true);
    setComissaoProfessorPercentual('50');
    setDescricao('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: CompanyService) => {
    setEditingItem(item);
    setNome(item.nome);
    setCategoria(item.categoria);
    setPrecoBase(String(item.precoBase));
    setUnidadeCobranca(item.unidadeCobranca);
    setQuantidadePacote(item.quantidadePacote ? String(item.quantidadePacote) : '4');
    setDuracaoMinutos(item.duracaoMinutos ? String(item.duracaoMinutos) : '');
    setExigeProfessor(item.exigeProfessor);
    setComissaoProfessorPercentual(
      item.comissaoProfessorPercentual !== undefined ? String(item.comissaoProfessorPercentual) : '0'
    );
    setDescricao(item.descricao || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNome = nome.trim();
    if (!cleanNome) {
      setFormError('Informe o nome do serviço.');
      return;
    }

    const parsedPreco = Number(precoBase);
    if (!Number.isFinite(parsedPreco) || parsedPreco < 0) {
      setFormError('O preço base deve ser maior ou igual a R$ 0,00.');
      return;
    }

    const parsedPacote = unidadeCobranca === 'pacote' ? Number(quantidadePacote) : undefined;
    if (unidadeCobranca === 'pacote' && (!parsedPacote || !Number.isInteger(parsedPacote) || parsedPacote < 2)) {
      setFormError('Para unidade "Pacote", a quantidade deve ser de pelo menos 2 sessões.');
      return;
    }

    const parsedDuracao = duracaoMinutos.trim() ? Number(duracaoMinutos) : undefined;
    if (parsedDuracao !== undefined && (!Number.isFinite(parsedDuracao) || parsedDuracao < 1)) {
      setFormError('A duração em minutos deve ser positiva.');
      return;
    }

    const parsedComissao = exigeProfessor ? Number(comissaoProfessorPercentual || 0) : undefined;
    if (
      exigeProfessor &&
      (parsedComissao === undefined || !Number.isFinite(parsedComissao) || parsedComissao < 0 || parsedComissao > 100)
    ) {
      setFormError('A comissão do professor deve estar entre 0% e 100%.');
      return;
    }

    const ctx = { companyId, actorId };
    const audit = editingItem
      ? buildAuditFieldsForUpdate(editingItem, ctx)
      : buildAuditFieldsForCreate(ctx, true);

    const nextService: CompanyService = {
      ...(editingItem || {}),
      id: editingItem?.id || generateCadastroId('srv'),
      nome: cleanNome,
      categoria,
      precoBase: parsedPreco,
      unidadeCobranca,
      quantidadePacote: unidadeCobranca === 'pacote' ? parsedPacote : undefined,
      duracaoMinutos: parsedDuracao,
      exigeProfessor,
      comissaoProfessorPercentual: exigeProfessor ? parsedComissao : undefined,
      descricao: descricao.trim() || undefined,
      ...audit,
    };

    setSaving(true);
    try {
      await onSaveService(nextService);
      setModalOpen(false);
      onShowToast(
        editingItem
          ? `Serviço "${cleanNome}" atualizado com sucesso!`
          : `Serviço "${cleanNome}" cadastrado com sucesso!`
      );
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar o serviço.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (item: CompanyService) => {
    const baseName = `${item.nome} (cópia)`;
    const duplicated: CompanyService = {
      ...item,
      id: generateCadastroId('srv'),
      nome: baseName,
      ...buildAuditFieldsForCreate({ companyId, actorId }, true),
    };
    await onSaveService(duplicated);
    onShowToast(`Serviço duplicado como "${baseName}".`);
  };

  const handleToggleActive = async (item: CompanyService) => {
    const nextAtivo = item.ativo === false;
    const updated: CompanyService = {
      ...item,
      ...buildAuditFieldsForUpdate(item, { companyId, actorId }, nextAtivo),
    };
    await onSaveService(updated);
    onShowToast(
      nextAtivo
        ? `Serviço "${item.nome}" reativado.`
        : `Serviço "${item.nome}" desativado. Vendas anteriores mantêm o histórico.`,
      'info'
    );
  };

  const columns: CadastroColumn<CompanyService>[] = [
    {
      key: 'nome',
      label: 'Serviço',
      render: (item) => (
        <div>
          <div className="font-bold text-slate-900">{item.nome}</div>
          {item.descricao && <div className="text-[11px] text-slate-500 line-clamp-1">{item.descricao}</div>}
        </div>
      ),
    },
    {
      key: 'categoria',
      label: 'Categoria',
      render: (item) => (
        <span className="font-semibold text-slate-700">{CATEGORY_LABELS[item.categoria] || item.categoria}</span>
      ),
    },
    {
      key: 'cobranca',
      label: 'Cobrança',
      render: (item) => (
        <div>
          <span className="font-semibold text-slate-700">
            {BILLING_UNIT_LABELS[item.unidadeCobranca] || item.unidadeCobranca}
          </span>
          {item.unidadeCobranca === 'pacote' && item.quantidadePacote && (
            <div className="text-[10px] text-slate-500">{item.quantidadePacote} sessões</div>
          )}
        </div>
      ),
    },
    {
      key: 'precoBase',
      label: 'Preço Base',
      align: 'right',
      render: (item) => (
        <div>
          <span className="font-black text-slate-900 tabular-nums">{formatCurrency(item.precoBase)}</span>
          {item.exigeProfessor && (
            <div className="text-[10px] text-blue-600 font-semibold">
              Comissão: {item.comissaoProfessorPercentual ?? 0}%
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <CadastroListaBase<CompanyService>
      title="Cadastro de Serviços"
      subtitle="Serviços ativos aparecem diretamente na Venda Rápida do aluno e no PDV."
      icon={<Sparkles className="w-5 h-5" />}
      addButtonLabel="Novo Serviço"
      items={services}
      columns={columns}
      getItemName={(s) => s.nome}
      getItemSearchText={(s) => `${CATEGORY_LABELS[s.categoria] || ''} ${s.descricao || ''}`}
      onAddNew={openCreate}
      onEdit={openEdit}
      onDuplicate={handleDuplicate}
      onToggleActive={handleToggleActive}
      modalOpen={modalOpen}
      modalTitle={editingItem ? `Editar Serviço: ${editingItem.nome}` : 'Novo Serviço'}
      modalSubtitle="Configure preço base, unidade de cobrança e regra de comissão."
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
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Serviço *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: Personal Trainer Avulso"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Categoria *</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as ServiceCategory)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Preço Base (R$) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={precoBase}
                onChange={(e) => setPrecoBase(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="120.00"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unidade de Cobrança *</label>
              <select
                value={unidadeCobranca}
                onChange={(e) => setUnidadeCobranca(e.target.value as ServiceBillingUnit)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                {Object.entries(BILLING_UNIT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {unidadeCobranca === 'pacote' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Quantidade no Pacote (mín. 2) *</label>
                <input
                  type="number"
                  min={2}
                  required
                  value={quantidadePacote}
                  onChange={(e) => setQuantidadePacote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Duração (minutos - opcional)</label>
                <input
                  type="number"
                  min={1}
                  value={duracaoMinutos}
                  onChange={(e) => setDuracaoMinutos(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  placeholder="Ex: 60"
                />
              </div>
            )}

            <div className="flex items-center pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exigeProfessor}
                  onChange={(e) => setExigeProfessor(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Exige atendimento por professor</span>
              </label>
            </div>

            {exigeProfessor && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Comissão do Professor (0% a 100%) *</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  required
                  value={comissaoProfessorPercentual}
                  onChange={(e) => setComissaoProfessorPercentual(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Descrição (opcional)</label>
              <textarea
                rows={2}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Detalhes do serviço..."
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
              <span>{saving ? 'Salvando...' : 'Salvar Serviço'}</span>
            </button>
          </div>
        </form>
      }
    />
  );
};
