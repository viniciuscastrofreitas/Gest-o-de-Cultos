import React, { useMemo, useState } from 'react';
import { ServiceRecord } from '../types';
import { matchesSongSearch } from '../utils/praiseCatalog';
import {
  AnalyticsEditionScope,
  CategoryUtilizationStat,
  computeEditionAnalytics,
} from '../utils/praiseAnalytics';

interface Props {
  fullSongList?: string[];
  history: ServiceRecord[];
  yearScope?: number | 'all';
}

const formatPercent = (val: number) => val.toFixed(1).replace('.', ',');

const EDITION_STYLES: Record<
  AnalyticsEditionScope,
  {
    title: string;
    subtitle: string;
    accentText: string;
    accentBg: string;
    barBg: string;
    pillBg: string;
    ringClass: string;
    activeTabBg: string;
  }
> = {
  '2018': {
    title: 'Coletânea 2018',
    subtitle: '795 hinos • 12 categorias originais',
    accentText: 'text-indigo-600',
    accentBg: 'bg-indigo-600',
    barBg: 'bg-indigo-500',
    pillBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    ringClass: 'ring-2 ring-indigo-500 border-indigo-400',
    activeTabBg: 'bg-indigo-600 text-white shadow-lg',
  },
  '2027': {
    title: 'Coletânea 2027',
    subtitle: '753 hinos • 23 categorias temáticas',
    accentText: 'text-sky-600',
    accentBg: 'bg-sky-600',
    barBg: 'bg-sky-500',
    pillBg: 'bg-sky-50 text-sky-700 border-sky-200',
    ringClass: 'ring-2 ring-sky-500 border-sky-400',
    activeTabBg: 'bg-sky-600 text-white shadow-lg',
  },
  cias: {
    title: 'Coletânea CIAS',
    subtitle: '241 hinos • 8 categorias',
    accentText: 'text-emerald-600',
    accentBg: 'bg-emerald-600',
    barBg: 'bg-emerald-500',
    pillBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ringClass: 'ring-2 ring-emerald-500 border-emerald-400',
    activeTabBg: 'bg-emerald-600 text-white shadow-lg',
  },
};

