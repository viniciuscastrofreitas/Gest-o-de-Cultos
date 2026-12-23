import React, { useState, useMemo, useEffect } from 'react';
import { CatalogEdition, PraiseLearningItem, ServiceRecord, WorkerRolesMap } from '../types';
import {
  buildPastoralReportData,
  formatBrDate,
  generatePastoralWhatsAppSummary,
  PraiseGroupSummary,
  WorkerReportRow,
} from '../utils/pastoralReportData';
import { generatePastoralPdf } from '../utils/pastoralPdfGenerator';
import { getWorkerRoleMeta } from '../utils/workerRoles';

interface Props {
  history: ServiceRecord[];
  workers: string[];
  workerRoles?: WorkerRolesMap;
  learningList: PraiseLearningItem[];
  churchName: string;
  yearScope: number | 'all';
}

type PeriodPreset = 'scope' | 's1' | 's2' | 'month' | '30d' | '90d' | 'custom';

const MONTH_NAMES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const toIsoDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const getLastDayOfMonth = (year: number, monthIndex0: number): string => {
  const last = new Date(year, monthIndex0 + 1, 0);
  return toIsoDate(last);
};

const ROLE_COLORS = {
  gate: '#2563eb',   // Blue - Portão
  praise: '#10b981', // Green - Louvor
  word: '#f59e0b',   // Amber - Palavra
};

interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

