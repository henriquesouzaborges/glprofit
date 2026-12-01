import React, { useMemo, useState } from 'react';
import {
  FileText,
  Save,
  AlertCircle,
  Printer,
  FileSignature,
  Eye,
  X,
  Lock,
} from 'lucide-react';
import {
  ContractTemplate,
  EmpresaCliente,
  GymSettings,
  Plan,
  Student,
  StudentContract,
} from '../../../../types';
import { formatCurrency } from '../../../../utils';
import {
  CONTRACT_TEMPLATE_VARIABLES,
  findUnknownTemplateVariables,
  renderContractTemplateText,
} from '../../../../services/cadastrosValidators';
import {
  buildAuditFieldsForCreate,
  buildAuditFieldsForUpdate,
  generateCadastroId,
} from '../../../../services/cadastrosService';
import { CadastroColumn, CadastroListaBase } from './CadastroListaBase';

interface CadastroContratosViewProps {
  templates: ContractTemplate[];
  studentContracts: StudentContract[];
  plans: Plan[];
  students: Student[];
  settings: GymSettings;
  activeEmpresa?: EmpresaCliente;
  companyId: string;
  actorId: string;
  actorName: string;
  onSaveTemplate: (template: ContractTemplate) => Promise<void> | void;
  onSaveStudentContract: (contract: StudentContract) => Promise<void> | void;
  onShowToast: (text: string, type?: 'success' | 'info') => void;
}

