import React, { useMemo, useState } from 'react';
import { Layers, Save, AlertCircle } from 'lucide-react';
import { CompanyModality, Plan, PlanType, Student } from '../../../../types';
import { formatCurrency } from '../../../../utils';
import { isUniqueNameInCompany } from '../../../../services/cadastrosValidators';
import {
  buildAuditFieldsForCreate,
  buildAuditFieldsForUpdate,
  generateCadastroId,
} from '../../../../services/cadastrosService';
import { CadastroColumn, CadastroListaBase } from './CadastroListaBase';

interface CadastroPlanosViewProps {
  plans: Plan[];
  modalities: CompanyModality[];
  students: Student[];
  companyId: string;
  actorId: string;
  onSavePlan: (plan: Plan) => Promise<void> | void;
  onShowToast: (text: string, type?: 'success' | 'info') => void;
}

const PLAN_TYPE_LABELS: Record<PlanType, string> = {
  diaria: 'Diária',
  mensal: 'Mensal',
  trimestral: 'Trimestral',
  semestral: 'Semestral',
  anual: 'Anual',
  avulso: 'Avulso',
};

const DEFAULT_DURATIONS: Record<PlanType, number | undefined> = {
  diaria: undefined,
  mensal: 1,
  trimestral: 3,
  semestral: 6,
  anual: 12,
  avulso: undefined,
};

const PLAN_COLORS = ['#0284c7', '#10b981', '#8b5cf6', '#f59e0b', '#e11d48', '#0f172a'];

