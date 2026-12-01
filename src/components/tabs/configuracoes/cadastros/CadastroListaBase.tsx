import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Copy,
  Power,
  X,
  AlertCircle,
  Loader2,
  ArrowUpDown,
} from 'lucide-react';

export type StatusFilter = 'todos' | 'ativos' | 'inativos';
export type SortOption = 'nome_asc' | 'nome_desc' | 'recentes';

export interface CadastroColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  render: (item: T) => React.ReactNode;
}

interface CadastroListaBaseProps<T extends { id: string; ativo?: boolean; updatedAt?: string; createdAt?: string }> {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  addButtonLabel: string;
  items: T[];
  columns: CadastroColumn<T>[];
  getItemName: (item: T) => string;
  getItemSearchText?: (item: T) => string;
  getUsageNotice?: (item: T) => string | null;
  onAddNew: () => void;
  onEdit: (item: T) => void;
  onDuplicate: (item: T) => void;
  onToggleActive: (item: T) => void;
  renderMobileCard?: (item: T) => React.ReactNode;
  extraActions?: (item: T) => React.ReactNode;
  extraHeaderActions?: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  emptyTitle?: string;
  emptyDescription?: string;
  modalOpen?: boolean;
  modalTitle?: string;
  modalSubtitle?: string;
  modalSize?: 'md' | 'lg' | 'xl';
  onCloseModal?: () => void;
  modalContent?: React.ReactNode;
  canWrite?: boolean;
}

export function CadastroListaBase<
  T extends { id: string; ativo?: boolean; updatedAt?: string; createdAt?: string }
