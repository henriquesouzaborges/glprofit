import { describe, it, expect } from 'vitest';
import { computeGoalProgress } from '../src/services/goalProgressService';
import type { ClassSession, CompanyGoal, FinancialTransaction, Student } from '../src/types';

function makeBaseGoal(overrides: Partial<CompanyGoal> = {}): CompanyGoal {
  return {
    id: 'goal-1',
    nome: 'Meta Teste',
    categoria: 'financeira',
    indicador: 'receita_mensal',
    valorAlvo: 10000,
    sentido: 'maior_ou_igual',
    periodo: 'mensal',
    mesReferencia: '2026-11',
    companyId: 'emp-1',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
    createdBy: 'usr-1',
    updatedBy: 'usr-1',
    ativo: true,
    ...overrides,
  };
}

describe('Tarefa D — Cálculo real de metas (goalProgressService)', () => {
  it('Retorna "Sem dados no período" e status sem_dados quando não há registros no mês', () => {
    const result = computeGoalProgress({
      goal: makeBaseGoal({ indicador: 'receita_mensal', mesReferencia: '2026-11' }),
      students: [],
      transactions: [
        {
          id: 'tx-old',
          type: 'receita',
          category: 'Mensalidade',
          description: 'Mês anterior',
          amount: 5000,
          paymentMethod: 'pix',
          date: '2026-10-15',
          status: 'pago',
        } as FinancialTransaction,
      ],
      classes: [],
    });

    expect(result.hasData).toBe(false);
    expect(result.status).toBe('sem_dados');
    expect(result.formattedCurrent).toBe('Sem dados no período');
    expect(result.percent).toBe(0);
  });

  it('Classifica corretamente status verde (>= 95%), amarelo (75%-94.9%) e vermelho (< 75%)', () => {
    const buildTx = (amount: number): FinancialTransaction => ({
      id: `tx-${amount}`,
      type: 'receita',
      category: 'Mensalidade',
      description: 'Receita real',
      amount,
      paymentMethod: 'pix',
      date: '2026-11-10',
      status: 'pago',
    });

    const green = computeGoalProgress({
      goal: makeBaseGoal({ valorAlvo: 10000 }),
      students: [],
      transactions: [buildTx(9600)],
      classes: [],
    });
    expect(green.hasData).toBe(true);
    expect(green.status).toBe('verde');
    expect(green.percent).toBe(96);

    const yellow = computeGoalProgress({
      goal: makeBaseGoal({ valorAlvo: 10000 }),
      students: [],
      transactions: [buildTx(8000)],
      classes: [],
    });
    expect(yellow.status).toBe('amarelo');
    expect(yellow.percent).toBe(80);

    const red = computeGoalProgress({
      goal: makeBaseGoal({ valorAlvo: 10000 }),
      students: [],
      transactions: [buildTx(5000)],
      classes: [],
    });
    expect(red.status).toBe('vermelho');
    expect(red.percent).toBe(50);
  });

  it('Calcula inadimplência máxima com sentido menor_ou_igual corretamente', () => {
    const txs: FinancialTransaction[] = [
      {
        id: 'tx-1',
        type: 'receita',
        category: 'Mensalidade',
        description: 'Paga',
        amount: 900,
        paymentMethod: 'pix',
        date: '2026-11-05',
        dueDate: '2026-11-05',
        status: 'pago',
      },
      {
        id: 'tx-2',
        type: 'receita',
        category: 'Mensalidade',
        description: 'Vencida',
        amount: 100,
        paymentMethod: 'boleto',
        date: '2026-11-02',
        dueDate: '2026-11-02',
        status: 'vencido',
      },
    ];

    const withinLimit = computeGoalProgress({
      goal: makeBaseGoal({
        categoria: 'financeira',
        indicador: 'inadimplencia_maxima',
        valorAlvo: 10,
        sentido: 'menor_ou_igual',
      }),
      students: [],
      transactions: txs,
      classes: [],
    });
    expect(withinLimit.hasData).toBe(true);
    expect(withinLimit.currentValue).toBeCloseTo(10);
    expect(withinLimit.status).toBe('verde');
    expect(withinLimit.percent).toBe(100);

    const exceededLimit = computeGoalProgress({
      goal: makeBaseGoal({
        categoria: 'financeira',
        indicador: 'inadimplencia_maxima',
        valorAlvo: 5,
        sentido: 'menor_ou_igual',
      }),
      students: [],
      transactions: txs,
      classes: [],
    });
    expect(exceededLimit.currentValue).toBeCloseTo(10);
    expect(exceededLimit.status).toBe('vermelho');
    expect(exceededLimit.percent).toBe(50);
  });

  it('Calcula taxa_ocupacao filtrando por localId e frequência real das turmas', () => {
    const classes: ClassSession[] = [
      {
        id: 'cls-1',
        title: 'Box 1',
        instructor: 'Prof A',
        time: '08:00',
        duration: 60,
        room: 'Unidade Centro',
        locationId: 'loc-1',
        capacity: 10,
        category: 'Funcional',
        days: ['Seg'],
        enrolledStudents: [
          { id: 'st-1', name: 'Ana', checkedIn: true, status: 'presente' },
          { id: 'st-2', name: 'Beto', checkedIn: false, status: 'falta' },
        ] as any,
      },
      {
        id: 'cls-2',
        title: 'Outra Unidade',
        instructor: 'Prof B',
        time: '09:00',
        duration: 60,
        room: 'Unidade Sul',
        locationId: 'loc-2',
        capacity: 20,
        category: 'Musculação',
        days: ['Ter'],
        enrolledStudents: [],
      },
    ];

    const occ = computeGoalProgress({
      goal: makeBaseGoal({
        categoria: 'operacional',
        indicador: 'taxa_ocupacao',
        valorAlvo: 25,
        localId: 'loc-1',
      }),
      students: [] as Student[],
      transactions: [],
      classes,
    });
    expect(occ.hasData).toBe(true);
    expect(occ.currentValue).toBe(20);
    expect(occ.status).toBe('amarelo'); // 20 / 25 = 80%
  });
});
