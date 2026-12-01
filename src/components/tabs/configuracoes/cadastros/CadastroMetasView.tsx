import React, { useMemo, useState } from 'react';
import { Target, Save, AlertCircle } from 'lucide-react';
import {
  ClassSession,
  CompanyGoal,
  CompanyLocation,
  FinancialTransaction,
  GoalCategory,
  GoalDirection,
  GoalIndicator,
  GoalPeriod,
  Student,
  SystemUser,
} from '../../../../types';
import { computeGoalProgress, GOAL_INDICATOR_LABELS } from '../../../../services/goalProgressService';
import {
  buildAuditFieldsForCreate,
  buildAuditFieldsForUpdate,
  generateCadastroId,
} from '../../../../services/cadastrosService';
import { CadastroColumn, CadastroListaBase } from './CadastroListaBase';

interface CadastroMetasViewProps {
  goals: CompanyGoal[];
  locations: CompanyLocation[];
  users: SystemUser[];
  students: Student[];
  transactions: FinancialTransaction[];
  classes: ClassSession[];
  companyId: string;
  actorId: string;
  onSaveGoal: (goal: CompanyGoal) => Promise<void> | void;
  onShowToast: (text: string, type?: 'success' | 'info') => void;
}

const FINANCIAL_INDICATORS: GoalIndicator[] = ['receita_mensal', 'ticket_medio', 'inadimplencia_maxima'];
const OPERATIONAL_INDICATORS: GoalIndicator[] = ['novos_alunos', 'taxa_retencao', 'frequencia_media', 'taxa_ocupacao'];

const PERIOD_LABELS: Record<GoalPeriod, string> = {
  mensal: 'Mensal',
  trimestral: 'Trimestral',
  anual: 'Anual',
};

