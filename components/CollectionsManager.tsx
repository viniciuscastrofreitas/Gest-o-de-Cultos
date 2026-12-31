import React, { useState, useMemo } from 'react';
import { isGroupHeaderOrMarker } from '../utils/praiseCategories';
import {
  CATALOG_2018,
  CATALOG_2027,
  CATEGORIES_2018,
  CATEGORIES_2027,
  CIAS_CATEGORIES,
  CIAS_CATALOG_LIST,
  compareSongsByNumber,
  extractCustomAvulsosFromCollection,
  formatEditionSongDisplay,
  getCanonicalSongKey,
  getEditionEntryByNumber,
  matchesEditionItemSearch,
  matchesSongSearch,
  normalizePraiseText,
} from '../utils/praiseCatalog';
import { AppDialogModal } from './AppDialogModal';

interface Props {
  praiseCollection: string[];
  setPraiseCollection: (newList: string[]) => void;
  praiseCollection2027?: string[];
  setPraiseCollection2027?: (newList: string[]) => void;
  onRenameSongInHistory: (oldName: string, newName: string) => void;
  onAddSong?: (newSong: string) => void;
  onDeleteSongFromCollection?: (songName: string) => void;
}

type ManagerScope = 'all' | '2018' | '2027' | 'cias' | 'avulsos';