const UnplayedList: React.FC<Props> = ({ history, yearScope = 'all' }) => {
  const [selectedEdition, setSelectedEdition] = useState<AnalyticsEditionScope>('2018');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [catViewMode, setCatViewMode] = useState<Record<string, 'unplayed' | 'played'>>({});

  const period = useMemo(
    () => ({
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    }),
    [startDate, endDate]
  );

  // Estatísticas independentes por coletânea (jamais misturando percentuais ou números)
  const analytics2018 = useMemo(
    () => computeEditionAnalytics(history, '2018', period),
    [history, period]
  );
  const analytics2027 = useMemo(
    () => computeEditionAnalytics(history, '2027', period),
    [history, period]
  );
  const analyticsCias = useMemo(
    () => computeEditionAnalytics(history, 'cias', period),
    [history, period]
  );

  const activeAnalytics =
    selectedEdition === '2027'
      ? analytics2027
      : selectedEdition === 'cias'
      ? analyticsCias
      : analytics2018;

  const activeStyle = EDITION_STYLES[selectedEdition];

  const filteredCategories = useMemo(() => {
    const q = searchTerm.trim();
    return activeAnalytics.categoryStats.map((cat) => {
      if (!q) {
        return {
          ...cat,
          filteredUnplayed: cat.unplayedSongs,
          filteredPlayed: cat.playedSongs,
        };
      }
      const filteredUnplayed = cat.unplayedSongs.filter(
        (s) =>
          matchesSongSearch(s.originalLabel, q) ||
          matchesSongSearch(s.dualPipeLabel, q)
      );
      const filteredPlayed = cat.playedSongs.filter(
        (s) =>
          matchesSongSearch(s.originalLabel, q) ||
          matchesSongSearch(s.dualPipeLabel, q)
      );
      return {
        ...cat,
        filteredUnplayed,
        filteredPlayed,
      };
    });
  }, [activeAnalytics, searchTerm]);

  const handleShareCategory = (cat: CategoryUtilizationStat) => {
    if (cat.unplayedSongs.length === 0) return;
    const editionLabel = EDITION_STYLES[selectedEdition].title.toUpperCase();
    const text =
      `🎵 *HINOS RESTANTES — ${editionLabel}*\n` +
      `📂 *Categoria:* ${cat.name}\n` +
      `📊 *Utilização:* ${cat.playedCount}/${cat.totalSongs} (${formatPercent(cat.playedPercent)}% cantados)\n\n` +
      cat.unplayedSongs.map((s) => `▫️ ${s.originalLabel}`).join('\n');

    if (navigator.share) {
      navigator.share({ title: `Hinos Restantes - ${cat.name}`, text }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`);
    }
  };

  const handleShareEditionCategoryReport = () => {
    const editionLabel = EDITION_STYLES[selectedEdition].title.toUpperCase();
    const scopeLabel = yearScope === 'all' ? 'Todo o histórico registrado' : `Ano ${yearScope}`;
    const periodLabel =
      startDate || endDate
        ? `Período (${yearScope === 'all' ? 'Geral' : yearScope}): ${startDate ? startDate.split('-').reverse().join('/') : 'início'} até ${
            endDate ? endDate.split('-').reverse().join('/') : 'hoje'
          }`
        : scopeLabel;

    let text = `📊 *RELATÓRIO POR CATEGORIA — ${editionLabel}*\n`;
    text += `📅 ${periodLabel}\n`;
    text += `🎶 *Total da Edição:* ${activeAnalytics.totalSongs} hinos\n`;
    text += `✅ *Cantados:* ${activeAnalytics.playedCount} (${formatPercent(activeAnalytics.playedPercent)}%)\n`;
    text += `⏳ *Não Cantados:* ${activeAnalytics.unplayedCount} (${formatPercent(activeAnalytics.unplayedPercent)}%)\n`;
    text += `─────────────────────────\n\n`;

    activeAnalytics.categoryStats.forEach((cat) => {
      const rangeStr = cat.max === 0 && cat.min === 0 ? '00' : `${cat.min}–${cat.max}`;
      text += `▪️ *${cat.name}* (${rangeStr})\n`;
      text += `   Total: ${cat.totalSongs} | Cantados: ${cat.playedCount} (${formatPercent(
        cat.playedPercent
      )}%) | Faltam: ${cat.unplayedCount} (${formatPercent(cat.unplayedPercent)}%)\n`;
    });

    if (navigator.share) {
      navigator.share({ title: `Relatório por Categorias - ${editionLabel}`, text }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`);
    }
  };

  const overviewCards: {
    id: AnalyticsEditionScope;
    summary: typeof analytics2018;
  }[] = [
    { id: '2018', summary: analytics2018 },
    { id: '2027', summary: analytics2027 },
    { id: 'cias', summary: analyticsCias },
  ];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Cabeçalho e Busca */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 px-1">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-3 tracking-tight">
            Hinos Restantes &amp; Categorias
          </h2>
          <p className="text-[10px] text-slate-400 font-black mt-1 uppercase tracking-[0.2em]">
            {yearScope === 'all' ? 'Histórico Geral' : `Ano ${yearScope}`} • Categorias e percentuais por coletânea • Identidade musical cruzada
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <span className="material-icons absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 text-sm">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por número ou título..."
            className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-100 rounded-2xl text-slate-900 outline-none focus:border-indigo-500 shadow-2xl text-xs font-bold placeholder:text-slate-300"
          />
        </div>
      </div>

      {/* Filtro de Período Opcional */}
      <div className="bg-slate-800/70 border border-white/10 rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="material-icons text-indigo-400 text-base">date_range</span>
          <span className="text-[10px] font-black uppercase tracking-widest">
            Período de Utilização:
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 bg-slate-900/90 border border-white/10 rounded-xl text-xs font-bold text-white outline-none focus:border-indigo-500"
            title="Data inicial"
          />
          <span className="text-slate-400 text-xs font-bold">até</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 bg-slate-900/90 border border-white/10 rounded-xl text-xs font-bold text-white outline-none focus:border-indigo-500"
            title="Data final"
          />
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="px-3 py-2 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 rounded-xl text-[10px] font-black uppercase tracking-wider"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* 3 Cards Independentes (Visão Geral Comparativa sem misturar cálculos) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {overviewCards.map(({ id, summary }) => {
          const st = EDITION_STYLES[id];
          const isSelected = selectedEdition === id;
          return (
            <button
              key={id}
              onClick={() => setSelectedEdition(id)}
              className={`text-left bg-white p-6 rounded-[2.2rem] border shadow-xl transition-all hover:scale-[1.01] active:scale-[0.99] ${
                isSelected ? st.ringClass : 'border-slate-100 opacity-90 hover:opacity-100'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <span className="text-xs font-black text-slate-900 uppercase tracking-tight block">
                    {st.title}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                    {st.subtitle}
                  </span>
                </div>
                <span className={`text-sm font-black ${st.accentText}`}>
                  {formatPercent(summary.playedPercent)}%
                </span>
              </div>

              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden mb-4">
                <div
                  className={`h-full ${st.barBg} transition-all duration-700`}
                  style={{ width: `${summary.playedPercent}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                  <div className="text-sm font-black text-slate-900 leading-none">
                    {summary.totalSongs}
                  </div>
                  <div className="text-[7.5px] font-black text-slate-400 uppercase mt-1">Total</div>
                </div>
                <div className="bg-emerald-50/70 rounded-xl p-2 border border-emerald-100">
                  <div className="text-sm font-black text-emerald-700 leading-none">
                    {summary.playedCount}
                  </div>
                  <div className="text-[7.5px] font-black text-emerald-600 uppercase mt-1">
                    Cantados
                  </div>
                </div>
                <div className="bg-amber-50/70 rounded-xl p-2 border border-amber-100">
                  <div className="text-sm font-black text-amber-700 leading-none">
                    {summary.unplayedCount}
                  </div>
                  <div className="text-[7.5px] font-black text-amber-600 uppercase mt-1">
                    Restam
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Painel Detalhado da Edição Selecionada */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl overflow-hidden">
        <div className="p-6 sm:p-8 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                {activeStyle.title} — Categorias
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-lg border text-[9px] font-black uppercase ${activeStyle.pillBg}`}
              >
                {activeAnalytics.categoryStats.length} categorias
              </span>
            </div>
            <p className="text-[11px] font-bold text-slate-500 mt-1">
              {activeAnalytics.playedCount} cantados ({formatPercent(activeAnalytics.playedPercent)}%) •{' '}
              {activeAnalytics.unplayedCount} nunca utilizados (
              {formatPercent(activeAnalytics.unplayedPercent)}%) •{' '}
              {activeAnalytics.totalExecutions} execuções registradas
            </p>
          </div>

          <button
            onClick={handleShareEditionCategoryReport}
            className="px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <span className="material-icons text-sm">share</span>
            Compartilhar Relatório por Categorias
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {filteredCategories.map((cat) => {
            const isExpanded = Boolean(expandedCats[cat.name] || searchTerm.trim());
            const viewMode = catViewMode[cat.name] || 'unplayed';
            const listToShow =
              viewMode === 'played' ? cat.filteredPlayed : cat.filteredUnplayed;
            const rangeText =
              cat.min === 0 && cat.max === 0 ? '00' : `${cat.min}–${cat.max}`;

            if (
              searchTerm.trim() &&
              cat.filteredUnplayed.length === 0 &&
              cat.filteredPlayed.length === 0
            ) {
              return null;
            }

            return (
              <div
                key={cat.name}
                className="border border-slate-200/80 rounded-3xl overflow-hidden bg-white shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2 px-5 py-4 bg-slate-50/70">
                  <button
                    onClick={() =>
                      setExpandedCats((prev) => ({ ...prev, [cat.name]: !prev[cat.name] }))
                    }
                    className="flex-1 text-left flex flex-col gap-2 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-xs font-black uppercase tracking-wide ${
                            isExpanded ? activeStyle.accentText : 'text-slate-800'
                          }`}
                        >
                          {cat.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600 text-[9px] font-black shrink-0">
                          {rangeText}
                        </span>
                      </div>
                      <span className="text-[10px] font-black text-slate-500 shrink-0">
                        Total: {cat.totalSongs}
                      </span>
                    </div>

                    {/* Barra de progresso da categoria */}
                    <div className="w-full h-2 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${activeStyle.barBg} transition-all duration-500`}
                        style={{ width: `${cat.playedPercent}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-bold">
                      <span className="text-emerald-700">
                        Cantados: <strong>{cat.playedCount}</strong> (
                        {formatPercent(cat.playedPercent)}%)
                      </span>
                      <span className="text-amber-700">
                        Não cantados: <strong>{cat.unplayedCount}</strong> (
                        {formatPercent(cat.unplayedPercent)}%)
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {cat.unplayedSongs.length > 0 && (
                      <button
                        onClick={() => handleShareCategory(cat)}
                        className="p-2.5 text-indigo-500 hover:bg-indigo-50 rounded-xl active:scale-90 transition-all"
                        title="Compartilhar hinos restantes desta categoria"
                      >
                        <span className="material-icons text-lg">share</span>
                      </button>
                    )}
                    <button
                      onClick={() =>
                        setExpandedCats((prev) => ({ ...prev, [cat.name]: !prev[cat.name] }))
                      }
                      className="p-2 text-slate-400 hover:text-slate-700"
                    >
                      <span className="material-icons text-xl">
                        {isExpanded ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-4 sm:p-5 bg-slate-50/40 border-t border-slate-100 space-y-3 animate-fadeIn">
                    {/* Sub-tabs: Não Cantados vs Já Cantados */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setCatViewMode((prev) => ({ ...prev, [cat.name]: 'unplayed' }))
                        }
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                          viewMode === 'unplayed'
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'bg-white text-slate-500 border border-slate-200'
                        }`}
                      >
                        Não Cantados ({cat.filteredUnplayed.length})
                      </button>
                      <button
                        onClick={() =>
                          setCatViewMode((prev) => ({ ...prev, [cat.name]: 'played' }))
                        }
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                          viewMode === 'played'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white text-slate-500 border border-slate-200'
                        }`}
                      >
                        Já Cantados ({cat.filteredPlayed.length})
                      </button>
                    </div>

                    {listToShow.length === 0 ? (
                      <p className="py-4 text-center text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                        {viewMode === 'unplayed'
                          ? 'Todos os hinos desta categoria já foram cantados!'
                          : 'Nenhum hino desta categoria foi cantado no período.'}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto custom-scrollbar pr-1">
                        {listToShow.map((s) => {
                          const originParts =
                            (selectedEdition === '2018' || selectedEdition === '2027') && s.count > 0
                              ? [
                                  s.originCounts['2018'] > 0 ? `2018: ${s.originCounts['2018']}x` : '',
                                  s.originCounts['2027'] > 0 ? `2027: ${s.originCounts['2027']}x` : '',
                                  s.originCounts.integrated > 0 ? `Int.: ${s.originCounts.integrated}x` : '',
                                ].filter(Boolean)
                              : [];
                          return (
                            <div
                              key={s.catalogEntryId}
                              className="p-3 bg-white rounded-2xl border border-slate-100 shadow-2xs flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-tight block truncate">
                                  {s.originalLabel}
                                </span>
                                {originParts.length > 0 && (
                                  <span className="text-[8.5px] font-bold text-slate-400 uppercase block mt-0.5">
                                    {originParts.join(' • ')}
                                  </span>
                                )}
                              </div>
                              {s.count > 0 ? (
                                <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-black shrink-0">
                                  {s.count}x
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[8px] font-black uppercase shrink-0">
                                  0x
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default UnplayedList;