export const CadastroContratosView: React.FC<CadastroContratosViewProps> = ({
  templates,
  studentContracts,
  plans,
  students,
  settings,
  activeEmpresa,
  companyId,
  actorId,
  actorName,
  onSaveTemplate,
  onSaveStudentContract,
  onShowToast,
}) => {
  const [subView, setSubView] = useState<'modelos' | 'emitidos'>('modelos');

  // Template Modal state
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ContractTemplate | null>(null);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateError, setTemplateError] = useState<string | null>(null);

  const [titulo, setTitulo] = useState('');
  const [planoId, setPlanoId] = useState('');
  const [corpo, setCorpo] = useState('');

  // Generate Contract Modal state
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Print / Read-only Preview Modal state
  const [viewingContract, setViewingContract] = useState<StudentContract | null>(null);

  const activeTemplates = useMemo(
    () => templates.filter((t) => t.ativo !== false),
    [templates]
  );

  const companyContext = useMemo(
    () => ({
      nome: activeEmpresa?.name || settings.tradeName || settings.gymName || 'Empresa',
      cnpj: activeEmpresa?.cnpj || settings.cnpj || '—',
      endereco: activeEmpresa?.address || settings.address || '—',
    }),
    [activeEmpresa, settings]
  );

  const buildRenderContext = (student?: Student, plan?: Plan) => {
    const today = new Date().toLocaleDateString('pt-BR');
    const due = student?.dueDate || today;
    const planValor =
      plan !== undefined
        ? formatCurrency(plan.valor ?? plan.price ?? 0)
        : student
          ? formatCurrency(student.planPrice || 0)
          : '—';
    const planDuracao =
      plan?.duracaoMeses !== undefined
        ? `${plan.duracaoMeses} mês(es)`
        : plan?.tipo || plan?.billingCycle || '—';

    return {
      empresa: companyContext,
      aluno: {
        nome: student?.name || 'Nome do Aluno',
        cpf: student?.cpf || '000.000.000-00',
        dataNascimento: student?.birthDate || '01/01/2000',
        telefone: student?.phone || '(00) 00000-0000',
      },
      plano: {
        nome: plan?.nome || plan?.name || student?.planName || 'Plano Selecionado',
        valor: planValor,
        duracao: String(planDuracao),
      },
      data: {
        hoje: today,
        vencimento: due,
      },
    };
  };

  const unknownVarsInEditor = useMemo(() => findUnknownTemplateVariables(corpo), [corpo]);

  const editorPreviewText = useMemo(() => {
    const linkedPlan = plans.find((p) => p.id === planoId);
    return renderContractTemplateText(corpo, buildRenderContext(students[0], linkedPlan));
  }, [corpo, planoId, plans, students, companyContext]);

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setTitulo('');
    setPlanoId('');
    setCorpo(
      `CONTRATO DE PRESTAÇÃO DE SERVIÇOS — {{empresa.nome}}\n\nCONTRATANTE: {{aluno.nome}}, CPF {{aluno.cpf}}, nascido(a) em {{aluno.dataNascimento}}, telefone {{aluno.telefone}}.\nCONTRATADA: {{empresa.nome}}, CNPJ {{empresa.cnpj}}, situada em {{empresa.endereco}}.\n\nPLANO CONTRATADO: {{plano.nome}} — Valor: {{plano.valor}} (Duração: {{plano.duracao}}).\nVencimento da mensalidade: {{data.vencimento}}.\n\nEmitido em {{data.hoje}}.`
    );
    setTemplateError(null);
    setTemplateModalOpen(true);
  };

  const openEditTemplate = (item: ContractTemplate) => {
    setEditingTemplate(item);
    setTitulo(item.titulo);
    setPlanoId(item.planoId || '');
    setCorpo(item.corpo);
    setTemplateError(null);
    setTemplateModalOpen(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setTemplateError(null);

    if (!titulo.trim()) {
      setTemplateError('Informe o título do modelo de contrato.');
      return;
    }
    if (!corpo.trim()) {
      setTemplateError('O corpo do contrato não pode ficar vazio.');
      return;
    }
    if (unknownVarsInEditor.length > 0) {
      setTemplateError(
        `Variáveis desconhecidas detectadas: ${unknownVarsInEditor.map((v) => `{{${v}}}`).join(', ')}. Corrija antes de salvar.`
      );
      return;
    }

    const ctx = { companyId, actorId };
    const audit = editingTemplate
      ? buildAuditFieldsForUpdate(editingTemplate, ctx)
      : buildAuditFieldsForCreate(ctx, true);

    const nextTemplate: ContractTemplate = {
      ...(editingTemplate || {}),
      id: editingTemplate?.id || generateCadastroId('ctpl'),
      titulo: titulo.trim(),
      corpo,
      planoId: planoId || undefined,
      versao: editingTemplate ? (editingTemplate.versao || 1) + 1 : 1,
      ...audit,
    };

    setSavingTemplate(true);
    try {
      await onSaveTemplate(nextTemplate);
      setTemplateModalOpen(false);
      onShowToast(
        editingTemplate
          ? `Modelo "${nextTemplate.titulo}" atualizado para v${nextTemplate.versao}!`
          : `Modelo "${nextTemplate.titulo}" criado com sucesso!`
      );
    } catch (err: any) {
      setTemplateError(err?.message || 'Não foi possível salvar o modelo de contrato.');
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDuplicateTemplate = async (item: ContractTemplate) => {
    const baseName = `${item.titulo} (cópia)`;
    const duplicated: ContractTemplate = {
      ...item,
      id: generateCadastroId('ctpl'),
      titulo: baseName,
      versao: 1,
      ...buildAuditFieldsForCreate({ companyId, actorId }, true),
    };
    await onSaveTemplate(duplicated);
    onShowToast(`Modelo duplicado como "${baseName}".`);
  };

  const handleToggleTemplateActive = async (item: ContractTemplate) => {
    const nextAtivo = item.ativo === false;
    const updated: ContractTemplate = {
      ...item,
      ...buildAuditFieldsForUpdate(item, { companyId, actorId }, nextAtivo),
    };
    await onSaveTemplate(updated);
    onShowToast(
      nextAtivo ? `Modelo "${item.titulo}" reativado.` : `Modelo "${item.titulo}" desativado.`,
      'info'
    );
  };

  const openGenerateModal = (template?: ContractTemplate) => {
    setSelectedTemplateId(template?.id || activeTemplates[0]?.id || '');
    setSelectedStudentId(students[0]?.id || '');
    setGenerateError(null);
    setGenerateModalOpen(true);
  };

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId),
    [templates, selectedTemplateId]
  );
  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId),
    [students, selectedStudentId]
  );

  const unknownVarsInGeneration = useMemo(
    () => (selectedTemplate ? findUnknownTemplateVariables(selectedTemplate.corpo) : []),
    [selectedTemplate]
  );

  const generatedPreviewText = useMemo(() => {
    if (!selectedTemplate || !selectedStudent) return '';
    const plan =
      plans.find((p) => p.id === selectedTemplate.planoId) ||
      plans.find((p) => p.id === selectedStudent.planId);
    return renderContractTemplateText(
      selectedTemplate.corpo,
      buildRenderContext(selectedStudent, plan)
    );
  }, [selectedTemplate, selectedStudent, plans, companyContext]);

  const handleEmitContract = async (printAfter: boolean) => {
    setGenerateError(null);
    if (!selectedTemplate) {
      setGenerateError('Selecione um modelo de contrato ativo.');
      return;
    }
    if (!selectedStudent) {
      setGenerateError('Selecione o aluno para emissão do contrato.');
      return;
    }
    if (unknownVarsInGeneration.length > 0) {
      setGenerateError(
        `Geração bloqueada! O modelo possui variáveis desconhecidas: ${unknownVarsInGeneration.map((v) => `{{${v}}}`).join(', ')}.`
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const audit = buildAuditFieldsForCreate({ companyId, actorId }, true);

    const newContract: StudentContract = {
      id: generateCadastroId('scont'),
      alunoId: selectedStudent.id,
      alunoNome: selectedStudent.name,
      modeloId: selectedTemplate.id,
      modeloTitulo: selectedTemplate.titulo,
      versaoModelo: selectedTemplate.versao || 1,
      textoGerado: generatedPreviewText,
      geradoEm: nowIso,
      geradoPor: actorName || actorId,
      ...audit,
    };

    setGenerating(true);
    try {
      await onSaveStudentContract(newContract);
      setGenerateModalOpen(false);
      onShowToast(`Contrato emitido e gravado de forma imutável para ${selectedStudent.name}!`);
      if (printAfter) {
        setViewingContract(newContract);
        setTimeout(() => window.print(), 200);
      }
    } catch (err: any) {
      setGenerateError(err?.message || 'Não foi possível emitir o contrato.');
    } finally {
      setGenerating(false);
    }
  };

  const templateColumns: CadastroColumn<ContractTemplate>[] = [
    {
      key: 'titulo',
      label: 'Modelo de Contrato',
      render: (item) => (
        <div>
          <div className="font-bold text-slate-900">{item.titulo}</div>
          <div className="text-[11px] text-slate-500">
            Versão v{item.versao || 1}
            {item.planoId &&
              ` • Plano: ${plans.find((p) => p.id === item.planoId)?.nome || plans.find((p) => p.id === item.planoId)?.name || 'Vinculado'}`}
          </div>
        </div>
      ),
    },
    {
      key: 'emissoes',
      label: 'Emitidos',
      align: 'center',
      render: (item) => {
        const count = studentContracts.filter((c) => c.modeloId === item.id).length;
        return <span className="font-bold text-slate-700 tabular-nums">{count}</span>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      {/* Navegação entre Modelos e Contratos Emitidos */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setSubView('modelos')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              subView === 'modelos' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
            }`}
          >
            Modelos de Contrato ({templates.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('emitidos')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              subView === 'emitidos' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
            }`}
          >
            Contratos Emitidos ({studentContracts.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => openGenerateModal()}
          disabled={activeTemplates.length === 0 || students.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer disabled:opacity-50"
        >
          <FileSignature className="w-4 h-4" />
          <span>Gerar Contrato para Aluno</span>
        </button>
      </div>

      {subView === 'modelos' ? (
        <div className="no-print">
          <CadastroListaBase<ContractTemplate>
            title="Modelos de Contrato"
            subtitle="Editor com variáveis dinâmicas e prévia lado a lado. Variáveis inválidas bloqueiam emissão."
            icon={<FileText className="w-5 h-5" />}
            addButtonLabel="Novo Modelo"
            items={templates}
            columns={templateColumns}
            getItemName={(t) => t.titulo}
            getUsageNotice={(t) => {
              const count = studentContracts.filter((c) => c.modeloId === t.id).length;
              return count > 0 ? `${count} contrato(s) emitido(s)` : null;
            }}
            onAddNew={openCreateTemplate}
            onEdit={openEditTemplate}
            onDuplicate={handleDuplicateTemplate}
            onToggleActive={handleToggleTemplateActive}
            extraActions={(item) =>
              item.ativo !== false ? (
                <button
                  type="button"
                  onClick={() => openGenerateModal(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                  title="Emitir contrato a partir deste modelo"
                >
                  <FileSignature className="w-3.5 h-3.5" />
                  <span>Emitir</span>
                </button>
              ) : null
            }
            modalOpen={templateModalOpen}
            modalSize="xl"
            modalTitle={
              editingTemplate
                ? `Editar Modelo (será salvo como v${(editingTemplate.versao || 1) + 1})`
                : 'Novo Modelo de Contrato'
            }
            modalSubtitle="Insira as variáveis permitidas clicando nos atalhos abaixo."
            onCloseModal={() => setTemplateModalOpen(false)}
            modalContent={
              <form onSubmit={handleSaveTemplate} className="space-y-4">
                {templateError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{templateError}</span>
                  </div>
                )}

                {unknownVarsInEditor.length > 0 && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                    <div className="font-bold">Variáveis desconhecidas destacadas (bloqueiam geração):</div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {unknownVarsInEditor.map((v) => (
                        <span
                          key={v}
                          className="rounded-md bg-rose-600 text-white px-2 py-0.5 font-mono text-[11px] font-bold"
                        >
                          {`{{${v}}}`}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Título do Modelo *</label>
                    <input
                      type="text"
                      required
                      value={titulo}
                      onChange={(e) => setTitulo(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                      placeholder="Ex: Contrato Padrão Mensalidade"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Plano Vinculado (opcional)</label>
                    <select
                      value={planoId}
                      onChange={(e) => setPlanoId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    >
                      <option value="">Qualquer plano</option>
                      {plans
                        .filter((p) => p.ativo !== false)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nome || p.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-500 mb-1.5">Variáveis Disponíveis (clique para inserir):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {CONTRACT_TEMPLATE_VARIABLES.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setCorpo((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}{{${v}}}`)}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 font-mono text-[11px] font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        {`{{${v}}}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Texto do Contrato *</label>
                    <textarea
                      rows={12}
                      required
                      value={corpo}
                      onChange={(e) => setCorpo(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-3 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Prévia Lado a Lado</label>
                    <div className="h-[268px] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {editorPreviewText || 'Digite o conteúdo à esquerda para visualizar...'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setTemplateModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingTemplate || unknownVarsInEditor.length > 0}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingTemplate ? 'Salvando...' : 'Salvar Modelo'}</span>
                  </button>
                </div>
              </form>
            }
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs no-print">
          <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-500" />
                Contratos Emitidos (Imutáveis)
              </h3>
              <p className="text-xs text-slate-500">
                Snapshots preservados no histórico da empresa e na ficha de cada aluno.
              </p>
            </div>
          </div>
          {studentContracts.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Nenhum contrato emitido ainda. Clique em "Gerar Contrato para Aluno".
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {studentContracts.map((sc) => (
                <div
                  key={sc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70"
                >
                  <div>
                    <div className="text-xs font-black text-slate-900">
                      {sc.alunoNome || students.find((s) => s.id === sc.alunoId)?.name || 'Aluno'} —{' '}
                      <span className="text-blue-700">{sc.modeloTitulo || 'Contrato'}</span> (v{sc.versaoModelo})
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Emitido em {new Date(sc.geradoEm).toLocaleString('pt-BR')} por {sc.geradoPor}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingContract(sc)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-blue-600" />
                      <span>Visualizar / Imprimir</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Gerar Contrato para Aluno */}
      {generateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 backdrop-blur-xs p-3 sm:p-6 no-print">
          <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-4">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Gerar Contrato para Aluno</h3>
                <p className="text-xs text-slate-500">O documento emitido será gravado de forma imutável na ficha do aluno.</p>
              </div>
              <button
                type="button"
                onClick={() => setGenerateModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {generateError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{generateError}</span>
                </div>
              )}

              {unknownVarsInGeneration.length > 0 && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  Geração bloqueada: este modelo contém variáveis desconhecidas (
                  {unknownVarsInGeneration.map((v) => `{{${v}}}`).join(', ')}). Edite o modelo antes de emitir.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Aluno *</label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.cpf || s.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Modelo de Contrato *</label>
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
                  >
                    {activeTemplates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.titulo} (v{t.versao || 1})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Prévia do Contrato Gerado</label>
                <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-900 whitespace-pre-wrap leading-relaxed">
                  {generatedPreviewText || 'Selecione um aluno e um modelo ativo.'}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setGenerateModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={generating || unknownVarsInGeneration.length > 0 || !selectedStudent || !selectedTemplate}
                  onClick={() => handleEmitContract(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{generating ? 'Gravando...' : 'Emitir Contrato'}</span>
                </button>
                <button
                  type="button"
                  disabled={generating || unknownVarsInGeneration.length > 0 || !selectedStudent || !selectedTemplate}
                  onClick={() => handleEmitContract(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-4 h-4" />
                  <span>Emitir e Imprimir / PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Visualização & Folha de Impressão (@media print) */}
      {viewingContract && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 sm:p-6 print:static print:bg-white print:p-0">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden print:border-0 print:shadow-none print:max-w-none">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4 no-print">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {viewingContract.modeloTitulo} (v{viewingContract.versaoModelo}) — {viewingContract.alunoNome}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Documento imutável emitido em {new Date(viewingContract.geradoEm).toLocaleString('pt-BR')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir / Salvar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingContract(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-10 space-y-6 bg-white text-slate-900">
              <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-black text-slate-900">{companyContext.nome}</h4>
                  <p className="text-xs text-slate-500">CNPJ: {companyContext.cnpj} • {companyContext.endereco}</p>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <div>Contrato #{viewingContract.id.slice(-8)}</div>
                  <div>Versão v{viewingContract.versaoModelo}</div>
                </div>
              </div>

              <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-slate-800">
                {viewingContract.textoGerado}
              </div>

              <div className="grid grid-cols-2 gap-8 pt-10 text-center text-xs text-slate-600">
                <div className="border-t border-slate-400 pt-2">
                  <div className="font-bold text-slate-800">{viewingContract.alunoNome || 'Contratante'}</div>
                  <div>Contratante / Responsável</div>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <div className="font-bold text-slate-800">{companyContext.nome}</div>
                  <div>Contratada</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
