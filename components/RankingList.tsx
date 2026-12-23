import React, { useMemo, useState } from 'react';
import { ServiceRecord, SongStats } from '../types';
import {
  computeAvulsoStats,
  computeConsolidatedMusicStats,
  computeEditionAnalytics,
  ConsolidatedMusicStat,
} from '../utils/praiseAnalytics';
import { formatDualPipeFromNumbers, matchesSongSearch } from '../utils/praiseCatalog';

interface Props {
  songStats?: Record<string, SongStats>;
  fullSongList?: string[];
  history?: ServiceRecord[];
  yearScope?: number | 'all';
}

type RankingTab = '2018' | '2027' | 'cias' | 'avulsos' | 'consolidated';
type ConsolidatedFilter = 'all' | 'sung' | 'both' | 'only2018' | 'only2027';

const formatPercent = (val: number) => val.toFixed(1).replace('.', ',');

const formatDateStr = (dateStr: string | null) => {
  if (!dateStr) return 'NUNCA';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
};

const RankingList: React.FC<Props> = ({ history = [], yearScope = 'all' }) => {
  const [activeTab, setActiveTab] = useState<RankingTab>('2018');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Filtro do Ranking dentro da edição (Todos, Sem Clamor ou apenas Clamor)
  const [editionCategoryFilter, setEditionCategoryFilter] = useState<'all' | 'no_clamor' | 'clamor'>('all');
  const [editionSearch, setEditionSearch] = useState('');

  // Recorrência do Clamor dentro da edição
  const [clamor2027Group, setClamor2027Group] = useState<'clamor' | 'corinhos_clamor'>('clamor');
  const [isRankingExpanded, setIsRankingExpanded] = useState(true);
  const [isClamorExpanded, setIsClamorExpanded] = useState(true);

  // Histórico Consolidado (2018 + 2027 por musicId)
  const [consolidatedSearch, setConsolidatedSearch] = useState('');
  const [consolidatedFilter, setConsolidatedFilter] = useState<ConsolidatedFilter>('sung');
  const [expandedMusicIds, setExpandedMusicIds] = useState<Record<string, boolean>>({});

  const period = useMemo(
    () => ({
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    }),
    [startDate, endDate]
  );

  // Análises 100% independentes para cada coletânea
  const editionAnalytics = useMemo(() => {
    if (activeTab !== '2018' && activeTab !== '2027' && activeTab !== 'cias') return null;
    return computeEditionAnalytics(history, activeTab, period);
  }, [history, activeTab, period]);

  const avulsosStats = useMemo(() => {
    if (activeTab !== 'avulsos') return [];
    return computeAvulsoStats(history, period);
  }, [history, activeTab, period]);

  const consolidatedStats = useMemo(() => {
    if (activeTab !== 'consolidated') return [];
    return computeConsolidatedMusicStats(history, period);
  }, [history, period, activeTab]);

  // Lista exibida no Ranking (Todos, Sem Clamor ou Clamor) ordenada dos mais cantados para os menos cantados
  const displayedEditionRanking = useMemo(() => {
    if (!editionAnalytics) return [];
    const isClamorNum = (num: number) => {
      if (activeTab === '2018') return num >= 1 && num <= 56;
      if (activeTab === '2027') return (num >= 1 && num <= 56) || (num >= 823 && num <= 827);
      if (activeTab === 'cias') return num >= 1 && num <= 13;
      return false;
    };

    let base = editionAnalytics.mostPlayed;
    if (editionCategoryFilter === 'clamor') {
      base = base.filter((item) => isClamorNum(item.number));
    } else if (editionCategoryFilter === 'no_clamor') {
      base = base.filter((item) => !isClamorNum(item.number));
    }

    const q = editionSearch.trim();
    const filtered = q
      ? base.filter(
          (item) =>
            matchesSongSearch(item.originalLabel, q) ||
            matchesSongSearch(item.category, q)
        )
      : base;
    return editionCategoryFilter === 'clamor' ? filtered : filtered.slice(0, 30);
  }, [editionAnalytics, activeTab, editionCategoryFilter, editionSearch]);

  // Recorrência do Clamor estritamente da edição selecionada
  const clamorHistory = useMemo(() => {
    if (!editionAnalytics) return [];
    const today = new Date();
    today.setHours(12, 0, 0, 0);

    const clamorSongs = editionAnalytics.allSongs.filter((item) => {
      if (activeTab === '2018') return item.number >= 1 && item.number <= 56;
      if (activeTab === '2027') {
        if (clamor2027Group === 'corinhos_clamor') {
          return item.number >= 823 && item.number <= 827;
        }
        return item.number >= 1 && item.number <= 56;
      }
      if (activeTab === 'cias') return item.number >= 1 && item.number <= 13;
      return false;
    });

    return clamorSongs
      .map((item) => {
        let daysSince = Infinity;
        if (item.lastDate) {
          daysSince = Math.ceil(
            (today.getTime() - new Date(item.lastDate + 'T12:00:00').getTime()) /
              (1000 * 60 * 60 * 24)
          );
        }
        return { ...item, daysSince };
      })
      .sort((a, b) => {
        if (b.daysSince !== a.daysSince) return b.daysSince - a.daysSince;
        return a.number - b.number;
      });
  }, [editionAnalytics, activeTab, clamor2027Group]);

  // Histórico Consolidado filtrado
  const filteredConsolidated = useMemo(() => {
    const q = consolidatedSearch.trim();
    return consolidatedStats.filter((item) => {
      if (consolidatedFilter === 'sung' && item.totalCount === 0) return false;
      if (consolidatedFilter === 'both' && (!item.label2018 || !item.label2027)) return false;
      if (consolidatedFilter === 'only2018' && (!item.label2018 || item.label2027)) return false;
      if (consolidatedFilter === 'only2027' && (!item.label2027 || item.label2018)) return false;

      if (!q) return true;
      const dual = formatDualPipeFromNumbers(item.number2018, item.number2027, item.displayTitle);
      return (
        matchesSongSearch(dual, q) ||
        (item.label2018 ? matchesSongSearch(item.label2018, q) : false) ||
        (item.label2027 ? matchesSongSearch(item.label2027, q) : false)
      );
    });
  }, [consolidatedStats, consolidatedFilter, consolidatedSearch]);

  const maxEditionCount = displayedEditionRanking[0]?.count || 1;

  const renderConsolidatedSummaryText = (item: ConsolidatedMusicStat) => {
    const parts: string[] = [];
    if (item.label2018 || item.count2018 > 0) parts.push(`${item.count2018}x (2018)`);
    if (item.label2027 || item.count2027 > 0) parts.push(`${item.count2027}x (2027)`);
    if (item.countIntegrated > 0) parts.push(`${item.countIntegrated}x (Integrada)`);
    if (parts.length > 0 && (item.label2018 && item.label2027)) {
      return `${parts.join(' + ')} = ${item.totalCount} ${
        item.totalCount === 1 ? 'utilização' : 'utilizações'
      }`;
    }
    if (item.label2018) {
      return `${item.totalCount}x na Coletânea 2018 (exclusivo 2018)`;
    }
    return `${item.totalCount}x na Coletânea 2027 (novo em 2027)`;
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* Cabeçalho + Seletor de Coletânea / Visão */}
      <div className="bg-white rounded-[2.5rem] shadow-2xl p-6 sm:p-8 border border-slate-100 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shrink-0">
              <span className="material-icons text-2xl">bar_chart</span>
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                Estatísticas &amp; Histórico
              </h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
                {yearScope === 'all' ? 'Histórico Geral' : `Ciclo ${yearScope}`} • Coletânea 2018 e Coletânea 2027 independentes • Identidade musical consolidada
              </p>
            </div>
          </div>

          {/* Filtro por Período */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-100">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider px-1">
              Período:
            </span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
            />
            <span className="text-xs text-slate-400 font-bold">➔</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
            />
            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="px-2.5 py-1.5 bg-rose-50 text-rose-600 rounded-xl text-[9px] font-black uppercase"
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Abas Principais */}
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
          {(
            [
              { id: '2018', label: 'Coletânea 2018 (795)' },
              { id: '2027', label: 'Coletânea 2027 (753)' },
              { id: 'cias', label: 'CIAS (241)' },
              { id: 'avulsos', label: 'Avulsos' },
              { id: 'consolidated', label: 'Histórico Consolidado (2018 + 2027)' },
            ] as { id: RankingTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                activeTab === tab.id
                  ? tab.id === 'consolidated'
                    ? 'bg-slate-900 text-white shadow-md'
                    : tab.id === '2027'
                    ? 'bg-sky-600 text-white shadow-md'
                    : tab.id === 'cias'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : tab.id === 'avulsos'
                    ? 'bg-amber-500 text-white shadow-md'
                    : 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* KPIs independentes da Edição selecionada */}
        {editionAnalytics && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-widest block">
                Total da Edição
              </span>
              <span className="text-2xl font-black text-slate-900 leading-tight">
                {editionAnalytics.totalSongs}
              </span>
              <span className="text-[9px] font-bold text-slate-400 block mt-0.5">
                {editionAnalytics.totalExecutions} execuções no período
              </span>
            </div>

            <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-100">
              <span className="text-[8.5px] font-black text-emerald-700 uppercase tracking-widest block">
                Já Cantados
              </span>
              <span className="text-2xl font-black text-emerald-700 leading-tight">
                {editionAnalytics.playedCount}
              </span>
              <span className="text-[10px] font-black text-emerald-600 block mt-0.5">
                {formatPercent(editionAnalytics.playedPercent)}% utilizados
              </span>
            </div>

            <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-100">
              <span className="text-[8.5px] font-black text-amber-700 uppercase tracking-widest block">
                Nunca Utilizados
              </span>
              <span className="text-2xl font-black text-amber-700 leading-tight">
                {editionAnalytics.unplayedCount}
              </span>
              <span className="text-[10px] font-black text-amber-600 block mt-0.5">
                {formatPercent(editionAnalytics.unplayedPercent)}% não utilizados
              </span>
            </div>

            <div className="bg-indigo-50/70 p-4 rounded-2xl border border-indigo-100">
              <span className="text-[8.5px] font-black text-indigo-700 uppercase tracking-widest block">
                Cultos com esta Edição
              </span>
              <span className="text-2xl font-black text-indigo-700 leading-tight">
                {editionAnalytics.servicesWithEditionCount}
              </span>
              <span className="text-[9px] font-bold text-indigo-500 block mt-0.5">
                {activeTab === 'cias'
                  ? 'Estatística 100% isolada'
                  : 'Catálogo próprio • Histórico cruzado'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* CONTEÚDO DAS EDIÇÕES INDEPENDENTES (2018 / 2027 / CIAS) */}
      {editionAnalytics && (
        <>
          {/* CARD 1: MAIS CANTADOS & MENOS CANTADOS */}
          <div className="bg-white rounded-[2.5rem] shadow-2xl p-6 sm:p-10 border border-slate-100">
            <button
              onClick={() => setIsRankingExpanded(!isRankingExpanded)}
              className="w-full flex items-center justify-between text-left focus:outline-none"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500">
                  <span className="material-icons text-xl">trending_up</span>
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight uppercase">
                    {editionCategoryFilter === 'clamor'
                      ? 'Ranking do Clamor'
                      : editionCategoryFilter === 'no_clamor'
                      ? 'Ranking de Hinos (Sem Clamor)'
                      : 'Ranking de Hinos'}
                  </h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
                    Exclusivo da{' '}
                    {activeTab === '2018'
                      ? 'Coletânea 2018'
                      : activeTab === '2027'
                      ? 'Coletânea 2027'
                      : 'Coletânea CIAS'}
                  </p>
                </div>
              </div>
              <span
                className={`material-icons text-slate-300 transition-transform duration-300 ${
                  isRankingExpanded ? 'rotate-180 text-amber-500' : ''
                }`}
              >
                expand_more
              </span>
            </button>

            {isRankingExpanded && (
              <div className="mt-6 space-y-5 animate-scaleUp">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap bg-slate-100 p-1 rounded-2xl gap-1 self-start">
                    <button
                      onClick={() => setEditionCategoryFilter('all')}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                        editionCategoryFilter === 'all'
                          ? 'bg-white text-indigo-600 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Todos
                    </button>
                    <button
                      onClick={() => setEditionCategoryFilter('no_clamor')}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                        editionCategoryFilter === 'no_clamor'
                          ? 'bg-white text-emerald-600 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Sem Clamor
                    </button>
                    <button
                      onClick={() => setEditionCategoryFilter('clamor')}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                        editionCategoryFilter === 'clamor'
                          ? 'bg-white text-amber-600 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Clamor
                    </button>
                  </div>

                  <div className="relative sm:w-64">
                    <span className="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                      search
                    </span>
                    <input
                      type="text"
                      value={editionSearch}
                      onChange={(e) => setEditionSearch(e.target.value)}
                      placeholder="Filtrar nº, título ou categoria..."
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {displayedEditionRanking.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                    <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">
                      Nenhum louvor registrado nesta edição no período selecionado
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {displayedEditionRanking.map((stat, index) => (
                      <div key={stat.catalogEntryId} className="group">
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className={`shrink-0 w-9 h-9 flex items-center justify-center rounded-xl font-black text-xs ${
                                index === 0
                                  ? 'bg-indigo-600 text-white shadow-md'
                                  : index === 1
                                  ? 'bg-slate-200 text-slate-700'
                                  : index === 2
                                  ? 'bg-orange-500 text-white'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {index + 1}
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="font-black text-slate-800 truncate text-xs sm:text-sm uppercase tracking-tight block">
                                {stat.originalLabel}
                              </span>
                              <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold text-slate-400 mt-0.5">
                                <span className="uppercase">{stat.category}</span>
                                <span>•</span>
                                <span>
                                  {stat.lastDate
                                    ? `Último: ${formatDateStr(stat.lastDate)}`
                                    : 'Nunca cantado'}
                                </span>
                                {(activeTab === '2018' || activeTab === '2027') && stat.count > 0 && (
                                  <>
                                    <span>•</span>
                                    <span className="text-indigo-500">
                                      {[
                                        stat.originCounts['2018'] > 0 ? `2018: ${stat.originCounts['2018']}x` : '',
                                        stat.originCounts['2027'] > 0 ? `2027: ${stat.originCounts['2027']}x` : '',
                                        stat.originCounts.integrated > 0 ? `Integrada: ${stat.originCounts.integrated}x` : '',
                                      ]
                                        .filter(Boolean)
                                        .join(' • ')}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span
                              className={`font-black text-lg block leading-none ${
                                stat.count === 0 ? 'text-amber-600' : 'text-indigo-600'
                              }`}
                            >
                              {stat.count}
                            </span>
                            <span className="text-[8px] text-slate-400 font-black uppercase tracking-widest">
                              {stat.count === 1 ? 'vez' : 'vezes'}
                            </span>
                          </div>
                        </div>

                        <div className="relative w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              editionCategoryFilter === 'clamor'
                                ? 'bg-amber-500'
                                : editionCategoryFilter === 'no_clamor'
                                ? 'bg-emerald-500'
                                : 'bg-indigo-500'
                            }`}
                            style={{ width: `${(stat.count / maxEditionCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CARD 2: RECORRÊNCIA DO CLAMOR DA EDIÇÃO */}
          <div className="bg-white rounded-[2.5rem] shadow-2xl p-6 sm:p-10 border border-slate-100">
            <button
              onClick={() => setIsClamorExpanded(!isClamorExpanded)}
              className="w-full flex items-center justify-between text-left focus:outline-none"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-500">
                  <span className="material-icons text-xl">hourglass_empty</span>
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight uppercase">
                    Recorrência do Clamor ({activeTab === 'cias' ? 'CIAS' : activeTab})
                  </h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
                    Do que cantou há mais tempo para o mais recente
                  </p>
                </div>
              </div>
              <span
                className={`material-icons text-slate-300 transition-transform duration-300 ${
                  isClamorExpanded ? 'rotate-180 text-indigo-500' : ''
                }`}
              >
                expand_more
              </span>
            </button>

            {isClamorExpanded && (
              <div className="mt-6 space-y-4 animate-scaleUp">
                {activeTab === '2027' && (
                  <div className="flex bg-slate-100 p-1 rounded-xl gap-1 self-start w-fit">
                    <button
                      onClick={() => setClamor2027Group('clamor')}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                        clamor2027Group === 'clamor'
                          ? 'bg-white text-sky-600 shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      Clamor (1–56)
                    </button>
                    <button
                      onClick={() => setClamor2027Group('corinhos_clamor')}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                        clamor2027Group === 'corinhos_clamor'
                          ? 'bg-white text-sky-600 shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      Corinhos de Clamor (823–827)
                    </button>
                  </div>
                )}

                <div className="max-h-[55vh] overflow-y-auto pr-2 space-y-2.5 custom-scrollbar">
                  {clamorHistory.map((item, index) => {
                    const isNever = item.daysSince === Infinity;
                    return (
                      <div
                        key={item.catalogEntryId}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl border transition-all ${
                          isNever ? 'bg-amber-50/40 border-amber-100' : 'bg-white border-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`shrink-0 w-8 h-8 flex items-center justify-center rounded-xl font-black text-xs ${
                              isNever ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {index + 1}
                          </div>
                          <span className="font-bold text-slate-800 text-xs sm:text-sm uppercase tracking-tight truncate">
                            {item.originalLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 mt-2 sm:mt-0 ml-11 sm:ml-0 shrink-0">
                          {item.count > 0 && (
                            <span className="bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-lg text-[9px] font-black uppercase">
                              {item.count} {item.count === 1 ? 'vez' : 'vezes'}
                            </span>
                          )}
                          <div className="text-right">
                            <p
                              className={`text-[10px] font-black uppercase ${
                                isNever ? 'text-amber-600' : 'text-slate-700'
                              }`}
                            >
                              {isNever
                                ? 'NUNCA'
                                : `HÁ ${item.daysSince} ${item.daysSince === 1 ? 'DIA' : 'DIAS'}`}
                            </p>
                            {!isNever && (
                              <p className="text-[8px] font-bold text-slate-400 uppercase mt-0.5">
                                {formatDateStr(item.lastDate)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ABA AVULSOS */}
      {activeTab === 'avulsos' && (
        <div className="bg-white rounded-[2.5rem] shadow-2xl p-6 sm:p-10 border border-slate-100 space-y-5">
          <div>
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
              Louvores Avulsos Entoados ({avulsosStats.length})
            </h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
              Cânticos fora das numerações oficiais 2018, 2027 e CIAS
            </p>
          </div>

          {avulsosStats.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
              <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">
                Nenhum louvor avulso registrado no período
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {avulsosStats.map((item, idx) => (
                <div
                  key={item.key}
                  className="p-4 bg-slate-50/70 rounded-2xl border border-slate-100 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 font-black text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-black text-slate-800 text-xs sm:text-sm uppercase truncate">
                        {item.title}
                      </p>
                      <p className="text-[9px] font-bold text-slate-400">
                        Última vez: {formatDateStr(item.lastDate)}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-amber-500 text-white text-xs font-black shrink-0">
                    {item.count}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ABA HISTÓRICO CONSOLIDADO (2018 + 2027 POR IDENTIDADE MUSICAL COMPARTILHADA) */}
      {activeTab === 'consolidated' && (
        <div className="bg-white rounded-[2.5rem] shadow-2xl p-6 sm:p-10 border border-slate-100 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                Histórico Consolidado por Identidade Musical
              </h3>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                Soma as utilizações da mesma música entre Coletânea 2018 e Coletânea 2027 sem misturar catálogos ou percentuais
              </p>
            </div>

            <div className="relative md:w-72">
              <span className="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                search
              </span>
              <input
                type="text"
                value={consolidatedSearch}
                onChange={(e) => setConsolidatedSearch(e.target.value)}
                placeholder="Buscar nº 2018, nº 2027 ou título..."
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'sung', label: 'Cantados' },
                { id: 'both', label: 'Presentes em 2018 e 2027' },
                { id: 'only2018', label: 'Exclusivos 2018' },
                { id: 'only2027', label: 'Exclusivos 2027' },
                { id: 'all', label: 'Todos do Acervo' },
              ] as { id: ConsolidatedFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setConsolidatedFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                  consolidatedFilter === f.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-500 hover:text-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredConsolidated.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
              <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">
                Nenhuma música encontrada para este filtro
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1 custom-scrollbar">
              {filteredConsolidated.slice(0, 120).map((item) => {
                const isExpanded = Boolean(expandedMusicIds[item.musicId]);
                return (
                  <div
                    key={item.musicId}
                    className="border border-slate-200/80 rounded-2xl overflow-hidden bg-slate-50/40"
                  >
                    <button
                      onClick={() =>
                        setExpandedMusicIds((prev) => ({
                          ...prev,
                          [item.musicId]: !prev[item.musicId],
                        }))
                      }
                      className="w-full p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-slate-900 text-xs sm:text-sm uppercase tracking-tight">
                            {item.displayTitle}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900 text-white text-[9px] font-black">
                            Total: {item.totalCount}x
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                          {item.label2018 ? (
                            <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
                              2018: {item.label2018} • <strong>{item.count2018}x</strong>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-400">
                              Não consta em 2018
                            </span>
                          )}

                          {item.label2027 ? (
                            <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200">
                              2027: {item.label2027} • <strong>{item.count2027}x</strong>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-400">
                              Exclusivo 2018
                            </span>
                          )}

                          {item.countIntegrated > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Lista Integrada: <strong>{item.countIntegrated}x</strong>
                            </span>
                          )}
                        </div>

                        <p className="text-[10px] font-black text-slate-500">
                          {renderConsolidatedSummaryText(item)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        {item.lastDate && (
                          <span className="text-[9px] font-bold text-slate-400">
                            Último: {formatDateStr(item.lastDate)} (
                            {item.lastEdition === 'integrated' ? 'Integrada' : item.lastEdition})
                          </span>
                        )}
                        <span className="material-icons text-slate-400 text-lg">
                          {isExpanded ? 'expand_less' : 'expand_more'}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 border-t border-slate-200/60 bg-white space-y-2 animate-fadeIn">
                        {item.occurrences.length === 0 ? (
                          <p className="text-[10px] text-slate-400 font-bold italic py-2">
                            Nenhuma utilização registrada no período.
                          </p>
                        ) : (
                          item.occurrences.map((occ, idx) => (
                            <div
                              key={`${occ.recordId}-${idx}`}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`px-2 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${
                                    occ.edition === 'integrated'
                                      ? 'bg-emerald-600 text-white'
                                      : occ.edition === '2027'
                                      ? 'bg-sky-600 text-white'
                                      : 'bg-indigo-600 text-white'
                                  }`}
                                >
                                  {occ.edition === 'integrated' ? 'Integrada' : occ.edition}
                                </span>
                                <span className="font-bold text-slate-800 truncate">
                                  {occ.originalLabel}
                                </span>
                              </div>
                              <div className="text-right shrink-0 text-[10px] font-bold text-slate-500">
                                {formatDateStr(occ.date)} • {occ.description}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {filteredConsolidated.length > 120 && (
                <p className="text-center text-[10px] font-bold text-slate-400 py-2">
                  Mostrando os primeiros 120 resultados. Refine a busca acima para localizar qualquer música.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RankingList;
