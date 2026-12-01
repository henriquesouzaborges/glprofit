import React, { useState } from 'react';
import { MapPin, Save, AlertCircle, Star, Trash2, Upload, Plus } from 'lucide-react';
import { ClassSession, CompanyLocation } from '../../../../types';
import { formatPhone } from '../../../../utils';
import {
  formatCep,
  isUniqueNameInCompany,
  isValidCep,
  isValidEmail,
  isValidImageUrlOrBase64,
  isValidPhone,
} from '../../../../services/cadastrosValidators';
import {
  buildAuditFieldsForCreate,
  buildAuditFieldsForUpdate,
  generateCadastroId,
} from '../../../../services/cadastrosService';
import { CadastroColumn, CadastroListaBase } from './CadastroListaBase';

interface CadastroLocaisViewProps {
  locations: CompanyLocation[];
  classes: ClassSession[];
  companyId: string;
  actorId: string;
  onSaveLocation: (location: CompanyLocation, allCompanyLocations: CompanyLocation[]) => Promise<void> | void;
  onShowToast: (text: string, type?: 'success' | 'info') => void;
}

const BRAZIL_UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export const CadastroLocaisView: React.FC<CadastroLocaisViewProps> = ({
  locations,
  classes,
  companyId,
  actorId,
  onSaveLocation,
  onShowToast,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CompanyLocation | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [endereco, setEndereco] = useState('');
  const [numero, setNumero] = useState('');
  const [bairro, setBairro] = useState('');
  const [cidade, setCidade] = useState('');
  const [uf, setUf] = useState('SP');
  const [cep, setCep] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [responsavelNome, setResponsavelNome] = useState('');
  const [horarioFuncionamento, setHorarioFuncionamento] = useState('');
  const [capacidadeTotal, setCapacidadeTotal] = useState('');
  const [descricao, setDescricao] = useState('');
  const [fotos, setFotos] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [principal, setPrincipal] = useState(false);

  const openCreate = () => {
    setEditingItem(null);
    setNome('');
    setEndereco('');
    setNumero('');
    setBairro('');
    setCidade('');
    setUf('SP');
    setCep('');
    setTelefone('');
    setEmail('');
    setResponsavelNome('');
    setHorarioFuncionamento('');
    setCapacidadeTotal('');
    setDescricao('');
    setFotos([]);
    setPhotoUrlInput('');
    setPrincipal(locations.filter((l) => l.principal).length === 0);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: CompanyLocation) => {
    setEditingItem(item);
    setNome(item.nome);
    setEndereco(item.endereco);
    setNumero(item.numero);
    setBairro(item.bairro);
    setCidade(item.cidade);
    setUf(item.uf);
    setCep(item.cep);
    setTelefone(item.telefone || '');
    setEmail(item.email || '');
    setResponsavelNome(item.responsavelNome || '');
    setHorarioFuncionamento(item.horarioFuncionamento || '');
    setCapacidadeTotal(item.capacidadeTotal !== undefined ? String(item.capacidadeTotal) : '');
    setDescricao(item.descricao || '');
    setFotos(item.fotos || []);
    setPhotoUrlInput('');
    setPrincipal(!!item.principal);
    setFormError(null);
    setModalOpen(true);
  };

  const handleAddPhotoUrl = () => {
    setFormError(null);
    if (fotos.length >= 5) {
      setFormError('Limite máximo de 5 fotos por local atingido.');
      return;
    }
    const check = isValidImageUrlOrBase64(photoUrlInput.trim());
    if (!check.valid) {
      setFormError(check.reason || 'URL de foto inválida.');
      return;
    }
    setFotos((prev) => [...prev, photoUrlInput.trim()]);
    setPhotoUrlInput('');
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    if (fotos.length >= 5) {
      setFormError('Limite máximo de 5 fotos por local atingido.');
      return;
    }
    if (file.size > 800 * 1024) {
      setFormError('A imagem selecionada excede o limite de 800 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const check = isValidImageUrlOrBase64(result);
      if (!check.valid) {
        setFormError(check.reason || 'Imagem inválida.');
        return;
      }
      setFotos((prev) => [...prev, result]);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNome = nome.trim();
    if (!cleanNome) {
      setFormError('Informe o nome da unidade/local.');
      return;
    }
    if (!isUniqueNameInCompany(cleanNome, locations, companyId, editingItem?.id)) {
      setFormError('Já existe um local com este nome na empresa.');
      return;
    }

    if (!endereco.trim() || !numero.trim() || !bairro.trim() || !cidade.trim() || !uf.trim()) {
      setFormError('Preencha todos os campos obrigatórios de endereço (endereço, número, bairro, cidade e UF).');
      return;
    }

    const formattedCep = formatCep(cep);
    if (!isValidCep(formattedCep)) {
      setFormError('Informe o CEP no formato 00000-000.');
      return;
    }

    if (telefone.trim() && !isValidPhone(telefone.trim())) {
      setFormError('Telefone inválido. Informe DDD + 8 ou 9 dígitos.');
      return;
    }

    if (email.trim() && !isValidEmail(email.trim())) {
      setFormError('E-mail inválido.');
      return;
    }

    if (horarioFuncionamento.trim().length > 200) {
      setFormError('O horário de funcionamento deve ter até 200 caracteres.');
      return;
    }

    const parsedCap = capacidadeTotal.trim() ? Number(capacidadeTotal) : undefined;
    if (parsedCap !== undefined && (!Number.isFinite(parsedCap) || parsedCap < 0)) {
      setFormError('A capacidade total deve ser maior ou igual a zero.');
      return;
    }

    if (descricao.trim().length > 500) {
      setFormError('A descrição deve ter até 500 caracteres.');
      return;
    }

    if (fotos.length > 5) {
      setFormError('É permitido anexar no máximo 5 fotos.');
      return;
    }

    const ctx = { companyId, actorId };
    const audit = editingItem
      ? buildAuditFieldsForUpdate(editingItem, ctx)
      : buildAuditFieldsForCreate(ctx, true);

    const nextLocation: CompanyLocation = {
      ...(editingItem || {}),
      id: editingItem?.id || generateCadastroId('loc'),
      nome: cleanNome,
      endereco: endereco.trim(),
      numero: numero.trim(),
      bairro: bairro.trim(),
      cidade: cidade.trim(),
      uf: uf.trim().toUpperCase(),
      cep: formattedCep,
      telefone: telefone.trim() || undefined,
      email: email.trim() || undefined,
      responsavelNome: responsavelNome.trim() || undefined,
      horarioFuncionamento: horarioFuncionamento.trim() || undefined,
      capacidadeTotal: parsedCap,
      descricao: descricao.trim() || undefined,
      fotos,
      principal,
      ...audit,
    };

    setSaving(true);
    try {
      await onSaveLocation(nextLocation, locations);
      setModalOpen(false);
      onShowToast(
        editingItem
          ? `Local "${cleanNome}" atualizado com sucesso!`
          : `Local "${cleanNome}" cadastrado com sucesso!`
      );
    } catch (err: any) {
      setFormError(err?.message || 'Não foi possível salvar o local.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (item: CompanyLocation) => {
    const baseName = `${item.nome} (cópia)`;
    const duplicated: CompanyLocation = {
      ...item,
      id: generateCadastroId('loc'),
      nome: baseName,
      principal: false,
      ...buildAuditFieldsForCreate({ companyId, actorId }, true),
    };
    await onSaveLocation(duplicated, locations);
    onShowToast(`Local duplicado como "${baseName}".`);
  };

  const handleToggleActive = async (item: CompanyLocation) => {
    const nextAtivo = item.ativo === false;
    const updated: CompanyLocation = {
      ...item,
      ...buildAuditFieldsForUpdate(item, { companyId, actorId }, nextAtivo),
    };
    await onSaveLocation(updated, locations);
    onShowToast(
      nextAtivo ? `Local "${item.nome}" reativado.` : `Local "${item.nome}" desativado.`,
      'info'
    );
  };

  const columns: CadastroColumn<CompanyLocation>[] = [
    {
      key: 'nome',
      label: 'Unidade / Sala',
      render: (item) => (
        <div>
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <span>{item.nome}</span>
            {item.principal && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-black">
                <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" /> Principal
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500">
            {item.endereco}, {item.numero} — {item.cidade}/{item.uf}
          </div>
        </div>
      ),
    },
    {
      key: 'responsavel',
      label: 'Responsável / Horário',
      render: (item) => (
        <div>
          <div className="font-semibold text-slate-800">{item.responsavelNome || 'Não informado'}</div>
          {item.horarioFuncionamento && (
            <div className="text-[11px] text-slate-500 line-clamp-1">{item.horarioFuncionamento}</div>
          )}
        </div>
      ),
    },
    {
      key: 'capacidade',
      label: 'Capacidade',
      align: 'center',
      render: (item) => (
        <span className="font-bold text-slate-700 tabular-nums">
          {item.capacidadeTotal !== undefined ? `${item.capacidadeTotal} pessoas` : '—'}
        </span>
      ),
    },
  ];

  return (
    <CadastroListaBase<CompanyLocation>
      title="Cadastro de Locais e Unidades"
      subtitle="Unidades ativas aparecem no campo Local ao montar turmas na Agenda."
      icon={<MapPin className="w-5 h-5" />}
      addButtonLabel="Novo Local"
      items={locations}
      columns={columns}
      getItemName={(l) => l.nome}
      getItemSearchText={(l) => `${l.endereco} ${l.cidade} ${l.bairro} ${l.responsavelNome || ''}`}
      getUsageNotice={(l) => {
        const count = classes.filter(
          (c) => c.locationId === l.id || c.room.toLowerCase() === l.nome.toLowerCase()
        ).length;
        return count > 0 ? `${count} turma(s) vinculada(s)` : null;
      }}
      onAddNew={openCreate}
      onEdit={openEdit}
      onDuplicate={handleDuplicate}
      onToggleActive={handleToggleActive}
      modalOpen={modalOpen}
      modalTitle={editingItem ? `Editar Local: ${editingItem.nome}` : 'Novo Local / Unidade'}
      modalSubtitle="Preencha endereço completo, responsável e capacidade."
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Local / Unidade *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: Unidade Matriz — Sala 1"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">CEP (00000-000) *</label>
              <input
                type="text"
                required
                maxLength={9}
                value={cep}
                onChange={(e) => setCep(formatCep(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="00000-000"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Endereço / Logradouro *</label>
              <input
                type="text"
                required
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Av. Paulista"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Número *</label>
              <input
                type="text"
                required
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="1000"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Bairro *</label>
              <input
                type="text"
                required
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Bela Vista"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cidade *</label>
              <input
                type="text"
                required
                value={cidade}
                onChange={(e) => setCidade(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="São Paulo"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">UF *</label>
              <select
                value={uf}
                onChange={(e) => setUf(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              >
                {BRAZIL_UFS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Telefone (opcional)</label>
              <input
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(formatPhone(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="(11) 99999-9999"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">E-mail (opcional)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="unidade@empresa.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Responsável</label>
              <input
                type="text"
                value={responsavelNome}
                onChange={(e) => setResponsavelNome(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Nome do gestor local"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Capacidade Total (opcional)</label>
              <input
                type="number"
                min={0}
                value={capacidadeTotal}
                onChange={(e) => setCapacidadeTotal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Ex: 120"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Horário de Funcionamento (até 200 caracteres)
              </label>
              <input
                type="text"
                maxLength={200}
                value={horarioFuncionamento}
                onChange={(e) => setHorarioFuncionamento(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                placeholder="Seg a Sex: 06h às 22h | Sáb: 08h às 14h"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Descrição (até 500 caracteres)</label>
              <textarea
                rows={2}
                maxLength={500}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Fotos do Local (até 5 — URL https:// ou imagem até 800 KB cada)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  className="flex-1 min-w-[200px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  placeholder="https://..."
                />
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar URL
                </button>
                <label className="inline-flex items-center gap-1 rounded-xl bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-bold text-white cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload
                  <input type="file" accept="image/*" onChange={handleUploadPhoto} className="hidden" />
                </label>
              </div>
              {fotos.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {fotos.map((src, idx) => (
                    <div key={idx} className="relative h-16 w-16 rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                      <img src={src} alt={`Foto ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 rounded-full bg-slate-900/75 p-0.5 text-white hover:bg-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={principal}
                  onChange={(e) => setPrincipal(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Definir como unidade principal (apenas uma por empresa)</span>
              </label>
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
              <span>{saving ? 'Salvando...' : 'Salvar Local'}</span>
            </button>
          </div>
        </form>
      }
    />
  );
};
