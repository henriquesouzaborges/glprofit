import {
  ClassSession,
  CompanyGoal,
  FinancialTransaction,
  GoalComputedProgress,
  GoalIndicator,
  Student,
} from '../types';

export const GOAL_INDICATOR_LABELS: Record<GoalIndicator, string> = {
  receita_mensal: 'Receita Mensal (R$)',
  ticket_medio: 'Ticket Médio (R$)',
  inadimplencia_maxima: 'Inadimplência Máxima (%)',
  novos_alunos: 'Novos Alunos (qtd)',
  taxa_retencao: 'Taxa de Retenção (%)',
  frequencia_media: 'Frequência Média (%)',
  taxa_ocupacao: 'Taxa de Ocupação das Turmas (%)',
};

function formatIndicatorValue(indicador: GoalIndicator, value: number): string {
  if (indicador === 'receita_mensal' || indicador === 'ticket_medio') {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  if (indicador === 'novos_alunos') {
    return `${Math.round(value)} aluno(s)`;
  }
  return `${value.toFixed(1).replace('.', ',')}%`;
}

function getPeriodMonths(mesReferencia: string, periodo: CompanyGoal['periodo']): string[] {
  const match = /^(\d{4})-(\d{2})$/.exec(String(mesReferencia || '').trim());
  if (!match) return [];
  const baseYear = Number(match[1]);
  const baseMonth = Number(match[2]); // 1..12

  if (periodo === 'anual') {
    return Array.from({ length: 12 }, (_, idx) => `${baseYear}-${String(idx + 1).padStart(2, '0')}`);
  }

  if (periodo === 'trimestral') {
    const quarterStart = Math.floor((baseMonth - 1) / 3) * 3 + 1;
    return [0, 1, 2].map((offset) => `${baseYear}-${String(quarterStart + offset).padStart(2, '0')}`);
  }

  return [`${baseYear}-${String(baseMonth).padStart(2, '0')}`];
}

function matchesMonths(dateStr: string | undefined, months: string[]): boolean {
  if (!dateStr || months.length === 0) return false;
  const iso = String(dateStr).trim();
  return months.some((ym) => iso.startsWith(ym));
}

export interface GoalCalculationInput {
  goal: CompanyGoal;
  students: Student[];
  transactions: FinancialTransaction[];
  classes: ClassSession[];
  locationNameById?: Record<string, string>;
}

export function computeGoalProgress({
  goal,
  students,
  transactions,
  classes,
  locationNameById,
}: GoalCalculationInput): GoalComputedProgress {
  const formattedTarget = formatIndicatorValue(goal.indicador, goal.valorAlvo);
  const months = getPeriodMonths(goal.mesReferencia, goal.periodo);

  const emptyResult = (detailLabel: string): GoalComputedProgress => ({
    hasData: false,
    currentValue: 0,
    formattedCurrent: 'Sem dados no período',
    formattedTarget,
    percent: 0,
    status: 'sem_dados',
    detailLabel,
  });

  if (months.length === 0) {
    return emptyResult('Sem dados no período');
  }

  let currentValue = 0;
  let hasData = false;
  let detailLabel = '';

  switch (goal.indicador) {
    case 'receita_mensal': {
      const receitasPagas = transactions.filter(
        (tx) => tx.type === 'receita' && tx.status === 'pago' && matchesMonths(tx.date, months)
      );
      if (receitasPagas.length > 0) {
        hasData = true;
        currentValue = receitasPagas.reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0);
        detailLabel = `${receitasPagas.length} lançamento(s) pagos no período`;
      }
      break;
    }

    case 'ticket_medio': {
      const receitasPagas = transactions.filter(
        (tx) => tx.type === 'receita' && tx.status === 'pago' && matchesMonths(tx.date, months)
      );
      const activeCount = students.filter((s) => s.status === 'ativo').length;
      if (receitasPagas.length > 0 && activeCount > 0) {
        const totalReceita = receitasPagas.reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0);
        currentValue = totalReceita / activeCount;
        hasData = true;
        detailLabel = `${activeCount} aluno(s) ativos`;
      } else {
        const activePlans = students.filter((s) => s.status === 'ativo' && Number(s.planPrice) > 0);
        if (activePlans.length > 0) {
          currentValue =
            activePlans.reduce((acc, s) => acc + (Number(s.planPrice) || 0), 0) / activePlans.length;
          hasData = true;
          detailLabel = `Baseado em ${activePlans.length} plano(s) ativo(s)`;
        }
      }
      break;
    }

    case 'inadimplencia_maxima': {
      const receitasPeriodo = transactions.filter(
        (tx) => tx.type === 'receita' && matchesMonths(tx.dueDate || tx.date, months)
      );
      if (receitasPeriodo.length > 0) {
        const inadimplentes = receitasPeriodo.filter(
          (tx) => tx.status === 'vencido' || (tx.status === 'pendente' && (tx.dueDate || tx.date) < new Date().toISOString().split('T')[0])
        );
        const total = receitasPeriodo.reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0);
        const overdue = inadimplentes.reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0);
        if (total > 0) {
          currentValue = (overdue / total) * 100;
          hasData = true;
          detailLabel = `${inadimplentes.length} título(s) vencido(s) de ${receitasPeriodo.length}`;
        }
      } else if (students.length > 0) {
        const inadimplentesCount = students.filter((s) => s.status === 'inadimplente').length;
        currentValue = (inadimplentesCount / students.length) * 100;
        hasData = true;
        detailLabel = `${inadimplentesCount} de ${students.length} aluno(s) inadimplente(s)`;
      }
      break;
    }

    case 'novos_alunos': {
      const novos = students.filter((s) => matchesMonths(s.startDate, months));
      if (novos.length > 0 || students.length > 0) {
        currentValue = novos.length;
        hasData = novos.length > 0;
        detailLabel = `${novos.length} matrícula(s) no período`;
      }
      break;
    }

    case 'taxa_retencao': {
      const baseStudents = students.filter((s) => {
        if (!s.startDate) return true;
        const maxMonth = months[months.length - 1];
        return s.startDate.slice(0, 7) <= maxMonth;
      });
      if (baseStudents.length > 0) {
        const retained = baseStudents.filter((s) => s.status !== 'cancelado').length;
        currentValue = (retained / baseStudents.length) * 100;
        hasData = true;
        detailLabel = `${retained} retido(s) de ${baseStudents.length} aluno(s)`;
      }
      break;
    }

    case 'frequencia_media': {
      const filteredClasses = goal.localId
        ? classes.filter((c) => {
            if (c.locationId) return c.locationId === goal.localId;
            const locName = locationNameById?.[goal.localId || ''];
            return locName ? c.room.toLowerCase() === locName.toLowerCase() : false;
          })
        : classes;
      const enrollments = filteredClasses.flatMap((c) => c.enrolledStudents || []);
      if (enrollments.length > 0) {
        const present = enrollments.filter((e) => e.checkedIn || e.status === 'presente').length;
        currentValue = (present / enrollments.length) * 100;
        hasData = true;
        detailLabel = `${present} presença(s) em ${enrollments.length} inscrição(ões)`;
      }
      break;
    }

    case 'taxa_ocupacao': {
      const filteredClasses = goal.localId
        ? classes.filter((c) => {
            if (c.locationId) return c.locationId === goal.localId;
            const locName = locationNameById?.[goal.localId || ''];
            return locName ? c.room.toLowerCase() === locName.toLowerCase() : false;
          })
        : classes;
      const totalCapacity = filteredClasses.reduce((acc, c) => acc + (Number(c.capacity) || 0), 0);
      if (filteredClasses.length > 0 && totalCapacity > 0) {
        const totalEnrolled = filteredClasses.reduce(
          (acc, c) => acc + (Array.isArray(c.enrolledStudents) ? c.enrolledStudents.length : 0),
          0
        );
        currentValue = (totalEnrolled / totalCapacity) * 100;
        hasData = true;
        detailLabel = `${totalEnrolled}/${totalCapacity} vagas preenchidas`;
      }
      break;
    }
  }

  if (!hasData) {
    return emptyResult('Sem dados no período');
  }

  let attainmentPercent = 0;
  if (goal.sentido === 'menor_ou_igual') {
    if (currentValue <= goal.valorAlvo) {
      attainmentPercent = 100;
    } else if (goal.valorAlvo > 0) {
      // Quanto menor acima do alvo, menor o atingimento
      attainmentPercent = Math.max(0, Math.min(100, (goal.valorAlvo / currentValue) * 100));
    } else {
      attainmentPercent = 0;
    }
  } else {
    attainmentPercent = goal.valorAlvo > 0 ? Math.max(0, Math.min(150, (currentValue / goal.valorAlvo) * 100)) : 0;
  }

  const roundedPercent = Math.round(attainmentPercent * 10) / 10;
  let status: GoalComputedProgress['status'] = 'vermelho';
  if (roundedPercent >= 95) {
    status = 'verde';
  } else if (roundedPercent >= 75) {
    status = 'amarelo';
  }

  return {
    hasData: true,
    currentValue,
    formattedCurrent: formatIndicatorValue(goal.indicador, currentValue),
    formattedTarget,
    percent: Math.min(100, roundedPercent),
    status,
    detailLabel,
  };
}
