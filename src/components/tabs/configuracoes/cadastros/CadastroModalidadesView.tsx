import React, { useMemo, useState } from 'react';
import { Dumbbell, Save, AlertCircle } from 'lucide-react';
import { CompanyLocation, CompanyModality, ModalityCategory } from '../../../../types';
import { TeacherProfile } from '../../../../services/folhaPontoService';
import { isUniqueNameInCompany } from '../../../../services/cadastrosValidators';
import {
  buildAuditFieldsForCreate,
  buildAuditFieldsForUpdate,
  generateCadastroId,
} from '../../../../services/cadastrosService';
import { CadastroColumn, CadastroListaBase } from './CadastroListaBase';

interface CadastroModalidadesViewProps {
  modalities: CompanyModality[];
  locations: CompanyLocation[];
  teachers: TeacherProfile[];
  companyId: string;
  actorId: string;
  onSaveModality: (modality: CompanyModality) => Promise<void> | void;
  onShowToast: (text: string, type?: 'success' | 'info') => void;
}

const MODALITY_CATEGORY_LABELS: Record<ModalityCategory, string> = {
  musculacao: 'Musculação',
  lutas: 'Lutas / Artes Marciais',
  natacao: 'Natação / Aquático',
  pilates: 'Pilates',
  funcional: 'Funcional / Cross',
  spinning: 'Spinning / Ciclismo',
  futebol_futsal: 'Futebol / Futsal',
  danca: 'Dança',
  outra: 'Outra',
};

const COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#e11d48', '#14b8a6'];

