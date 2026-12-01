import React, { useState, useMemo, useEffect } from 'react';
import { 
  CircleDollarSign, 
  ArrowDownRight, 
  ArrowUpRight, 
  Plus, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  CreditCard, 
  QrCode, 
  Banknote, 
  Receipt, 
  MessageSquare
} from 'lucide-react';
import { 
  FinancialTransaction, 
  PaymentMethod, 
  Student, 
  FinanceiroSubTab,
  PayRecurringCharge,
  PaymentLink,
  Plan,
  CompanyPaymentMethod,
  CompanyService
} from '../../types';
import { formatCurrency, formatDate, sendWhatsAppMessage } from '../../utils';
import { GlProfitPayTab } from './VbSportPayTab';
import { PlanosServicosView } from './financeiro/PlanosServicosView';

interface FinanceiroTabProps {
  transactions: FinancialTransaction[];
  students: Student[];
  onAddTransaction: (tx: FinancialTransaction) => void;
  onSettlePayment: (transactionId: string) => void;
  activeSubTab?: FinanceiroSubTab;
  onNavigateSubTab?: (subTab: FinanceiroSubTab) => void;
  recurringCharges?: PayRecurringCharge[];
  paymentLinks?: PaymentLink[];
  onAddPaymentLink?: (link: PaymentLink) => void;
  onAddRecurringCharge?: (charge: PayRecurringCharge) => void;
  onCancelRecurring?: (id: string) => void;
  onRetryRecurring?: (id: string) => void;
  onCreatePaymentLink?: (link: PaymentLink) => void;
  plans?: Plan[];
  companyServices?: CompanyService[];
  companyId?: string;
  actorId?: string;
  onSaveService?: (service: CompanyService) => Promise<void> | void;
  onDeleteService?: (serviceId: string) => Promise<void> | void;
  paymentMethods?: CompanyPaymentMethod[];
  onAddPlan?: (plan: Plan) => void;
  onUpdatePlan?: (plan: Plan) => void;
  onDeletePlan?: (id: string) => void;
  isStudentMode?: boolean;
}

