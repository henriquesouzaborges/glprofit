import { Student, FinancialTransaction, Lead, ClassSession, WorkoutPlan } from '../../../types';
import { auth } from '../../../lib/firebase';
import {
  saveAssessmentSubRecord,
  subscribeAssessmentSubRecord
} from '../../../services/assessmentService';

export interface SubTabGoal {
  id: string;
  label: string;
  targetValue: string;
  numericTarget: number;
  unit: string;
  isInverse?: boolean; // lower is better (e.g. churn, inadimplência)
  description: string;
}

export interface SubTabGoalsConfig {
  subTab: string;
  focusMode: 'crescimento' | 'equilibrado' | 'eficiencia_custo';
  customNotes: string;
  goals: SubTabGoal[];
}

export interface GoalComparisonItem {
  goalId: string;
  goalName: string;
  targetValue: string;
  currentValue: string;
  status: 'atingida' | 'em_progresso' | 'em_risco' | 'abaixo';
  deviation: string;
  comment: string;
}

export interface ActionableSuggestion {
  id: string;
  title: string;
  description: string;
  priority: 'alta' | 'media' | 'baixa';
  timeframe: string;
  expectedImpact: string;
  suggestedAction: string;
  targetTab?: string;
  targetSubTab?: string;
}

export interface DecisionSimulation {
  scenario: string;
  ifActionTaken: string;
  ifNoAction: string;
}

export interface DashboardAiReport {
  subTab: string;
  subTabTitle: string;
  generatedAt: string;
  model: string;
  healthScore: number; // 0 to 100
  status: 'otimo' | 'atencao' | 'critico';
  statusSummary: string;
  executiveSummary: string;
  goalsComparison: GoalComparisonItem[];
  keyStrengths: string[];
  criticalRisks: string[];
  actionableSuggestions: ActionableSuggestion[];
  decisionSimulation: DecisionSimulation;
  keyMetricsSnapshot: Record<string, string | number>;
}

