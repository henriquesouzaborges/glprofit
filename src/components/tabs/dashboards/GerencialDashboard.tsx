import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  ShieldCheck, 
  Target, 
  PieChart, 
  Briefcase, 
  ArrowUpRight, 
  CheckCircle2, 
  AlertCircle,
  Download
} from 'lucide-react';
import { Student, FinancialTransaction, ClassSession, CompanyGoal, CompanyLocation } from '../../../types';
import { formatCurrency } from '../../../utils';
import { computeGoalProgress, GOAL_INDICATOR_LABELS } from '../../../services/goalProgressService';

interface GerencialDashboardProps {
  students?: Student[];
  transactions?: FinancialTransaction[];
  classes?: ClassSession[];
  goals?: CompanyGoal[];
  locations?: CompanyLocation[];
  onNavigateToTab?: (tab: string) => void;
}

export const GerencialDashboard: React.FC<GerencialDashboardProps> = ({ 
  students = [], 
  transactions = [], 
  classes = [],
  goals = [],
  locations = [],
  onNavigateToTab 
}) => {
  const [period, setPeriod] = useState<'mes' | 'trimestre' | 'ano'>('mes');

  const activeGoals = useMemo(
    () => goals.filter((g) => g.ativo !== false),
    [goals]
  );

  const locationNameById = useMemo(() => {
    const map: Record<string, string> = {};
    locations.forEach((loc) => {
      map[loc.id] = loc.nome;
    });
    return map;
  }, [locations]);

  const paidRevenues = transactions.filter(t => t.type === 'receita' && t.status === 'pago');
  const paidExpenses = transactions.filter(t => t.type === 'despesa' && t.status === 'pago');

  const isProductRevenue = (t: FinancialTransaction) =>
    t.category === 'venda_produtos' ||
    /lanchonete|comanda|produto|pdv|loja|consumo/i.test(`${t.category || ''} ${t.description || ''}`);

  const isDeductionExpense = (t: FinancialTransaction) =>
    /imposto|taxa|dedu|gateway|profit pay|cart[aã]o|iss|pis|cofins/i.test(`${t.category || ''} ${t.description || ''}`);

  const grossRevenue = paidRevenues.reduce((acc, t) => acc + (t.amount || 0), 0);
  const productsRevenue = paidRevenues.filter(isProductRevenue).reduce((acc, t) => acc + (t.amount || 0), 0);
  const plansRevenue = grossRevenue - productsRevenue;

  const totalExpenses = paidExpenses.reduce((acc, t) => acc + (t.amount || 0), 0);
  const deductions = paidExpenses.filter(isDeductionExpense).reduce((acc, t) => acc + (t.amount || 0), 0);
  const operatingExpenses = totalExpenses - deductions;

  const netRevenue = grossRevenue - deductions;
  const ebitda = netRevenue - operatingExpenses;
  const ebitdaMargin = grossRevenue > 0 ? ((ebitda / grossRevenue) * 100).toFixed(1) : '0.0';
  const activeStudents = students.filter(s => s.status === 'ativo').length;
  const hasData = grossRevenue > 0 || totalExpenses > 0 || activeStudents > 0;

  const fmtPct = (value: number) =>
    grossRevenue > 0 ? `${((value / grossRevenue) * 100).toFixed(1)}%` : '0.0%';

  const dreLines = [
    { label: '(+) Receita Bruta de Planos e Mensalidades', value: plansRevenue, type: 'pos', percent: fmtPct(plansRevenue) },
    { label: '(+) Receita de Lanchonete, Comandas e Produtos', value: productsRevenue, type: 'pos', percent: fmtPct(productsRevenue) },
    { label: '(=) RECEITA OPERACIONAL BRUTA', value: grossRevenue, type: 'total', percent: fmtPct(grossRevenue) },
    { label: '(-) Deduções, Impostos e Taxas GL Profit Pay', value: -deductions, type: 'neg', percent: deductions > 0 ? `-${fmtPct(deductions)}` : '0.0%' },
    { label: '(=) RECEITA OPERACIONAL LÍQUIDA', value: netRevenue, type: 'subtotal', percent: fmtPct(netRevenue) },
    { label: '(-) Custos e Despesas Operacionais Totais', value: -operatingExpenses, type: 'neg', percent: operatingExpenses > 0 ? `-${fmtPct(operatingExpenses)}` : '0.0%' },
    { label: '(=) RESULTADO LÍQUIDO OPERACIONAL (EBITDA)', value: ebitda, type: 'final', percent: `${ebitdaMargin}%` }
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* Top Header info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <Briefcase className="h-5 w-5" />
            </span>
            <h2 className="text-base font-bold text-slate-900">Dashboard Gerencial & DRE Executivo</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Demonstrativo de resultado, margem EBITDA e metas estratégicas baseadas em dados reais
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-hidden"
          >
            <option value="mes">Mês Atual</option>
            <option value="trimestre">Trimestre</option>
            <option value="ano">Ano Fiscal</option>
          </select>

          <button
            onClick={() => window.print?.()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Exportar DRE
          </button>
        </div>
      </div>

      {!hasData && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-center text-xs text-blue-900">
          Nenhum dado financeiro ou aluno ativo registrado no sistema. Cadastre alunos ou lançamentos para preencher o DRE e os indicadores gerenciais em tempo real.
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Faturamento Bruto</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {formatCurrency(grossRevenue)}
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 font-medium">
            <span>{hasData ? 'Base real de receitas' : 'Nenhuma receita registrada'}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Lucro Operacional (EBITDA)</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <Target className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {formatCurrency(ebitda)}
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-blue-800 font-bold">
            <span>Margem: {ebitdaMargin}%</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Alunos Ativos</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {activeStudents}
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 font-medium">
            <span>Cadastrados no sistema</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Despesas Operacionais</span>
            <span className="p-1.5 rounded-lg bg-red-50 text-red-600">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {formatCurrency(totalExpenses)}
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 font-medium">
            <span>Contas pagas no período</span>
          </div>
        </div>
      </div>

      {/* Metas do mês (coleção goals) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <Target className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Metas do mês</h3>
              <p className="text-[11px] text-slate-500">
                Acompanhamento em tempo real calculado sobre receitas, alunos e frequência
              </p>
            </div>
          </div>
          {onNavigateToTab && (
            <button
              type="button"
              onClick={() => onNavigateToTab('configuracoes')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span>Gerenciar Metas</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {activeGoals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
            Nenhuma meta ativa cadastrada. Defina objetivos em{' '}
            <strong>Configurações &gt; Cadastros da Empresa &gt; Metas</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeGoals.map((goal) => {
              const progress = computeGoalProgress({
                goal,
                students,
                transactions,
                classes,
                locationNameById,
              });
              const badgeClasses =
                progress.status === 'verde'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : progress.status === 'amarelo'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : progress.status === 'vermelho'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200';
              const barColor =
                progress.status === 'verde'
                  ? 'bg-emerald-500'
                  : progress.status === 'amarelo'
                    ? 'bg-amber-500'
                    : progress.status === 'vermelho'
                      ? 'bg-rose-500'
                      : 'bg-slate-300';

              return (
                <div
                  key={goal.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{goal.nome}</div>
                      <div className="text-[11px] text-slate-500">
                        {GOAL_INDICATOR_LABELS[goal.indicador]} • {goal.mesReferencia}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClasses}`}
                    >
                      {progress.hasData ? `${progress.percent.toFixed(0)}%` : 'Sem dados'}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      {progress.hasData ? progress.formattedCurrent : 'Sem dados no período'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Alvo: {progress.formattedTarget}
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${progress.hasData ? Math.min(100, progress.percent) : 0}%` }}
                    />
                  </div>

                  <div className="text-[11px] text-slate-500">{progress.detailLabel}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* DRE Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Demonstrativo do Resultado do Exercício (DRE Gerencial)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
                <th className="pb-3">Conta / Indicador</th>
                <th className="pb-3 text-right">Valor (R$)</th>
                <th className="pb-3 text-right">Participação %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dreLines.map((line, idx) => (
                <tr key={idx} className={`hover:bg-slate-50 ${line.type === 'total' || line.type === 'final' ? 'font-bold bg-slate-50/50 text-slate-900' : 'text-slate-600'}`}>
                  <td className="py-3">{line.label}</td>
                  <td className="py-3 text-right font-mono">{formatCurrency(line.value)}</td>
                  <td className="py-3 text-right font-mono">{line.percent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