export const CadastroPlanosView: React.FC<CadastroPlanosViewProps> = ({
  plans,
  modalities,
  students,
  companyId,
  actorId,
  onSavePlan,
  onShowToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Plan | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<PlanType>('mensal');
  const [duracaoMeses, setDuracaoMeses] = useState<string>('1');
  const [valor, setValor] = useState('');
  const [valorMatricula, setValorMatricula] = useState('');
  const [valorPromocional, setValorPromocional] = useState('');
  const [modalidadesIncluidas, setModalidadesIncluidas] = useState<string[]>([]);
  const [limiteAcessosSemana, setLimiteAcessosSemana] = useState('');
  const [renovacaoAutomatica, setRenovacaoAutomatica] = useState(true);
  const [descricao, setDescricao] = useState('');
  const [cor, setCor] = useState('#0284c7');

  const activeModalities = useMemo(
    () => modalities.filter((m) => m.ativo !== false),
    [modalities]
  );

  const usageByPlanId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of students) {
      if (s.planId) {
        counts[s.planId] = (counts[s.planId] || 0) + 1;
      }
    }
    return counts;
  }, [students]);

  const openCreate = () => {
    setEditingItem(null);
    setNome('');
    setTipo('mensal');
    setDuracaoMeses('1');
    setValor('');
    setValorMatricula('');
    setValorPromocional('');
    setModalidadesIncluidas([]);
    setLimiteAcessosSemana('');
    setRenovacaoAutomatica(true);
    setDescricao('');
    setCor('#0284c7');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: Plan) => {
    const itemType = (item.tipo || item.billingCycle || 'mensal') as PlanType;
    setEditingItem(item);
    setNome(item.nome || item.name || '');
    setTipo(itemType);
    setDuracaoMeses(
      item.duracaoMeses !== undefined
        ? String(item.duracaoMeses)
        : DEFAULT_DURATIONS[itemType] !== undefined
          ? String(DEFAULT_DURATIONS[itemType])
          : ''
    );
    setValor(String(item.valor ?? item.price ?? ''));
    setValorMatricula(item.valorMatricula !== undefined ? String(item.valorMatricula) : '');
    setValorPromocional(item.valorPromocional !== undefined ? String(item.valorPromocional) : '');
    setModalidadesIncluidas(
      Array.isArray(item.modalidadesIncluidas)
        ? item.modalidadesIncluidas
        : Array.isArray(item.modalities)
          ? item.modalities
          : []
    );
    setLimiteAcessosSemana(item.limiteAcessosSemana !== undefined ? String(item.limiteAcessosSemana) : '');
    setRenovacaoAutomatica(item.renovacaoAutomatica ?? true);
    setDescricao(item.descricao || item.description || '');
    setCor(item.cor || '#0284c7');
    setFormError(null);
    setModalOpen(true);
  };

  const handleTipoChange = (nextType: PlanType) => {
    setTipo(nextType);
    const def = DEFAULT_DURATIONS[nextType];
    setDuracaoMeses(def !== undefined ? String(def) : '');
  };

  const toggleModality = (modId: string) => {
    setModalidadesIncluidas((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNome = nome.trim();
    if (cleanNome.length < 3 || cleanNome.length > 60) {
      setFormError('O nome do plano deve ter entre 3 e 60 caracteres.');
      return;
    }
    if (!isUniqueNameInCompany(cleanNome, plans, companyId, editingItem?.id)) {
      setFormError('Já existe outro plano com este nome na empresa.');
      return;
    }

    const requiresDuration = tipo !== 'diaria' && tipo !== 'avulso';
    const parsedDuracao = duracaoMeses ? Number(duracaoMeses) : undefined;
    if (requiresDuration && (!parsedDuracao || !Number.isInteger(parsedDuracao) || parsedDuracao < 1 || parsedDuracao > 12)) {
      setFormError('A duração em meses (1 a 12) é obrigatória para este tipo de plano.');
      return;
    }

    const parsedValor = Number(valor);
    if (!Number.isFinite(parsedValor) || parsedValor <= 0) {
      setFormError('Informe um valor (R$) maior que zero.');
      return;
    }

    const parsedMatricula = valorMatricula.trim() ? Number(valorMatricula) : undefined;
    if (parsedMatricula !== undefined && (!Number.isFinite(parsedMatricula) || parsedMatricula < 0)) {
      setFormError('A taxa de matrícula deve ser igual ou maior que zero.');
      return;
    }

    const parsedPromo = valorPromocional.trim() ? Number(valorPromocional) : undefined;
    if (parsedPromo !== undefined && (!Number.isFinite(parsedPromo) || parsedPromo < 0 || parsedPromo >= parsedValor)) {
      setFormError('O valor promocional deve ser menor que o valor padrão do plano.');
      return;
    }

    const parsedLimite = limiteAcessosSemana.trim() ? Number(limiteAcessosSemana) : undefined;
    if (parsedLimite !== undefined && (!Number.isInteger(parsedLimite) || parsedLimite < 1)) {
      setFormError('O limite semanal de acessos deve ser pelo menos 1.');
      return;
    }

    const cleanDescricao = descricao.trim();
    if (cleanDescricao.length > 300) {
      setFormError('A descrição deve ter no máximo 300 caracteres.');
      return;
    }

    const billingCycleMapped: Plan['billingCycle'] =
      tipo === 'avulso' ? 'diaria' : tipo;

    const modalityNames = modalidadesIncluidas.map(
      (id) => modalities.find((m) => m.id === id)?.nome || id
    );

    const ctx = { companyId, actorId };
    const audit = editingItem
      ? buildAuditFieldsForUpdate(editingItem, ctx)
      : buildAuditFieldsForCreate(ctx, true);

    const nextPlan: Plan = {
      ...(editingItem || {}),
      id: editingItem?.id || generateCadastroId('plan'),
      name: cleanNome,
      nome: cleanNome,
      tipo,
      duracaoMeses: requiresDuration ? parsedDuracao : undefined,
      price: parsedValor,
      valor: parsedValor,
      valorMatricula: parsedMatricula,
      valorPromocional: parsedPromo,
      billingCycle: billingCycleMapped,
      modalities: modalityNames,
      modalidadesIncluidas,
      limiteAcessosSemana: parsedLimite,
      renovacaoAutomatica,
      activeStudentsCount: editingItem?.activeStudentsCount || usageByPlanId[editingItem?.id || ''] || 0,
      description: cleanDescricao,
      descricao: cleanDescricao,
      cor,
      ...audit,
      empresaId: companyId,
    };

    setSaving(true);
    try {
      await onSavePlan(nextPlan);
      setModalOpen(false);
      onShowToast(
        editingItem
          ? `Plano "${cleanNome}" atualizado com sucesso!`
          : `Plano "${cleanNome}" cadastrado com sucesso!`
      );
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar o plano.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (item: Plan) => {
    const baseName = `${item.nome || item.name} (cópia)`.slice(0, 60);
    const audit = buildAuditFieldsForCreate({ companyId, actorId }, true);
    const duplicated: Plan = {
      ...item,
      id: generateCadastroId('plan'),
      name: baseName,
      nome: baseName,
      activeStudentsCount: 0,
      ...audit,
      empresaId: companyId,
    };
    await onSavePlan(duplicated);
    onShowToast(`Plano duplicado como "${baseName}".`);
  };

  const handleToggleActive = async (item: Plan) => {
    const nextAtivo = item.ativo === false;
    const updated: Plan = {
      ...item,
      ...buildAuditFieldsForUpdate(item, { companyId, actorId }, nextAtivo),
    };
    await onSavePlan(updated);
    onShowToast(
      nextAtivo
        ? `Plano "${item.nome || item.name}" reativado.`
        : `Plano "${item.nome || item.name}" desativado. Históricos anteriores foram preservados.`,
      'info'
    );
  };

  const columns: CadastroColumn<Plan>[] = [
    {
      key: 'nome',
      label: 'Plano',
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <span
            className="h-3.5 w-3.5 rounded-full shrink-0 border border-white shadow-2xs"
            style={{ backgroundColor: item.cor || '#0284c7' }}
          />
          <div>
            <div className="font-bold text-slate-900">{item.nome || item.name}</div>
            {(item.descricao || item.description) && (
              <div className="text-[11px] text-slate-500 line-clamp-1 max-w-xs">
                {item.descricao || item.description}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'tipo',
      label: 'Periodicidade',
      render: (item) => {
        const t = (item.tipo || item.billingCycle || 'mensal') as PlanType;
        return (
          <div>
            <span className="font-semibold text-slate-800">{PLAN_TYPE_LABELS[t] || t}</span>
            {item.duracaoMeses && (
              <div className="text-[11px] text-slate-500">{item.duracaoMeses} mês(es)</div>
            )}
          </div>
        );
      },
    },
    {
      key: 'valor',
      label: 'Valor',
      align: 'right',
      render: (item) => (
        <div>
          <span className="font-black text-slate-900 tabular-nums">
            {formatCurrency(item.valor ?? item.price ?? 0)}
          </span>
          {item.valorPromocional !== undefined && (
            <div className="text-[10px] font-bold text-emerald-600 tabular-nums">
              Promo: {formatCurrency(item.valorPromocional)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'modalidades',
      label: 'Modalidades',
      render: (item) => {
        const ids = item.modalidadesIncluidas || [];
        if (ids.length === 0 && (!item.modalities || item.modalities.length === 0)) {
          return <span className="text-slate-400">Todas / Livre</span>;
        }
        const labels =
          ids.length > 0
            ? ids.map((id) => modalities.find((m) => m.id === id)?.nome || id)
            : item.modalities;
        return (
          <div className="flex flex-wrap gap-1 max-w-[200px]">
            {labels.slice(0, 3).map((label) => (
              <span
                key={label}
                className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
              >
                {label}
              </span>
            ))}
            {labels.length > 3 && (
              <span className="text-[10px] font-bold text-slate-400">+{labels.length - 3}</span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <CadastroListaBase<Plan>
      title="Cadastro de Planos"
      subtitle="Planos ativos aparecem automaticamente na matrícula, edição de aluno, Venda Rápida e mensalidades."
      icon={<Layers className="w-5 h-5" />}
      addButtonLabel="Novo Plano"
      items={plans}
      columns={columns}
      getItemName={(p) => p.nome || p.name || ''}
      getItemSearchText={(p) => `${p.tipo || p.billingCycle || ''} ${p.descricao || p.description || ''}`}
      getUsageNotice={(p) => {
        const count = usageByPlanId[p.id] || 0;
        return count > 0 ? `${count} aluno(s) vinculados` : null;
      }}
      onAddNew={openCreate}
      onEdit={openEdit}
      onDuplicate={handleDuplicate}
      onToggleActive={handleToggleActive}
      modalOpen={modalOpen}
      modalTitle={editingItem ? `Editar Plano: ${editingItem.nome || editingItem.name}` : 'Novo Plano'}
      modalSubtitle="Preencha as condições financeiras e modalidades inclusas."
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Plano * (3 a 60 caracteres)</label>
              <input
                type="text"
                required
                maxLength={60}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: Plano Anual Black"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tipo / Periodicidade *</label>
              <select
                value={tipo}
                onChange={(e) => handleTipoChange(e.target.value as PlanType)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                {Object.entries(PLAN_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Duração (meses) {tipo !== 'diaria' && tipo !== 'avulso' ? '*' : '(opcional)'}
              </label>
              <input
                type="number"
                min={1}
                max={12}
                disabled={tipo === 'diaria' || tipo === 'avulso'}
                value={duracaoMeses}
                onChange={(e) => setDuracaoMeses(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 disabled:bg-slate-100 focus:border-blue-500 focus:outline-hidden"
                placeholder="1 a 12"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Valor Padrão (R$) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="149.90"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Taxa de Matrícula (R$ - opcional)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={valorMatricula}
                onChange={(e) => setValorMatricula(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Valor Promocional (R$ - opcional)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={valorPromocional}
                onChange={(e) => setValorPromocional(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Menor que o valor padrão"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Limite de Acessos / Semana</label>
              <input
                type="number"
                min={1}
                value={limiteAcessosSemana}
                onChange={(e) => setLimiteAcessosSemana(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Deixe vazio para ilimitado"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Modalidades Incluídas</label>
              {activeModalities.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                  Nenhuma modalidade ativa cadastrada ainda. Cadastre em Configurações &gt; Cadastros da Empresa &gt; Modalidades.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {activeModalities.map((m) => {
                    const selected = modalidadesIncluidas.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleModality(m.id)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {m.nome}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Cor do Plano</label>
              <div className="flex items-center gap-2">
                {PLAN_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCor(hex)}
                    className={`h-7 w-7 rounded-full border-2 cursor-pointer transition-transform ${
                      cor === hex ? 'border-slate-900 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center pt-4">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={renovacaoAutomatica}
                  onChange={(e) => setRenovacaoAutomatica(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Renovação automática habilitada</span>
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Descrição (até 300 caracteres)
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Regras de fidelidade, benefícios ou observações..."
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
              <span>{saving ? 'Salvando...' : 'Salvar Plano'}</span>
            </button>
          </div>
        </form>
      }
    />
  );
};