const WordOriginDonut: React.FC<{ segments: DonutSegment[]; total: number }> = ({
  segments,
  total,
}) => {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const validTotal = Math.max(1, total);

  let cumulative = 0;
  const rendered = segments
    .filter((s) => s.value > 0)
    .map((seg) => {
      const fraction = seg.value / validTotal;
      const dash = fraction * circumference;
      const offset = -cumulative * circumference;
      cumulative += fraction;
      return { ...seg, dash, offset, pct: Math.round(fraction * 100) };
    });

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="relative w-28 h-28 shrink-0">
        <svg viewBox="0 0 108 108" className="w-full h-full -rotate-90">
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="16"
          />
          {total > 0 &&
            rendered.map((seg) => (
              <circle
                key={seg.label}
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={`${seg.dash} ${circumference}`}
                strokeDashoffset={seg.offset}
              />
            ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-lg font-black text-slate-800 leading-none">{total}</span>
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
            cultos
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-1.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-semibold text-slate-600 truncate">{seg.label}</span>
              </div>
              <span className="font-black text-slate-800 shrink-0 tabular-nums">
                {seg.value} <span className="text-slate-400 font-bold">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const StackedDayChartCard: React.FC<{ worker: WorkerReportRow }> = ({ worker }) => {
  const roleMeta = getWorkerRoleMeta(worker.role);
  const maxDayTotal = Math.max(1, ...worker.byDayRole.map((d) => d.total));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <p className="text-sm font-black text-slate-800 truncate">{worker.name}</p>
          <span
            className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${roleMeta.badgeClass}`}
          >
            {roleMeta.label}
          </span>
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-black text-slate-800 leading-none">{worker.total}</p>
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
            {worker.total === 1 ? 'atuação' : 'atuações'}
          </p>
        </div>
      </div>

      {/* Stacked Column Chart */}
      <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-4 border-b border-slate-200">
        {worker.byDayRole.map((day) => {
          const heightPct = day.total > 0 ? Math.max(12, Math.round((day.total / maxDayTotal) * 100)) : 0;
          const gatePct = day.total > 0 ? (day.gate / day.total) * 100 : 0;
          const praisePct = day.total > 0 ? (day.praise / day.total) * 100 : 0;
          const wordPct = day.total > 0 ? (day.word / day.total) * 100 : 0;

          return (
            <div key={day.key} className="flex flex-col items-center justify-end h-full">
              {day.total > 0 && (
                <span className="text-[9px] font-black text-slate-600 leading-none mb-0.5 tabular-nums">
                  {day.total}
                </span>
              )}
              <div
                className="w-full max-w-[26px] rounded-t-md overflow-hidden flex flex-col-reverse bg-slate-100 transition-all"
                style={{ height: day.total > 0 ? `${heightPct}%` : '4px' }}
                title={`${day.shortLabel}: Portão ${day.gate}, Louvor ${day.praise}, Palavra ${day.word}`}
              >
                {day.gate > 0 && (
                  <div style={{ height: `${gatePct}%`, backgroundColor: ROLE_COLORS.gate }} />
                )}
                {day.praise > 0 && (
                  <div style={{ height: `${praisePct}%`, backgroundColor: ROLE_COLORS.praise }} />
                )}
                {day.word > 0 && (
                  <div style={{ height: `${wordPct}%`, backgroundColor: ROLE_COLORS.word }} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 gap-1.5 pt-1">
        {worker.byDayRole.map((day) => (
          <span
            key={day.key}
            className="text-center text-[9px] font-bold text-slate-500 leading-none"
          >
            {day.shortLabel}
          </span>
        ))}
      </div>

      {/* Compact counts */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mt-2.5 pt-2 border-t border-slate-100 text-[10px] font-bold text-slate-600 tabular-nums">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: ROLE_COLORS.gate }} />
          Portão:{' '}
          <strong className="text-slate-800">
            {worker.gate} ({worker.total > 0 ? Math.round((worker.gate / worker.total) * 100) : 0}%)
          </strong>
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: ROLE_COLORS.praise }} />
          Louvor:{' '}
          <strong className="text-slate-800">
            {worker.praise} ({worker.total > 0 ? Math.round((worker.praise / worker.total) * 100) : 0}%)
          </strong>
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: ROLE_COLORS.word }} />
          Palavra:{' '}
          <strong className="text-slate-800">
            {worker.word} ({worker.total > 0 ? Math.round((worker.word / worker.total) * 100) : 0}%)
          </strong>
        </span>
      </div>
    </div>
  );
};

const CoverageCard: React.FC<{
  title: string;
  subtitle: string;
  group: PraiseGroupSummary;
  barColor: string;
}> = ({ title, subtitle, group, barColor }) => (
  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs font-black text-slate-800 leading-tight">{title}</p>
        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      <span className="text-sm font-black text-slate-900 tabular-nums shrink-0">
        {group.playedPercent}%
      </span>
    </div>
    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${Math.min(100, group.playedPercent)}%`, backgroundColor: barColor }}
      />
    </div>
    <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
      <span>
        {group.playedCount} de {group.totalSongs} hinos
      </span>
      <span>{group.totalExecutions} execuções</span>
    </div>
    {group.topSongs.length > 0 && (
      <div className="pt-2 border-t border-slate-200/80 space-y-1">
        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
          Mais cantados
        </p>
        {group.topSongs.slice(0, 5).map((song) => (
          <div key={`${title}-${song.number}`} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-700 font-semibold truncate">
              <strong className="text-slate-900 tabular-nums">{song.number}</strong> · {song.title}
            </span>
            <span className="font-black text-slate-700 tabular-nums shrink-0">{song.count}x</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

const PastoralReport: React.FC<Props> = ({
  history,
  workers,
  workerRoles,
  learningList,
  churchName,
  yearScope,
}) => {
  const currentYear = new Date().getFullYear();
  const baseYear = yearScope === 'all' ? currentYear : yearScope;

  const [preset, setPreset] = useState<PeriodPreset>('scope');
  const [selectedMonth, setSelectedMonth] = useState<number>(() => new Date().getMonth());
  const [customStart, setCustomStart] = useState<string>(`${baseYear}-01-01`);
  const [customEnd, setCustomEnd] = useState<string>(toIsoDate(new Date()));
  const [primaryEdition, setPrimaryEdition] = useState<CatalogEdition>('2018');

  const [preparedBy, setPreparedBy] = useState<string>(() => {
    try {
      return localStorage.getItem('pastoral_report_prepared_by') || '';
    } catch {
      return '';
    }
  });
  const [recipient, setRecipient] = useState<string>(() => {
    try {
      return localStorage.getItem('pastoral_report_recipient') || '';
    } catch {
      return '';
    }
  });
  const [notes, setNotes] = useState<string>('');

  const [includeAttendance, setIncludeAttendance] = useState(true);
  const [includePraises, setIncludePraises] = useState(true);
  const [includeWorkers, setIncludeWorkers] = useState(true);
  const [includeWorkerProfiles, setIncludeWorkerProfiles] = useState(true);
  const [includeScriptures, setIncludeScriptures] = useState(false);
  const [includeIntegrity, setIncludeIntegrity] = useState(true);
  const [includeServiceList, setIncludeServiceList] = useState(false);
  const [showAllWorkersPreview, setShowAllWorkersPreview] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (preset === 'scope' || preset === 's1' || preset === 's2' || preset === 'month') {
      return;
    }
    if (yearScope !== 'all') {
      setCustomStart(`${yearScope}-01-01`);
      setCustomEnd(`${yearScope}-12-31`);
    }
  }, [yearScope, preset]);

  useEffect(() => {
    try {
      localStorage.setItem('pastoral_report_prepared_by', preparedBy);
    } catch {
      // ignore
    }
  }, [preparedBy]);

  useEffect(() => {
    try {
      localStorage.setItem('pastoral_report_recipient', recipient);
    } catch {
      // ignore
    }
  }, [recipient]);

  const showToast = (type: 'success' | 'info' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const resolvedPeriod = useMemo(() => {
    const today = new Date();
    const todayIso = toIsoDate(today);

    if (preset === 'scope') {
      if (yearScope === 'all') {
        const sortedDates = history
          .map((r) => r.date)
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b));
        const first = sortedDates[0] || '';
        const last = sortedDates[sortedDates.length - 1] || todayIso;
        return {
          startDate: first,
          endDate: last,
          label: first
            ? `Todo o Histórico (${formatBrDate(first)} a ${formatBrDate(last)})`
            : 'Todo o Histórico',
        };
      }
      return {
        startDate: `${yearScope}-01-01`,
        endDate: `${yearScope}-12-31`,
        label: `Ano de ${yearScope}`,
      };
    }

    if (preset === 's1') {
      return {
        startDate: `${baseYear}-01-01`,
        endDate: `${baseYear}-06-30`,
        label: `1º Semestre de ${baseYear}`,
      };
    }

    if (preset === 's2') {
      return {
        startDate: `${baseYear}-07-01`,
        endDate: `${baseYear}-12-31`,
        label: `2º Semestre de ${baseYear}`,
      };
    }

    if (preset === 'month') {
      const mStr = String(selectedMonth + 1).padStart(2, '0');
      return {
        startDate: `${baseYear}-${mStr}-01`,
        endDate: getLastDayOfMonth(baseYear, selectedMonth),
        label: `${MONTH_NAMES_PT[selectedMonth]} de ${baseYear}`,
      };
    }

    if (preset === '30d') {
      const start = new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000);
      return {
        startDate: toIsoDate(start),
        endDate: todayIso,
        label: 'Últimos 30 dias',
      };
    }

    if (preset === '90d') {
      const start = new Date(today.getTime() - 89 * 24 * 60 * 60 * 1000);
      return {
        startDate: toIsoDate(start),
        endDate: todayIso,
        label: 'Últimos 90 dias',
      };
    }

    const start = customStart || '';
    const end = customEnd || '';
    return {
      startDate: start,
      endDate: end,
      label:
        start && end
          ? `${formatBrDate(start)} a ${formatBrDate(end)}`
          : start
          ? `A partir de ${formatBrDate(start)}`
          : end
          ? `Até ${formatBrDate(end)}`
          : 'Período Personalizado',
    };
  }, [preset, yearScope, baseYear, selectedMonth, customStart, customEnd, history]);

  const reportData = useMemo(() => {
    return buildPastoralReportData(history, workers, learningList, {
      churchName,
      startDate: resolvedPeriod.startDate,
      endDate: resolvedPeriod.endDate,
      periodLabel: resolvedPeriod.label,
      primaryEdition,
      preparedBy,
      recipient,
      notes,
      includeAttendance,
      includePraises,
      includeWorkers,
      includeWorkerProfiles: includeWorkers && includeWorkerProfiles,
      includeScriptures,
      includeIntegrity,
      includeServiceList,
      workerRoles,
    });
  }, [
    history,
    workers,
    workerRoles,
    learningList,
    churchName,
    resolvedPeriod,
    primaryEdition,
    preparedBy,
    recipient,
    notes,
    includeAttendance,
    includePraises,
    includeWorkers,
    includeWorkerProfiles,
    includeScriptures,
    includeIntegrity,
    includeServiceList,
  ]);

  const handleDownloadPdf = () => {
    try {
      setIsGenerating(true);
      const { doc, fileName } = generatePastoralPdf(reportData);
      doc.save(fileName);
      showToast('success', 'Relatório em PDF gerado e baixado com sucesso!');
    } catch (e) {
      console.error('Erro ao gerar PDF:', e);
      showToast('error', 'Não foi possível gerar o PDF neste aparelho.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSharePdf = async () => {
    try {
      setIsGenerating(true);
      const { doc, fileName } = generatePastoralPdf(reportData);
      const blob = doc.output('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Relatório Pastoral — ${resolvedPeriod.label}`,
          text: `Relatório Pastoral (${resolvedPeriod.label})`,
        });
        showToast('success', 'PDF pronto para envio!');
      } else {
        doc.save(fileName);
        showToast(
          'info',
          'PDF baixado! Seu navegador não suporta envio direto — anexe o arquivo no WhatsApp.'
        );
      }
    } catch (e: unknown) {
      const errName = (e as { name?: string })?.name;
      if (errName === 'AbortError') return;
      console.error('Erro ao compartilhar PDF:', e);
      showToast('error', 'Não foi possível compartilhar o PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopySummary = async () => {
    const text = generatePastoralWhatsAppSummary(reportData);
    try {
      await navigator.clipboard.writeText(text);
      showToast('success', 'Resumo executivo copiado para colar no WhatsApp!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('success', 'Resumo executivo copiado!');
    }
  };

  const maxMonthlyAvg = Math.max(1, ...reportData.attendance.byMonth.map((m) => m.avgTotal));
  const churchDisplay =
    churchName && churchName !== 'Clique aqui' ? churchName.toUpperCase() : 'IGREJA CRISTÃ MARANATA';

  const activeTeamRows = reportData.workers.teamRows.filter((w) => w.total > 0);
  const visibleProfileRows = showAllWorkersPreview ? activeTeamRows : activeTeamRows.slice(0, 6);

  const rep = reportData.praises.repetition;
  const repBadgeClasses =
    rep.level === 'baixa'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : rep.level === 'moderada'
      ? 'bg-amber-100 text-amber-800 border-amber-200'
      : rep.level === 'alta'
      ? 'bg-rose-100 text-rose-800 border-rose-200'
      : 'bg-slate-100 text-slate-600 border-slate-200';

  const wo = reportData.workers.wordOrigin;
  const wordSegments: DonutSegment[] = [
    { label: 'Pastor', value: wo.pastor, color: '#d97706' },
    { label: 'Ungidos e irmãos locais', value: wo.localTeam, color: '#4f46e5' },
    { label: 'Visitantes', value: wo.visitors, color: '#059669' },
    { label: 'Transmissão', value: wo.transmission, color: '#0ea5e9' },
    { label: 'Sem registro', value: wo.unfilled, color: '#cbd5e1' },
  ];

  const prevDiff = reportData.previousPeriodComparison?.avgDiffPercent;

  return (
    <div className="space-y-6 animate-fadeIn pb-16 max-w-4xl mx-auto">
      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[9500] px-5 py-3.5 rounded-2xl shadow-2xl border flex items-center gap-2.5 text-xs font-black uppercase tracking-wider animate-toastIn max-w-[92vw] ${
            feedback.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-400/30'
              : feedback.type === 'error'
              ? 'bg-rose-600 text-white border-rose-400/30'
              : 'bg-indigo-600 text-white border-indigo-400/30'
          }`}
        >
          <span className="material-icons text-base shrink-0">
            {feedback.type === 'success'
              ? 'check_circle'
              : feedback.type === 'error'
              ? 'error'
              : 'info'}
          </span>
          <span className="leading-snug">{feedback.text}</span>
        </div>
      )}

      {/* Título da aba */}
      <div className="px-2 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Relatório Pastoral</h2>
          <p className="text-sm text-slate-500 font-medium">
            Visão clara e pronta para apresentar em reunião pastoral ou de obreiros.
          </p>
        </div>
        <div className="text-[11px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl self-start sm:self-auto">
          {reportData.totalServices}{' '}
          {reportData.totalServices === 1 ? 'culto no período' : 'cultos no período'}
        </div>
      </div>

      {/* Painel de Configuração */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-5">
        {/* Período */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
            1. Escolha o período
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'scope', label: yearScope === 'all' ? 'Todo Histórico' : `Ano ${yearScope}` },
                { id: 's1', label: `1º Sem. ${baseYear}` },
                { id: 's2', label: `2º Sem. ${baseYear}` },
                { id: 'month', label: 'Mês' },
                { id: '30d', label: '30 dias' },
                { id: '90d', label: '90 dias' },
                { id: 'custom', label: 'Personalizado' },
              ] as { id: PeriodPreset; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all border ${
                  preset === item.id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {preset === 'month' && (
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {MONTH_NAMES_PT.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name} de {baseYear}
                  </option>
                ))}
              </select>
            </div>
          )}

          {preset === 'custom' && (
            <div className="pt-1 grid grid-cols-2 gap-3 max-w-md">
              <label className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">Início</span>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">Fim</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </label>
            </div>
          )}
        </div>

        {/* Edição principal & Destinatário */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              Coletânea principal
            </label>
            <div className="flex gap-1.5">
              {(['2018', '2027'] as CatalogEdition[]).map((ed) => (
                <button
                  key={ed}
                  type="button"
                  onClick={() => setPrimaryEdition(ed)}
                  className={`flex-1 py-2 rounded-xl text-xs font-black border transition-all ${
                    primaryEdition === ed
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {ed}
                </button>
              ))}
            </div>
          </div>

          <label className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              Destinatário (opcional)
            </span>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Ex.: Pr. João / Reunião de obreiros"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              Elaborado por (opcional)
            </span>
            <input
              type="text"
              value={preparedBy}
              onChange={(e) => setPreparedBy(e.target.value)}
              placeholder="Ex.: Diác. Marcos"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
        </div>

        {/* Seções do Relatório */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
            2. O que incluir no relatório
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {[
              {
                label: 'Presença nos Cultos',
                checked: includeAttendance,
                onChange: setIncludeAttendance,
              },
              {
                label: 'Louvores e Coletâneas',
                checked: includePraises,
                onChange: setIncludePraises,
              },
              {
                label: 'Equipe, Gráficos e Rankings',
                checked: includeWorkers,
                onChange: setIncludeWorkers,
              },
              {
                label: 'Ficha Individual da Equipe',
                checked: includeWorkers && includeWorkerProfiles,
                disabled: !includeWorkers,
                onChange: setIncludeWorkerProfiles,
              },
              {
                label: 'Textos Bíblicos (Opcional)',
                checked: includeScriptures,
                onChange: setIncludeScriptures,
              },
              {
                label: 'Pendências de Registro',
                checked: includeIntegrity,
                onChange: setIncludeIntegrity,
              },
              {
                label: 'Anexo: Lista de Cultos',
                checked: includeServiceList,
                onChange: setIncludeServiceList,
              },
            ].map((item) => (
              <label
                key={item.label}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors select-none ${
                  item.disabled
                    ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                    : item.checked
                    ? 'bg-indigo-50/70 text-indigo-900 border-indigo-200 cursor-pointer'
                    : 'bg-white text-slate-600 border-slate-200 cursor-pointer hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  disabled={item.disabled}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Observações */}
        <div className="space-y-1 pt-2 border-t border-slate-100">
          <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
            Observações para o PDF (opcional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anote algum pedido, aviso ou contexto especial deste período..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>

        {/* Ações */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isGenerating || reportData.totalServices === 0}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all"
          >
            <span className="material-icons text-lg">picture_as_pdf</span>
            {isGenerating ? 'Gerando PDF...' : 'Baixar PDF Completo'}
          </button>

          <button
            type="button"
            onClick={handleSharePdf}
            disabled={isGenerating || reportData.totalServices === 0}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all"
          >
            <span className="material-icons text-lg">share</span>
            Enviar PDF
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            disabled={reportData.totalServices === 0}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all"
          >
            <span className="material-icons text-lg">content_copy</span>
            Copiar Resumo
          </button>
        </div>
      </div>

      {/* Estado vazio */}
      {reportData.totalServices === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
          <span className="material-icons text-4xl text-slate-300">description</span>
          <p className="text-sm font-black text-slate-700">
            Nenhum culto encontrado neste período
          </p>
          <p className="text-xs text-slate-500">
            Escolha outro período acima ou registre cultos para gerar o relatório.
          </p>
        </div>
      ) : (
        /* Prévia Executiva na Tela */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Banner */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white p-6 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                Prévia do Relatório Pastoral
              </span>
              <span className="text-[11px] font-semibold text-slate-300">
                {resolvedPeriod.label}
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight">{churchDisplay}</h3>
            <p className="text-xs text-slate-300 font-medium">
              Resumo claro de presença, louvores e atuação da equipe. Alpendre contabilizado como Portão.
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-8">
            {/* 4 KPIs principais */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Cultos Realizados
                </p>
                <p className="text-2xl font-black text-slate-900 mt-1 tabular-nums">
                  {reportData.totalServices}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                  {reportData.servicesWithAttendance} com presença anotada
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Média por Culto
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-2xl font-black text-slate-900 tabular-nums">
                    {reportData.attendance.avgTotal}
                  </p>
                  {typeof prevDiff === 'number' && (
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                        prevDiff >= 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {prevDiff > 0 ? `+${prevDiff}%` : `${prevDiff}%`}
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                  {reportData.attendance.avgMembers} membros · {reportData.attendance.avgVisitors} visit.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Col. {primaryEdition} (s/ Clamor)
                </p>
                <p className="text-2xl font-black text-slate-900 mt-1 tabular-nums">
                  {reportData.praises.principalNoClamor.playedCount}
                  <span className="text-sm font-bold text-slate-400">
                    /{reportData.praises.principalNoClamor.totalSongs}
                  </span>
                </p>
                <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                  {reportData.praises.principalNoClamor.playedPercent}% cantados no período
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Equipe Ativa
                </p>
                <p className="text-2xl font-black text-slate-900 mt-1 tabular-nums">
                  {reportData.workers.activeTeamCount}
                  <span className="text-sm font-bold text-slate-400">
                    /{reportData.workers.totalTeamRegistered}
                  </span>
                </p>
                <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                  {reportData.workers.totalTeamActs} atuações da equipe
                </p>
              </div>
            </div>

            {/* 01 Resumo em 1 Minuto */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">
                  01
                </span>
                <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
                  Resumo em 1 Minuto
                </h4>
              </div>
              <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4 space-y-2">
                {reportData.executiveParagraphs.map((p, idx) => (
                  <p key={idx} className="text-xs sm:text-[13px] leading-relaxed text-slate-700 font-medium">
                    {p}
                  </p>
                ))}
              </div>

              {/* Pontos Positivos vs O que Merece Atenção */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-emerald-800">
                    <span className="material-icons text-base">thumb_up</span>
                    <span className="text-[11px] font-black uppercase tracking-wider">
                      Pontos Positivos
                    </span>
                  </div>
                  {reportData.positiveItems.length === 0 ? (
                    <p className="text-xs text-emerald-900/70">Sem destaques registrados ainda.</p>
                  ) : (
                    <ul className="space-y-2">
                      {reportData.positiveItems.map((item, i) => (
                        <li key={i} className="text-xs text-emerald-950 leading-snug">
                          <strong className="block font-black">{item.title}</strong>
                          <span className="text-emerald-900/80 font-medium">{item.detail}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-amber-800">
                    <span className="material-icons text-base">priority_high</span>
                    <span className="text-[11px] font-black uppercase tracking-wider">
                      O que Merece Atenção
                    </span>
                  </div>
                  {reportData.attentionItems.length === 0 ? (
                    <p className="text-xs text-amber-900/70">
                      Nenhum ponto de atenção relevante neste período.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {reportData.attentionItems.map((item, i) => (
                        <li key={i} className="text-xs text-amber-950 leading-snug">
                          <strong className="block font-black">{item.title}</strong>
                          <span className="text-amber-900/80 font-medium">{item.detail}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            {/* 02 Presença nos Cultos */}
            {includeAttendance && (
              <section className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">
                    02
                  </span>
                  <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
                    Presença nos Cultos
                  </h4>
                </div>

                {reportData.attendance.byMonth.length > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-3">
                      Média de pessoas por mês
                    </p>
                    <div className="flex items-end gap-2 h-28 pt-3 border-b border-slate-200 overflow-x-auto">
                      {reportData.attendance.byMonth.map((m) => {
                        const pct = m.avgTotal > 0 ? Math.max(12, Math.round((m.avgTotal / maxMonthlyAvg) * 100)) : 0;
                        return (
                          <div
                            key={m.monthKey}
                            className="flex-1 min-w-[30px] flex flex-col items-center justify-end h-full"
                          >
                            {m.avgTotal > 0 && (
                              <span className="text-[10px] font-black text-slate-700 mb-1 tabular-nums">
                                {m.avgTotal}
                              </span>
                            )}
                            <div
                              className="w-full max-w-[34px] rounded-t-lg bg-indigo-600 transition-all"
                              style={{ height: m.avgTotal > 0 ? `${pct}%` : '3px' }}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex gap-2 pt-1.5 overflow-x-auto">
                      {reportData.attendance.byMonth.map((m) => (
                        <span
                          key={m.monthKey}
                          className="flex-1 min-w-[30px] text-center text-[10px] font-bold text-slate-500"
                        >
                          {m.shortLabel}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {reportData.attendance.byType.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {reportData.attendance.byType.map((t) => (
                      <div
                        key={t.key}
                        className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-black text-slate-800 truncate">{t.label}</p>
                          <p className="text-[10px] font-semibold text-slate-500">
                            {t.count} {t.count === 1 ? 'culto' : 'cultos'}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-black text-indigo-700 tabular-nums">
                            {t.validAttendanceCount > 0 ? t.avgTotal : '—'}
                          </p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase">média</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {reportData.attendance.ebd && (
                  <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-black text-indigo-900">
                      EBD ({reportData.attendance.ebd.count} domingos)
                    </span>
                    <span className="font-semibold text-indigo-950">
                      Média <strong>{reportData.attendance.ebd.avgTotal}</strong> · Adultos{' '}
                      <strong>{reportData.attendance.ebd.avgAdults}</strong> (
                      {reportData.attendance.ebd.adultsPercent}%) · Crianças/CIAS{' '}
                      <strong>{reportData.attendance.ebd.avgCias}</strong> (
                      {reportData.attendance.ebd.ciasPercent}%)
                    </span>
                  </div>
                )}
              </section>
            )}

            {/* 03 Louvores e Coletâneas */}
            {includePraises && (
              <section className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">
                    03
                  </span>
                  <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
                    Louvores e Coletâneas
                  </h4>
                </div>

                {/* Repetição no Dia a Dia (sem Clamor e sem lista de hinos) */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-black text-slate-800">
                        Repetição no Dia a Dia (sem hinos de Clamor)
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        {rep.totalNonClamorExecutions} louvores cantados · {rep.distinctSongsPlayed} hinos diferentes · média de{' '}
                        <strong className="text-slate-700">
                          {rep.avgExecutionsPerSong.toLocaleString('pt-BR')}x por hino
                        </strong>
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border ${repBadgeClasses}`}
                    >
                      {rep.label}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                    {rep.explanation}
                  </p>

                  {/* Barra de intervalo 30+ dias vs < 30 dias */}
                  {rep.totalRepeatEpisodes > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-emerald-700">
                          Esperaram 30+ dias (saudável):{' '}
                          <strong className="tabular-nums">{rep.over30Percent}%</strong>
                        </span>
                        {rep.avgDaysBetweenRepeats !== null && (
                          <span className="text-slate-600">
                            Intervalo médio:{' '}
                            <strong className="text-slate-900 tabular-nums">
                              {rep.avgDaysBetweenRepeats} dias
                            </strong>
                          </span>
                        )}
                        <span className="text-rose-700">
                          Menos de 30 dias:{' '}
                          <strong className="tabular-nums">{rep.under30Percent}%</strong>
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                        {rep.over30Percent > 0 && (
                          <div
                            className="h-full bg-emerald-500"
                            style={{ width: `${rep.over30Percent}%` }}
                          />
                        )}
                        {rep.under30Percent > 0 && (
                          <div
                            className="h-full bg-rose-500"
                            style={{ width: `${rep.under30Percent}%` }}
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {/* 5 faixas de frequência (1x, 2-4x, 5-7x, 8-11x, 12+x) */}
                  {rep.distinctSongsPlayed > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                        Distribuição dos hinos diferentes cantados (soma = 100%)
                      </p>

                      {/* Barra empilhada horizontal */}
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                        {rep.bands.map((b) => {
                          const colorMap: Record<string, string> = {
                            '1': '#0ea5e9',
                            '2-4': '#10b981',
                            '5-7': '#f59e0b',
                            '8-11': '#f97316',
                            '12+': '#e11d48',
                          };
                          if (b.count <= 0) return null;
                          return (
                            <div
                              key={`bar-${b.key}`}
                              style={{
                                width: `${(b.count / rep.distinctSongsPlayed) * 100}%`,
                                backgroundColor: colorMap[b.key] || '#64748b',
                              }}
                              title={`${b.label}: ${b.count} hinos (${b.percent}%)`}
                            />
                          );
                        })}
                      </div>

                      {/* 5 cartões */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {rep.bands.map((b) => {
                          const accentMap: Record<string, string> = {
                            '1': 'border-l-sky-500',
                            '2-4': 'border-l-emerald-500',
                            '5-7': 'border-l-amber-500',
                            '8-11': 'border-l-orange-500',
                            '12+': 'border-l-rose-600',
                          };
                          return (
                            <div
                              key={b.key}
                              className={`bg-slate-50 border border-slate-200 border-l-4 ${
                                accentMap[b.key] || 'border-l-slate-400'
                              } rounded-xl px-2.5 py-2`}
                            >
                              <p className="text-[10px] font-black text-slate-700 leading-none">
                                {b.label}
                              </p>
                              <p className="text-base font-black text-slate-900 mt-1 tabular-nums leading-none">
                                {b.percent.toLocaleString('pt-BR')}%
                              </p>
                              <p className="text-[10px] font-semibold text-slate-500 mt-1 leading-tight">
                                {b.count} {b.count === 1 ? 'hino' : 'hinos'} · {b.desc}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {rep.periodMonths < 9 && (
                        <p className="text-[10px] italic text-slate-500 pt-0.5">
                          Nota: as faixas seguem a referência anual (12 meses). Para este período (~
                          {rep.periodMonths.toLocaleString('pt-BR')} meses), o selo geral já considera a duração.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* 3 Coletâneas separadas */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <CoverageCard
                    title={`Principal ${primaryEdition} (s/ Clamor)`}
                    subtitle="Hinos gerais da coletânea"
                    group={reportData.praises.principalNoClamor}
                    barColor="#4f46e5"
                  />
                  <CoverageCard
                    title="Hinos de Clamor"
                    subtitle="Cantados em todos os cultos"
                    group={reportData.praises.clamor}
                    barColor="#d97706"
                  />
                  <CoverageCard
                    title="Coletânea CIAS"
                    subtitle="Repertório de crianças/adolesc."
                    group={reportData.praises.cias}
                    barColor="#059669"
                  />
                </div>

                {(reportData.praises.avulsosTotalExecutions > 0 ||
                  reportData.praises.learning.total > 0) && (
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold text-slate-600">
                    {reportData.praises.avulsosTotalExecutions > 0 && (
                      <span className="bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl">
                        Avulsos cantados: <strong className="text-slate-900">{reportData.praises.avulsosTotalExecutions}</strong>
                      </span>
                    )}
                    {reportData.praises.learning.total > 0 && (
                      <span className="bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl">
                        Em aprendizado:{' '}
                        <strong className="text-slate-900">
                          {reportData.praises.learning.learned}/{reportData.praises.learning.total} aprendidos
                        </strong>
                      </span>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* 04 Equipe e Escala */}
            {includeWorkers && (
              <section className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">
                    04
                  </span>
                  <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
                    Equipe e Escala
                  </h4>
                </div>

                {/* Bloco dedicado: Ministério Pastoral */}
                {reportData.workers.pastorRows.length > 0 && (
                  <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="material-icons text-amber-700 text-lg">auto_awesome</span>
                      <div>
                        <p className="text-xs font-black uppercase tracking-wider text-amber-900">
                          Ministério Pastoral
                        </p>
                        <p className="text-[11px] font-medium text-amber-800/80">
                          Separado da escala de obreiros e dos rankings de Portão/Louvor.
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {reportData.workers.pastorRows.map((p) => (
                        <div
                          key={p.name}
                          className="bg-white/90 border border-amber-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-900 truncate">{p.name}</p>
                            <p className="text-[10px] font-semibold text-amber-800">
                              Palavra: {p.word} · Louvor: {p.praise}
                              {p.gate > 0 ? ` · Portão: ${p.gate}` : ''}
                            </p>
                          </div>
                          <span className="text-sm font-black text-amber-900 tabular-nums shrink-0">
                            {p.total}x
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Origem da Palavra + Ritmo da Equipe */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div className="md:col-span-3 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                      Origem da Palavra
                    </p>
                    <WordOriginDonut segments={wordSegments} total={wo.totalEligible} />
                  </div>

                  <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                      Ritmo da Equipe
                    </p>
                    <div className="space-y-3">
                      <div>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">
                          {reportData.workers.activeTeamCount}
                          <span className="text-sm font-bold text-slate-400">
                            /{reportData.workers.totalTeamRegistered}
                          </span>
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500">
                          participantes ativos no período
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-200 space-y-1 text-xs font-bold text-slate-700">
                        <p>
                          Média por integrante ativo:{' '}
                          <strong className="text-slate-900">
                            {reportData.workers.avgActsPerActiveMember} atuações
                          </strong>
                        </p>
                        {reportData.workers.avgIntervalDays !== null && (
                          <p>
                            Frequência média:{' '}
                            <strong className="text-slate-900">
                              1 atuação a cada {reportData.workers.avgIntervalDays} dias
                            </strong>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rankings por Função */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        title: 'Portão',
                        color: ROLE_COLORS.gate,
                        items: reportData.workers.rankingsByRole.gate,
                      },
                      {
                        title: 'Louvor',
                        color: ROLE_COLORS.praise,
                        items: reportData.workers.rankingsByRole.praise,
                      },
                      {
                        title: 'Palavra',
                        color: ROLE_COLORS.word,
                        items: reportData.workers.rankingsByRole.word,
                      },
                    ] as const
                  ).map((col) => (
                    <div
                      key={col.title}
                      className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2"
                    >
                      <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
                        <span
                          className="w-2.5 h-2.5 rounded-sm"
                          style={{ backgroundColor: col.color }}
                        />
                        <p className="text-xs font-black uppercase tracking-wider text-slate-800">
                          Ranking · {col.title}
                        </p>
                      </div>
                      {col.items.length === 0 ? (
                        <p className="text-[11px] text-slate-400 font-medium py-2">
                          Sem registros no período.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {col.items.slice(0, 6).map((item) => (
                            <div
                              key={`${col.title}-${item.name}`}
                              className="flex items-center justify-between gap-2 text-[11px]"
                            >
                              <div className="min-w-0 flex items-center gap-1.5">
                                <span className="font-black text-slate-400 w-4 tabular-nums">
                                  {item.rank}.
                                </span>
                                <span className="font-bold text-slate-800 truncate">
                                  {item.name}
                                </span>
                                <span className="text-[9px] font-bold text-slate-400 shrink-0">
                                  ({item.roleLabel})
                                </span>
                              </div>
                              <span className="font-black text-slate-900 shrink-0 tabular-nums">
                                {item.count}{' '}
                                <span className="text-slate-400 font-bold">
                                  ({item.percentOfRole}%)
                                </span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Mapa Visual por Dia e Função */}
                {activeTeamRows.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h5 className="text-xs font-black uppercase tracking-wider text-slate-800">
                          Mapa Visual por Dia e Função
                        </h5>
                        <p className="text-[11px] font-medium text-slate-500">
                          *Qua: só Portão · **Seg: Portão e Louvor · Dom (Palavra): normalmente com o Pastor · Alpendre = Portão
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-[10px] font-bold text-slate-600">
                        <span className="flex items-center gap-1">
                          <span
                            className="w-2.5 h-2.5 rounded-sm"
                            style={{ backgroundColor: ROLE_COLORS.gate }}
                          />
                          Portão
                        </span>
                        <span className="flex items-center gap-1">
                          <span
                            className="w-2.5 h-2.5 rounded-sm"
                            style={{ backgroundColor: ROLE_COLORS.praise }}
                          />
                          Louvor
                        </span>
                        <span className="flex items-center gap-1">
                          <span
                            className="w-2.5 h-2.5 rounded-sm"
                            style={{ backgroundColor: ROLE_COLORS.word }}
                          />
                          Palavra
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {activeTeamRows.map((worker) => (
                        <StackedDayChartCard key={worker.name} worker={worker} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Ficha Individual da Equipe */}
                {includeWorkerProfiles && activeTeamRows.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="text-xs font-black uppercase tracking-wider text-slate-800">
                        Ficha Individual da Equipe
                      </h5>
                      {activeTeamRows.length > 6 && (
                        <button
                          type="button"
                          onClick={() => setShowAllWorkersPreview((v) => !v)}
                          className="text-[11px] font-black text-indigo-600 hover:text-indigo-800"
                        >
                          {showAllWorkersPreview
                            ? 'Mostrar menos'
                            : `Ver todos (${activeTeamRows.length})`}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {visibleProfileRows.map((w) => {
                        const roleMeta = getWorkerRoleMeta(w.role);
                        return (
                          <div
                            key={`profile-${w.name}`}
                            className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2"
                          >
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <p className="text-xs font-black text-slate-900 truncate">
                                  {w.name}
                                </p>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shrink-0 ${roleMeta.badgeClass}`}
                                >
                                  {roleMeta.label}
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                                Portão: {w.gate} ({w.total > 0 ? Math.round((w.gate / w.total) * 100) : 0}%) · Louvor: {w.praise} ({w.total > 0 ? Math.round((w.praise / w.total) * 100) : 0}%) · Palavra: {w.word} ({w.total > 0 ? Math.round((w.word / w.total) * 100) : 0}%)
                              </span>
                            </div>
                            <div className="space-y-1 text-[11px] leading-snug text-slate-700 pt-1 border-t border-slate-200/80">
                              <p>
                                <strong className="text-slate-900">Mais atua:</strong>{' '}
                                {w.topSummary}
                              </p>
                              <p>
                                <strong className="text-slate-900">Menos atua:</strong>{' '}
                                {w.lowSummary}
                              </p>
                              <p>
                                <strong className="text-indigo-800">Sugestão:</strong>{' '}
                                {w.adviceSummary}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Textos Bíblicos (Opcional) */}
            {includeScriptures && (
              <section className="space-y-3 pt-4 border-t border-slate-100">
                <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
                  Textos Bíblicos Mais Lidos
                </h4>
                {reportData.integrity.topBiblicalBooks.length === 0 ? (
                  <p className="text-xs text-slate-500">Nenhum texto bíblico registrado neste período.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {reportData.integrity.topBiblicalBooks.slice(0, 6).map((b) => (
                      <div
                        key={b.book}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-black text-slate-800 truncate">{b.book}</span>
                        <span className="text-xs font-black text-indigo-700 tabular-nums shrink-0">
                          {b.count}x
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Pendências de Registro */}
            {includeIntegrity && (
              <section className="space-y-3 pt-4 border-t border-slate-100">
                <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
                  Qualidade dos Registros
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Presença</p>
                    <p className="text-base font-black text-slate-900 mt-0.5 tabular-nums">
                      {reportData.integrity.withAttendanceCount}/{reportData.totalServices}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Louvores</p>
                    <p className="text-base font-black text-slate-900 mt-0.5 tabular-nums">
                      {reportData.integrity.withSongsCount}/{reportData.totalServices}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Portão</p>
                    <p className="text-base font-black text-slate-900 mt-0.5 tabular-nums">
                      {reportData.integrity.withGateCount}/{reportData.totalServices}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Resp. Louvor</p>
                    <p className="text-base font-black text-slate-900 mt-0.5 tabular-nums">
                      {reportData.integrity.withPraiseWorkerCount}/
                      {reportData.integrity.praiseWorkerEligibleCount}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Palavra</p>
                    <p className="text-base font-black text-slate-900 mt-0.5 tabular-nums">
                      {reportData.integrity.withWordCount}/{reportData.integrity.wordEligibleCount}
                    </p>
                  </div>
                  {includeScriptures && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Texto Bíblico</p>
                      <p className="text-base font-black text-slate-900 mt-0.5 tabular-nums">
                        {reportData.integrity.withScriptureCount}/
                        {reportData.integrity.scriptureEligibleCount}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Plano Prático para o Próximo Período */}
            {reportData.actionPlan.length > 0 && (
              <section className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="material-icons text-indigo-600 text-lg">checklist</span>
                  <h4 className="text-sm font-black uppercase tracking-wider text-slate-800">
                    Plano Prático para o Próximo Período
                  </h4>
                </div>
                <div className="space-y-2">
                  {reportData.actionPlan.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 bg-indigo-50/50 border border-indigo-100 rounded-2xl px-4 py-3"
                    >
                      <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <p className="text-xs sm:text-[13px] font-semibold text-slate-800 leading-snug pt-0.5">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PastoralReport;
