import React, { useState, useMemo, useEffect } from 'react';
import {
  ServiceDraft,
  ServiceRecord,
  ServiceSongEntry,
  SongStats,
} from '../types';
import { isGroupHeaderOrMarker } from '../utils/praiseCategories';
import {
  CATEGORIES_2018,
  CATEGORIES_2027,
  CIAS_CATALOG_LIST,
  extractCustomAvulsosFromCollection,
  formatDualPipeDisplay,
  getCategoryCias,
  getIntegratedItemSearchScore,
  INTEGRATED_MUSIC_CATALOG,
  matchesIntegratedItemSearch,
  normalizePraiseText,
  resolveRecordSongUsages,
  resolveSongEntryFromText,
} from '../utils/praiseCatalog';
import { DAY_NAMES_SHORT, DAY_NAMES_FULL, parseLocalDate, normalizeServiceDescription } from '../utils/dateUtils';
import ScriptureInput from './ScriptureInput';

const Label = ({ children }: { children?: React.ReactNode }) => (
  <label className="text-[10px] md:text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3 text-center md:text-left">{children}</label>
);

const FormInput = ({ children, className = "" }: { children?: React.ReactNode, className?: string }) => (
  <div className={`bg-slate-50 border border-slate-200 rounded-2xl px-4 py-1 shadow-sm transition-all focus-within:shadow-md focus-within:bg-white focus-within:border-indigo-500/50 ${className}`}>
    {children}
  </div>
);

interface SelectedGateWorker {
  name: string;
  isAlpendre: boolean;
}

interface Props {
  onSave: (record: Omit<ServiceRecord, 'id'>) => void;
  history: ServiceRecord[];
  songStats: Record<string, SongStats>;
  fullSongList: string[];
  praiseCollection2027?: string[];
  customSongs?: string[];
  workers: string[];
  onRegisterNewSong: (song: string) => void;
  draft: ServiceDraft;
  setDraft: React.Dispatch<React.SetStateAction<ServiceDraft>>;
  editingId: string | null;
  onCancelEdit: () => void;
}

type PickerFilterMode = 'all' | 'cat2018' | 'cat2027' | 'cias' | 'avulsos';

interface PickerCandidate {
  id: string;
  displayLabel: string;
  subInfo?: string;
  originTag: string;
  originTagClass: string;
  entry: ServiceSongEntry;
  score: number;
  sortNum: number;
}