// Configurações padrão de Metas e Preferências para cada sub-aba
export const DEFAULT_GOALS_BY_SUBTAB: Record<string, SubTabGoalsConfig> = {
  crm: {
    subTab: 'crm',
    focusMode: 'equilibrado',
    customNotes: 'Priorizar conversão de leads vindos de indicação e campanhas de Instagram.',
    goals: [
      { id: 'conversion_rate', label: 'Taxa Geral de Conversão', targetValue: '35%', numericTarget: 35, unit: '%', description: 'Leads convertidos em matrículas ativas' },
      { id: 'trial_attendance', label: 'Comparecimento Aula Exp.', targetValue: '70%', numericTarget: 70, unit: '%', description: 'Percentual de agendados que realizam a visita' },
      { id: 'first_contact_time', label: 'Tempo 1º Contato', targetValue: '15 min', numericTarget: 15, unit: 'min', isInverse: true, description: 'Velocidade de resposta da recepção' },
      { id: 'monthly_new_contracts', label: 'Novos Contratos no Mês', targetValue: '40', numericTarget: 40, unit: 'contratos', description: 'Meta mínima de novas vendas' }
    ]
  },
  gerencial: {
    subTab: 'gerencial',
    focusMode: 'equilibrado',
    customNotes: 'Manter a margem EBITDA acima de 30% e expandir a base de alunos do Plano Anual.',
    goals: [
      { id: 'ebitda_margin', label: 'Margem EBITDA Operacional', targetValue: '35%', numericTarget: 35, unit: '%', description: 'Resultado líquido antes de juros e amortização' },
      { id: 'gross_revenue', label: 'Faturamento Bruto Mensal', targetValue: 'R$ 65.000', numericTarget: 65000, unit: 'R$', description: 'Receita somada de planos, vendas e comandas' },
      { id: 'active_students_target', label: 'Meta de Alunos Ativos', targetValue: '250', numericTarget: 250, unit: 'alunos', description: 'Capacidade operacional sustentável da unidade' },
      { id: 'cac_target', label: 'CAC Máximo por Aluno', targetValue: 'R$ 45', numericTarget: 45, unit: 'R$', isInverse: true, description: 'Custo de aquisição em tráfego e comissões' }
    ]
  },

  clientes: {
    subTab: 'clientes',
    focusMode: 'equilibrado',
    customNotes: 'Identificar precocemente alunos ausentes a mais de 14 dias para evitar cancelamento.',
    goals: [
      { id: 'churn_rate', label: 'Taxa de Churn Mensal', targetValue: '2.0%', numericTarget: 2.0, unit: '%', isInverse: true, description: 'Percentual de desistências no período' },
      { id: 'overdue_rate', label: 'Índice de Inadimplência', targetValue: '3.5%', numericTarget: 3.5, unit: '%', isInverse: true, description: 'Alunos com mensalidades em atraso' },
      { id: 'at_risk_percent', label: 'Alunos Ausentes (+14d)', targetValue: '5.0%', numericTarget: 5.0, unit: '%', isInverse: true, description: 'Base em risco crítico de abandono' },
      { id: 'annual_plan_share', label: 'Adesão ao Plano Anual', targetValue: '65%', numericTarget: 65, unit: '%', description: 'Garantia de fidelização e caixa estável' }
    ]
  },
  financeiro: {
    subTab: 'financeiro',
    focusMode: 'equilibrado',
    customNotes: 'Manter folha e custos fixos abaixo de 55% da receita líquida.',
    goals: [
      { id: 'net_margin', label: 'Margem Líquida Real', targetValue: '28%', numericTarget: 28, unit: '%', description: 'Sobra líquida em caixa após todos os custos' },
      { id: 'delinquency_rate', label: 'Inadimplência Tolerada', targetValue: '3.0%', numericTarget: 3.0, unit: '%', isInverse: true, description: 'Atrasos de pagamento em aberto' },
      { id: 'pix_adoption', label: 'Recebimentos Pix / Pay', targetValue: '75%', numericTarget: 75, unit: '%', description: 'Redução de taxas de cartão e compensação D+0' },
      { id: 'fixed_cost_ratio', label: 'Comprometimento Custos Fixos', targetValue: '50%', numericTarget: 50, unit: '%', isInverse: true, description: 'Aluguel, folha e energia sobre faturamento' }
    ]
  },
  agenda: {
    subTab: 'agenda',
    focusMode: 'equilibrado',
    customNotes: 'Preencher horários ociosos da tarde com aulas de pilates e spinning.',
    goals: [
      { id: 'class_occupancy', label: 'Ocupação Média das Turmas', targetValue: '80%', numericTarget: 80, unit: '%', description: 'Capacidade preenchida por horário' },
      { id: 'no_show_rate', label: 'Taxa de No-Show (Faltas)', targetValue: '8%', numericTarget: 8, unit: '%', isInverse: true, description: 'Agendamentos sem comparecimento' },
      { id: 'instructor_efficiency', label: 'Presença Mínima por Sala', targetValue: '12 alunos', numericTarget: 12, unit: 'alunos', description: 'Viabilidade do custo por hora-aula' },
      { id: 'waiting_list_conversion', label: 'Aproveitamento Lista Espera', targetValue: '60%', numericTarget: 60, unit: '%', description: 'Alunos remanejados para vagas abertas' }
    ]
  },
  treino: {
    subTab: 'treino',
    focusMode: 'equilibrado',
    customNotes: 'Garantir que nenhum aluno permaneça mais de 60 dias sem atualização de treino.',
    goals: [
      { id: 'updated_sheets', label: 'Fichas em Dia (< 60 dias)', targetValue: '90%', numericTarget: 90, unit: '%', description: 'Prescrições atualizadas periodicamente' },
      { id: 'app_completion_rate', label: 'Sessões Concluídas no App', targetValue: '75%', numericTarget: 75, unit: '%', description: 'Alunos que marcam os treinos realizados' },
      { id: 'physical_assessments', label: 'Avaliações Físicas Realizadas', targetValue: '30/mês', numericTarget: 30, unit: 'avaliações', description: 'Acompanhamento cineantropométrico e bioimpedância' },
      { id: 'overdue_sheets_limit', label: 'Limite Fichas Vencidas', targetValue: '5%', numericTarget: 5, unit: '%', isInverse: true, description: 'Alunos com treino estagnado' }
    ]
  },
  whatsapp: {
    subTab: 'whatsapp',
    focusMode: 'equilibrado',
    customNotes: 'Aumentar a taxa de resposta no disparo preventivo de boletos e lembretes de aula.',
    goals: [
      { id: 'delivery_rate', label: 'Taxa de Entrega & Leitura', targetValue: '95%', numericTarget: 95, unit: '%', description: 'Mensagens entregues com status azul' },
      { id: 'response_rate', label: 'Taxa de Resposta do Aluno', targetValue: '45%', numericTarget: 45, unit: '%', description: 'Interação ativa com os robôs de atendimento' },
      { id: 'recovery_conversion', label: 'Reativação de Alunos Inativos', targetValue: '15%', numericTarget: 15, unit: '%', description: 'Matrículas recuperadas pela automação' },
      { id: 'opt_out_rate', label: 'Taxa de Bloqueio / Opt-out', targetValue: '1.0%', numericTarget: 1.0, unit: '%', isInverse: true, description: 'Pedidos para não receber avisos' }
    ]
  }
};

export const SUBTAB_TITLES: Record<string, string> = {
  crm: 'CRM & Funil Comercial',
  gerencial: 'Gerencial & DRE Executivo',
  clientes: 'Clientes, Retenção & Churn',
  financeiro: 'Financeiro & Fluxo de Caixa',
  agenda: 'Agenda & Ocupação de Aulas',
  treino: 'Treinos & Prescrição Técnica',
  whatsapp: 'WhatsApp & Robô de Mensagens'
};

