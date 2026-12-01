import React, { useState, useEffect, useMemo } from 'react';
import { X, UserPlus, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { Student, Plan, PaymentMethod, FinancialTransaction, CompanyPaymentMethod } from '../../types';
import { generateAccessCode } from '../../utils';

interface NovoAlunoModalProps {
  isOpen: boolean;
  onClose: () => void;
  plans?: Plan[];
  paymentMethods?: CompanyPaymentMethod[];
  onAddStudent: (student: Student, firstTx?: FinancialTransaction) => void;
}

export const NovoAlunoModal: React.FC<NovoAlunoModalProps> = ({
  isOpen,
  onClose,
  plans = [],
  paymentMethods = [],
  onAddStudent
}) => {
  const activePlans = useMemo(
    () => plans.filter((p) => p.ativo !== false && p.active !== false),
    [plans]
  );
  const activePaymentMethods = useMemo(
    () =>
      [...paymentMethods]
        .filter((pm) => pm.ativo !== false)
        .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)),
    [paymentMethods]
  );

  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState(activePaymentMethods?.[0]?.id || '');
  const [paymentNow, setPaymentNow] = useState(false);
  const [notes, setNotes] = useState('');
  const [consentLgpd, setConsentLgpd] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setCpf('');
      setPhone('');
      setEmail('');
      setBirthDate('');
      setSelectedPlanId('');
      setPaymentNow(false);
      setNotes('');
      setConsentLgpd(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedPlanId && !activePlans.some((p) => p.id === selectedPlanId)) {
      setSelectedPlanId('');
      setPaymentNow(false);
    }
  }, [activePlans, selectedPlanId]);

  useEffect(() => {
    if (!selectedPaymentMethodId || !activePaymentMethods.some((pm) => pm.id === selectedPaymentMethodId)) {
      setSelectedPaymentMethodId(activePaymentMethods[0]?.id || '');
    }
  }, [activePaymentMethods, selectedPaymentMethodId]);

  if (!isOpen) return null;

  const selectedPlanObj = selectedPlanId
    ? activePlans.find((p) => p.id === selectedPlanId)
    : undefined;
  const selectedPlanName = selectedPlanObj ? (selectedPlanObj.name || selectedPlanObj.nome || '').trim() : 'Sem Plano Definido';
  const selectedPlanPrice = selectedPlanObj ? Number(selectedPlanObj.price ?? selectedPlanObj.valor ?? 0) : 0;
  const selectedMethodObj = activePaymentMethods.find((pm) => pm.id === selectedPaymentMethodId) || activePaymentMethods[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !cpf || !phone) return;
    if (paymentNow && (!selectedMethodObj || !selectedPlanObj || selectedPlanPrice <= 0)) return;

    const newCode = `00${generateAccessCode().slice(0, 3)}`;

    const newStudent: Student = {
      id: `std-${Date.now()}`,
      code: newCode,
      name,
      photo: '',
      email: email || `${name.toLowerCase().replace(/\s+/g, '.')}@email.com`,
      phone,
      cpf,
      birthDate,
      status: 'ativo',
      planId: selectedPlanObj?.id || '',
      planName: selectedPlanObj ? (selectedPlanName || 'Sem Plano Definido') : 'Sem Plano Definido',
      planPrice: selectedPlanObj ? selectedPlanPrice : 0,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: selectedPlanObj ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10) : '',
      dueDate: selectedPlanObj ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10) : '',
      pendingAmount: 0,
      notes,
      consentLgpd: true,
      consentLgpdDate: new Date().toISOString(),
      consentLgpdVersion: '2026-11'
    };

    let firstTx: FinancialTransaction | undefined = undefined;
    if (paymentNow && selectedMethodObj && selectedPlanObj && selectedPlanPrice > 0) {
      firstTx = {
        id: `tx-matr-${Date.now()}`,
        type: 'receita',
        category: 'Taxa de Matrícula / Mensalidade',
        description: `Matrícula & 1ª Mensalidade (${selectedPlanName}) - ${name}`,
        amount: selectedPlanPrice,
        paymentMethod: selectedMethodObj.tipo as PaymentMethod,
        paymentMethodId: selectedMethodObj.id,
        paymentMethodName: selectedMethodObj.nome,
        date: new Date().toISOString().slice(0, 10),
        status: 'pago',
        studentId: newStudent.id,
        studentName: newStudent.name
      };
    }

    onAddStudent(newStudent, firstTx);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-10 md:pt-12 pb-8 p-3 sm:p-4 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Cadastrar Novo Aluno
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nome Completo do Aluno *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Gabriel Alves Ferreira"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                CPF *
              </label>
              <input
                type="text"
                required
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                placeholder="000.000.000-00"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                WhatsApp / Celular *
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 9...."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aluno@email.com"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Data de Nascimento
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Plano de Treino / Matrícula (Opcional)
            </label>
            <select
              value={selectedPlanId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedPlanId(nextId);
                const nextPlan = activePlans.find((p) => p.id === nextId);
                if (!nextPlan || Number(nextPlan.price || 0) <= 0) {
                  setPaymentNow(false);
                }
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-hidden"
            >
              <option value="">
                {activePlans.length === 0
                  ? 'Nenhum plano cadastrado manualmente (aluno será salvo sem plano)'
                  : 'Sem plano vinculado (selecionar manualmente depois)'}
              </option>
              {activePlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — R$ {Number(p.price || 0).toFixed(2)} ({p.billingCycle || p.tipo || 'mensal'})
                </option>
              ))}
            </select>
          </div>

          {/* Payment upon registration */}
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 space-y-2">
            <label className={`flex items-center gap-2 ${!selectedPlanObj || Number(selectedPlanObj.price || 0) <= 0 ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}>
              <input
                type="checkbox"
                checked={paymentNow}
                disabled={!selectedPlanObj || Number(selectedPlanObj.price || 0) <= 0}
                onChange={(e) => setPaymentNow(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs font-semibold text-slate-900">
                Receber primeira mensalidade / adesão agora
              </span>
            </label>

            {(!selectedPlanObj || Number(selectedPlanObj.price || 0) <= 0) && (
              <p className="text-[11px] text-slate-500">
                Para registrar recebimento na matrícula, selecione manualmente um plano acima.
              </p>
            )}

            {paymentNow && selectedPlanObj && Number(selectedPlanObj.price || 0) > 0 && (
              <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2">
                {activePaymentMethods.length === 0 ? (
                  <div className="col-span-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      Cadastre métodos de pagamento em <strong>Configurações &gt; Cadastros da Empresa &gt; Métodos de pagamento</strong> para registrar recebimentos imediatos.
                    </span>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Forma de Pagamento
                      </label>
                      <select
                        value={selectedPaymentMethodId}
                        onChange={(e) => setSelectedPaymentMethodId(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs focus:border-blue-500 focus:outline-hidden"
                      >
                        {activePaymentMethods.map((pm) => (
                          <option key={pm.id} value={pm.id}>
                            {pm.nome}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col justify-end">
                      <div className="text-[11px] text-slate-500">Valor a liquidar:</div>
                      <div className="text-sm font-semibold text-blue-700">
                        R$ {Number(selectedPlanObj.price || 0).toFixed(2)}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Observações Médicas ou Objetivos
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Lesão anterior no ombro, objetivo perda de peso..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-hidden"
            />
          </div>

          {/* Checkbox de Consentimento LGPD */}
          <div className="pt-1">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition-colors cursor-pointer select-none">
              <input
                type="checkbox"
                checked={consentLgpd}
                onChange={(e) => setConsentLgpd(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                Declaro que o aluno autoriza o tratamento de seus dados pessoais e de saúde pela academia, conforme a LGPD (Lei nº 13.709/2018), para fins de matrícula e prescrição de treinos.
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!consentLgpd || (paymentNow && (activePaymentMethods.length === 0 || !selectedPlanObj || Number(selectedPlanObj.price || 0) <= 0))}
              className={`rounded-lg px-5 py-2 text-xs font-bold transition-all shadow-xs ${
                !consentLgpd || (paymentNow && (activePaymentMethods.length === 0 || !selectedPlanObj || Number(selectedPlanObj.price || 0) <= 0))
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer active:scale-95'
              }`}
            >
              Concluir Matrícula
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