const CollectionsManager: React.FC<Props> = ({
  praiseCollection,
  setPraiseCollection,
  onRenameSongInHistory,
  onAddSong,
  onDeleteSongFromCollection,
}) => {
  const [scope, setScope] = useState<ManagerScope>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingSongKey, setEditingSongKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  // Estado para cadastro de Louvores Avulsos dedicado
  const [showAddAvulso, setShowAddAvulso] = useState(false);
  const [avulsoName, setAvulsoName] = useState('');
  const [useAvulsoPrefix, setUseAvulsoPrefix] = useState(false);

  // Notificação toast temporária
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [dialog, setDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: 'default' | 'danger' | 'success' | 'warning';
    onConfirm: () => void;
    onCancel?: () => void;
  } | null>(null);

  const [is2018Expanded, setIs2018Expanded] = useState(true);
  const [is2027Expanded, setIs2027Expanded] = useState(true);
  const [isCiasExpanded, setIsCiasExpanded] = useState(true);
  const [isAvulsosExpanded, setIsAvulsosExpanded] = useState(true);

  const [expanded2018Cats, setExpanded2018Cats] = useState<Record<string, boolean>>({});
  const [expanded2027Cats, setExpanded2027Cats] = useState<Record<string, boolean>>({});
  const [expandedCiasCats, setExpandedCiasCats] = useState<Record<string, boolean>>({});

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  // Agrupamento independente da Coletânea 2018 (795 hinos)
  const grouped2018 = useMemo(() => {
    const groups: Record<string, typeof CATALOG_2018> = {};
    CATEGORIES_2018.forEach((c) => (groups[c.name] = []));

    let totalFiltered = 0;
    for (const item of CATALOG_2018) {
      if (searchTerm.trim() && !matchesEditionItemSearch(item, searchTerm)) continue;
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
      totalFiltered++;
    }
    return { groups, totalFiltered };
  }, [searchTerm]);

  // Agrupamento independente da Coletânea 2027 (753 hinos)
  const grouped2027 = useMemo(() => {
    const groups: Record<string, typeof CATALOG_2027> = {};
    CATEGORIES_2027.forEach((c) => (groups[c.name] = []));

    let totalFiltered = 0;
    for (const item of CATALOG_2027) {
      if (searchTerm.trim() && !matchesEditionItemSearch(item, searchTerm)) continue;
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
      totalFiltered++;
    }
    return { groups, totalFiltered };
  }, [searchTerm]);

  // Agrupamento CIAS (241 hinos)
  const groupedCias = useMemo(() => {
    const groups: Record<string, string[]> = {};
    CIAS_CATEGORIES.forEach((c) => (groups[c.name] = []));

    let totalFiltered = 0;
    for (const rawSong of CIAS_CATALOG_LIST) {
      if (searchTerm.trim() && !matchesSongSearch(rawSong, searchTerm)) continue;
      const m = rawSong.match(/^\(CIAS\)\s*(\d+)/i);
      const num = m ? parseInt(m[1], 10) : null;
      if (num !== null) {
        const cat = CIAS_CATEGORIES.find((c) => num >= c.min && num <= c.max);
        if (cat) {
          groups[cat.name].push(rawSong);
          totalFiltered++;
        }
      }
    }
    return { groups, totalFiltered };
  }, [searchTerm]);

  // Avulsos personalizados adicionados pela igreja
  const customAvulsos = useMemo(() => {
    const all = extractCustomAvulsosFromCollection(praiseCollection);
    return all.filter((s) => !searchTerm.trim() || matchesSongSearch(s, searchTerm));
  }, [praiseCollection, searchTerm]);

  // Exclusivos de 2018 (preservados para consulta rápida)
  const preserved2018Count = useMemo(
    () => CATALOG_2018.filter((e) => e.number !== 0 && e.otherEditionNumber === null).length,
    []
  );

  // Exclusivos de 2027
  const new2027Count = useMemo(
    () => CATALOG_2027.filter((e) => e.otherEditionNumber === null).length,
    []
  );

  const handleStartEditAvulso = (song: string) => {
    setEditingSongKey(song);
    setEditValue(song);
  };

  const handleSaveEditAvulso = () => {
    if (!editingSongKey || !editValue.trim()) return;
    const oldName = editingSongKey;
    const newName = editValue.trim();
    if (oldName === newName) {
      setEditingSongKey(null);
      return;
    }

    if (isGroupHeaderOrMarker(newName)) {
      showToast('Nomes como "GRUPO DE..." são organizadores de lista e não devem ser usados em louvores.', 'error');
      return;
    }

    const oldNorm = normalizePraiseText(oldName);
    const updatedList = praiseCollection.map((item) =>
      item === oldName || normalizePraiseText(item) === oldNorm ? newName : item
    );
    setPraiseCollection(updatedList.sort(compareSongsByNumber));
    setEditingSongKey(null);

    setDialog({
      open: true,
      title: 'Atualizar no Histórico?',
      message: `Deseja atualizar o nome "${oldName}" para "${newName}" em todo o histórico de cultos?`,
      confirmLabel: 'Atualizar Tudo',
      cancelLabel: 'Só na Coletânea',
      tone: 'default',
      onConfirm: () => {
        onRenameSongInHistory(oldName, newName);
        showToast(`Louvor avulso atualizado para "${newName}" no catálogo e no histórico!`);
      },
      onCancel: () => {
        showToast(`Louvor avulso atualizado para "${newName}" na coletânea!`);
      },
    });
  };

  const handleAddAvulsoSong = () => {
    const raw = avulsoName.trim();
    if (!raw) return;

    if (isGroupHeaderOrMarker(raw)) {
      showToast('Nomes como "GRUPO DE SENHORAS/JOVENS" são divisores de lista e não louvores avulsos.', 'error');
      return;
    }

    const finalName = useAvulsoPrefix && !raw.toUpperCase().startsWith('(AVULSO)')
      ? `(AVULSO) ${raw}`
      : raw;

    const targetKey = getCanonicalSongKey(finalName);
    if (
      praiseCollection.some(
        (s) => s.toLowerCase() === finalName.toLowerCase() || getCanonicalSongKey(s) === targetKey
      )
    ) {
      showToast(`O louvor "${finalName}" já está cadastrado na coletânea.`, 'error');
      return;
    }

    if (onAddSong) {
      onAddSong(finalName);
    } else {
      setPraiseCollection([...praiseCollection, finalName].sort(compareSongsByNumber));
    }

    setAvulsoName('');
    setShowAddAvulso(false);
    showToast(`Louvor avulso "${finalName}" cadastrado com sucesso! Já disponível nos cultos.`);
  };

  const handleDeleteAvulso = (songName: string) => {
    setDialog({
      open: true,
      title: 'Remover Louvor Avulso?',
      message: `Deseja remover "${songName}" do catálogo de louvores avulsos?`,
      confirmLabel: 'Remover',
      tone: 'danger',
      onConfirm: () => {
        if (onDeleteSongFromCollection) {
          onDeleteSongFromCollection(songName);
        } else {
          setPraiseCollection(praiseCollection.filter((s) => s !== songName));
        }
        showToast(`"${songName}" removido dos avulsos.`);
      },
    });
  };

  const show2018 = scope === 'all' || scope === '2018';
  const show2027 = scope === 'all' || scope === '2027';
  const showCias = scope === 'all' || scope === 'cias';
  const showAvulsos = scope === 'all' || scope === 'avulsos';

  return (
    <div className="space-y-6 animate-fadeIn pb-20 relative">
      {/* Toast de Feedback */}
      {feedbackMsg && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border animate-bounce ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-900 text-emerald-100 border-emerald-500'
              : 'bg-rose-900 text-rose-100 border-rose-500'
          }`}
        >
          <span className="material-icons text-lg">
            {feedbackMsg.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <p className="text-xs font-bold">{feedbackMsg.text}</p>
        </div>
      )}

      {/* Header Principal */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 px-1">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-3 tracking-tight">
            Gerenciar Coletâneas
          </h2>
          <p className="text-[10px] text-slate-400 font-black mt-1 uppercase tracking-[0.2em]">
            Coletânea 2018 e Coletânea 2027 independentes • CIAS e Avulsos
          </p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <span className="material-icons absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 text-sm">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar nº ou título em qualquer edição..."
              className="w-full pl-11 pr-4 py-4 bg-white border border-slate-100 rounded-2xl text-slate-900 outline-none focus:border-indigo-500 shadow-2xl text-xs font-bold"
            />
          </div>
          <button
            onClick={() => {
              setScope('avulsos');
              setIsAvulsosExpanded(true);
              setShowAddAvulso(true);
            }}
            className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-4 rounded-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-1.5 shrink-0 font-black text-[10px] uppercase tracking-wider"
            title="Cadastrar louvor avulso"
          >
            <span className="material-icons text-lg">add</span>
            <span className="hidden sm:inline">Avulso</span>
          </button>
        </div>
      </div>

      {/* Resumo + Abas de Filtro por Edição */}
      <div className="bg-slate-800/80 border border-white/10 rounded-3xl p-2 flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', label: 'Todas as Edições' },
            { id: '2018', label: `Coletânea 2018 (${CATALOG_2018.length})` },
            { id: '2027', label: `Coletânea 2027 (${CATALOG_2027.length})` },
            { id: 'cias', label: `CIAS (${CIAS_CATALOG_LIST.length})` },
            { id: 'avulsos', label: `Avulsos (${customAvulsos.length})` },
          ] as { id: ManagerScope; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setScope(tab.id)}
            className={`px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all ${
              scope === tab.id
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid das Coletâneas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* SEÇÃO 1: COLETÂNEA 2018 INDEPENDENTE */}
        {show2018 && (
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl overflow-hidden flex flex-col">
            <button
              onClick={() => setIs2018Expanded(!is2018Expanded)}
              className="w-full p-7 flex justify-between items-center bg-slate-50 hover:bg-slate-100 transition-colors border-b border-slate-100"
            >
              <div className="flex items-center gap-4">
                <span
                  className={`material-icons text-indigo-600 transition-transform duration-300 ${
                    is2018Expanded ? '' : '-rotate-90'
                  }`}
                >
                  keyboard_arrow_down
                </span>
                <div className="text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-slate-900 uppercase tracking-[0.15em] text-xs">
                      Coletânea 2018
                    </h3>
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-700 text-[9px] font-black">
                      {grouped2018.totalFiltered} / {CATALOG_2018.length}
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 font-bold mt-0.5">
                    12 categorias originais • {preserved2018Count} exclusivos preservados
                  </p>
                </div>
              </div>
            </button>

            {is2018Expanded && (
              <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto custom-scrollbar">
                {CATEGORIES_2018.map((cat) => {
                  const items = grouped2018.groups[cat.name] || [];
                  const isOpen = Boolean(expanded2018Cats[cat.name] || searchTerm.trim());
                  return (
                    <div key={cat.name} className="border border-slate-100 rounded-3xl overflow-hidden">
                      <button
                        onClick={() =>
                          setExpanded2018Cats({
                            ...expanded2018Cats,
                            [cat.name]: !expanded2018Cats[cat.name],
                          })
                        }
                        className={`w-full px-5 py-4 flex justify-between items-center transition-colors ${
                          isOpen ? 'bg-slate-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-col items-start">
                          <span
                            className={`text-[10px] font-black tracking-widest text-left pr-4 ${
                              isOpen ? 'text-indigo-600' : 'text-slate-600'
                            }`}
                          >
                            {cat.name}{' '}
                            <span className="text-slate-400 font-bold">
                              ({cat.min === 0 ? '00' : `${cat.min}–${cat.max}`})
                            </span>
                          </span>
                          <span className="text-[8px] font-black text-slate-400 uppercase mt-0.5">
                            {items.length} hinos
                          </span>
                        </div>
                        <span className="material-icons text-slate-300 text-xl">
                          {isOpen ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="p-3.5 grid gap-2 animate-fadeIn bg-slate-50/50">
                          {items.length > 0 ? (
                            items.map((item) => {
                              const isExclusive2018 =
                                item.number !== 0 && item.otherEditionNumber === null;
                              const eq27 =
                                item.otherEditionNumber !== null
                                  ? getEditionEntryByNumber('2027', item.otherEditionNumber)
                                  : null;
                              return (
                                <div
                                  key={item.catalogEntryId}
                                  className="flex items-center justify-between gap-2 p-3 bg-white border border-slate-100 rounded-xl"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="font-bold text-slate-700 text-[11px] uppercase tracking-tight truncate">
                                      {item.originalLabel}
                                    </p>
                                    {eq27 && (
                                      <p className="text-[9px] font-semibold text-slate-400 truncate mt-0.5">
                                        Equivalente na 2027: nº {eq27.number} ({eq27.title})
                                      </p>
                                    )}
                                  </div>
                                  {isExclusive2018 ? (
                                    <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                                      Exclusivo 2018
                                    </span>
                                  ) : item.otherEditionNumber !== null ? (
                                    <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                                      2027: nº {item.otherEditionNumber}
                                    </span>
                                  ) : null}
                                </div>
                              );
                            })
                          ) : (
                            <p className="py-4 text-center text-[9px] font-black text-slate-300 uppercase tracking-widest">
                              Nenhum hino nesta categoria
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SEÇÃO 2: COLETÂNEA 2027 INDEPENDENTE (23 CATEGORIAS TEMÁTICAS) */}
        {show2027 && (
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl overflow-hidden flex flex-col">
            <button
              onClick={() => setIs2027Expanded(!is2027Expanded)}
              className="w-full p-7 flex justify-between items-center bg-slate-50 hover:bg-slate-100 transition-colors border-b border-slate-100"
            >
              <div className="flex items-center gap-4">
                <span
                  className={`material-icons text-sky-600 transition-transform duration-300 ${
                    is2027Expanded ? '' : '-rotate-90'
                  }`}
                >
                  keyboard_arrow_down
                </span>
                <div className="text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-slate-900 uppercase tracking-[0.15em] text-xs">
                      Coletânea 2027
                    </h3>
                    <span className="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-700 text-[9px] font-black">
                      {grouped2027.totalFiltered} / {CATALOG_2027.length}
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 font-bold mt-0.5">
                    23 categorias temáticas próprias • {new2027Count} novos hinos
                  </p>
                </div>
              </div>
            </button>

            {is2027Expanded && (
              <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto custom-scrollbar">
                {CATEGORIES_2027.map((cat) => {
                  const items = grouped2027.groups[cat.name] || [];
                  const isOpen = Boolean(expanded2027Cats[cat.name] || searchTerm.trim());
                  return (
                    <div key={cat.name} className="border border-slate-100 rounded-3xl overflow-hidden">
                      <button
                        onClick={() =>
                          setExpanded2027Cats({
                            ...expanded2027Cats,
                            [cat.name]: !expanded2027Cats[cat.name],
                          })
                        }
                        className={`w-full px-5 py-4 flex justify-between items-center transition-colors ${
                          isOpen ? 'bg-slate-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-col items-start">
                          <span
                            className={`text-[10px] font-black tracking-widest text-left pr-4 uppercase ${
                              isOpen ? 'text-sky-700' : 'text-slate-600'
                            }`}
                          >
                            {cat.name}{' '}
                            <span className="text-slate-400 font-bold">
                              ({cat.min}–{cat.max})
                            </span>
                          </span>
                          <span className="text-[8px] font-black text-slate-400 uppercase mt-0.5">
                            {items.length} hinos
                          </span>
                        </div>
                        <span className="material-icons text-slate-300 text-xl">
                          {isOpen ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="p-3.5 grid gap-2 animate-fadeIn bg-slate-50/50">
                          {items.length > 0 ? (
                            items.map((item) => {
                              const isNew2027 = item.otherEditionNumber === null;
                              const eq18 =
                                item.otherEditionNumber !== null
                                  ? getEditionEntryByNumber('2018', item.otherEditionNumber)
                                  : null;
                              return (
                                <div
                                  key={item.catalogEntryId}
                                  className="flex items-center justify-between gap-2 p-3 bg-white border border-slate-100 rounded-xl"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="font-bold text-slate-700 text-[11px] uppercase tracking-tight truncate">
                                      {item.originalLabel}
                                    </p>
                                    {eq18 && (
                                      <p className="text-[9px] font-semibold text-slate-400 truncate mt-0.5">
                                        Equivalente na 2018: nº {eq18.number} ({eq18.title})
                                      </p>
                                    )}
                                  </div>
                                  {isNew2027 ? (
                                    <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                      Novo 2027
                                    </span>
                                  ) : (
                                    <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 shrink-0">
                                      2018: nº {item.otherEditionNumber}
                                    </span>
                                  )}
                                </div>
                              );
                            })
                          ) : (
                            <p className="py-4 text-center text-[9px] font-black text-slate-300 uppercase tracking-widest">
                              Nenhum hino nesta categoria
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SEÇÃO 3: COLETÂNEA CIAS (INALTERADA) */}
        {showCias && (
          <div
            className={`bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl overflow-hidden flex flex-col ${
              scope === 'cias' ? 'md:col-span-2' : ''
            }`}
          >
            <button
              onClick={() => setIsCiasExpanded(!isCiasExpanded)}
              className="w-full p-7 flex justify-between items-center bg-slate-50 hover:bg-slate-100 transition-colors border-b border-slate-100"
            >
              <div className="flex items-center gap-4">
                <span
                  className={`material-icons text-emerald-600 transition-transform duration-300 ${
                    isCiasExpanded ? '' : '-rotate-90'
                  }`}
                >
                  keyboard_arrow_down
                </span>
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <h3 className="font-black text-slate-900 uppercase tracking-[0.15em] text-xs">
                      Coletânea CIAS
                    </h3>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-700 text-[9px] font-black">
                      {groupedCias.totalFiltered} / {CIAS_CATALOG_LIST.length}
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 font-bold mt-0.5">
                    Crianças, Intermediários e Adolescentes • Numeração própria
                  </p>
                </div>
              </div>
            </button>

            {isCiasExpanded && (
              <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar">
                {CIAS_CATEGORIES.map((cat) => {
                  const items = groupedCias.groups[cat.name] || [];
                  const isOpen = Boolean(expandedCiasCats[cat.name] || searchTerm.trim());
                  return (
                    <div key={cat.name} className="border border-slate-100 rounded-3xl overflow-hidden">
                      <button
                        onClick={() =>
                          setExpandedCiasCats({
                            ...expandedCiasCats,
                            [cat.name]: !expandedCiasCats[cat.name],
                          })
                        }
                        className={`w-full px-5 py-4 flex justify-between items-center transition-colors ${
                          isOpen ? 'bg-slate-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-col items-start">
                          <span
                            className={`text-[10px] font-black tracking-widest text-left pr-4 ${
                              isOpen ? 'text-emerald-600' : 'text-slate-600'
                            }`}
                          >
                            {cat.name}{' '}
                            <span className="text-slate-400 font-bold">
                              ({cat.min}–{cat.max})
                            </span>
                          </span>
                          <span className="text-[8px] font-black text-slate-400 uppercase mt-0.5">
                            {items.length} hinos
                          </span>
                        </div>
                        <span className="material-icons text-slate-300 text-xl">
                          {isOpen ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="p-3.5 grid gap-2 animate-fadeIn bg-slate-50/50">
                          {items.length > 0 ? (
                            items.map((song) => (
                              <div
                                key={song}
                                className="p-3 bg-white border border-slate-100 rounded-xl font-bold text-slate-700 text-[11px] uppercase tracking-tight"
                              >
                                {song}
                              </div>
                            ))
                          ) : (
                            <p className="py-4 text-center text-[9px] font-black text-slate-300 uppercase tracking-widest">
                              Nenhum hino nesta categoria
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SEÇÃO 4: LOUVORES AVULSOS PERSONALIZADOS */}
        {showAvulsos && (
          <div
            className={`bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl overflow-hidden flex flex-col ${
              scope === 'all' || scope === 'avulsos' ? 'md:col-span-2' : ''
            }`}
          >
            <div className="w-full p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 border-b border-slate-100">
              <button
                onClick={() => setIsAvulsosExpanded(!isAvulsosExpanded)}
                className="flex items-center gap-4 text-left group"
              >
                <span
                  className={`material-icons text-amber-600 transition-transform duration-300 ${
                    isAvulsosExpanded ? '' : '-rotate-90'
                  }`}
                >
                  keyboard_arrow_down
                </span>
                <div>
                  <h3 className="font-black text-slate-900 uppercase tracking-[0.15em] text-xs">
                    Louvores Avulsos Personalizados{' '}
                    <span className="text-amber-600 font-extrabold">({customAvulsos.length})</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                    Cadastre louvores extras fora das coletâneas oficiais 2018, 2027 e CIAS
                  </p>
                </div>
              </button>

              <button
                onClick={() => {
                  setIsAvulsosExpanded(true);
                  setShowAddAvulso(true);
                }}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white rounded-xl text-[11px] font-black uppercase tracking-wider shadow-md hover:shadow-lg transition-all flex items-center gap-2 self-stretch sm:self-auto justify-center"
              >
                <span className="material-icons text-base">library_add</span>
                + Adicionar Louvor Avulso
              </button>
            </div>

            {showAddAvulso && (
              <div className="p-6 bg-gradient-to-br from-amber-50/70 to-orange-50/30 border-b border-amber-200/60 animate-scaleUp">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <span className="material-icons text-amber-600 text-lg">queue_music</span>
                    <h4 className="text-xs font-black text-amber-900 uppercase tracking-widest">
                      Cadastrar Louvor Avulso
                    </h4>
                  </div>
                  <button
                    onClick={() => setShowAddAvulso(false)}
                    className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                    title="Fechar"
                  >
                    <span className="material-icons text-sm">close</span>
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Ex: BONDADE DE DEUS ou PORQUE ELE VIVE"
                      className="flex-1 px-5 py-3.5 bg-white border border-amber-200 rounded-2xl font-bold text-sm outline-none focus:border-amber-500 text-slate-900 shadow-xs"
                      value={avulsoName}
                      onChange={(e) => setAvulsoName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddAvulsoSong();
                        if (e.key === 'Escape') setShowAddAvulso(false);
                      }}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={handleAddAvulsoSong}
                        className="flex-1 sm:flex-none px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-wider shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5"
                      >
                        <span className="material-icons text-sm">check</span>
                        Salvar Avulso
                      </button>
                      <button
                        onClick={() => setShowAddAvulso(false)}
                        className="px-4 py-3.5 bg-white hover:bg-slate-100 text-slate-600 rounded-2xl font-bold text-xs border border-slate-200 active:scale-95 transition-all"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={useAvulsoPrefix}
                        onChange={(e) => setUseAvulsoPrefix(e.target.checked)}
                        className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 border-slate-300"
                      />
                      <span>
                        Incluir prefixo <span className="font-mono text-amber-700 font-extrabold">(AVULSO)</span> no início
                      </span>
                    </label>
                    {avulsoName.trim() && (
                      <span className="text-[10px] font-mono text-slate-400 italic">
                        Como ficará:{' '}
                        <span className="text-amber-800 font-bold">
                          {useAvulsoPrefix && !avulsoName.toUpperCase().startsWith('(AVULSO)')
                            ? `(AVULSO) ${avulsoName.trim()}`
                            : avulsoName.trim()}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {isAvulsosExpanded && (
              <div className="p-6 sm:p-8">
                {customAvulsos.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[45vh] overflow-y-auto custom-scrollbar">
                    {customAvulsos.map((song) => (
                      <div
                        key={song}
                        className="group flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl hover:shadow-sm transition-all"
                      >
                        <div className="flex-1 min-w-0">
                          {editingSongKey === song ? (
                            <div className="flex gap-2">
                              <input
                                autoFocus
                                type="text"
                                className="flex-1 px-3 py-1.5 bg-slate-50 border border-indigo-500 rounded-lg font-bold text-xs text-slate-900 outline-none"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveEditAvulso();
                                  if (e.key === 'Escape') setEditingSongKey(null);
                                }}
                              />
                              <button
                                onClick={handleSaveEditAvulso}
                                className="bg-emerald-500 text-white p-1.5 rounded-lg active:scale-90"
                              >
                                <span className="material-icons text-sm">check</span>
                              </button>
                              <button
                                onClick={() => setEditingSongKey(null)}
                                className="bg-slate-200 text-slate-500 p-1.5 rounded-lg active:scale-90"
                              >
                                <span className="material-icons text-sm">close</span>
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-700 text-[11px] uppercase tracking-tight truncate">
                                {formatEditionSongDisplay(song, '2018')}
                              </span>
                              <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                                <button
                                  onClick={() => handleStartEditAvulso(song)}
                                  className="p-1.5 text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                  title="Editar nome"
                                >
                                  <span className="material-icons text-base">edit</span>
                                </button>
                                <button
                                  onClick={() => handleDeleteAvulso(song)}
                                  className="p-1.5 text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Remover avulso"
                                >
                                  <span className="material-icons text-base">delete</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 p-6">
                    <span className="material-icons text-4xl text-amber-400 mb-2">library_music</span>
                    <p className="text-xs font-black text-slate-700 uppercase tracking-widest mb-1">
                      Nenhum Louvor Avulso Personalizado
                    </p>
                    <p className="text-[11px] text-slate-400 font-medium mb-4 max-w-sm mx-auto">
                      Cadastre louvores avulsos com antecedência para que fiquem disponíveis na lista de sugestões ao criar o culto.
                    </p>
                    <button
                      onClick={() => setShowAddAvulso(true)}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md active:scale-95 transition-all inline-flex items-center gap-2"
                    >
                      <span className="material-icons text-base">add</span>
                      Cadastrar Louvor Avulso
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <AppDialogModal
        open={Boolean(dialog?.open)}
        mode="confirm"
        title={dialog?.title || ''}
        message={dialog?.message || ''}
        confirmLabel={dialog?.confirmLabel}
        cancelLabel={dialog?.cancelLabel}
        tone={dialog?.tone}
        onConfirm={() => {
          const action = dialog?.onConfirm;
          setDialog(null);
          action?.();
        }}
        onCancel={() => {
          const action = dialog?.onCancel;
          setDialog(null);
          action?.();
        }}
      />
    </div>
  );
};

export default CollectionsManager;
