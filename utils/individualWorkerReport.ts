import {
  PastoralReportData,
  WorkerReportRow,
  formatBrDate,
} from './pastoralReportData';

export interface IndividualReportSections {
  includeChurchAttendance: boolean;
  includeChurchMonthly: boolean;
  includeChurchGifts: boolean;
  includePropheticInWorker: boolean;
  includeDayMap: boolean;
  includeScriptures: boolean;
  includeAnalysis: boolean;
  includeNotesAndSignature: boolean;
}

export const DEFAULT_INDIVIDUAL_SECTIONS: IndividualReportSections = {
  includeChurchAttendance: true,
  includeChurchMonthly: true,
  includeChurchGifts: true,
  includePropheticInWorker: true,
  includeDayMap: true,
  includeScriptures: true,
  includeAnalysis: true,
  includeNotesAndSignature: true,
};

export interface IndividualWorkerReflection {
  whereServedMost: string;
  balanceOpportunities: string;
  reflection: string;
}

export const pctOf = (value: number, total: number): number => {
  if (!total || total <= 0) return 0;
  return Math.round((value / total) * 100);
};

export const fmtCountPct = (value: number, total: number): string =>
  total > 0 ? `${value} (${pctOf(value, total)}%)` : String(value);

export const slugifyFileName = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'obreiro';

/**
 * Calcula números efetivos do obreiro respeitando o toggle de Culto Profético,
 * sempre com porcentagens apenas sobre os próprios números dele (ou cultos do período),
 * nunca comparando ou expondo outros membros da equipe.
 */
export const getEffectiveWorkerMetrics = (
  worker: WorkerReportRow,
  totalServicesInPeriod: number,
  includeProphetic: boolean
) => {
  const prophetic = includeProphetic ? worker.propheticMeeting : 0;
  const totalActs = worker.gate + worker.praise + worker.word + prophetic;

  // Para cultos distintos quando Culto Profético está oculto, recalcula com segurança pela soma dos dias elegíveis
  const effectiveDistinctServices = includeProphetic
    ? worker.distinctServicesCount
    : Math.min(
        worker.distinctServicesCount,
        worker.gate + worker.praise + worker.word
      );

  const byDay = worker.byDayRole.map((day) => {
    const dayProphetic = includeProphetic ? day.propheticMeeting : 0;
    const dayTotal = day.gate + day.praise + day.word + dayProphetic;
    return {
      key: day.key,
      shortLabel: day.shortLabel,
      gate: day.gate,
      praise: day.praise,
      word: day.word,
      propheticMeeting: dayProphetic,
      total: dayTotal,
      pctOfSelf: pctOf(dayTotal, totalActs),
    };
  });

  const serviceParticipationPct = pctOf(
    effectiveDistinctServices,
    totalServicesInPeriod
  );

  const roles = [
    {
      key: 'gate' as const,
      label: 'Portão',
      color: '#2563eb',
      count: worker.gate,
      pct: pctOf(worker.gate, totalActs),
    },
    {
      key: 'praise' as const,
      label: 'Louvor',
      color: '#10b981',
      count: worker.praise,
      pct: pctOf(worker.praise, totalActs),
    },
    {
      key: 'word' as const,
      label: 'Palavra',
      color: '#f59e0b',
      count: worker.word,
      pct: pctOf(worker.word, totalActs),
    },
    ...(includeProphetic
      ? [
          {
            key: 'propheticMeeting' as const,
            label: 'Culto Profético',
            color: '#0891b2',
            count: prophetic,
            pct: pctOf(prophetic, totalActs),
          },
        ]
      : []),
  ];

  const scripturesTotal = worker.scriptureCount;
  const scriptureBooks = worker.topScriptureBooks.map((b) => ({
    book: b.book,
    count: b.count,
    pct: pctOf(b.count, Math.max(scripturesTotal, b.count)),
  }));

  return {
    gate: worker.gate,
    praise: worker.praise,
    word: worker.word,
    prophetic,
    totalActs,
    effectiveDistinctServices,
    serviceParticipationPct,
    roles,
    byDay,
    scripturesTotal,
    scriptureBooks,
  };
};

const DAY_NAME_MAP: Record<string, string> = {
  dom: 'nos cultos de domingo',
  seg: 'às segundas-feiras',
  ter: 'às terças-feiras',
  qua: 'às quartas-feiras',
  qui: 'às quintas-feiras',
  sex: 'às sextas-feiras',
  sab: 'aos sábados',
  ebd: 'na EBD',
};

const getFriendlyDayLabel = (shortLabel: string, key: string): string => {
  const lower = `${key} ${shortLabel}`.toLowerCase();
  if (lower.includes('ebd')) return 'na EBD';
  if (lower.includes('dom')) return 'nos cultos de domingo';
  if (lower.includes('seg')) return 'às segundas-feiras';
  if (lower.includes('ter')) return 'às terças-feiras';
  if (lower.includes('qua')) return 'às quartas-feiras';
  if (lower.includes('qui')) return 'às quintas-feiras';
  if (lower.includes('sex')) return 'às sextas-feiras';
  if (lower.includes('sáb') || lower.includes('sab')) return 'aos sábados';
  return DAY_NAME_MAP[key] || `em ${shortLabel}`;
};