export const FinanceiroTab: React.FC<FinanceiroTabProps> = ({
  transactions,
  students,
  onAddTransaction,
  onSettlePayment,
  activeSubTab = 'receber',
  recurringCharges = [],
  paymentLinks = [],
  onAddPaymentLink,
  onAddRecurringCharge,
  onCancelRecurring,
  onRetryRecurring,
  onCreatePaymentLink,
  plans,
  companyServices = [],
  companyId,
  actorId,
  onSaveService,
  onDeleteService,
  paymentMethods = [],
  onAddPlan,
  onUpdatePlan,
  onDeletePlan,
  isStudentMode = false
}) => {
  const [showNewTxModal, setShowNewTxModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMethod, setFilterMethod] = useState<string>('todos');

  const activePaymentMethods = useMemo(
    () =>
      [...paymentMethods]
        .filter((pm) => pm.ativo !== false)
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)),
    [paymentMethods]
  );

  // Modal State
  const [newType, setNewType] = useState<'receita' | 'despesa'>('receita');
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState('Mensalidade');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>(
    activePaymentMethods[0]?.id || ''
  );

  useEffect(() => {
    if (!selectedPaymentMethodId || !activePaymentMethods.some((pm) => pm.id === selectedPaymentMethodId)) {
      setSelectedPaymentMethodId(activePaymentMethods[0]?.id || '');
    }
  }, [activePaymentMethods, selectedPaymentMethodId]);

  const selectedMethodObj =
    activePaymentMethods.find((pm) => pm.id === selectedPaymentMethodId) || activePaymentMethods[0];

  const activeStudentProfile = isStudentMode ? students[0] : undefined;
  const scopedTransactions = isStudentMode
    ? transactions.filter(t => {
        if (!activeStudentProfile) return false;
        const matchesId = t.studentId && t.studentId === activeStudentProfile.id;
        const matchesUser = t.studentUserId && activeStudentProfile.registeredUserId && t.studentUserId === activeStudentProfile.registeredUserId;
        const matchesName =
          t.studentName &&
          activeStudentProfile.name &&
          t.studentName.trim().toLowerCase() === activeStudentProfile.name.trim().toLowerCase();
        return t.type === 'receita' && Boolean(matchesId || matchesUser || matchesName);
      })
    : transactions;

  const effectiveSubTab: FinanceiroSubTab = isStudentMode ? 'receber' : (activeSubTab as FinanceiroSubTab);

  const totalReceitas = scopedTransactions
    .filter(t => t.type === 'receita' && t.status === 'pago')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalDespesas = scopedTransactions
    .filter(t => t.type === 'despesa' && t.status === 'pago')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalPendenteReceber = scopedTransactions
    .filter(t => t.type === 'receita' && (t.status === 'pendente' || t.status === 'vencido'))
    .reduce((sum, t) => sum + t.amount, 0);

  const saldoLiquido = totalReceitas - totalDespesas;

  const filterMethodOptions = useMemo(() => {
    const map = new Map<string, string>();
    paymentMethods.forEach((pm) => {
      if (pm.tipo) map.set(pm.tipo, pm.nome);
    });
    scopedTransactions.forEach((tx) => {
      if (tx.paymentMethod && !map.has(tx.paymentMethod)) {
        map.set(tx.paymentMethod, tx.paymentMethodName || tx.paymentMethod.toUpperCase().replace('_', ' '));
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [paymentMethods, scopedTransactions]);

  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesc || !newAmount || !selectedMethodObj) return;

    const tx: FinancialTransaction = {
      id: `tx-${Date.now()}`,
      type: newType,
      category: newCategory,
      description: newDesc,
      amount: parseFloat(newAmount),
      paymentMethod: selectedMethodObj.tipo as PaymentMethod,
      paymentMethodId: selectedMethodObj.id,
      paymentMethodName: selectedMethodObj.nome,
      date: new Date().toISOString().slice(0, 10),
      status: 'pago'
    };

    onAddTransaction(tx);
    setShowNewTxModal(false);
    setNewDesc('');
    setNewAmount('');
  };

  const filteredTransactions = scopedTransactions.filter(t => {
    const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.studentName && t.studentName.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesMethod = filterMethod === 'todos' || t.paymentMethod === filterMethod;

    if (effectiveSubTab === 'extrato') return matchesSearch && matchesMethod;
    if (effectiveSubTab === 'receber') return matchesSearch && matchesMethod && t.type === 'receita';
    if (effectiveSubTab === 'pagar') return matchesSearch && matchesMethod && t.type === 'despesa';
    return true;
  });

  return (
    <div className="space-y-6">
      {effectiveSubTab === 'gl_profit_pay' ? (
        <div key="gl_profit_pay" className="animate-subtab-fade-in">
          <GlProfitPayTab
            recurringCharges={recurringCharges}
            paymentLinks={paymentLinks}
            students={students}
            plans={plans}
            companyId={companyId}
            onCancelRecurring={onCancelRecurring}
            onRetryRecurring={onRetryRecurring}
            onCreatePaymentLink={onCreatePaymentLink}
            onAddPaymentLink={onAddPaymentLink}
            onAddRecurringCharge={onAddRecurringCharge}
          />
        </div>
      ) : effectiveSubTab === 'planos_servicos' ? (
        <div key="planos_servicos" className="animate-subtab-fade-in">
          <PlanosServicosView
            plans={plans}
            companyServices={companyServices}
            companyId={companyId}
            actorId={actorId}
            onSaveService={onSaveService}
            onDeleteService={onDeleteService}
            onAddPlan={onAddPlan}
            onUpdatePlan={onUpdatePlan}
            onDeletePlan={onDeletePlan}
          />
        </div>
      ) : (
        <>
          {/* Contextual Header without internal sub-tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                <CircleDollarSign className="h-5 w-5 text-blue-600" />
                <span>
                  {isStudentMode
                    ? 'Minhas Faturas & Pagamentos'
                    : (
                      <>
                        {effectiveSubTab === 'receber' && 'Contas a Receber & Inadimplência'}
                        {effectiveSubTab === 'pagar' && 'Contas a Pagar'}
                        {effectiveSubTab === 'dre' && 'DRE Gerencial'}
                        {effectiveSubTab === 'extrato' && 'Extrato Financeiro Completo'}
                      </>
                    )}
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                {isStudentMode
                  ? 'Acompanhe o histórico das suas mensalidades liquidadas e faturas em aberto'
                  : 'Controle de fluxo de caixa, liquidação de faturas, despesas operacionais e demonstrativo de resultados'}
              </p>
            </div>

            {!isStudentMode && (
              <button
                onClick={() => setShowNewTxModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-xs shrink-0 self-start sm:self-auto cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Nova Movimentação</span>
              </button>
            )}
          </div>

          {/* Summary Financial Cards */}
          <div className={`grid grid-cols-1 ${isStudentMode ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-4`}>
            {/* Entradas / Receitas */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {isStudentMode ? 'Pagamentos Realizados' : 'Receitas Realizadas'}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatCurrency(totalReceitas)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {isStudentMode ? 'Total quitado em suas mensalidades' : 'Mensalidades + PDV Loja'}
          </div>
        </div>

        {/* Saídas / Despesas */}
        {!isStudentMode && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Despesas Pagas
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <ArrowDownRight className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {formatCurrency(totalDespesas)}
            </div>
            <div className="mt-1 text-xs text-slate-400">Manutenções, Energia e Custos</div>
          </div>
        )}

        {/* Saldo Líquido Operacional */}
        {!isStudentMode && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Saldo Líquido
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <CircleDollarSign className="h-4 w-4" />
              </div>
            </div>
            <div className={`mt-2 text-2xl font-bold font-mono tabular-nums ${saldoLiquido >= 0 ? 'text-blue-600' : 'text-rose-600'}`}>
              {formatCurrency(saldoLiquido)}
            </div>
            <div className="mt-1 text-xs text-slate-400">Disponível em contas e caixa</div>
          </div>
        )}

        {/* Inadimplência / A Receber */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {isStudentMode ? 'Em Aberto / A Pagar' : 'A Receber / Vencidos'}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-700 font-mono tabular-nums">
            {formatCurrency(totalPendenteReceber)}
          </div>
          <div className="mt-1 text-xs text-slate-400">Faturas aguardando liquidação</div>
        </div>
      </div>

      {/* Sub-tab Content with Smooth Transition */}
      <div key={effectiveSubTab} className="animate-subtab-fade-in space-y-6">
        {/* DRE View (100% calculado a partir de transações reais no Firestore) */}
        {effectiveSubTab === 'dre' ? (() => {
          const paidTxs = transactions.filter(t => t.status === 'pago');
          const paidRevenues = paidTxs.filter(t => t.type === 'receita');
          const paidExpenses = paidTxs.filter(t => t.type === 'despesa');

          const revenueByCategory: Record<string, number> = {};
          paidRevenues.forEach((tx) => {
            const cat = tx.category || 'Outras Receitas';
            revenueByCategory[cat] = (revenueByCategory[cat] || 0) + Number(tx.amount || 0);
          });

          const expensesByCategory: Record<string, number> = {};
          paidExpenses.forEach((tx) => {
            const cat = tx.category || 'Outras Despesas';
            expensesByCategory[cat] = (expensesByCategory[cat] || 0) + Number(tx.amount || 0);
          });

          const currentMonthLabel = new Date().toLocaleDateString('pt-BR', {
            month: 'long',
            year: 'numeric'
          });

          return (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Demonstrativo de Resultado do Exercício (DRE)
                  </h2>
                  <p className="text-xs text-slate-500 capitalize">
                    Período de Referência: {currentMonthLabel} • Baseado exclusivamente em lançamentos reais
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg self-start">
                  {paidTxs.length} movimentações liquidadas
                </span>
              </div>

              {paidTxs.length === 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-slate-200 rounded-xl bg-slate-50/60">
                  <CircleDollarSign className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-sm font-semibold text-slate-700">
                    Nenhuma movimentação liquidada encontrada no banco de dados
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Lance receitas ou despesas em "Nova Movimentação" ou registre vendas no PDV para gerar o DRE automaticamente.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 font-mono text-sm">
                  <div className="flex justify-between py-2 border-b border-slate-100 font-sans font-semibold text-slate-900">
                    <span>(+) RECEITA BRUTA OPERACIONAL</span>
                    <span className="text-emerald-700 font-mono">{formatCurrency(totalReceitas)}</span>
                  </div>
                  {Object.entries(revenueByCategory).length > 0 ? (
                    Object.entries(revenueByCategory).map(([category, val]) => (
                      <div key={category} className="pl-4 flex justify-between text-slate-600 text-xs font-sans">
                        <span>• {category}</span>
                        <span className="font-mono">{formatCurrency(val)}</span>
                      </div>
                    ))
                  ) : (
                    <div className="pl-4 text-slate-400 text-xs font-sans">Nenhuma receita liquidada no período.</div>
                  )}

                  <div className="flex justify-between py-2 border-b border-slate-100 font-sans font-semibold text-rose-600">
                    <span>(-) DESPESAS E CUSTOS OPERACIONAIS PAGOS</span>
                    <span className="font-mono">({formatCurrency(totalDespesas)})</span>
                  </div>
                  {Object.entries(expensesByCategory).length > 0 ? (
                    Object.entries(expensesByCategory).map(([category, val]) => (
                      <div key={category} className="pl-4 flex justify-between text-slate-600 text-xs font-sans">
                        <span>• {category}</span>
                        <span className="font-mono">{formatCurrency(val)}</span>
                      </div>
                    ))
                  ) : (
                    <div className="pl-4 text-slate-400 text-xs font-sans">Nenhuma despesa liquidada no período.</div>
                  )}

                  <div className="flex justify-between py-3 border-t-2 border-slate-900 font-sans font-bold text-base text-slate-900 bg-slate-50 px-3 rounded-lg border border-slate-200">
                    <span>(=) RESULTADO LÍQUIDO OPERACIONAL</span>
                    <span className={`font-mono ${saldoLiquido >= 0 ? 'text-blue-600' : 'text-rose-600'}`}>
                      {formatCurrency(saldoLiquido)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })() : (
        <>
          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filtrar lançamentos..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 shadow-xs"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={filterMethod}
                onChange={(e) => setFilterMethod(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs focus:outline-hidden"
              >
                <option value="todos">Todos os Métodos</option>
                {filterMethodOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Data</th>
                    <th className="py-3 px-4">Descrição / Categoria</th>
                    <th className="py-3 px-4">Forma de Pagto</th>
                    <th className="py-3 px-4">Situação</th>
                    <th className="py-3 px-4 text-right">Valor</th>
                    <th className="py-3 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.length > 0 ? (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 text-xs font-medium text-slate-500">
                          {formatDate(tx.date)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 text-xs">
                            {tx.description}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Categoria: {tx.category} {tx.studentName && `• Aluno: ${tx.studentName}`}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                            {tx.paymentMethod === 'pix' && <QrCode className="h-3 w-3 text-emerald-600" />}
                            {tx.paymentMethod.includes('cartao') && <CreditCard className="h-3 w-3 text-blue-600" />}
                            {tx.paymentMethod === 'dinheiro' && <Banknote className="h-3 w-3 text-slate-700" />}
                            {tx.paymentMethod === 'boleto' && <Receipt className="h-3 w-3 text-amber-600" />}
                            {tx.paymentMethodName || tx.paymentMethod.toUpperCase().replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {tx.status === 'pago' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              Liquidado
                            </span>
                          ) : tx.status === 'vencido' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
                              <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                              Vencido
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                              <Clock className="h-3.5 w-3.5 text-amber-600" />
                              Pendente
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={`font-semibold text-sm ${
                            tx.type === 'receita' ? 'text-emerald-700' : 'text-rose-600'
                          }`}>
                            {tx.type === 'receita' ? '+' : '-'} {formatCurrency(tx.amount)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isStudentMode ? (
                            <span className="text-[11px] text-slate-400">
                              {tx.status === 'pago' ? 'Quitado' : 'Aguardando pagamento'}
                            </span>
                          ) : tx.status !== 'pago' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => onSettlePayment(tx.id)}
                                className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
                              >
                                Dar Baixa
                              </button>
                              {tx.studentName && (
                                <button
                                  onClick={() => {
                                    const matchedStudent = students.find(s => s.id === tx.studentId || s.name === tx.studentName);
                                    sendWhatsAppMessage(
                                      matchedStudent?.phone || '',
                                      `Olá ${tx.studentName}! Consta uma fatura em aberto de ${formatCurrency(tx.amount)} na GL PRO FIT.`,
                                      tx.studentName,
                                      tx.studentId
                                    );
                                  }}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-600 transition-colors"
                                  title="Enviar Cobrança WhatsApp"
                                >
                                  <MessageSquare className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">Sem ações</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        Nenhum registro financeiro encontrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      </div>
      </>
      )}

      {/* Modal Nova Movimentação */}
      {showNewTxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Lançar Movimentação Financeira
            </h2>

            <form onSubmit={handleSaveTransaction} className="space-y-4">
              {/* Type Switcher */}
              <div className="flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => { setNewType('receita'); setNewCategory('Mensalidade'); }}
                  className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                    newType === 'receita'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Receita (+)
                </button>
                <button
                  type="button"
                  onClick={() => { setNewType('despesa'); setNewCategory('Manutenção'); }}
                  className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                    newType === 'despesa'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Despesa (-)
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Descrição
                </label>
                <input
                  type="text"
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Ex: Pagamento Mensalidade, Compra de Álcool 70%..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-hidden transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-hidden font-bold text-slate-900 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Forma de Pagamento
                  </label>
                  {activePaymentMethods.length === 0 ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800">
                      Cadastre métodos em Configurações &gt; Cadastros da Empresa.
                    </div>
                  ) : (
                    <select
                      value={selectedPaymentMethodId}
                      onChange={(e) => setSelectedPaymentMethodId(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-hidden"
                    >
                      {activePaymentMethods.map((pm) => (
                        <option key={pm.id} value={pm.id}>
                          {pm.nome}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Categoria
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-hidden"
                >
                  {newType === 'receita' ? (
                    <>
                      <option value="Mensalidade">Mensalidade / Plano</option>
                      <option value="Venda PDV">Venda PDV Loja</option>
                      <option value="Taxa de Matrícula">Taxa de Matrícula</option>
                      <option value="Outros Recebimentos">Outros Recebimentos</option>
                    </>
                  ) : (
                    <>
                      <option value="Manutenção">Manutenção de Equipamentos</option>
                      <option value="Utilidades">Energia, Água, Internet</option>
                      <option value="Aluguel">Aluguel do Espaço</option>
                      <option value="Suprimentos">Limpeza e Suprimentos</option>
                      <option value="Folha de Pagamento">Salários / Instrutores</option>
                    </>
                  )}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewTxModal(false)}
                  className="rounded-lg px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!selectedMethodObj}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
                >
                  Confirmar Lançamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