const ServiceForm: React.FC<Props> = ({
  onSave,
  history,
  fullSongList,
  customSongs = [],
  workers,
  onRegisterNewSong,
  draft,
  setDraft,
  editingId,
}) => {
  const [filterMode, setFilterMode] = useState<PickerFilterMode>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [pendingSong, setPendingSong] = useState<{
    entry: ServiceSongEntry;
    diff: number | null;
    lastDate: string | null;
    yearCount: number;
    referenceYear: number;
    consolidatedCount: number;
    occurrences: { date: string; edition: string }[];
  } | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [selectedGateWorkers, setSelectedGateWorkers] = useState<SelectedGateWorker[]>([]);

  const dayOfWeekNames = DAY_NAMES_SHORT;
  const fullDayNames = DAY_NAMES_FULL;

  const dateInfo = useMemo(() => {
    const d = parseLocalDate(draft.date) || new Date();
    const dayIndex = d.getDay();
    let specialName = null;
    let specialColor = '';
    let specialEmoji = '';
    let specialBg = '';
    let specialBorder = '';
    let specialTextColor = '';

    if (dayIndex === 1) {
      specialName = 'Glorificação';
      specialColor = 'bg-indigo-600';
      specialEmoji = '🎤';
      specialBg = 'bg-indigo-50/80';
      specialBorder = 'border-indigo-100';
      specialTextColor = 'text-indigo-700';
    } else if (dayIndex === 3) {
      specialName = 'Senhoras';
      specialColor = 'bg-rose-500';
      specialEmoji = '🌸';
      specialBg = 'bg-rose-50/80';
      specialBorder = 'border-rose-100';
      specialTextColor = 'text-rose-700';
    } else if (dayIndex === 4) {
      specialName = 'Oração';
      specialColor = 'bg-amber-500';
      specialEmoji = '🙏';
      specialBg = 'bg-amber-50/80';
      specialBorder = 'border-amber-100';
      specialTextColor = 'text-amber-700';
    }

    return {
      name: dayOfWeekNames[dayIndex],
      fullName: fullDayNames[dayIndex],
      isSunday: dayIndex === 0,
      isMonday: dayIndex === 1,
      isWednesday: dayIndex === 3,
      isThursday: dayIndex === 4,
      specialName,
      specialColor,
      specialEmoji,
      specialBg,
      specialBorder,
      specialTextColor,
    };
  }, [draft.date]);

  useEffect(() => {
    if (draft.roles.gate) {
      const parts = draft.roles.gate.split(', ');
      const workersList = parts.map(part => {
        const isAlpendre = part.endsWith(' (Alpendre)');
        const name = isAlpendre ? part.replace(' (Alpendre)', '') : part;
        return { name, isAlpendre };
      });
      setSelectedGateWorkers(workersList);
    } else {
      setSelectedGateWorkers([]);
    }
  }, [draft.roles.gate, editingId]);

  useEffect(() => {
    const expectedDesc = normalizeServiceDescription(draft.date, draft.description);
    if (expectedDesc && expectedDesc !== draft.description) {
      setDraft(prev => ({ ...prev, description: expectedDesc }));
    }
  }, [draft.date, draft.description, editingId]);

  const activeCategories = useMemo(() => {
    if (filterMode === 'cat2018') return CATEGORIES_2018;
    if (filterMode === 'cat2027') return CATEGORIES_2027;
    return [];
  }, [filterMode]);

  const customAvulsosList = useMemo(
    () => extractCustomAvulsosFromCollection(fullSongList, customSongs),
    [fullSongList, customSongs]
  );

  const referenceYear = useMemo(() => {
    const parsed = parseInt((draft.date || '').slice(0, 4), 10);
    return !isNaN(parsed) ? parsed : new Date().getFullYear();
  }, [draft.date]);

  const referenceDateObj = useMemo(() => {
    const parsed = parseLocalDate(draft.date);
    const d = parsed ? new Date(parsed) : new Date();
    d.setHours(12, 0, 0, 0);
    return d;
  }, [draft.date]);

  // Mapa consolidado do ano do culto selecionado no formulário (cruzando 2018, 2027 e listas integradas)
  const usageLookup = useMemo(() => {
    const byMusicId = new Map<string, { date: string; edition: string }[]>();
    const yearPrefix = `${referenceYear}-`;

    history.forEach(record => {
      if (!record.date || !record.date.startsWith(yearPrefix)) return;
      if (editingId && record.id === editingId) return;
      const usages = resolveRecordSongUsages(record);
      usages.forEach(u => {
        if (u.edition === 'group') return;
        const prevMus = byMusicId.get(u.musicId) || [];
        prevMus.push({ date: record.date, edition: u.edition });
        byMusicId.set(u.musicId, prevMus);
      });
    });

    byMusicId.forEach(list => list.sort((a, b) => b.date.localeCompare(a.date)));

    return { byMusicId };
  }, [history, referenceYear, editingId]);

  const updateRole = (role: keyof typeof draft.roles, name: string) => {
    setDraft(prev => ({ ...prev, roles: { ...prev.roles, [role]: name } }));
  };

  const updateAttendance = (field: keyof typeof draft.attendance, val: string) => {
    const num = parseInt(val) || 0;
    setDraft(prev => ({
      ...prev,
      attendance: { ...prev.attendance, [field]: num },
    }));
  };

  const propheticEligibleWorkers = useMemo(() => {
    return workers.filter((w) => {
      const norm = w
        .trim()
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return !norm.includes('VISITANTE') && !norm.includes('TRANSMISSAO');
    });
  }, [workers]);

  const setHasSpiritualGifts = (hasGifts: boolean | undefined) => {
    setDraft(prev => ({
      ...prev,
      spiritualGifts:
        hasGifts === undefined
          ? undefined
          : hasGifts
          ? { hasGifts: true, count: Math.max(1, prev.spiritualGifts?.count || 1) }
          : { hasGifts: false, count: 0 },
    }));
  };

  const setSpiritualGiftsCount = (rawVal: number) => {
    const safe = Number.isFinite(rawVal) ? Math.max(1, Math.floor(rawVal)) : 1;
    setDraft(prev => ({
      ...prev,
      spiritualGifts: { hasGifts: true, count: safe },
    }));
  };

  const totals = useMemo(() => {
    const att = draft.attendance || {};
    if (draft.description === 'EBD') {
      const totalMembers = (att.ebdMembersAdult || 0) + (att.ebdMembersCias || 0);
      const totalVisitors = (att.ebdVisitorsAdult || 0) + (att.ebdVisitorsCias || 0);
      return {
        totalMembers,
        totalVisitors,
        grandTotal: totalMembers + totalVisitors,
      };
    } else {
      const members = att.members || 0;
      const visitors = att.visitors || 0;
      return {
        totalMembers: members,
        totalVisitors: visitors,
        grandTotal: members + visitors,
      };
    }
  }, [draft.attendance, draft.description]);

  const handleAddGateWorker = (name: string) => {
    if (!name || selectedGateWorkers.some(w => w.name === name)) return;
    const newList = [...selectedGateWorkers, { name, isAlpendre: false }];
    setSelectedGateWorkers(newList);
    syncGateString(newList);
  };

  const handleRemoveGateWorker = (name: string) => {
    const newList = selectedGateWorkers.filter(w => w.name !== name);
    setSelectedGateWorkers(newList);
    syncGateString(newList);
  };

  const handleToggleAlpendre = (name: string) => {
    const newList = selectedGateWorkers.map(w => (w.name === name ? { ...w, isAlpendre: !w.isAlpendre } : w));
    setSelectedGateWorkers(newList);
    syncGateString(newList);
  };

  const syncGateString = (list: SelectedGateWorker[]) => {
    const gateStr = list.map(w => (w.isAlpendre ? `${w.name} (Alpendre)` : w.name)).join(', ');
    updateRole('gate', gateStr);
  };

  const handleSelectFilterMode = (mode: PickerFilterMode) => {
    setFilterMode(mode);
    setSelectedCategory('ALL');
    setShowSuggestions(true);
  };

  const handleShareHinosOnly = () => {
    if (draft.songs.length === 0) return;
    const d = parseLocalDate(draft.date);
    const dateStr = d
      ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
      : draft.date;
    const text =
      `🎶 *LISTA DE LOUVORES - ${dateStr}*\n\n` +
      draft.songs
        .map((s, i) => {
          const entry = draft.songEntries?.[i];
          const label =
            entry?.edition === 'integrated' || entry?.edition === '2018' || entry?.edition === '2027'
              ? formatDualPipeDisplay(s)
              : s;
          return `${i + 1}. ${label}`;
        })
        .join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`);
  };

  const hasAnyFilledField = useMemo(() => {
    if (draft.songs.length > 0) return true;
    const r = draft.roles;
    if (r?.gate?.trim()) return true;
    if (!dateInfo.isWednesday && r?.praise?.trim()) return true;
    if (!dateInfo.isWednesday && !dateInfo.isMonday && r?.word?.trim()) return true;
    if (!dateInfo.isWednesday && !dateInfo.isMonday && r?.scripture?.trim()) return true;
    if (!dateInfo.isWednesday && draft.description !== 'EBD' && r?.propheticMeeting?.trim()) return true;
    if (draft.spiritualGifts?.hasGifts !== undefined) return true;
    const att = draft.attendance;
    if (att) {
      if (
        (att.members || 0) > 0 ||
        (att.visitors || 0) > 0 ||
        (att.ebdMembersAdult || 0) > 0 ||
        (att.ebdMembersCias || 0) > 0 ||
        (att.ebdVisitorsAdult || 0) > 0 ||
        (att.ebdVisitorsCias || 0) > 0
      ) {
        return true;
      }
    }
    return false;
  }, [draft, dateInfo.isWednesday, dateInfo.isMonday]);

  const handleSave = () => {
    if (!hasAnyFilledField) return;
    const fallbackEdition = editingId ? (draft.collectionEdition || 'integrated') : 'integrated';
    const finalEntries =
      draft.songEntries && draft.songEntries.length === draft.songs.length
        ? draft.songEntries
        : draft.songs.map(s => resolveSongEntryFromText(s, fallbackEdition));

    const finalDraft: ServiceDraft = {
      ...draft,
      collectionEdition: fallbackEdition,
      songEntries: finalEntries,
      description: normalizeServiceDescription(draft.date, draft.description),
    };
    if (dateInfo.isThursday) {
      finalDraft.roles = { ...finalDraft.roles, word: finalDraft.roles.praise };
    }
    if (dateInfo.isWednesday || finalDraft.description === 'EBD') {
      finalDraft.roles = { ...finalDraft.roles, propheticMeeting: '' };
    }
    onSave(finalDraft);
    setShowSuccessModal(true);
  };

  const executeAddEntry = (entry: ServiceSongEntry) => {
    setDraft(prev => {
      const fallbackEdition = editingId ? (prev.collectionEdition || 'integrated') : 'integrated';
      const prevEntries =
        prev.songEntries && prev.songEntries.length === prev.songs.length
          ? prev.songEntries
          : prev.songs.map(s => resolveSongEntryFromText(s, fallbackEdition));
      return {
        ...prev,
        songs: [...prev.songs, entry.label],
        songEntries: [...prevEntries, entry],
      };
    });
    setInputValue('');
    setShowSuggestions(false);
    setPendingSong(null);
  };

  const checkAndAddEntry = (entry: ServiceSongEntry) => {
    if (entry.edition === 'group') {
      executeAddEntry(entry);
      return;
    }

    if (entry.edition === 'avulso') {
      const clean = entry.label.trim();
      if (!fullSongList.includes(clean)) {
        onRegisterNewSong(clean);
      }
    }

    const musList = entry.musicId ? usageLookup.byMusicId.get(entry.musicId) || [] : [];

    if (musList.length > 0) {
      const priorInYear = draft.date ? musList.filter(u => u.date <= draft.date) : musList;
      const latestDate = priorInYear[0]?.date || musList[0]?.date || null;
      let diffDays: number | null = null;
      if (latestDate) {
        const lastDate = parseLocalDate(latestDate);
        if (lastDate) {
          lastDate.setHours(12, 0, 0, 0);
          diffDays = Math.round(Math.abs(referenceDateObj.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        }
      }

      setPendingSong({
        entry,
        diff: diffDays,
        lastDate: latestDate,
        yearCount: musList.length,
        referenceYear,
        consolidatedCount: musList.length,
        occurrences: musList,
      });
      return;
    }

    executeAddEntry(entry);
  };

  const checkAndAddSong = (songName: string) => {
    const rawName = songName.trim();
    if (!rawName) return;

    if (isGroupHeaderOrMarker(rawName)) {
      executeAddEntry({
        edition: 'group',
        musicId: `GROUP:${normalizePraiseText(rawName)}`,
        number: null,
        title: rawName,
        category: 'ORGANIZADOR',
        label: rawName,
      });
      return;
    }

    const resolved = resolveSongEntryFromText(rawName, 'integrated');
    checkAndAddEntry(resolved);
  };

  const suggestions: PickerCandidate[] = useMemo(() => {
    const hasQuery = inputValue.trim().length > 0;
    const isCatMode = filterMode === 'cat2018' || filterMode === 'cat2027';
    if (!hasQuery && filterMode === 'all') return [];

    const results: PickerCandidate[] = [];

    const editionScope: '2018' | '2027' | 'all' =
      filterMode === 'cat2018' ? '2018' : filterMode === 'cat2027' ? '2027' : 'all';

    if (filterMode === 'all' || isCatMode) {
      INTEGRATED_MUSIC_CATALOG.forEach((item, idx) => {
        if (filterMode === 'cat2018') {
          if (item.number2018 === null) return;
          if (selectedCategory !== 'ALL' && item.category2018 !== selectedCategory) return;
        }
        if (filterMode === 'cat2027') {
          if (item.number2027 === null) return;
          if (selectedCategory !== 'ALL' && item.category2027 !== selectedCategory) return;
        }
        if (hasQuery && !matchesIntegratedItemSearch(item, inputValue, editionScope)) return;

        const isShared = item.number2018 !== null && item.number2027 !== null;
        const originTag = isShared
          ? '2018 / 2027'
          : item.isExclusive2027
          ? 'Novo 2027'
          : 'Exclusivo 2018';
        const originTagClass = isShared
          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
          : item.isExclusive2027
          ? 'bg-sky-50 text-sky-700 border-sky-200'
          : 'bg-slate-100 text-slate-600 border-slate-200';

        const categoryHint =
          filterMode === 'cat2018'
            ? item.category2018
            : filterMode === 'cat2027'
            ? item.category2027
            : item.category2027 || item.category2018;

        const entry: ServiceSongEntry = isShared
          ? {
              edition: 'integrated',
              catalogEntryId: `c27:${item.number2027}`,
              musicId: item.musicId,
              number: item.number2027,
              title: item.title,
              category: item.category2027 || item.category2018 || '',
              label: item.displayLabel,
            }
          : item.number2027 !== null
          ? {
              edition: '2027',
              catalogEntryId: `c27:${item.number2027}`,
              musicId: item.musicId,
              number: item.number2027,
              title: item.title,
              category: item.category2027 || '',
              label: item.displayLabel,
            }
          : {
              edition: '2018',
              catalogEntryId: `c18:${item.number2018}`,
              musicId: item.musicId,
              number: item.number2018,
              title: item.title,
              category: item.category2018 || '',
              label: item.displayLabel,
            };

        const sortNum =
          filterMode === 'cat2027'
            ? item.number2027 ?? 99999
            : item.number2018 !== null
            ? item.number2018
            : 10000 + (item.number2027 ?? idx);

        results.push({
          id: item.musicId,
          displayLabel: item.displayLabel,
          subInfo: categoryHint || undefined,
          originTag,
          originTagClass,
          entry,
          score: hasQuery ? getIntegratedItemSearchScore(item, inputValue, editionScope) : 0,
          sortNum,
        });
      });

      // Na busca livre geral, também localiza rapidamente CIAS e Avulsos cadastrados
      if (filterMode === 'all' && hasQuery) {
        const qNorm = normalizePraiseText(inputValue);
        const qNum = /^\d+$/.test(inputValue.trim()) ? parseInt(inputValue.trim(), 10) : null;
        CIAS_CATALOG_LIST.forEach(raw => {
          const m = raw.match(/^\(CIAS\)\s*(\d+)\s*[-–—]\s*(.+)$/i);
          const num = m ? parseInt(m[1], 10) : 999;
          const title = m ? m[2].trim() : raw;
          if (normalizePraiseText(raw).includes(qNorm) || (qNum !== null && num === qNum)) {
            results.push({
              id: `cias:${num}`,
              displayLabel: raw,
              subInfo: getCategoryCias(num),
              originTag: 'CIAS',
              originTagClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
              entry: {
                edition: 'cias',
                catalogEntryId: `cias:${num}`,
                musicId: `CIAS:${num}`,
                number: num,
                title,
                category: getCategoryCias(num),
                label: raw,
              },
              score: 100 + (qNum === num ? 1 : 10),
              sortNum: 20000 + num,
            });
          }
        });

        customAvulsosList.forEach(av => {
          if (normalizePraiseText(av).includes(qNorm)) {
            results.push({
              id: `av:${av}`,
              displayLabel: av,
              subInfo: 'Cântico Avulso',
              originTag: 'Avulso',
              originTagClass: 'bg-amber-50 text-amber-700 border-amber-200',
              entry: {
                edition: 'avulso',
                musicId: `CUSTOM:${normalizePraiseText(av)}`,
                number: null,
                title: av,
                category: 'AVULSOS',
                label: av,
              },
              score: 150,
              sortNum: 30000,
            });
          }
        });
      }
    } else if (filterMode === 'cias') {
      const qNorm = normalizePraiseText(inputValue);
      const qNum = /^\d+$/.test(inputValue.trim()) ? parseInt(inputValue.trim(), 10) : null;
      CIAS_CATALOG_LIST.forEach(raw => {
        const m = raw.match(/^\(CIAS\)\s*(\d+)\s*[-–—]\s*(.+)$/i);
        const num = m ? parseInt(m[1], 10) : 999;
        const title = m ? m[2].trim() : raw;
        if (!hasQuery || normalizePraiseText(raw).includes(qNorm) || (qNum !== null && num === qNum)) {
          results.push({
            id: `cias:${num}`,
            displayLabel: raw,
            subInfo: getCategoryCias(num),
            originTag: 'CIAS',
            originTagClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            entry: {
              edition: 'cias',
              catalogEntryId: `cias:${num}`,
              musicId: `CIAS:${num}`,
              number: num,
              title,
              category: getCategoryCias(num),
              label: raw,
            },
            score: qNum === num ? 1 : 10,
            sortNum: num,
          });
        }
      });
    } else {
      const qNorm = normalizePraiseText(inputValue);
      customAvulsosList.forEach((av, idx) => {
        if (!hasQuery || normalizePraiseText(av).includes(qNorm)) {
          results.push({
            id: `av:${av}`,
            displayLabel: av,
            subInfo: 'Cântico Avulso',
            originTag: 'Avulso',
            originTagClass: 'bg-amber-50 text-amber-700 border-amber-200',
            entry: {
              edition: 'avulso',
              musicId: `CUSTOM:${normalizePraiseText(av)}`,
              number: null,
              title: av,
              category: 'AVULSOS',
              label: av,
            },
            score: 10,
            sortNum: idx,
          });
        }
      });
    }

    return results
      .sort((a, b) => {
        if (a.score !== b.score) return a.score - b.score;
        return a.sortNum - b.sortNum;
      })
      .slice(0, 50);
  }, [inputValue, filterMode, selectedCategory, customAvulsosList]);

  const onDragStart = (_item: string, index: number) => setDraggedIndex(index);
  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    setDraft(prev => {
      const fallbackEdition = editingId ? (prev.collectionEdition || 'integrated') : 'integrated';
      const newSongs = [...prev.songs];
      const baseEntries =
        prev.songEntries && prev.songEntries.length === prev.songs.length
          ? [...prev.songEntries]
          : prev.songs.map(s => resolveSongEntryFromText(s, fallbackEdition));
      const [movedSong] = newSongs.splice(draggedIndex, 1);
      const [movedEntry] = baseEntries.splice(draggedIndex, 1);
      newSongs.splice(index, 0, movedSong);
      baseEntries.splice(index, 0, movedEntry);
      return { ...prev, songs: newSongs, songEntries: baseEntries };
    });
    setDraggedIndex(index);
  };

  const addedSummary = useMemo(() => {
    const fallbackEdition = editingId ? (draft.collectionEdition || 'integrated') : 'integrated';
    const byMusicId = new Map<string, number[]>();
    const byNormLabel = new Map<string, number[]>();
    let songCount = 0;

    const items = draft.songs.map((s, idx) => {
      const entry = draft.songEntries?.[idx] || resolveSongEntryFromText(s, fallbackEdition);
      const isGroup = entry.edition === 'group' || isGroupHeaderOrMarker(s);
      const listPos = idx + 1;

      if (!isGroup) {
        songCount += 1;
        if (entry.musicId) {
          const prev = byMusicId.get(entry.musicId) || [];
          prev.push(listPos);
          byMusicId.set(entry.musicId, prev);
        }
        const norm = normalizePraiseText(s);
        if (norm) {
          const prev = byNormLabel.get(norm) || [];
          prev.push(listPos);
          byNormLabel.set(norm, prev);
        }
      }

      const isPrincipal =
        entry.edition === 'integrated' || entry.edition === '2018' || entry.edition === '2027';
      const display = isPrincipal ? formatDualPipeDisplay(s) : s;

      return { s, idx, entry, isGroup, listPos, display };
    });

    return { items, songCount, byMusicId, byNormLabel };
  }, [draft.songs, draft.songEntries, editingId, draft.collectionEdition]);

  const removeSongAt = (idxToRemove: number) => {
    setDraft(prev => {
      const fallbackEdition = editingId ? (prev.collectionEdition || 'integrated') : 'integrated';
      const baseEntries =
        prev.songEntries && prev.songEntries.length === prev.songs.length
          ? prev.songEntries
          : prev.songs.map(s => resolveSongEntryFromText(s, fallbackEdition));
      return {
        ...prev,
        songs: prev.songs.filter((_, idx) => idx !== idxToRemove),
        songEntries: baseEntries.filter((_, idx) => idx !== idxToRemove),
      };
    });
  };

  return (
    <>
      {showSuccessModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm animate-fadeIn" onClick={() => setShowSuccessModal(false)} />
          <div className="relative bg-white rounded-[3rem] p-10 w-full max-w-sm shadow-2xl animate-scaleUp text-center border border-slate-100">
            <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 text-white shadow-lg shadow-emerald-500/20">
              <span className="material-icons text-3xl">check</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2 uppercase tracking-tighter">Relatório Salvo!</h3>
            <p className="text-slate-500 font-bold text-[10px] uppercase tracking-[0.2em] mb-10">Gravado neste aparelho e sincronizado com a nuvem.</p>
            <button onClick={() => setShowSuccessModal(false)} className="w-full py-5 bg-indigo-600 text-white font-black rounded-3xl shadow-xl active:scale-95 transition-all uppercase text-xs tracking-widest">OK, CONTINUAR</button>
          </div>
        </div>
      )}

      <div className="space-y-6 animate-fadeIn pb-20">
        <div className="section-header">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
              <span className="material-icons text-xl">{editingId ? 'edit' : 'add_circle'}</span>
            </div>
            <h2 className="text-2xl font-black text-white uppercase tracking-tighter">{editingId ? 'Editar Relatório' : 'Novo Relatório'}</h2>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Preencha os dados do culto</p>
        </div>

        <div className="card-main p-8 md:p-12">
          <div className="space-y-8">
            <div className="grid grid-cols-1 gap-6">
              <div className="flex flex-col">
                <Label>Data do Culto</Label>
                <FormInput className="w-full">
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => {
                      const newDate = e.target.value;
                      setDraft(prev => {
                        const nextDesc = newDate ? normalizeServiceDescription(newDate, prev.description) : prev.description;
                        const hideProphetic = nextDesc === 'EBD' || nextDesc === 'QUARTA-FEIRA';
                        return {
                          ...prev,
                          date: newDate,
                          description: nextDesc,
                          roles: hideProphetic && prev.roles.propheticMeeting
                            ? { ...prev.roles, propheticMeeting: '' }
                            : prev.roles,
                        };
                      });
                    }}
                    className="w-full bg-transparent font-black text-lg text-slate-900 text-center outline-none py-2"
                  />
                </FormInput>
                <div className="mt-3 flex flex-wrap gap-2 justify-center">
                  <div className="bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100">
                    <span className="text-indigo-600 font-black text-[9px] uppercase tracking-[0.2em]">dia: {dateInfo.name}</span>
                  </div>
                </div>
              </div>

              {dateInfo.isSunday && (
                <div className="flex flex-col">
                  <Label>Período</Label>
                  <div className="flex bg-slate-50 border border-slate-200 p-1 rounded-2xl">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft(prev => ({
                          ...prev,
                          description: 'EBD',
                          roles: { ...prev.roles, propheticMeeting: '' },
                        }))
                      }
                      className={`flex-1 py-3 text-[11px] font-black rounded-xl transition-all ${draft.description === 'EBD' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}
                    >
                      EBD
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft(prev => ({ ...prev, description: 'DOM' }))}
                      className={`flex-1 py-3 text-[11px] font-black rounded-xl transition-all ${draft.description === 'DOM' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}
                    >
                      DOM
                    </button>
                  </div>
                </div>
              )}

              {draft.description !== 'EBD' && !dateInfo.isWednesday && (
                <div className="flex flex-col pt-2">
                  <Label>Reunião de Culto Profético</Label>
                  <FormInput>
                    <div className="flex items-center gap-2">
                      <span className="material-icons text-cyan-600 text-lg shrink-0">record_voice_over</span>
                      <select
                        value={draft.roles.propheticMeeting || ''}
                        onChange={e => updateRole('propheticMeeting', e.target.value)}
                        className="w-full bg-transparent font-black text-base text-slate-900 text-center outline-none cursor-pointer py-2"
                      >
                        <option value="">Selecione quem realizou...</option>
                        {propheticEligibleWorkers.map(n => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                      {draft.roles.propheticMeeting && (
                        <button
                          type="button"
                          onClick={() => updateRole('propheticMeeting', '')}
                          title="Limpar"
                          className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center shrink-0"
                        >
                          <span className="material-icons text-base">close</span>
                        </button>
                      )}
                    </div>
                  </FormInput>
                  <p className="text-[9px] font-bold text-slate-400 text-center md:text-left mt-1.5">
                    Não aparece no envio rápido de louvores desta tela. Entra no Histórico, Rankings e Relatório Pastoral.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-8 border-t border-slate-100 relative">
              {/* Cabeçalho da seção com contador, filtro e envio rápido */}
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div className="flex items-center gap-2.5">
                  <label className="text-[10px] md:text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">
                    Hinos do Culto
                  </label>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#213d44]/10 text-[#213d44] border border-[#213d44]/15">
                    {addedSummary.songCount} {addedSummary.songCount === 1 ? 'louvor' : 'louvores'}
                  </span>
                </div>
                {draft.songs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleShareHinosOnly}
                    className="text-emerald-700 font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 active:scale-95 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200 hover:bg-emerald-100 transition-colors"
                  >
                    <span className="material-icons text-sm">whatsapp</span>
                    Enviar Lista
                  </button>
                )}
              </div>

              {/* Filtros sempre visíveis acima da busca */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Todos' },
                      { id: 'cat2018', label: 'Coletânea 2018' },
                      { id: 'cat2027', label: 'Coletânea 2027' },
                      { id: 'cias', label: 'CIAS' },
                      { id: 'avulsos', label: 'Avulsos' },
                    ] as { id: PickerFilterMode; label: string }[]
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectFilterMode(opt.id)}
                      className={`px-3 py-2 rounded-xl text-[11px] font-black transition-all border active:scale-95 ${
                        filterMode === opt.id
                          ? 'bg-[#213d44] text-white border-[#213d44] shadow-sm'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {(filterMode === 'cat2018' || filterMode === 'cat2027') && (
                  <select
                    value={selectedCategory}
                    onChange={e => {
                      setSelectedCategory(e.target.value);
                      setShowSuggestions(true);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-700 outline-none focus:bg-white focus:border-[#2c525b] transition-all"
                  >
                    <option value="ALL">
                      Todas as Categorias ({filterMode === 'cat2018' ? 'Coletânea 2018' : 'Coletânea 2027'})
                    </option>
                    {activeCategories.map(cat => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name} ({cat.min}–{cat.max})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Campo de busca inline original */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={e => {
                    setInputValue(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && inputValue.trim()) {
                      e.preventDefault();
                      checkAndAddSong(inputValue);
                    }
                  }}
                  placeholder={
                    filterMode === 'cat2018'
                      ? 'Buscar nº da Coletânea 2018 ou título...'
                      : filterMode === 'cat2027'
                      ? 'Buscar nº da Coletânea 2027 ou título...'
                      : filterMode === 'cias'
                      ? 'Buscar no CIAS (nº ou título)...'
                      : filterMode === 'avulsos'
                      ? 'Buscar ou digitar louvor avulso...'
                      : 'Buscar por nº 2018, nº 2027 ou título...'
                  }
                  className="flex-1 px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-sm text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all placeholder:text-slate-300"
                />
                <button
                  type="button"
                  onClick={() => checkAndAddSong(inputValue)}
                  className="bg-indigo-600 text-white w-14 h-14 rounded-2xl flex items-center justify-center active:scale-90 shadow-lg shrink-0"
                >
                  <span className="material-icons text-2xl">add</span>
                </button>
              </div>

              {/* Sugestões inline logo abaixo do campo de busca */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="relative z-[250] w-full bg-white shadow-2xl rounded-2xl overflow-hidden border border-slate-200 max-h-72 overflow-y-auto mt-1">
                  <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between sticky top-0 z-10">
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                      {suggestions.length} resultado(s) • Histórico de {referenceYear}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSuggestions(false)}
                      className="text-[9px] font-black uppercase text-slate-400 hover:text-slate-700"
                    >
                      Fechar
                    </button>
                  </div>
                  {suggestions.map(item => {
                    const musHistory = item.entry.musicId
                      ? usageLookup.byMusicId.get(item.entry.musicId) || []
                      : [];
                    const yearCount = musHistory.length;
                    const priorInYear = draft.date ? musHistory.filter(u => u.date <= draft.date) : musHistory;
                    const lastDateRaw = priorInYear[0]?.date || musHistory[0]?.date || null;
                    let isRecent = false;
                    let formattedLast = '';
                    if (lastDateRaw) {
                      const d = parseLocalDate(lastDateRaw);
                      if (d) {
                        d.setHours(12, 0, 0, 0);
                        formattedLast = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(-2)}`;
                        const diff = Math.round(Math.abs(referenceDateObj.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
                        isRecent = diff <= 30;
                      }
                    }

                    const addedPositions =
                      (item.entry.musicId && addedSummary.byMusicId.get(item.entry.musicId)) ||
                      addedSummary.byNormLabel.get(normalizePraiseText(item.entry.label)) ||
                      [];
                    const isAlreadyAdded = addedPositions.length > 0;

                    return (
                      <div
                        key={item.id}
                        onMouseDown={() => checkAndAddEntry(item.entry)}
                        className={`p-3.5 cursor-pointer border-b border-slate-50 font-bold text-xs flex justify-between items-center gap-2 transition-colors ${
                          isAlreadyAdded ? 'bg-[#213d44]/[0.04] hover:bg-[#213d44]/[0.08]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className={item.entry.edition === 'cias' ? 'text-slate-600 block leading-snug break-words' : 'text-slate-900 block leading-snug break-words'}>
                            {item.displayLabel}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isAlreadyAdded && (
                              <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-[#213d44] text-white inline-flex items-center gap-0.5">
                                <span className="material-icons text-[10px]">check</span>
                                Já na lista (#{addedPositions.join(', #')})
                              </span>
                            )}
                            <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border ${item.originTagClass}`}>
                              {item.originTag}
                            </span>
                            {item.subInfo && (
                              <span className="text-[9px] font-bold text-slate-400 uppercase truncate">
                                {item.subInfo}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {yearCount > 0 ? (
                            <span
                              className={`text-[9px] font-black px-2 py-0.5 rounded-lg border ${
                                isRecent
                                  ? 'bg-rose-50 text-rose-600 border-rose-200'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              }`}
                            >
                              {yearCount}x em {referenceYear}{formattedLast ? ` • ${formattedLast}` : ''}
                            </span>
                          ) : (
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                              Não cantado em {referenceYear}
                            </span>
                          )}
                          <span className={`material-icons text-sm shrink-0 ${isAlreadyAdded ? 'text-[#213d44]' : 'text-indigo-500'}`}>
                            {isAlreadyAdded ? 'check_circle' : 'add_circle'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Atalhos Rápidos de Organização */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mr-0.5">Organizar:</span>
                <button
                  type="button"
                  onClick={() => checkAndAddSong('GRUPO DE LOUVOR')}
                  className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[10px] font-black uppercase tracking-wider border border-indigo-200/60 active:scale-95 transition-all flex items-center gap-1 shadow-sm"
                  title="Inserir divisor Grupo de Louvor (não conta repetições)"
                >
                  <span className="material-icons text-xs">groups</span> + Grupo de Louvor
                </button>
                <button
                  type="button"
                  onClick={() => checkAndAddSong('GRUPO DE SENHORAS')}
                  className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[10px] font-black uppercase tracking-wider border border-rose-200/60 active:scale-95 transition-all flex items-center gap-1 shadow-sm"
                  title="Inserir divisor Grupo de Senhoras (não conta repetições)"
                >
                  <span className="material-icons text-xs">female</span> + Grupo de Senhoras
                </button>
                <button
                  type="button"
                  onClick={() => checkAndAddSong('GRUPO DE JOVENS')}
                  className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-[10px] font-black uppercase tracking-wider border border-amber-200/60 active:scale-95 transition-all flex items-center gap-1 shadow-sm"
                  title="Inserir divisor Grupo de Jovens (não conta repetições)"
                >
                  <span className="material-icons text-xs">school</span> + Grupo de Jovens
                </button>
              </div>

              {/* Lista completa sem altura travada, com numeração em todos os itens */}
              {addedSummary.items.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  {addedSummary.items.map(({ s, idx, entry, isGroup, listPos, display }) => {
                    if (isGroup) {
                      const upper = s.toUpperCase();
                      const groupStyle = upper.includes('SENHORA')
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : upper.includes('JOVEM') || upper.includes('JOVENS')
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-[#213d44]/10 border-[#213d44]/20 text-[#213d44]';
                      const groupBadgeStyle = upper.includes('SENHORA')
                        ? 'bg-rose-600 text-white'
                        : upper.includes('JOVEM') || upper.includes('JOVENS')
                        ? 'bg-amber-600 text-white'
                        : 'bg-[#213d44] text-white';
                      return (
                        <div
                          key={`${s}-${idx}`}
                          draggable
                          onDragStart={() => onDragStart(s, idx)}
                          onDragOver={(e) => onDragOver(e, idx)}
                          className={`flex items-center justify-between p-4 rounded-2xl border cursor-move transition-all gap-2.5 ${groupStyle} ${
                            draggedIndex === idx ? 'opacity-30' : ''
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <span className="material-icons text-sm opacity-45 cursor-grab shrink-0 mt-1">drag_indicator</span>
                            <div className="min-w-0 flex-1">
                              <span className="text-[13px] font-black uppercase tracking-wide leading-snug block break-words">
                                <span className={`inline-block text-[10px] font-black px-1.5 py-0.5 rounded-md mr-1.5 align-middle ${groupBadgeStyle}`}>
                                  #{listPos}
                                </span>
                                {s}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeSongAt(idx)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 hover:text-rose-600 transition-colors shrink-0"
                            title="Remover"
                          >
                            <span className="material-icons text-lg">close</span>
                          </button>
                        </div>
                      );
                    }

                    const badgeText =
                      entry.edition === 'integrated'
                        ? '2018 / 2027'
                        : entry.edition === '2027'
                        ? 'Novo 2027'
                        : entry.edition === '2018'
                        ? 'Exclusivo 2018'
                        : entry.edition === 'cias'
                        ? 'CIAS'
                        : entry.edition === 'avulso'
                        ? 'Avulso'
                        : null;
                    const badgeColor =
                      entry.edition === 'integrated'
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : entry.edition === '2027'
                        ? 'bg-sky-50 text-sky-700 border-sky-200'
                        : entry.edition === '2018'
                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                        : entry.edition === 'cias'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200';

                    return (
                      <div
                        key={`${s}-${idx}`}
                        draggable
                        onDragStart={() => onDragStart(s, idx)}
                        onDragOver={(e) => onDragOver(e, idx)}
                        className={`flex items-center justify-between p-4 bg-[#f8f7f3] rounded-2xl border border-[#e6e3db] cursor-move transition-all gap-2.5 ${
                          draggedIndex === idx ? 'opacity-30' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <span className="material-icons text-slate-300 text-sm cursor-grab shrink-0 mt-1">drag_indicator</span>
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-slate-800 text-[13px] leading-snug block break-words">
                              <span className="font-black text-[#213d44] mr-1">#{listPos}</span>
                              {display}
                            </span>
                            {badgeText && (
                              <span className={`inline-block mt-1.5 text-[8px] font-black uppercase px-1.5 py-0.5 rounded border ${badgeColor}`}>
                                {badgeText}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSongAt(idx)}
                          className="w-8 h-8 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center transition-colors shrink-0"
                          title="Remover"
                        >
                          <span className="material-icons text-lg">close</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-6 pt-8 border-t border-slate-100">
              {dateInfo.specialName && (
                <div className={`w-full py-4 px-6 ${dateInfo.specialBg} ${dateInfo.specialBorder} border rounded-2xl flex items-center justify-between shadow-sm animate-fadeIn mb-2`}>
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{dateInfo.specialEmoji}</span>
                    <span className={`text-[11px] font-black uppercase tracking-[0.2em] ${dateInfo.specialTextColor}`}>Culto de {dateInfo.specialName}</span>
                  </div>
                  <div className={`w-2 h-2 rounded-full ${dateInfo.specialColor} animate-pulse`}></div>
                </div>
              )}

              {/* SEÇÃO PORTÃO */}
              <div className="flex flex-col space-y-4">
                <Label>Portão</Label>
                <div className="flex gap-2">
                  <FormInput className="flex-1">
                    <select
                      value=""
                      onChange={e => handleAddGateWorker(e.target.value)}
                      className="w-full bg-transparent font-black text-base text-slate-900 text-center outline-none cursor-pointer py-2"
                    >
                      <option value="">Adicionar Obreiro...</option>
                      {workers.map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </FormInput>
                </div>

                <div className="space-y-2">
                  {selectedGateWorkers.map(w => (
                    <div key={w.name} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-2xl animate-fadeIn">
                      <div className="flex items-center gap-3">
                        <span className="font-black text-slate-900 text-xs uppercase">{w.name}</span>
                        {w.isAlpendre && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[8px] font-black uppercase rounded-full">Alpendre</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleAlpendre(w.name)}
                          className={`px-3 py-1.5 rounded-xl font-black text-[8px] uppercase tracking-widest transition-all ${w.isAlpendre ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-500'}`}
                        >
                          ALPENDRE
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveGateWorker(w.name)}
                          className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-rose-500"
                        >
                          <span className="material-icons text-lg">close</span>
                        </button>
                      </div>
                    </div>
                  ))}
                  {selectedGateWorkers.length === 0 && (
                    <div className="text-center py-4 border-2 border-dashed border-slate-100 rounded-2xl">
                      <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Nenhum obreiro no portão</span>
                    </div>
                  )}
                </div>
              </div>

              {!dateInfo.isWednesday && (
                <>
                  <div className="flex flex-col">
                    <Label>{dateInfo.isThursday ? 'Dirigente' : 'Louvor'}</Label>
                    <FormInput>
                      <select value={draft.roles.praise} onChange={e => updateRole('praise', e.target.value)} className="w-full bg-transparent font-black text-base text-slate-900 text-center outline-none cursor-pointer py-2">
                        <option value="">Selecione...</option>
                        {workers.map(n => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </FormInput>
                  </div>

                  {!dateInfo.isMonday && !dateInfo.isThursday && (
                    <div className="flex flex-col">
                      <Label>Palavra</Label>
                      <FormInput>
                        <select value={draft.roles.word} onChange={e => updateRole('word', e.target.value)} className="w-full bg-transparent font-black text-base text-slate-900 text-center outline-none cursor-pointer py-2">
                          <option value="">Selecione...</option>
                          {workers.map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </FormInput>
                    </div>
                  )}

                  <div className="flex flex-col">
                    {draft.roles.word === 'TRANSMISSÃO' && !dateInfo.isMonday ? (
                      <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex items-center justify-center gap-3 text-amber-600"><span className="text-xl">📡</span><span className="font-black text-[10px] uppercase tracking-widest">Satélite</span></div>
                    ) : (
                      <>
                        <Label>Texto Bíblico</Label>
                        <ScriptureInput
                          value={draft.roles.scripture}
                          onChange={(nextVal) => updateRole('scripture', nextVal)}
                        />
                      </>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* SEÇÃO DONS ESPIRITUAIS */}
            <div className="space-y-4 pt-8 border-t border-slate-100">
              <div className="flex items-center justify-center md:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-icons text-violet-600 text-lg">auto_awesome</span>
                  <span className="text-[10px] md:text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">
                    Dons Espirituais no Culto
                  </span>
                </div>
                {draft.spiritualGifts?.hasGifts !== undefined && (
                  <button
                    type="button"
                    onClick={() => setHasSpiritualGifts(undefined)}
                    className="text-[9px] font-black uppercase tracking-wider text-slate-400 hover:text-rose-500 flex items-center gap-0.5"
                    title="Limpar (não informado)"
                  >
                    <span className="material-icons text-xs">close</span>
                    Limpar
                  </button>
                )}
              </div>

              <div className="flex bg-slate-50 border border-slate-200 p-1.5 rounded-2xl gap-1.5">
                <button
                  type="button"
                  onClick={() => setHasSpiritualGifts(true)}
                  className={`flex-1 py-3 text-[11px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    draft.spiritualGifts?.hasGifts === true
                      ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/25'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <span className="material-icons text-sm">auto_awesome</span>
                  Sim, houve dons
                </button>
                <button
                  type="button"
                  onClick={() => setHasSpiritualGifts(false)}
                  className={`flex-1 py-3 text-[11px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    draft.spiritualGifts?.hasGifts === false
                      ? 'bg-slate-700 text-white shadow-md'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <span className="material-icons text-sm">block</span>
                  Não houve
                </button>
              </div>

              {draft.spiritualGifts?.hasGifts === true && (
                <div className="bg-violet-50 border border-violet-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-wider text-violet-900">
                      Quantidade de Dons
                    </p>
                    <p className="text-[10px] font-semibold text-violet-700/80">
                      Informe quantas manifestações ocorreram neste culto.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSpiritualGiftsCount((draft.spiritualGifts?.count || 1) - 1)}
                      className="w-10 h-10 rounded-xl bg-white border border-violet-200 text-violet-700 font-black text-lg flex items-center justify-center active:scale-95 shadow-xs"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      value={draft.spiritualGifts?.count || 1}
                      onChange={e => setSpiritualGiftsCount(parseInt(e.target.value, 10) || 1)}
                      className="w-20 py-2 bg-white border border-violet-200 rounded-xl font-black text-lg text-center text-violet-900 outline-none focus:border-violet-500"
                    />
                    <button
                      type="button"
                      onClick={() => setSpiritualGiftsCount((draft.spiritualGifts?.count || 1) + 1)}
                      className="w-10 h-10 rounded-xl bg-violet-600 text-white font-black text-lg flex items-center justify-center active:scale-95 shadow-xs"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* SEÇÃO FREQUÊNCIA DE CULTO */}
            <div className="space-y-6 pt-8 border-t border-slate-100">
              <Label>Frequência de Culto</Label>

              {draft.description === 'EBD' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-4">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block text-center">Membros</span>
                    <FormInput>
                      <input type="number" value={draft.attendance?.ebdMembersAdult || ''} onChange={e => updateAttendance('ebdMembersAdult', e.target.value)} placeholder="ADULTOS" className="w-full bg-transparent font-black text-center outline-none py-2" />
                    </FormInput>
                    <FormInput>
                      <input type="number" value={draft.attendance?.ebdMembersCias || ''} onChange={e => updateAttendance('ebdMembersCias', e.target.value)} placeholder="CIAS" className="w-full bg-transparent font-black text-center outline-none py-2" />
                    </FormInput>
                    <div className="bg-indigo-50 p-2 rounded-xl text-center border border-indigo-100">
                      <span className="text-[10px] font-black text-indigo-600 uppercase">Total: {totals.totalMembers}</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block text-center">Visitantes</span>
                    <FormInput>
                      <input type="number" value={draft.attendance?.ebdVisitorsAdult || ''} onChange={e => updateAttendance('ebdVisitorsAdult', e.target.value)} placeholder="ADULTOS" className="w-full bg-transparent font-black text-center outline-none py-2" />
                    </FormInput>
                    <FormInput>
                      <input type="number" value={draft.attendance?.ebdVisitorsCias || ''} onChange={e => updateAttendance('ebdVisitorsCias', e.target.value)} placeholder="CIAS" className="w-full bg-transparent font-black text-center outline-none py-2" />
                    </FormInput>
                    <div className="bg-emerald-50 p-2 rounded-xl text-center border border-emerald-100">
                      <span className="text-[10px] font-black text-emerald-600 uppercase">Total: {totals.totalVisitors}</span>
                    </div>
                  </div>
                  <div className="sm:col-span-2 bg-slate-900 rounded-3xl p-4 flex justify-between items-center shadow-xl">
                    <span className="text-white font-black text-[11px] uppercase tracking-widest">Total Presentes</span>
                    <span className="text-white font-black text-xl">{totals.grandTotal}</span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block text-center">Membros</span>
                    <FormInput>
                      <input type="number" value={draft.attendance?.members || ''} onChange={e => updateAttendance('members', e.target.value)} placeholder="0" className="w-full bg-transparent font-black text-center outline-none py-2" />
                    </FormInput>
                  </div>
                  <div className="space-y-2">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block text-center">Visitantes</span>
                    <FormInput>
                      <input type="number" value={draft.attendance?.visitors || ''} onChange={e => updateAttendance('visitors', e.target.value)} placeholder="0" className="w-full bg-transparent font-black text-center outline-none py-2" />
                    </FormInput>
                  </div>
                  <div className="sm:col-span-2 bg-slate-900 rounded-3xl p-4 flex justify-between items-center shadow-xl">
                    <span className="text-white font-black text-[11px] uppercase tracking-widest">Total Presentes</span>
                    <span className="text-white font-black text-xl">{totals.grandTotal}</span>
                  </div>
                </div>
              )}
            </div>

            <button onClick={handleSave} disabled={!hasAnyFilledField} className={`w-full py-6 rounded-3xl font-black text-sm tracking-[0.2em] transition-all active:scale-95 flex items-center justify-center gap-3 shadow-2xl mt-8 ${hasAnyFilledField ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}>
              <span className="material-icons">save</span>
              {editingId ? 'ATUALIZAR' : 'SALVAR RELATÓRIO'}
            </button>
            {!hasAnyFilledField && (
              <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-3">
                Preencha ao menos um campo (louvor, escala, dons, texto ou frequência) para salvar.
              </p>
            )}
          </div>
        </div>
      </div>

      {pendingSong && (
        <div className="fixed inset-0 z-[8000] flex flex-col justify-end">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setPendingSong(null)} />
          <div className="relative bg-white rounded-t-[3.5rem] p-10 pb-12 shadow-2xl animate-slideUp max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="w-12 h-1.5 bg-slate-100 rounded-full mx-auto mb-10"></div>
            <div className="flex flex-col items-center text-center">
              {pendingSong.diff !== null && pendingSong.diff <= 30 ? (
                <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mb-6 text-rose-500 border border-rose-100 animate-pulse">
                  <span className="material-icons text-4xl">warning</span>
                </div>
              ) : (
                <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6 text-indigo-500 border border-indigo-100">
                  <span className="material-icons text-4xl">info</span>
                </div>
              )}

              <h3 className="text-2xl font-black text-slate-900 mb-1 uppercase tracking-tighter">
                {pendingSong.diff !== null && pendingSong.diff <= 30 ? 'Hino Recorrente' : 'Hino já Cantado'}
              </h3>
              <p className="text-xs font-bold text-slate-500 uppercase mb-6">{pendingSong.entry.label}</p>

              <div className="mb-8 space-y-4 w-full">
                <div className="flex flex-wrap justify-center gap-3">
                  <div className="bg-emerald-50 px-5 py-2.5 rounded-2xl border border-emerald-100">
                    <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">
                      Em {pendingSong.referenceYear}
                    </p>
                    <p className="text-xl font-black text-emerald-700">{pendingSong.yearCount}x</p>
                  </div>
                  {pendingSong.diff !== null && (
                    <div className={`${pendingSong.diff <= 30 ? 'bg-rose-50 border-rose-100' : 'bg-indigo-50 border-indigo-100'} px-5 py-2.5 rounded-2xl border`}>
                      <p className={`text-[9px] font-black ${pendingSong.diff <= 30 ? 'text-rose-400' : 'text-indigo-400'} uppercase tracking-widest mb-1`}>Última vez em {pendingSong.referenceYear}</p>
                      <p className={`text-xl font-black ${pendingSong.diff <= 30 ? 'text-rose-600' : 'text-indigo-600'}`}>
                        {pendingSong.diff === 0 ? 'Mesmo dia' : `${pendingSong.diff} ${pendingSong.diff === 1 ? 'dia' : 'dias'}`}
                      </p>
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 w-full">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Datas em {pendingSong.referenceYear}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {pendingSong.occurrences.slice(0, 6).map((occ, idx) => {
                      const d = parseLocalDate(occ.date);
                      const formatted = d
                        ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
                        : occ.date;
                      const originLabel = occ.edition === 'integrated' ? 'Integrada' : occ.edition.toUpperCase();
                      return (
                        <div key={idx} className="bg-white px-3 py-2 rounded-xl border border-slate-100 text-[11px] font-bold text-slate-600 flex items-center justify-between">
                          <span>{formatted}</span>
                          <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">{originLabel}</span>
                        </div>
                      );
                    })}
                  </div>
                  {pendingSong.occurrences.length > 6 && (
                    <p className="mt-3 text-[9px] font-black text-slate-300 uppercase tracking-widest">+ {pendingSong.occurrences.length - 6} outras vezes</p>
                  )}
                </div>
              </div>

              <div className="w-full flex flex-col gap-3">
                <button onClick={() => executeAddEntry(pendingSong.entry)} className="w-full py-5 bg-indigo-600 text-white font-black rounded-3xl shadow-xl active:scale-95 transition-all">ADICIONAR MESMO ASSIM</button>
                <button onClick={() => setPendingSong(null)} className="w-full py-4 text-slate-400 font-black uppercase text-[10px] tracking-widest">CANCELAR</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ServiceForm;
