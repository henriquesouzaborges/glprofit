import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  Calendar, 
  DollarSign, 
  AlertCircle, 
  Users, 
  TrendingUp, 
  CheckCircle2, 
  MessageCircle, 
  ArrowUpRight, 
  Clock,
  Filter,
  BarChart2
} from 'lucide-react';
import { Student, FinancialTransaction, Plan, Product, ClassSession, Lead } from '../../types';
import { formatCurrency, sendWhatsAppMessage } from '../../utils';

interface RelatoriosTabProps {
  students: Student[];
  transactions: FinancialTransaction[];
  plans?: Plan[];
  products?: Product[];
  classes?: ClassSession[];
  leads?: Lead[];
}

export const RelatoriosTab: React.FC<RelatoriosTabProps> = ({
  students,
  transactions,
  plans = [],
  products = [],
  classes = [],
  leads = []
}) => {
  const [reportType, setReportType] = useState<'financeiro' | 'inadimplencia' | 'frequencia' | 'vendas' | 'churn'>('financeiro');
  const [period, setPeriod] = useState<'atual' | 'trimestre' | 'ano'>('atual');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const overdueStudents = students.filter(s => s.status === 'inadimplente');
  const totalOverdueAmount = overdueStudents.reduce((acc, s) => acc + s.pendingAmount, 0);

  // Alunos ativos com registro de ausência prolongada
  const absentStudents = students.filter(
    s => s.status === 'ativo' && !!s.lastAccess && (s.lastAccess.includes('2023') || s.lastAccess.includes('15 dias'))
  );

  const activeStudentsCount = students.filter(s => s.status === 'ativo').length;
  const totalClassCheckins = classes.reduce(
    (acc, cls) => acc + cls.enrolledStudents.filter(e => e.checkedIn || e.status === 'presente').length,
    0
  );
  const avgWeeklyFrequency = activeStudentsCount > 0 ? (totalClassCheckins / activeStudentsCount).toFixed(1) : '0.0';
  const convertedLeadsCount = leads.filter(l => l.stage === 'matriculado').length;
  const crmRescueRate = leads.length > 0 ? Math.round((convertedLeadsCount / leads.length) * 100) : 0;

  const paidRevenues = transactions.filter(t => t.type === 'receita' && t.status === 'pago');
  const paidExpenses = transactions.filter(t => t.type === 'despesa' && t.status === 'pago');

  const isProductSaleTx = (t: FinancialTransaction) =>
    t.category === 'venda_produtos' ||
    /lanchonete|comanda|produto|pdv|loja|consumo/i.test(`${t.category || ''} ${t.description || ''}`);

  const isDeductionTx = (t: FinancialTransaction) =>
    /imposto|taxa|dedu|gateway|profit pay|cart[aã]o|iss|pis|cofins/i.test(`${t.category || ''} ${t.description || ''}`);

  const totalRevenue = paidRevenues.reduce((acc, t) => acc + (t.amount || 0), 0);
  const productsRevenue = paidRevenues.filter(isProductSaleTx).reduce((acc, t) => acc + (t.amount || 0), 0);
  const plansRevenue = totalRevenue - productsRevenue;

  const totalExpenses = paidExpenses.reduce((acc, t) => acc + (t.amount || 0), 0);
  const deductions = paidExpenses.filter(isDeductionTx).reduce((acc, t) => acc + (t.amount || 0), 0);
  const operatingExpenses = totalExpenses - deductions;

  const netProfit = totalRevenue - deductions - operatingExpenses;
  const netMargin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0.0';

  // Ranking real de planos contratados
  const planCountMap = new Map<string, number>();
  plans.forEach((p) => {
    if (p.name) planCountMap.set(p.name, 0);
  });
  students.forEach((s) => {
    const planLabel = (s.planName || s.plan || '').trim();
    if (planLabel) {
      planCountMap.set(planLabel, (planCountMap.get(planLabel) || 0) + 1);
    }
  });
  const planRanking = Array.from(planCountMap.entries())
    .map(([name, count]) => ({
      name,
      count,
      percent: students.length > 0 ? Math.round((count / students.length) * 100) : 0
    }))
    .filter((item) => item.count > 0 || plans.some((p) => p.name === item.name))
    .sort((a, b) => b.count - a.count);

  // Ranking real de produtos vendidos (transações pagas de balcão/comandas + catálogo real)
  const productSalesMap = new Map<string, { name: string; count: number; revenue: number }>();
  paidRevenues.filter(isProductSaleTx).forEach((tx) => {
    const matchedProduct = products.find((p) =>
      tx.description.toLowerCase().includes(p.name.toLowerCase())
    );
    const label = matchedProduct ? matchedProduct.name : (tx.description || 'Venda de Produto');
    const current = productSalesMap.get(label) || { name: label, count: 0, revenue: 0 };
    productSalesMap.set(label, {
      name: label,
      count: current.count + 1,
      revenue: current.revenue + (tx.amount || 0)
    });
  });
  const productRanking = Array.from(productSalesMap.values()).sort((a, b) => b.revenue - a.revenue);

  const handleExportCSV = () => {
    const rows = transactions.map(t => `"${t.date}","${t.type}","${t.category}","${t.description}",${t.amount},"${t.status}"`).join('\n');
    const blob = new Blob([`Data,Tipo,Categoria,Descricao,Valor,Status\n${rows}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-financeiro-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Relatório exportado em formato CSV com sucesso!");
  };

  const handlePrintPDF = () => {
    window.print?.();
  };

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-2xl border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            Central de Relatórios Gerenciais
          </h1>
          <p className="text-xs text-slate-500">
            Exportação de dados contábeis, controle de inadimplência e análise de evasão de alunos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-hidden"
          >
            <option value="atual">Setembro / 2026</option>
            <option value="trimestre">3º Trimestre 2026</option>
            <option value="ano">Ano Completo 2026</option>
          </select>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Excel / CSV
          </button>

          <button
            onClick={handlePrintPDF}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white transition-colors shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Navigation Sub Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto pb-0.5">
        <button
          onClick={() => setReportType('financeiro')}
          className={`pb-2.5 px-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
            reportType === 'financeiro'
              ? 'border-blue-600 text-blue-700 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          DRE & Demonstrativo Financeiro
        </button>
        <button
          onClick={() => setReportType('inadimplencia')}
          className={`pb-2.5 px-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
            reportType === 'inadimplencia'
              ? 'border-blue-600 text-blue-700 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Inadimplência ({overdueStudents.length})
        </button>
        <button
          onClick={() => setReportType('frequencia')}
          className={`pb-2.5 px-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
            reportType === 'frequencia'
              ? 'border-blue-600 text-blue-700 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Frequência & Evasão
        </button>
        <button
          onClick={() => setReportType('vendas')}
          className={`pb-2.5 px-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
            reportType === 'vendas'
              ? 'border-blue-600 text-blue-700 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Vendas de Planos & Produtos
        </button>
      </div>

      {/* Report 1: Financeiro DRE */}
      {reportType === 'financeiro' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">Receita Bruta Total</div>
              <div className="mt-2 text-2xl font-bold text-emerald-600 font-mono">
                {formatCurrency(totalRevenue)}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">Mensalidades, planos e lanchonete</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">Despesas Operacionais</div>
              <div className="mt-2 text-2xl font-bold text-rose-600 font-mono">
                {formatCurrency(totalExpenses)}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">Folha, aluguel, luz e manutenção</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="text-xs text-slate-500 font-medium">Resultado Líquido (EBITDA)</div>
              <div className="mt-2 text-2xl font-bold text-slate-900 font-mono">
                {formatCurrency(netProfit)}
              </div>
              <div className="mt-1 text-[11px] text-emerald-600 font-medium">Margem líquida: {netMargin}%</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
              DRE Gerencial Consolidado
            </h2>
            <div className="space-y-2 text-xs divide-y divide-slate-100">
              <div className="flex justify-between py-1.5 font-bold text-slate-900">
                <span>(+) RECEITA BRUTA COM PLANOS E MENSALIDADES</span>
                <span className="font-mono text-emerald-600">{formatCurrency(plansRevenue)}</span>
              </div>
              <div className="flex justify-between py-1.5 text-slate-600">
                <span className="pl-4">Receita com Vendas no Balcão & Comandas</span>
                <span className="font-mono text-emerald-600">{formatCurrency(productsRevenue)}</span>
              </div>
              <div className="flex justify-between py-1.5 font-bold text-slate-900">
                <span>(-) DEDUÇÕES E TAXAS DE CARTÃO (GL PROFIT PAY)</span>
                <span className="font-mono text-rose-600">- {formatCurrency(deductions)}</span>
              </div>
              <div className="flex justify-between py-1.5 font-bold text-slate-900">
                <span>(-) DESPESAS FIXAS E OPERACIONAIS</span>
                <span className="font-mono text-rose-600">- {formatCurrency(operatingExpenses)}</span>
              </div>
              <div className="flex justify-between py-2 font-black text-sm text-slate-900 bg-slate-50 px-3 rounded-lg">
                <span>LUCRO LÍQUIDO DO PERÍODO</span>
                <span className="font-mono text-emerald-700">{formatCurrency(netProfit)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report 2: Inadimplência */}
      {reportType === 'inadimplencia' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Relatório de Clientes Inadimplentes com Cobrança Automática
              </h2>
              <p className="text-xs text-slate-500">
                Total pendente a recuperar: <strong>{formatCurrency(totalOverdueAmount)}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (overdueStudents.length === 0) {
                  showToast("Nenhum cliente inadimplente encontrado para notificar.");
                  return;
                }
                showToast(`Notificações preparadas para ${overdueStudents.length} cliente(s) inadimplente(s).`);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Cobrar Todos via WhatsApp
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Telefone</th>
                  <th className="px-4 py-3">Plano</th>
                  <th className="px-4 py-3">Vencimento</th>
                  <th className="px-4 py-3">Valor Devido</th>
                  <th className="px-4 py-3">Status de Acesso</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overdueStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {s.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600 font-mono">
                      {s.phone}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.planName}
                    </td>
                    <td className="px-4 py-3 text-rose-600 font-mono font-medium">
                      {s.dueDate}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-rose-700">
                      {formatCurrency(s.pendingAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-50 text-rose-700">
                        BLOQUEADO
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => sendWhatsAppMessage(s.phone, `Olá ${s.name}, notamos que sua mensalidade de ${formatCurrency(s.pendingAmount)} na GL PRO FIT está em aberto. Segue a chave PIX ou link para regularizar: financeiro@glprofit.com.br`, s.name, s.id)}
                        className="text-xs text-emerald-700 font-bold hover:underline"
                      >
                        Cobrar WhatsApp Interno
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Report 3: Frequência e Evasão */}
      {reportType === 'frequencia' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Alunos Ausentes da Academia (Alerta de Evasão / Churn Prevention)
            </h2>
            <p className="text-xs text-slate-500">
              Indicadores calculados em tempo real com base nos alunos ativos, check-ins em turmas e conversões do CRM.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-xs space-y-1">
              <div className="font-bold text-blue-900">Frequência Geral Média</div>
              <div className="text-2xl font-bold text-blue-700">{avgWeeklyFrequency}x / semana</div>
              <div className="text-blue-600">
                {activeStudentsCount > 0 ? `${totalClassCheckins} check-in(s) em ${activeStudentsCount} aluno(s)` : 'Nenhum check-in registrado ainda'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-xs space-y-1">
              <div className="font-bold text-amber-900">Alunos em Zona de Risco</div>
              <div className="text-2xl font-bold text-amber-700">
                {absentStudents.length} {absentStudents.length === 1 ? 'aluno' : 'alunos'}
              </div>
              <div className="text-amber-600">Sem check-in registrado há +15 dias</div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-xs space-y-1">
              <div className="font-bold text-emerald-900">Taxa de Conversão CRM</div>
              <div className="text-2xl font-bold text-emerald-700">{crmRescueRate}%</div>
              <div className="text-emerald-600">
                {leads.length > 0 ? `${convertedLeadsCount} matrícula(s) de ${leads.length} lead(s)` : 'Nenhum lead registrado no CRM'}
              </div>
            </div>
          </div>

          {absentStudents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              Nenhum aluno em zona de risco identificado no momento.
            </div>
          ) : (
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5">Aluno</th>
                    <th className="px-4 py-2.5">Plano</th>
                    <th className="px-4 py-2.5">Último Acesso</th>
                    <th className="px-4 py-2.5 text-right">Contato</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {absentStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{s.name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{s.planName || s.plan || '—'}</td>
                      <td className="px-4 py-2.5 text-amber-700 font-medium">{s.lastAccess || 'Sem registro'}</td>
                      <td className="px-4 py-2.5 text-right">
                        {s.phone && (
                          <button
                            onClick={() => sendWhatsAppMessage(s.phone, `Olá ${s.name}! Sentimos sua falta nos treinos desta semana. Podemos ajudar a ajustar sua rotina?`, s.name, s.id)}
                            className="text-xs text-emerald-700 font-bold hover:underline"
                          >
                            Enviar Incentivo
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Report 4: Vendas */}
      {reportType === 'vendas' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Ranking de Vendas de Planos e Produtos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="font-bold text-slate-900">Planos Mais Contratados</div>
              {planRanking.length === 0 ? (
                <div className="py-4 text-center text-slate-400">
                  Nenhuma matrícula registrada no período.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {planRanking.map((item) => (
                    <div key={item.name} className="flex justify-between py-1 border-b border-slate-100 last:border-b-0">
                      <span>{item.name}</span>
                      <span className="font-bold text-slate-800">
                        {item.count} {item.count === 1 ? 'matrícula' : 'matrículas'} ({item.percent}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="font-bold text-slate-900">Produtos de Balcão Mais Vendidos</div>
              {productRanking.length === 0 ? (
                <div className="py-4 text-center text-slate-400">
                  Nenhuma venda de produto registrada no período.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {productRanking.map((item) => (
                    <div key={item.name} className="flex justify-between py-1 border-b border-slate-100 last:border-b-0">
                      <span>{item.name}</span>
                      <span className="font-bold text-slate-800">
                        {item.count} un. vendida(s) • {formatCurrency(item.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