>({
  title,
  subtitle,
  icon,
  addButtonLabel,
  items,
  columns,
  getItemName,
  getItemSearchText,
  getUsageNotice,
  onAddNew,
  onEdit,
  onDuplicate,
  onToggleActive,
  renderMobileCard,
  extraActions,
  extraHeaderActions,
  loading = false,
  error = null,
  emptyTitle = 'Nenhum registro cadastrado ainda',
  emptyDescription = 'Clique no botão acima para criar o primeiro item da empresa.',
  modalOpen = false,
  modalTitle,
  modalSubtitle,
  modalSize = 'lg',
  onCloseModal,
  modalContent,
  canWrite = true,
}: CadastroListaBaseProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [sortOption, setSortOption] = useState<SortOption>('nome_asc');

  const counts = useMemo(() => {
    const ativos = items.filter((i) => i.ativo !== false).length;
    const inativos = items.length - ativos;
    return { total: items.length, ativos, inativos };
  }, [items]);

  const filteredAndSorted = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const list = items.filter((item) => {
      const isAtivo = item.ativo !== false;
      if (statusFilter === 'ativos' && !isAtivo) return false;
      if (statusFilter === 'inativos' && isAtivo) return false;
      if (!term) return true;
      const baseText = `${getItemName(item)} ${getItemSearchText ? getItemSearchText(item) : ''}`.toLowerCase();
      return baseText.includes(term);
    });

    return [...list].sort((a, b) => {
      if (sortOption === 'recentes') {
        const dateA = a.updatedAt || a.createdAt || '';
        const dateB = b.updatedAt || b.createdAt || '';
        return dateB.localeCompare(dateA);
      }
      const cmp = getItemName(a).localeCompare(getItemName(b), 'pt-BR', { sensitivity: 'base' });
      return sortOption === 'nome_desc' ? -cmp : cmp;
    });
  }, [items, searchTerm, statusFilter, sortOption, getItemName, getItemSearchText]);

  const modalWidthClass =
    modalSize === 'xl' ? 'max-w-5xl' : modalSize === 'md' ? 'max-w-xl' : 'max-w-3xl';

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-start sm:items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
            {icon}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900">{title}</h2>
              <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[11px] font-bold">
                {counts.ativos} ativo(s)
              </span>
              {counts.inativos > 0 && (
                <span className="rounded-full bg-slate-100 text-slate-500 px-2.5 py-0.5 text-[11px] font-semibold">
                  {counts.inativos} inativo(s)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {extraHeaderActions}
          {canWrite && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{addButtonLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Barra de Busca, Filtro e Ordenação */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome ou detalhe..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            {([
              { id: 'todos', label: `Todos (${counts.total})` },
              { id: 'ativos', label: `Ativos (${counts.ativos})` },
              { id: 'inativos', label: `Inativos (${counts.inativos})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOption)}
              className="bg-transparent text-xs font-bold text-slate-700 focus:outline-hidden cursor-pointer"
            >
              <option value="nome_asc">Nome (A-Z)</option>
              <option value="nome_desc">Nome (Z-A)</option>
              <option value="recentes">Mais recentes</option>
            </select>
          </div>
        </div>
      </div>

      {/* Estados: Erro / Carregando / Vazio / Lista */}
      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600 mb-2" />
          <span className="text-xs font-semibold">Carregando registros...</span>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-bold text-slate-800">{emptyTitle}</p>
          <p className="text-xs text-slate-500 mt-1 max-w-md">{emptyDescription}</p>
        </div>
      ) : (
        <>
          {/* Tabela Desktop */}
          <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-4 py-3 ${
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredAndSorted.map((item) => {
                    const isAtivo = item.ativo !== false;
                    const usageNotice = getUsageNotice ? getUsageNotice(item) : null;
                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors hover:bg-slate-50/70 ${!isAtivo ? 'opacity-65 bg-slate-50/40' : ''}`}
                      >
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={`px-4 py-3.5 align-middle ${
                              col.align === 'right'
                                ? 'text-right'
                                : col.align === 'center'
                                  ? 'text-center'
                                  : 'text-left'
                            }`}
                          >
                            {col.render(item)}
                          </td>
                        ))}
                        <td className="px-4 py-3.5 text-center align-middle">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                              isAtivo
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {isAtivo ? 'Ativo' : 'Inativo'}
                          </span>
                          {usageNotice && (
                            <div className="text-[10px] text-slate-400 mt-0.5">{usageNotice}</div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right align-middle">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {extraActions && extraActions(item)}
                            {canWrite && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onEdit(item)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                  title="Editar"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Editar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDuplicate(item)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                                  title="Duplicar registro"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleActive(item)}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                                    isAtivo
                                      ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  }`}
                                  title={
                                    usageNotice
                                      ? `Em uso (${usageNotice}) — use desativar para manter históricos`
                                      : isAtivo
                                        ? 'Desativar'
                                        : 'Reativar'
                                  }
                                >
                                  <Power className="w-3.5 h-3.5" />
                                  <span>{isAtivo ? 'Desativar' : 'Reativar'}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cards Mobile */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredAndSorted.map((item) => {
              const isAtivo = item.ativo !== false;
              const usageNotice = getUsageNotice ? getUsageNotice(item) : null;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3 ${
                    !isAtivo ? 'opacity-70 bg-slate-50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-black text-slate-900 truncate">{getItemName(item)}</h3>
                      {usageNotice && <p className="text-[11px] text-slate-500 mt-0.5">{usageNotice}</p>}
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border shrink-0 ${
                        isAtivo
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {isAtivo ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>

                  {renderMobileCard ? (
                    renderMobileCard(item)
                  ) : (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {columns.slice(1).map((col) => (
                        <div key={col.key} className="rounded-lg bg-slate-50 p-2">
                          <div className="text-[10px] font-bold uppercase text-slate-400">{col.label}</div>
                          <div className="mt-0.5 text-slate-800">{col.render(item)}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                    {extraActions && extraActions(item)}
                    {canWrite && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplicar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleActive(item)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                            isAtivo
                              ? 'border-amber-200 bg-amber-50 text-amber-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{isAtivo ? 'Desativar' : 'Reativar'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modal de Formulário */}
      {modalOpen && onCloseModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 backdrop-blur-xs p-3 sm:p-6">
          <div className={`w-full ${modalWidthClass} rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-4`}>
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-4">
              <div>
                <h3 className="text-base font-black text-slate-900">{modalTitle}</h3>
                {modalSubtitle && <p className="text-xs text-slate-500 mt-0.5">{modalSubtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onCloseModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 sm:p-6 max-h-[82vh] overflow-y-auto">{modalContent}</div>
          </div>
        </div>
      )}
    </div>
  );
}