// Carregar preferências salvas no localStorage
export function loadGoalsConfig(subTab: string): SubTabGoalsConfig {
  const fallback = DEFAULT_GOALS_BY_SUBTAB[subTab] || {
    subTab,
    focusMode: 'equilibrado',
    customNotes: '',
    goals: []
  };

  try {
    const raw = localStorage.getItem(`glprofit_dashboard_goals_${subTab}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...fallback,
        ...parsed,
        goals: parsed.goals && parsed.goals.length > 0 ? parsed.goals : fallback.goals
      };
    }
  } catch (err) {
    console.warn(`Erro ao carregar metas locais para ${subTab}:`, err);
  }

  return fallback;
}

// Salvar preferências no localStorage e Firestore
export function saveGoalsConfig(subTab: string, config: SubTabGoalsConfig): void {
  try {
    void saveAssessmentSubRecord(`dashboard_goals_${subTab}`, 'company_global', config, {
      localStorageKey: `glprofit_dashboard_goals_${subTab}`
    });
  } catch (err) {
    console.error(`Erro ao salvar metas locais para ${subTab}:`, err);
  }
}

export function subscribeGoalsConfig(
  subTab: string,
  onUpdate: (config: SubTabGoalsConfig) => void
): () => void {
  const fallback = DEFAULT_GOALS_BY_SUBTAB[subTab] || {
    subTab,
    focusMode: 'equilibrado',
    customNotes: '',
    goals: []
  };
  return subscribeAssessmentSubRecord<SubTabGoalsConfig>(
    `dashboard_goals_${subTab}`,
    'company_global',
    (parsed) => {
      if (parsed) {
        onUpdate({
          ...fallback,
          ...parsed,
          goals: parsed.goals && parsed.goals.length > 0 ? parsed.goals : fallback.goals
        });
      }
    },
    { localStorageKey: `glprofit_dashboard_goals_${subTab}` }
  );
}

// Extrair métricas consolidadas em tempo real da sub-aba
export function extractSubTabLiveMetrics(
  subTab: string,
  data: {
    students: Student[];
    transactions: FinancialTransaction[];
    leads?: Lead[];
    classes?: ClassSession[];
    workouts?: WorkoutPlan[];
  }
): Record<string, any> {
  const { students, transactions, leads = [], classes = [], workouts = [] } = data;

  const totalStudents = students.length;
  const activeStudents = students.filter(s => s.status === 'ativo').length;
  const overdueStudents = students.filter(s => s.status === 'inadimplente' || (s.pendingAmount && s.pendingAmount > 0)).length;
  const frozenStudents = students.filter(s => s.status === 'trancado').length;

  const totalRevenue = transactions
    .filter(t => t.type === 'receita')
    .reduce((acc, curr) => acc + (curr.amount || 0), 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'despesa')
    .reduce((acc, curr) => acc + (curr.amount || 0), 0);

  const ebitda = totalRevenue - totalExpenses;
  const ebitdaMargin = totalRevenue > 0 ? ((ebitda / totalRevenue) * 100).toFixed(1) : '0.0';

  switch (subTab) {
    case 'crm': {
      const totalLeads = leads.length;
      const converted = leads.filter(l => l.stage === 'matriculado').length;
      const scheduled = leads.filter(l => l.stage === 'agendado').length;
      const attended = leads.filter(l => l.stage === 'compareceu').length;
      const negotiating = leads.filter(l => l.stage === 'negociacao').length;
      const rate = totalLeads > 0 ? ((converted / totalLeads) * 100).toFixed(1) : '0.0';
      const expectedValue = leads
        .filter(l => l.stage === 'matriculado')
        .reduce((acc, l) => acc + (l.valueExpected || 0), 0);
      const avgTicket = converted > 0 && expectedValue > 0 ? expectedValue / converted : 0;
      const sourceCounts: Record<string, number> = {};
      leads.forEach(l => {
        const src = l.source || 'Cadastro direto';
        sourceCounts[src] = (sourceCounts[src] || 0) + 1;
      });
      const topSource = Object.entries(sourceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Sem registros';

      return {
        totalLeads,
        matriculasFechadas: converted,
        taxaConversao: `${rate}%`,
        leadsEmNegociacao: negotiating,
        agendamentosRealizados: scheduled,
        comparecimentoPresencial: attended,
        ticketMedio: avgTicket > 0 ? `R$ ${avgTicket.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'R$ 0,00',
        receitaNovosContratos: `R$ ${expectedValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        origemPrincipal: topSource
      };
    }

    case 'gerencial': {
      const paidRevenues = transactions.filter(t => t.type === 'receita' && t.status === 'pago');
      const paidExpenses = transactions.filter(t => t.type === 'despesa' && t.status === 'pago');
      const realGross = paidRevenues.reduce((acc, t) => acc + (t.amount || 0), 0);
      const realExpenses = paidExpenses.reduce((acc, t) => acc + (t.amount || 0), 0);
      const deductions = paidExpenses
        .filter(t => /imposto|taxa|dedu|gateway|profit pay|cart[aã]o|iss|pis|cofins/i.test(`${t.category || ''} ${t.description || ''}`))
        .reduce((acc, t) => acc + (t.amount || 0), 0);
      const netRev = realGross - deductions;
      const realEbitda = realGross - realExpenses;
      const realMargin = realGross > 0 ? ((realEbitda / realGross) * 100).toFixed(1) : '0.0';
      const avgPlanPrice = activeStudents > 0
        ? students.filter(s => s.status === 'ativo').reduce((acc, s) => acc + (s.planPrice || 0), 0) / activeStudents
        : 0;

      return {
        faturamentoBruto: `R$ ${realGross.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        faturamentoLiquido: `R$ ${netRev.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        ebitda: `R$ ${realEbitda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        margemEbitda: `${realMargin}%`,
        alunosAtivos: activeStudents,
        ticketMedioAluno: `R$ ${avgPlanPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        despesasOperacionais: `R$ ${realExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        deducoesTaxasRegistradas: `R$ ${deductions.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
      };
    }

    case 'clientes': {
      const canceledCount = students.filter(s => s.status === 'cancelado').length;
      const churnRate = totalStudents > 0 ? ((canceledCount / totalStudents) * 100).toFixed(1) : '0.0';
      const atRiskCount = students.filter(
        s => s.status === 'ativo' && s.lastAccess && (s.lastAccess.includes('15 dias') || s.lastAccess.includes('2023'))
      ).length;
      const planCounts: Record<string, number> = {};
      students.forEach(s => {
        const pn = s.planName || s.plan || 'Sem plano';
        planCounts[pn] = (planCounts[pn] || 0) + 1;
      });
      const planSummary = Object.entries(planCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, qty]) => `${name} (${qty})`)
        .join(', ') || 'Sem planos vinculados';

      return {
        totalCadastrados: totalStudents,
        alunosAtivos: activeStudents,
        inadimplentes: overdueStudents,
        trancados: frozenStudents,
        taxaChurnMensal: `${churnRate}%`,
        distribuicaoPlanos: planSummary,
        alunosEmRiscoAusencia: atRiskCount
      };
    }

    case 'financeiro': {
      const paidRev = transactions.filter(t => t.type === 'receita' && t.status === 'pago').reduce((acc, t) => acc + (t.amount || 0), 0);
      const paidExp = transactions.filter(t => t.type === 'despesa' && t.status === 'pago').reduce((acc, t) => acc + (t.amount || 0), 0);
      const pendingRev = transactions.filter(t => t.type === 'receita' && t.status !== 'pago').reduce((acc, t) => acc + (t.amount || 0), 0);
      const overdueAmt = students.reduce((acc, s) => acc + (s.pendingAmount || 0), 0);
      const netProfit = paidRev - paidExp;
      const netMargin = paidRev > 0 ? ((netProfit / paidRev) * 100).toFixed(1) : '0.0';
      const overduePct = totalStudents > 0 ? ((overdueStudents / totalStudents) * 100).toFixed(1) : '0.0';

      return {
        receitasConfirmadas: `R$ ${paidRev.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        despesasPagas: `R$ ${paidExp.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        saldoOperacional: `R$ ${netProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        margemLiquida: `${netMargin}%`,
        inadimplenciaPercent: `${overduePct}%`,
        valoresAtrasados: `R$ ${overdueAmt.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        previsaoRecebimentoPendente: `R$ ${pendingRev.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
      };
    }

    case 'agenda': {
      const totalCapacity = classes.reduce((acc, c) => acc + (c.capacity || 0), 0);
      const totalEnrolled = classes.reduce((acc, c) => acc + c.enrolledStudents.length, 0);
      const avgOcc = totalCapacity > 0 ? `${Math.round((totalEnrolled / totalCapacity) * 100)}%` : '0%';
      const modalities = Array.from(new Set(classes.map(c => c.modality))).join(', ') || 'Nenhuma turma cadastrada';

      return {
        turmasAtivasSemana: classes.length,
        vagasOcupadas: totalEnrolled,
        capacidadeTotal: totalCapacity,
        ocupacaoMediaGeral: avgOcc,
        modalidadesAtivas: modalities
      };
    }

    case 'treino': {
      const totalWorkouts = workouts.length;
      return {
        fichasAtivasPrescritas: totalWorkouts,
        alunosComFicha: new Set(workouts.map(w => w.studentId)).size,
        alunosCadastrados: totalStudents
      };
    }

    case 'whatsapp': {
      return {
        contatosAptos: totalStudents + leads.length,
        leadsNoFunil: leads.length,
        alunosCadastrados: totalStudents
      };
    }

    default:
      return {
        alunosAtivos: activeStudents,
        receitaTotal: `R$ ${totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
        despesasTotal: `R$ ${totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
      };
  }
}

// Fallback determinístico baseado apenas nos dados reais informados
export function generateDeterministicReport(
  subTab: string,
  metrics: Record<string, any>,
  config: SubTabGoalsConfig
): DashboardAiReport {
  const subTabTitle = SUBTAB_TITLES[subTab] || subTab.toUpperCase();
  const now = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  const hasAnyMetricValue = Object.values(metrics).some((val) => {
    if (typeof val === 'number') return val > 0;
    if (typeof val === 'string') {
      const normalized = val.trim();
      return (
        normalized !== '' &&
        normalized !== '0' &&
        normalized !== '0%' &&
        normalized !== '0.0%' &&
        normalized !== 'R$ 0,00' &&
        normalized !== 'Sem registros' &&
        normalized !== 'Sem planos vinculados' &&
        normalized !== 'Nenhuma turma cadastrada'
      );
    }
    return false;
  });

  if (!hasAnyMetricValue) {
    return {
      subTab,
      subTabTitle,
      generatedAt: now,
      model: 'Análise Local Baseada em Dados Reais',
      healthScore: 0,
      status: 'atencao',
      statusSummary: 'Nenhum registro operacional encontrado nesta unidade até o momento.',
      executiveSummary: `Ainda não há lançamentos, cadastros ou movimentações suficientes em "${subTabTitle}" para gerar comparativos históricos. À medida que alunos, transações, turmas e leads forem cadastrados, os indicadores serão calculados automaticamente a partir dos dados reais da unidade.`,
      goalsComparison: config.goals.map((g) => ({
        goalId: g.id,
        goalName: g.label,
        targetValue: g.targetValue,
        currentValue: g.unit === 'R$' ? 'R$ 0,00' : `0 ${g.unit === '%' ? '%' : g.unit}`.trim(),
        status: 'em_progresso',
        deviation: 'Aguardando dados',
        comment: 'Sem registros lançados no período.'
      })),
      keyStrengths: ['Ambiente limpo e pronto para receber registros reais da operação.'],
      criticalRisks: ['Nenhum dado operacional registrado até o momento neste módulo.'],
      actionableSuggestions: [
        {
          id: `${subTab}_init_1`,
          title: 'Iniciar cadastros e lançamentos da unidade',
          description: 'Cadastre alunos, planos, turmas ou movimentações financeiras para habilitar os comparativos de metas.',
          priority: 'media',
          timeframe: 'Quando iniciar operação',
          expectedImpact: 'Visibilidade completa dos indicadores gerenciais reais',
          suggestedAction: 'Acessar os módulos operacionais para registrar os primeiros dados',
          targetTab: subTab === 'gerencial' ? 'financeiro' : subTab
        }
      ],
      decisionSimulation: {
        scenario: 'Consolidação inicial da operação',
        ifActionTaken: 'Painéis e metas serão alimentados automaticamente em tempo real conforme cada lançamento.',
        ifNoAction: 'Os indicadores permanecerão zerados enquanto não houver registros cadastrados.'
      },
      keyMetricsSnapshot: metrics
    };
  }

  switch (subTab) {
    case 'crm': {
      return {
        subTab,
        subTabTitle,
        generatedAt: now,
        model: 'Análise Local Baseada em Dados Reais',
        healthScore: 78,
        status: 'otimo',
        statusSummary: `Funil operando com ${metrics.totalLeads} lead(s) e ${metrics.matriculasFechadas} matrícula(s) registrada(s).`,
        executiveSummary: `O funil comercial contabiliza ${metrics.totalLeads} lead(s) cadastrado(s), com ${metrics.matriculasFechadas} matrícula(s) fechada(s) (conversão de ${metrics.taxaConversao}) e ${metrics.agendamentosRealizados} agendamento(s) em andamento.`,
        goalsComparison: [
          {
            goalId: 'conversion_rate',
            goalName: 'Taxa Geral de Conversão',
            targetValue: '35%',
            currentValue: String(metrics.taxaConversao || '0.0%'),
            status: parseFloat(String(metrics.taxaConversao || '0')) >= 35 ? 'atingida' : 'em_progresso',
            deviation: String(metrics.taxaConversao || '0.0%'),
            comment: 'Calculada sobre o total real de leads registrados no CRM.'
          }
        ],
        keyStrengths: [
          `Origem principal registrada: ${metrics.origemPrincipal || 'Cadastro direto'}.`,
          `${metrics.matriculasFechadas || 0} matrícula(s) convertida(s) no período.`
        ],
        criticalRisks: [
          `${metrics.leadsEmNegociacao || 0} lead(s) aguardando fechamento na etapa de negociação.`
        ],
        actionableSuggestions: [
          {
            id: 'crm_act_1',
            title: 'Acompanhar leads em agendamento e negociação',
            description: 'Realizar follow-up dos contatos cadastrados no funil para elevar a conversão.',
            priority: 'alta',
            timeframe: 'Imediato',
            expectedImpact: 'Conversão dos leads atualmente em atendimento',
            suggestedAction: 'Abrir aba CRM e filtrar leads em negociação',
            targetTab: 'crm'
          }
        ],
        decisionSimulation: {
          scenario: 'Follow-up ativo nos leads cadastrados',
          ifActionTaken: 'Aumento direto da taxa de conversão sobre a base real de leads.',
          ifNoAction: 'Leads sem retorno tendem a esfriar no funil.'
        },
        keyMetricsSnapshot: metrics
      };
    }

    case 'gerencial': {
      return {
        subTab,
        subTabTitle,
        generatedAt: now,
        model: 'Análise Local Baseada em Dados Reais',
        healthScore: 82,
        status: 'otimo',
        statusSummary: `Faturamento bruto de ${metrics.faturamentoBruto} e EBITDA de ${metrics.ebitda}.`,
        executiveSummary: `Com base nos lançamentos financeiros pagos e alunos ativos cadastrados (${metrics.alunosAtivos}), o faturamento bruto soma ${metrics.faturamentoBruto}, com despesas operacionais de ${metrics.despesasOperacionais} e margem EBITDA de ${metrics.margemEbitda}.`,
        goalsComparison: [
          {
            goalId: 'ebitda_margin',
            goalName: 'Margem EBITDA Operacional',
            targetValue: '35%',
            currentValue: String(metrics.margemEbitda || '0.0%'),
            status: parseFloat(String(metrics.margemEbitda || '0')) >= 35 ? 'atingida' : 'em_progresso',
            deviation: String(metrics.margemEbitda || '0.0%'),
            comment: 'Apurada exclusivamente pelas transações pagas registradas.'
          },
          {
            goalId: 'gross_revenue',
            goalName: 'Faturamento Bruto Mensal',
            targetValue: 'R$ 65.000',
            currentValue: String(metrics.faturamentoBruto || 'R$ 0,00'),
            status: 'em_progresso',
            deviation: 'Comparativo real do período',
            comment: 'Soma de mensalidades, planos e vendas pagas.'
          }
        ],
        keyStrengths: [
          `Base ativa atual de ${metrics.alunosAtivos || 0} aluno(s) cadastrado(s).`,
          `Ticket médio por aluno ativo: ${metrics.ticketMedioAluno || 'R$ 0,00'}.`
        ],
        criticalRisks: [
          `Despesas operacionais pagas totalizam ${metrics.despesasOperacionais || 'R$ 0,00'}.`
        ],
        actionableSuggestions: [
          {
            id: 'ger_act_1',
            title: 'Revisar lançamentos e recorrência no Financeiro',
            description: 'Centralizar receitas de planos e despesas categorizadas para apuração precisa do DRE.',
            priority: 'media',
            timeframe: 'Este mês',
            expectedImpact: 'Maior precisão na margem operacional real',
            suggestedAction: 'Acessar módulo Financeiro',
            targetTab: 'financeiro'
          }
        ],
        decisionSimulation: {
          scenario: 'Expansão de alunos ativos e controle de despesas',
          ifActionTaken: 'Melhora direta da margem operacional e previsibilidade de caixa.',
          ifNoAction: 'Estagnação proporcional ao volume atual de matrículas.'
        },
        keyMetricsSnapshot: metrics
      };
    }

    case 'clientes': {
      return {
        subTab,
        subTabTitle,
        generatedAt: now,
        model: 'Análise Local Baseada em Dados Reais',
        healthScore: 80,
        status: 'otimo',
        statusSummary: `${metrics.alunosAtivos || 0} aluno(s) ativo(s) de ${metrics.totalCadastrados || 0} cadastrado(s).`,
        executiveSummary: `A base possui ${metrics.totalCadastrados || 0} aluno(s) cadastrado(s), sendo ${metrics.alunosAtivos || 0} ativo(s), ${metrics.inadimplentes || 0} inadimplente(s) e ${metrics.trancados || 0} trancado(s). Taxa de cancelamento registrada: ${metrics.taxaChurnMensal || '0.0%'}.`,
        goalsComparison: [
          {
            goalId: 'churn_rate',
            goalName: 'Taxa de Churn Mensal',
            targetValue: '< 2.0%',
            currentValue: String(metrics.taxaChurnMensal || '0.0%'),
            status: parseFloat(String(metrics.taxaChurnMensal || '0')) <= 2.0 ? 'atingida' : 'em_risco',
            deviation: String(metrics.taxaChurnMensal || '0.0%'),
            comment: 'Baseada no status real dos alunos cadastrados.'
          }
        ],
        keyStrengths: [
          `Distribuição por plano: ${metrics.distribuicaoPlanos || 'Sem planos vinculados'}.`
        ],
        criticalRisks: [
          `${metrics.alunosEmRiscoAusencia || 0} aluno(s) em risco de ausência prolongada e ${metrics.inadimplentes || 0} inadimplente(s).`
        ],
        actionableSuggestions: [
          {
            id: 'cli_act_1',
            title: 'Acompanhar alunos inadimplentes e ausentes',
            description: 'Entrar em contato com alunos que apresentem pendências ou ausência prolongada.',
            priority: 'alta',
            timeframe: 'Próximos dias',
            expectedImpact: 'Redução de evasão e recuperação de mensalidades',
            suggestedAction: 'Consultar aba de Clientes',
            targetTab: 'clientes'
          }
        ],
        decisionSimulation: {
          scenario: 'Acompanhamento ativo de frequência e cobrança',
          ifActionTaken: 'Preservação da base ativa e redução do churn.',
          ifNoAction: 'Risco de cancelamentos não tratados na base.'
        },
        keyMetricsSnapshot: metrics
      };
    }

    case 'financeiro': {
      return {
        subTab,
        subTabTitle,
        generatedAt: now,
        model: 'Análise Local Baseada em Dados Reais',
        healthScore: 84,
        status: 'otimo',
        statusSummary: `Receitas confirmadas de ${metrics.receitasConfirmadas} e saldo operacional de ${metrics.saldoOperacional}.`,
        executiveSummary: `O caixa registra ${metrics.receitasConfirmadas} em receitas pagas frente a ${metrics.despesasPagas} em despesas pagas, resultando em saldo de ${metrics.saldoOperacional} (margem líquida de ${metrics.margemLiquida}). Valores em atraso de alunos somam ${metrics.valoresAtrasados}.`,
        goalsComparison: [
          {
            goalId: 'net_margin',
            goalName: 'Margem Líquida Real',
            targetValue: '28%',
            currentValue: String(metrics.margemLiquida || '0.0%'),
            status: parseFloat(String(metrics.margemLiquida || '0')) >= 28 ? 'atingida' : 'em_progresso',
            deviation: String(metrics.margemLiquida || '0.0%'),
            comment: 'Calculada sobre transações confirmadas.'
          }
        ],
        keyStrengths: [
          `Saldo operacional real apurado: ${metrics.saldoOperacional}.`
        ],
        criticalRisks: [
          `Inadimplência atual em ${metrics.inadimplenciaPercent || '0.0%'} (${metrics.valoresAtrasados || 'R$ 0,00'}).`
        ],
        actionableSuggestions: [
          {
            id: 'fin_act_1',
            title: 'Conciliar contas a receber e inadimplência',
            description: 'Acompanhar títulos pendentes e vencidos na aba Financeiro.',
            priority: 'alta',
            timeframe: 'Imediato',
            expectedImpact: 'Melhora no fluxo de caixa realizado',
            suggestedAction: 'Abrir Financeiro -> Contas a Receber',
            targetTab: 'financeiro'
          }
        ],
        decisionSimulation: {
          scenario: 'Quitação dos recebíveis pendentes',
          ifActionTaken: 'Entrada direta no saldo operacional do período.',
          ifNoAction: 'Acúmulo de pendências no contas a receber.'
        },
        keyMetricsSnapshot: metrics
      };
    }

    case 'agenda': {
      return {
        subTab,
        subTabTitle,
        generatedAt: now,
        model: 'Análise Local Baseada em Dados Reais',
        healthScore: 80,
        status: 'otimo',
        statusSummary: `${metrics.turmasAtivasSemana || 0} turma(s) ativa(s) com ocupação média de ${metrics.ocupacaoMediaGeral || '0%'}.`,
        executiveSummary: `A grade possui ${metrics.turmasAtivasSemana || 0} turma(s) configurada(s), somando ${metrics.vagasOcupadas || 0} vaga(s) preenchida(s) de ${metrics.capacidadeTotal || 0} disponíveis (${metrics.ocupacaoMediaGeral || '0%'} de ocupação).`,
        goalsComparison: [
          {
            goalId: 'class_occupancy',
            goalName: 'Ocupação Média das Turmas',
            targetValue: '80%',
            currentValue: String(metrics.ocupacaoMediaGeral || '0%'),
            status: parseFloat(String(metrics.ocupacaoMediaGeral || '0')) >= 80 ? 'atingida' : 'em_progresso',
            deviation: String(metrics.ocupacaoMediaGeral || '0%'),
            comment: 'Calculada sobre capacidade e matrículas nas turmas cadastradas.'
          }
        ],
        keyStrengths: [
          `Modalidades ativas: ${metrics.modalidadesAtivas || 'Nenhuma turma cadastrada'}.`
        ],
        criticalRisks: [
          'Monitorar horários com baixa procura para equilibrar a grade.'
        ],
        actionableSuggestions: [
          {
            id: 'agd_act_1',
            title: 'Ajustar horários e capacidade na Grade de Turmas',
            description: 'Acompanhar ocupação por modalidade na aba Agenda.',
            priority: 'media',
            timeframe: 'Semanal',
            expectedImpact: 'Otimização do uso das salas e instrutores',
            suggestedAction: 'Abrir Agenda -> Grade de Turmas',
            targetTab: 'agenda'
          }
        ],
        decisionSimulation: {
          scenario: 'Otimização da grade conforme demanda real',
          ifActionTaken: 'Melhor aproveitamento das vagas disponíveis.',
          ifNoAction: 'Subutilização de horários ociosos.'
        },
        keyMetricsSnapshot: metrics
      };
    }

    case 'treino': {
      return {
        subTab,
        subTabTitle,
        generatedAt: now,
        model: 'Análise Local Baseada em Dados Reais',
        healthScore: 82,
        status: 'otimo',
        statusSummary: `${metrics.fichasAtivasPrescritas || 0} ficha(s) de treino prescrita(s) no sistema.`,
        executiveSummary: `Existem ${metrics.fichasAtivasPrescritas || 0} ficha(s) prescrita(s) para ${metrics.alunosComFicha || 0} aluno(s) distinto(s) em uma base total de ${metrics.alunosCadastrados || 0} aluno(s).`,
        goalsComparison: [],
        keyStrengths: [
          `${metrics.fichasAtivasPrescritas || 0} prescrição(ões) ativa(s) registrada(s).`
        ],
        criticalRisks: [
          'Manter a periodicidade de revisão das fichas conforme evolução de cada aluno.'
        ],
        actionableSuggestions: [
          {
            id: 'trn_act_1',
            title: 'Acompanhar prescrições e avaliações físicas',
            description: 'Garantir que todos os alunos ativos tenham ficha de treino atualizada.',
            priority: 'media',
            timeframe: 'Contínuo',
            expectedImpact: 'Maior aderência e resultado para os alunos',
            suggestedAction: 'Acessar aba Treino',
            targetTab: 'treino'
          }
        ],
        decisionSimulation: {
          scenario: 'Atualização periódica das fichas de treino',
          ifActionTaken: 'Aumento de engajamento e retenção dos alunos.',
          ifNoAction: 'Estagnação na progressão de treinos.'
        },
        keyMetricsSnapshot: metrics
      };
    }

    case 'whatsapp': {
      return {
        subTab,
        subTabTitle,
        generatedAt: now,
        model: 'Análise Local Baseada em Dados Reais',
        healthScore: 80,
        status: 'otimo',
        statusSummary: `${metrics.contatosAptos || 0} contato(s) apto(s) na base (alunos e leads).`,
        executiveSummary: `A base real soma ${metrics.alunosCadastrados || 0} aluno(s) e ${metrics.leadsNoFunil || 0} lead(s) aptos para comunicação e automações de atendimento.`,
        goalsComparison: [],
        keyStrengths: [
          `${metrics.contatosAptos || 0} contato(s) cadastrado(s) na unidade.`
        ],
        criticalRisks: [
          'Manter números de telefone sempre atualizados com DDD.'
        ],
        actionableSuggestions: [
          {
            id: 'wpp_act_1',
            title: 'Configurar regras de atendimento e mensagens rápidas',
            description: 'Organizar o fluxo de comunicação com leads e alunos.',
            priority: 'media',
            timeframe: 'Esta semana',
            expectedImpact: 'Agilidade no atendimento e cobrança preventiva',
            suggestedAction: 'Acessar módulo WhatsApp',
            targetTab: 'whatsapp'
          }
        ],
        decisionSimulation: {
          scenario: 'Organização dos contatos reais no atendimento',
          ifActionTaken: 'Respostas mais rápidas e padronizadas.',
          ifNoAction: 'Atendimento manual sem histórico centralizado.'
        },
        keyMetricsSnapshot: metrics
      };
    }

    default:
      return {
        subTab,
        subTabTitle,
        generatedAt: now,
        model: 'Análise Local Baseada em Dados Reais',
        healthScore: 80,
        status: 'otimo',
        statusSummary: 'Métricas reais consolidadas.',
        executiveSummary: `Análise consolidada para ${subTabTitle} com base nos registros atuais da unidade.`,
        goalsComparison: [],
        keyStrengths: ['Dados reais carregados corretamente.'],
        criticalRisks: [],
        actionableSuggestions: [],
        decisionSimulation: {
          scenario: 'Acompanhamento contínuo',
          ifActionTaken: 'Indicadores sempre atualizados',
          ifNoAction: 'Monitoramento padrão'
        },
        keyMetricsSnapshot: metrics
      };
  }
}

export function normalizeDashboardAiReport(
  raw: unknown,
  subTab: string,
  metrics: Record<string, any>
): DashboardAiReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, any>;
  const subTabTitle = String(obj.subTabTitle || SUBTAB_TITLES[subTab] || subTab.toUpperCase());
  const now = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const rawStatus = String(obj.status || 'atencao');
  const status: DashboardAiReport['status'] =
    rawStatus === 'otimo' || rawStatus === 'atencao' || rawStatus === 'critico' ? rawStatus : 'atencao';

  return {
    subTab: String(obj.subTab || subTab),
    subTabTitle,
    generatedAt: String(obj.generatedAt || now),
    model: String(obj.model || 'gemini-4-hydrogen'),
    healthScore: typeof obj.healthScore === 'number' && Number.isFinite(obj.healthScore)
      ? Math.max(0, Math.min(100, Math.round(obj.healthScore)))
      : 80,
    status,
    statusSummary: String(obj.statusSummary || 'Análise operacional concluída.'),
    executiveSummary: String(obj.executiveSummary || ''),
    goalsComparison: Array.isArray(obj.goalsComparison) ? obj.goalsComparison : [],
    keyStrengths: Array.isArray(obj.keyStrengths) ? obj.keyStrengths.map(String) : [],
    criticalRisks: Array.isArray(obj.criticalRisks) ? obj.criticalRisks.map(String) : [],
    actionableSuggestions: Array.isArray(obj.actionableSuggestions) ? obj.actionableSuggestions : [],
    decisionSimulation: obj.decisionSimulation && typeof obj.decisionSimulation === 'object'
      ? {
          scenario: String(obj.decisionSimulation.scenario || 'Cenário estratégico'),
          ifActionTaken: String(obj.decisionSimulation.ifActionTaken || ''),
          ifNoAction: String(obj.decisionSimulation.ifNoAction || ''),
        }
      : {
          scenario: 'Cenário estratégico',
          ifActionTaken: 'Melhora contínua nos indicadores acompanhados.',
          ifNoAction: 'Estagnação ou agravamento dos gargalos atuais.',
        },
    keyMetricsSnapshot: obj.keyMetricsSnapshot && typeof obj.keyMetricsSnapshot === 'object'
      ? obj.keyMetricsSnapshot
      : metrics,
  };
}

// Chamar endpoint do backend e validar resposta estruturada
export async function fetchDashboardAiReport(
  subTab: string,
  metrics: Record<string, any>,
  config: SubTabGoalsConfig
): Promise<DashboardAiReport> {
  const subTabTitle = SUBTAB_TITLES[subTab] || subTab.toUpperCase();
  const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);

  const response = await fetch('/api/ai/dashboard-report', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    },
    body: JSON.stringify({
      subTab,
      subTabTitle,
      metricsData: metrics,
      goalsConfig: config,
      focusMode: config.focusMode,
      customNotes: config.customNotes
    })
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error ||
      data?.message ||
      'Não foi possível gerar a análise com IA agora. Verifique a chave de API em Settings > Secrets.'
    );
  }

  const normalized = normalizeDashboardAiReport(data?.report, subTab, metrics);
  if (!normalized) {
    throw new Error('Resposta inválida do serviço de análise de IA.');
  }

  return normalized;
}