/**
 * Gera análise individual respeitosa e acolhedora em tom de autorreflexão,
 * sem rótulos de cobrança ("baixa"/"inativo") e sem comparações com outros obreiros.
 */
export const buildIndividualWorkerReflection = (
  worker: WorkerReportRow,
  totalServicesInPeriod: number,
  includeProphetic: boolean
): IndividualWorkerReflection => {
  const metrics = getEffectiveWorkerMetrics(
    worker,
    totalServicesInPeriod,
    includeProphetic
  );

  if (metrics.totalActs === 0) {
    if (worker.role === 'pastor') {
      return {
        whereServedMost: 'Não houve registros de ministração neste período.',
        balanceOpportunities: '—',
        reflection:
          'Caso tenha ministrado no período, vale conferir se os registros da Palavra foram lançados corretamente no aplicativo.',
      };
    }

    return {
      whereServedMost: 'Não houve atuações registradas neste período.',
      balanceOpportunities: 'Nenhuma função ou dia registrado no intervalo analisado.',
      reflection:
        'Um período de pausa pode fazer parte da rotina. Sempre que houver disponibilidade, busque retomar gradualmente a participação nos cultos conforme sua função.',
    };
  }

  // Função mais forte entre as atuações do próprio obreiro
  const sortedRoles = [...metrics.roles].sort((a, b) => b.count - a.count);
  const strongestRole = sortedRoles[0];

  // Dia com mais atuações do próprio obreiro
  const sortedDays = [...metrics.byDay].sort((a, b) => b.total - a.total);
  const strongestDay = sortedDays[0];
  const strongestDayText =
    strongestDay && strongestDay.total > 0
      ? `, principalmente ${getFriendlyDayLabel(
          strongestDay.shortLabel,
          strongestDay.key
        )} (${fmtCountPct(strongestDay.total, metrics.totalActs)})`
      : '';

  // Pastor: análise própria voltada ao ministério pastoral (nunca sugere Portão)
  if (worker.role === 'pastor') {
    const extras = metrics.roles
      .filter((r) => r.key !== 'word' && r.count > 0)
      .map((r) => `${r.label}: ${fmtCountPct(r.count, metrics.totalActs)}`);

    const whereServedMost =
      metrics.word > 0
        ? `Palavra em ${fmtCountPct(metrics.word, metrics.totalActs)} das atuações${strongestDayText}${
            extras.length > 0 ? ` — também atuou em ${extras.join(' · ')}` : ''
          }.`
        : `${strongestRole.label} em ${fmtCountPct(
            strongestRole.count,
            metrics.totalActs
          )} das atuações${strongestDayText}.`;

    const balanceOpportunities =
      metrics.scriptureBooks.length > 0
        ? `Livros bíblicos mais abordados nas ministrações: ${metrics.scriptureBooks
            .map((b) => `${b.book} (${b.count}x)`)
            .join(', ')}.`
        : 'Atuação concentrada no ministério pastoral.';

    return {
      whereServedMost,
      balanceOpportunities,
      reflection:
        'Agradecemos pela dedicação no ministério pastoral. Conforme a função, não é necessário compor o rodízio regular do Portão.',
    };
  }

  // Demais funções (ungido, diácono, irmão)
  const coreRoles = metrics.roles.filter((r) => r.key !== 'propheticMeeting');
  const sortedCore = [...coreRoles].sort((a, b) => b.count - a.count);
  const maxCore = sortedCore[0]?.count || 0;
  const minCore = sortedCore[sortedCore.length - 1]?.count || 0;
  const isBalancedCore =
    minCore > 0 && (maxCore - minCore <= 1 || maxCore / Math.max(1, metrics.totalActs) <= 0.45);

  const whereServedMost = isBalancedCore
    ? `Atuação bem distribuída entre Portão, Louvor e Palavra (${metrics.totalActs} atuações no total)${strongestDayText}.`
    : `${strongestRole.label}: ${fmtCountPct(
        strongestRole.count,
        metrics.totalActs
      )} das suas atuações${strongestDayText}.`;

  // Menor função elegível (respeita que ungidos podem focar menos em Portão)
  const opportunityRolePool =
    worker.role === 'ungido'
      ? coreRoles.filter((r) => r.key !== 'gate')
      : coreRoles;
  const weakestRole = [...opportunityRolePool].sort((a, b) => a.count - b.count)[0];

  const activeZeroDays = metrics.byDay.filter((d) => d.total === 0);
  const weakestDay =
    activeZeroDays.length > 0
      ? undefined
      : [...metrics.byDay].sort((a, b) => a.total - b.total)[0];

  const hasClearRoleOpportunity =
    Boolean(weakestRole) && strongestRole.count > weakestRole.count;

  let balanceOpportunities = '';
  let reflection = '';

  if (hasClearRoleOpportunity && weakestRole) {
    if (weakestRole.count === 0) {
      balanceOpportunities = `Sem registros em ${weakestRole.label} neste período.`;
      reflection = `Para o próximo período, pode buscar também participar em ${weakestRole.label}, mantendo a constância onde já tem servido com dedicação.`;
    } else {
      balanceOpportunities = `Menor participação em ${weakestRole.label}: ${fmtCountPct(
        weakestRole.count,
        metrics.totalActs
      )}.`;
      reflection = `No próximo período, pode procurar equilibrar mais sua atuação entre ${strongestRole.label} e ${weakestRole.label}, conforme sua disponibilidade.`;
    }
  } else if (weakestDay && weakestDay.total < (strongestDay?.total || 0)) {
    balanceOpportunities = `Menor presença servindo ${getFriendlyDayLabel(
      weakestDay.shortLabel,
      weakestDay.key
    )}: ${fmtCountPct(weakestDay.total, metrics.totalActs)}.`;
    reflection = `Sua distribuição entre as funções está equilibrada. Se houver disponibilidade, vale diversificar também ${getFriendlyDayLabel(
      weakestDay.shortLabel,
      weakestDay.key
    )}.`;
  } else {
    balanceOpportunities = 'Boa distribuição entre funções e dias da semana.';
    reflection =
      'Excelente constância e equilíbrio entre as funções. Siga servindo com alegria e serenidade, respeitando seu ritmo e descanso.';
  }

  return {
    whereServedMost,
    balanceOpportunities,
    reflection,
  };
};