export const CadastroMetasView: React.FC<CadastroMetasViewProps> = ({
  goals,
  locations,
  users,
  students,
  transactions,
  classes,
  companyId,
  actorId,
  onSaveGoal,
  onShowToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CompanyGoal | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const defaultMonth = new Date().toISOString().slice(0, 7);

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<GoalCategory>('financeira');
  const [indicador, setIndicador] = useState<GoalIndicator>('receita_mensal');
  const [valorAlvo, setValorAlvo] = useState('');
  const [sentido, setSentido] = useState<GoalDirection>('maior_ou_igual');
  const [periodo, setPeriodo] = useState<GoalPeriod>('mensal');
  const [mesReferencia, setMesReferencia] = useState(defaultMonth);
  const [localId, setLocalId] = useState('');
  const [responsavelId, setResponsavelId] = useState('');

  const locationNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const loc of locations) map[loc.id] = loc.nome;
    return map;
  }, [locations]);

  const activeLocations = useMemo(
    () => locations.filter((l) => l.ativo !== false),
    [locations]
  );

  const availableIndicators = categoria === 'financeira' ? FINANCIAL_INDICATORS : OPERATIONAL_INDICATORS;

  const openCreate = () => {
    setEditingItem(null);
    setNome('');
    setCategoria('financeira');
    setIndicador('receita_mensal');
    setValorAlvo('');
    setSentido('maior_ou_igual');
    setPeriodo('mensal');
    setMesReferencia(defaultMonth);
    setLocalId('');
    setResponsavelId('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: CompanyGoal) => {
    setEditingItem(item);
    setNome(item.nome);
    setCategoria(item.categoria);
    setIndicador(item.indicador);
    setValorAlvo(String(item.valorAlvo));
    setSentido(item.sentido);
    setPeriodo(item.periodo);
    setMesReferencia(item.mesReferencia || defaultMonth);
    setLocalId(item.localId || '');
    setResponsavelId(item.responsavelId || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleCategoryChange = (nextCat: GoalCategory) => {
    setCategoria(nextCat);
    const nextInd = nextCat === 'financeira' ? 'receita_mensal' : 'novos_alunos';
    setIndicador(nextInd);
    setSentido('maior_ou_igual');
  };

  const handleIndicatorChange = (nextInd: GoalIndicator) => {
    setIndicador(nextInd);
    if (nextInd === 'inadimplencia_maxima') {
      setSentido('menor_ou_igual');
    } else {
      setSentido('maior_ou_igual');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNome = nome.trim();
    if (!cleanNome) {
      setFormError('Informe o nome da meta.');
      return;
    }

    const parsedAlvo = Number(valorAlvo);
    if (!Number.isFinite(parsedAlvo) || parsedAlvo <= 0) {
      setFormError('O valor alvo deve ser maior que zero.');
      return;
    }

    if (!/^\d{4}-\d{2}$/.test(mesReferencia.trim())) {
      setFormError('Informe o mês de referência no formato AAAA-MM.');
      return;
    }

    const effectiveSentido: GoalDirection =
      indicador === 'inadimplencia_maxima' ? 'menor_ou_igual' : sentido;

    const ctx = { companyId, actorId };
    const audit = editingItem
      ? buildAuditFieldsForUpdate(editingItem, ctx)
      : buildAuditFieldsForCreate(ctx, true);

    const nextGoal: CompanyGoal = {
      ...(editingItem || {}),
      id: editingItem?.id || generateCadastroId('goal'),
      nome: cleanNome,
      categoria,
      indicador,
      valorAlvo: parsedAlvo,
      sentido: effectiveSentido,
      periodo,
      mesReferencia: mesReferencia.trim(),
      localId: localId || undefined,
      responsavelId: responsavelId || undefined,
      ...audit,
    };

    setSaving(true);
    try {
      await onSaveGoal(nextGoal);
      setModalOpen(false);
      onShowToast(
        editingItem
          ? `Meta "${cleanNome}" atualizada com sucesso!`
          : `Meta "${cleanNome}" cadastrada com sucesso!`
      );
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar a meta.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (item: CompanyGoal) => {
    const baseName = `${item.nome} (cópia)`;
    const duplicated: CompanyGoal = {
      ...item,
      id: generateCadastroId('goal'),
      nome: baseName,
      ...buildAuditFieldsForCreate({ companyId, actorId }, true),
    };
    await onSaveGoal(duplicated);
    onShowToast(`Meta duplicada como "${baseName}".`);
  };

  const handleToggleActive = async (item: CompanyGoal) => {
    const nextAtivo = item.ativo === false;
    const updated: CompanyGoal = {
      ...item,
      ...buildAuditFieldsForUpdate(item, { companyId, actorId }, nextAtivo),
    };
    await onSaveGoal(updated);
    onShowToast(
      nextAtivo ? `Meta "${item.nome}" reativada.` : `Meta "${item.nome}" desativada.`,
      'info'
    );
  };

  const columns: CadastroColumn<CompanyGoal>[] = [
    {
      key: 'nome',
      label: 'Meta / Indicador',
      render: (item) => {
        const respUser = item.responsavelId ? users.find((u) => u.id === item.responsavelId) : null;
        return (
          <div>
            <div className="font-bold text-slate-900">{item.nome}</div>
            <div className="text-[11px] text-slate-500">
              {GOAL_INDICATOR_LABELS[item.indicador]} • {PERIOD_LABELS[item.periodo]} ({item.mesReferencia})
              {respUser ? ` • Resp: ${respUser.name}` : ''}
            </div>
          </div>
        );
      },
    },
    {
      key: 'progresso',
      label: 'Progresso Real',
      render: (item) => {
        const progress = computeGoalProgress({
          goal: item,
          students,
          transactions,
          classes,
          locationNameById,
        });

        const barColor =
          progress.status === 'verde'
            ? 'bg-emerald-500'
            : progress.status === 'amarelo'
              ? 'bg-amber-500'
              : progress.status === 'vermelho'
                ? 'bg-rose-500'
                : 'bg-slate-300';

        const badgeColor =
          progress.status === 'verde'
            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
            : progress.status === 'amarelo'
              ? 'text-amber-700 bg-amber-50 border-amber-200'
              : progress.status === 'vermelho'
                ? 'text-rose-700 bg-rose-50 border-rose-200'
                : 'text-slate-500 bg-slate-100 border-slate-200';

        return (
          <div className="min-w-[200px] space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-800">{progress.formattedCurrent}</span>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeColor}`}>
                {progress.hasData ? `${progress.percent.toFixed(0)}%` : 'Sem dados'}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${barColor}`}
                style={{ width: `${progress.hasData ? Math.min(100, progress.percent) : 0}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400">
              Alvo: {item.sentido === 'menor_ou_igual' ? '≤' : '≥'} {progress.formattedTarget} • {progress.detailLabel}
            </div>
          </div>
        );
      },
    },
  ];

  return (
    <CadastroListaBase<CompanyGoal>
      title="Cadastro de Metas"
      subtitle="Progresso calculado automaticamente em tempo real sobre alunos, financeiro e turmas (Zero-Mock)."
      icon={<Target className="w-5 h-5" />}
      addButtonLabel="Nova Meta"
      items={goals}
      columns={columns}
      getItemName={(g) => g.nome}
      getItemSearchText={(g) => `${GOAL_INDICATOR_LABELS[g.indicador]} ${g.mesReferencia}`}
      onAddNew={openCreate}
      onEdit={openEdit}
      onDuplicate={handleDuplicate}
      onToggleActive={handleToggleActive}
      modalOpen={modalOpen}
      modalTitle={editingItem ? `Editar Meta: ${editingItem.nome}` : 'Nova Meta'}
      modalSubtitle="Metas ativas aparecem automaticamente em Dashboards > Visão Gerencial."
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Nome da Meta *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: Faturamento Mensal Novembro"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Categoria *</label>
              <select
                value={categoria}
                onChange={(e) => handleCategoryChange(e.target.value as GoalCategory)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                <option value="financeira">Financeira</option>
                <option value="operacional">Operacional</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Indicador *</label>
              <select
                value={indicador}
                onChange={(e) => handleIndicatorChange(e.target.value as GoalIndicator)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                {availableIndicators.map((ind) => (
                  <option key={ind} value={ind}>
                    {GOAL_INDICATOR_LABELS[ind]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Valor Alvo (&gt; 0) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={valorAlvo}
                onChange={(e) => setValorAlvo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: 50000"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Critério de Atingimento *</label>
              <select
                value={indicador === 'inadimplencia_maxima' ? 'menor_ou_igual' : sentido}
                disabled={indicador === 'inadimplencia_maxima'}
                onChange={(e) => setSentido(e.target.value as GoalDirection)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 disabled:bg-slate-100 focus:border-blue-500 focus:outline-hidden"
              >
                <option value="maior_ou_igual">Maior ou igual ao alvo (≥)</option>
                <option value="menor_ou_igual">Menor ou igual ao alvo (≤)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Período *</label>
              <select
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value as GoalPeriod)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                {Object.entries(PERIOD_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mês de Referência *</label>
              <input
                type="month"
                required
                value={mesReferencia}
                onChange={(e) => setMesReferencia(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unidade / Local (opcional)</label>
              <select
                value={localId}
                onChange={(e) => setLocalId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                <option value="">Toda a empresa</option>
                {activeLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Responsável (opcional)</label>
              <select
                value={responsavelId}
                onChange={(e) => setResponsavelId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                <option value="">Nenhum</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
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
              <span>{saving ? 'Salvando...' : 'Salvar Meta'}</span>
            </button>
          </div>
        </form>
      }
    />
  );
};