export const CadastroModalidadesView: React.FC<CadastroModalidadesViewProps> = ({
  modalities,
  locations,
  teachers,
  companyId,
  actorId,
  onSaveModality,
  onShowToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CompanyModality | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<ModalityCategory>('musculacao');
  const [duracaoPadraoMinutos, setDuracaoPadraoMinutos] = useState('60');
  const [capacidadePadrao, setCapacidadePadrao] = useState('20');
  const [localPadraoId, setLocalPadraoId] = useState('');
  const [professoresIds, setProfessoresIds] = useState<string[]>([]);
  const [cor, setCor] = useState('#0284c7');
  const [descricao, setDescricao] = useState('');

  const activeLocations = useMemo(
    () => locations.filter((l) => l.ativo !== false),
    [locations]
  );

  const activeTeachers = useMemo(
    () => teachers.filter((t) => t.active !== false),
    [teachers]
  );

  const openCreate = () => {
    setEditingItem(null);
    setNome('');
    setCategoria('musculacao');
    setDuracaoPadraoMinutos('60');
    setCapacidadePadrao('20');
    setLocalPadraoId('');
    setProfessoresIds([]);
    setCor('#0284c7');
    setDescricao('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: CompanyModality) => {
    setEditingItem(item);
    setNome(item.nome);
    setCategoria(item.categoria);
    setDuracaoPadraoMinutos(String(item.duracaoPadraoMinutos || 60));
    setCapacidadePadrao(String(item.capacidadePadrao || 20));
    setLocalPadraoId(item.localPadraoId || '');
    setProfessoresIds(item.professoresIds || []);
    setCor(item.cor || '#0284c7');
    setDescricao(item.descricao || '');
    setFormError(null);
    setModalOpen(true);
  };

  const toggleProfessor = (id: string) => {
    setProfessoresIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNome = nome.trim();
    if (!cleanNome) {
      setFormError('Informe o nome da modalidade.');
      return;
    }
    if (!isUniqueNameInCompany(cleanNome, modalities, companyId, editingItem?.id)) {
      setFormError('Já existe uma modalidade com este nome na empresa.');
      return;
    }

    const duracao = Number(duracaoPadraoMinutos);
    if (!Number.isFinite(duracao) || duracao < 15 || duracao > 240) {
      setFormError('A duração padrão deve estar entre 15 e 240 minutos.');
      return;
    }

    const capacidade = Number(capacidadePadrao);
    if (!Number.isInteger(capacidade) || capacidade < 1) {
      setFormError('A capacidade padrão deve ser de pelo menos 1 vaga.');
      return;
    }

    const ctx = { companyId, actorId };
    const audit = editingItem
      ? buildAuditFieldsForUpdate(editingItem, ctx)
      : buildAuditFieldsForCreate(ctx, true);

    const nextModality: CompanyModality = {
      ...(editingItem || {}),
      id: editingItem?.id || generateCadastroId('mod'),
      nome: cleanNome,
      categoria,
      duracaoPadraoMinutos: duracao,
      capacidadePadrao: capacidade,
      localPadraoId: localPadraoId || undefined,
      professoresIds,
      cor,
      descricao: descricao.trim() || undefined,
      ...audit,
    };

    setSaving(true);
    try {
      await onSaveModality(nextModality);
      setModalOpen(false);
      onShowToast(
        editingItem
          ? `Modalidade "${cleanNome}" atualizada com sucesso!`
          : `Modalidade "${cleanNome}" cadastrada com sucesso!`
      );
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar a modalidade.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (item: CompanyModality) => {
    const baseName = `${item.nome} (cópia)`;
    const duplicated: CompanyModality = {
      ...item,
      id: generateCadastroId('mod'),
      nome: baseName,
      ...buildAuditFieldsForCreate({ companyId, actorId }, true),
    };
    await onSaveModality(duplicated);
    onShowToast(`Modalidade duplicada como "${baseName}".`);
  };

  const handleToggleActive = async (item: CompanyModality) => {
    const nextAtivo = item.ativo === false;
    const updated: CompanyModality = {
      ...item,
      ...buildAuditFieldsForUpdate(item, { companyId, actorId }, nextAtivo),
    };
    await onSaveModality(updated);
    onShowToast(
      nextAtivo
        ? `Modalidade "${item.nome}" reativada.`
        : `Modalidade "${item.nome}" desativada.`,
      'info'
    );
  };

  const columns: CadastroColumn<CompanyModality>[] = [
    {
      key: 'nome',
      label: 'Modalidade',
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <span
            className="h-3.5 w-3.5 rounded-full shrink-0"
            style={{ backgroundColor: item.cor || '#0284c7' }}
          />
          <div>
            <div className="font-bold text-slate-900">{item.nome}</div>
            {item.descricao && (
              <div className="text-[11px] text-slate-500 line-clamp-1 max-w-xs">{item.descricao}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'categoria',
      label: 'Categoria',
      render: (item) => (
        <span className="font-semibold text-slate-700">
          {MODALITY_CATEGORY_LABELS[item.categoria] || item.categoria}
        </span>
      ),
    },
    {
      key: 'defaults',
      label: 'Duração / Capacidade',
      render: (item) => (
        <div className="text-slate-700 font-semibold">
          {item.duracaoPadraoMinutos} min • {item.capacidadePadrao} vagas
        </div>
      ),
    },
    {
      key: 'local',
      label: 'Local Padrão',
      render: (item) => {
        const loc = locations.find((l) => l.id === item.localPadraoId);
        return <span className="text-slate-600">{loc?.nome || 'Não definido'}</span>;
      },
    },
  ];

  return (
    <CadastroListaBase<CompanyModality>
      title="Cadastro de Modalidades"
      subtitle="Usado automaticamente na Grade de Turmas, nos planos e nas especialidades dos professores."
      icon={<Dumbbell className="w-5 h-5" />}
      addButtonLabel="Nova Modalidade"
      items={modalities}
      columns={columns}
      getItemName={(m) => m.nome}
      getItemSearchText={(m) => `${MODALITY_CATEGORY_LABELS[m.categoria] || m.categoria} ${m.descricao || ''}`}
      onAddNew={openCreate}
      onEdit={openEdit}
      onDuplicate={handleDuplicate}
      onToggleActive={handleToggleActive}
      modalOpen={modalOpen}
      modalTitle={editingItem ? `Editar Modalidade: ${editingItem.nome}` : 'Nova Modalidade'}
      modalSubtitle="Ao escolher uma modalidade na Agenda, duração, capacidade e local padrão são sugeridos."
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Nome da Modalidade *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: Funcional HIIT"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Categoria *</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as ModalityCategory)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                {Object.entries(MODALITY_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Duração Padrão (15 a 240 min) *</label>
              <input
                type="number"
                min={15}
                max={240}
                required
                value={duracaoPadraoMinutos}
                onChange={(e) => setDuracaoPadraoMinutos(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Capacidade Padrão (vagas) *</label>
              <input
                type="number"
                min={1}
                required
                value={capacidadePadrao}
                onChange={(e) => setCapacidadePadrao(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Local Padrão (opcional)</label>
              <select
                value={localPadraoId}
                onChange={(e) => setLocalPadraoId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                <option value="">Nenhum selecionado</option>
                {activeLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Cor na Grade</label>
              <div className="flex items-center gap-2 pt-1">
                {COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCor(hex)}
                    className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                      cor === hex ? 'border-slate-900 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {activeTeachers.length > 0 && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Professores Vinculados (opcional)</label>
                <div className="flex flex-wrap gap-2">
                  {activeTeachers.map((t) => {
                    const checked = professoresIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleProfessor(t.id)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          checked
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Descrição (opcional)</label>
              <textarea
                rows={2}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Objetivos, equipamentos necessários ou observações..."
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
              <span>{saving ? 'Salvando...' : 'Salvar Modalidade'}</span>
            </button>
          </div>
        </form>
      }
    />
  );
};