/**
 * Gera resumo educado em texto (pronto para enviar no privado pelo WhatsApp),
 * com números reais + porcentagens e sem expor outros obreiros.
 */
export const generateIndividualWhatsAppSummary = (
  reportData: PastoralReportData,
  worker: WorkerReportRow,
  sections: IndividualReportSections,
  customNote?: string
): string => {
  const church =
    reportData.options.churchName &&
    reportData.options.churchName !== 'Clique aqui'
      ? reportData.options.churchName.toUpperCase()
      : 'IGREJA CRISTÃ MARANATA';

  const metrics = getEffectiveWorkerMetrics(
    worker,
    reportData.totalServices,
    sections.includePropheticInWorker
  );
  const reflection = buildIndividualWorkerReflection(
    worker,
    reportData.totalServices,
    sections.includePropheticInWorker
  );

  const lines: string[] = [
    `*${church}*`,
    `Acompanhamento Individual de Atuação`,
    `Irmão(ã): *${worker.name}* (${worker.roleLabel})`,
    `Período: ${reportData.options.periodLabel}`,
    '',
  ];

  if (sections.includeChurchAttendance && reportData.servicesWithAttendance > 0) {
    const att = reportData.attendance;
    const totalAvgBase = Math.max(1, att.avgMembers + att.avgVisitors);
    lines.push('*Panorama Geral da Igreja (Frequência)*');
    lines.push(`• Cultos no período: ${reportData.totalServices}`);
    lines.push(
      `• Média por culto: ${att.avgTotal} (${att.avgMembers} membros · ${pctOf(
        att.avgMembers,
        totalAvgBase
      )}% | ${att.avgVisitors} visitantes · ${pctOf(att.avgVisitors, totalAvgBase)}%)`
    );
    if (
      sections.includeChurchGifts &&
      reportData.spiritualGifts.informedCount > 0
    ) {
      const sg = reportData.spiritualGifts;
      lines.push(
        `• Cultos com Dons Espirituais: ${sg.withGiftsCount} de ${sg.informedCount} (${sg.percentWithGifts}%) · ${sg.totalGiftsCount} dons`
      );
    }
    lines.push('');
  }

  lines.push('*Sua Atuação no Período*');
  lines.push(`• Total de atuações: ${metrics.totalActs}`);
  lines.push(
    `• Cultos servidos: ${metrics.effectiveDistinctServices} de ${reportData.totalServices} (${metrics.serviceParticipationPct}%)`
  );
  metrics.roles.forEach((r) => {
    lines.push(`• ${r.label}: ${fmtCountPct(r.count, metrics.totalActs)}`);
  });
  if (worker.lastDateInFullHistory) {
    lines.push(`• Última atuação: ${formatBrDate(worker.lastDateInFullHistory)}`);
  }

  if (sections.includeScriptures && metrics.scriptureBooks.length > 0) {
    lines.push('');
    lines.push(
      `*Livros bíblicos mais lidos:* ${metrics.scriptureBooks
        .map((b) => `${b.book} (${b.count}x · ${b.pct}%)`)
        .join(', ')}`
    );
  }

  if (sections.includeAnalysis) {
    lines.push('');
    lines.push('*Reflexão do Período*');
    lines.push(`• Onde mais serviu: ${reflection.whereServedMost}`);
    if (reflection.balanceOpportunities && reflection.balanceOpportunities !== '—') {
      lines.push(`• Equilíbrio: ${reflection.balanceOpportunities}`);
    }
    lines.push(`• Próximo passo: ${reflection.reflection}`);
  }

  if (sections.includeNotesAndSignature && customNote?.trim()) {
    lines.push('');
    lines.push(`*Mensagem:* ${customNote.trim()}`);
  }

  return lines.join('\n');
};
