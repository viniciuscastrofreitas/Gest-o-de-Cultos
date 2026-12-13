import { CatalogEdition, ServiceOriginEdition, ServiceRecord } from '../types';
import {
  CATEGORIES_2018,
  CATEGORIES_2027,
  CategoryRange,
  CIAS_CATALOG_LIST,
  CIAS_CATEGORIES,
  CATALOG_2018,
  CATALOG_2027,
  EditionCatalogItem,
  getCategoryCias,
  MUSIC_IDENTITY_MAP,
  resolveRecordSongUsages,
} from './praiseCatalog';

export type AnalyticsEditionScope = CatalogEdition | 'cias';

export interface EditionSongStatItem {
  catalogEntryId: string;
  musicId: string;
  edition: AnalyticsEditionScope;
  number: number;
  title: string;
  category: string;
  originalLabel: string;
  dualPipeLabel: string;
  count: number;
  originCounts: {
    '2018': number;
    '2027': number;
    integrated: number;
    cias: number;
  };
  lastDate: string | null;
  history: string[];
}

export interface CategoryUtilizationStat {
  name: string;
  min: number;
  max: number;
  totalSongs: number;
  playedCount: number;
  unplayedCount: number;
  playedPercent: number;
  unplayedPercent: number;
  totalExecutions: number;
  playedSongs: EditionSongStatItem[];
  unplayedSongs: EditionSongStatItem[];
}

export interface EditionAnalyticsSummary {
  edition: AnalyticsEditionScope;
  totalSongs: number;
  playedCount: number;
  unplayedCount: number;
  playedPercent: number;
  unplayedPercent: number;
  totalExecutions: number;
  servicesWithEditionCount: number;
  allSongs: EditionSongStatItem[];
  mostPlayed: EditionSongStatItem[];
  leastPlayed: EditionSongStatItem[];
  categoryStats: CategoryUtilizationStat[];
}

export interface ConsolidatedOccurrence {
  date: string;
  recordId: string;
  description: string;
  edition: ServiceOriginEdition;
  number: number;
  originalLabel: string;
  category: string;
}

export interface ConsolidatedMusicStat {
  musicId: string;
  displayTitle: string;
  label2018: string | null;
  number2018: number | null;
  category2018: string | null;
  label2027: string | null;
  number2027: number | null;
  category2027: string | null;
  count2018: number;
  count2027: number;
  countIntegrated: number;
  totalCount: number;
  lastDate2018: string | null;
  lastDate2027: string | null;
  lastDateIntegrated: string | null;
  lastDate: string | null;
  lastEdition: ServiceOriginEdition | null;
  occurrences: ConsolidatedOccurrence[];
}

export interface AvulsoStatItem {
  key: string;
  title: string;
  count: number;
  lastDate: string | null;
  history: string[];
}

interface PeriodFilter {
  startDate?: string;
  endDate?: string;
}

const matchesPeriod = (date: string, filter?: PeriodFilter): boolean => {
  if (!filter) return true;
  if (filter.startDate && date < filter.startDate) return false;
  if (filter.endDate && date > filter.endDate) return false;
  return true;
};

const getBaseCatalogEntries = (edition: AnalyticsEditionScope): {
  catalogEntryId: string;
  musicId: string;
  number: number;
  title: string;
  category: string;
  originalLabel: string;
  dualPipeLabel: string;
}[] => {
  if (edition === '2018') {
    return CATALOG_2018.map((e: EditionCatalogItem) => ({
      catalogEntryId: e.catalogEntryId,
      musicId: e.musicId,
      number: e.number,
      title: e.title,
      category: e.category,
      originalLabel: e.originalLabel,
      dualPipeLabel: e.dualPipeLabel,
    }));
  }
  if (edition === '2027') {
    return CATALOG_2027.map((e: EditionCatalogItem) => ({
      catalogEntryId: e.catalogEntryId,
      musicId: e.musicId,
      number: e.number,
      title: e.title,
      category: e.category,
      originalLabel: e.originalLabel,
      dualPipeLabel: e.dualPipeLabel,
    }));
  }
  return CIAS_CATALOG_LIST.map((raw) => {
    const m = raw.match(/^\(CIAS\)\s*(\d+)\s*[-–—]\s*(.+)$/i);
    const num = m ? parseInt(m[1], 10) : 0;
    const title = m ? m[2].trim() : raw;
    return {
      catalogEntryId: `cias:${num}`,
      musicId: `CIAS:${num}`,
      number: num,
      title,
      category: getCategoryCias(num),
      originalLabel: raw,
      dualPipeLabel: raw,
    };
  });
};

const getBaseCategories = (edition: AnalyticsEditionScope): CategoryRange[] => {
  if (edition === '2027') return CATEGORIES_2027;
  if (edition === 'cias') return CIAS_CATEGORIES;
  return CATEGORIES_2018;
};

export const computeEditionAnalytics = (
  history: ServiceRecord[],
  edition: AnalyticsEditionScope,
  period?: PeriodFilter
): EditionAnalyticsSummary => {
  const baseEntries = getBaseCatalogEntries(edition);
  const byMusicId = new Map<string, EditionSongStatItem>();

  for (const item of baseEntries) {
    byMusicId.set(item.musicId, {
      catalogEntryId: item.catalogEntryId,
      musicId: item.musicId,
      edition,
      number: item.number,
      title: item.title,
      category: item.category,
      originalLabel: item.originalLabel,
      dualPipeLabel: item.dualPipeLabel,
      count: 0,
      originCounts: { '2018': 0, '2027': 0, integrated: 0, cias: 0 },
      lastDate: null,
      history: [],
    });
  }

  let totalExecutions = 0;
  let servicesWithEditionCount = 0;

  for (const record of history) {
    if (!record.date || !matchesPeriod(record.date, period)) continue;
    const usages = resolveRecordSongUsages(record);
    let recordHasThisEdition = false;

    for (const usage of usages) {
      if (usage.edition === 'group' || usage.edition === 'avulso') continue;

      if (edition === 'cias') {
        if (usage.edition !== 'cias') continue;
        const stat = byMusicId.get(usage.musicId);
        if (stat) {
          recordHasThisEdition = true;
          totalExecutions++;
          stat.count++;
          stat.originCounts.cias++;
          stat.history.push(record.date);
        }
        continue;
      }

      // Para Coletânea 2018 ou Coletânea 2027: nunca misturar CIAS, mas cruzar usos pela identidade musical (musicId)
      if (usage.edition === 'cias') continue;
      const stat = byMusicId.get(usage.musicId);
      if (!stat) continue;

      recordHasThisEdition = true;
      totalExecutions++;
      stat.count++;
      if (
        usage.edition === '2018' ||
        usage.edition === '2027' ||
        usage.edition === 'integrated'
      ) {
        stat.originCounts[usage.edition]++;
      }
      stat.history.push(record.date);
    }

    if (recordHasThisEdition) {
      servicesWithEditionCount++;
    }
  }

  const allSongs = Array.from(byMusicId.values()).map((stat) => {
    stat.history.sort((a, b) => b.localeCompare(a));
    stat.lastDate = stat.history[0] || null;
    return stat;
  });

  const totalSongs = allSongs.length;
  const playedCount = allSongs.filter((s) => s.count > 0).length;
  const unplayedCount = Math.max(0, totalSongs - playedCount);
  const playedPercent = totalSongs > 0 ? (playedCount / totalSongs) * 100 : 0;
  const unplayedPercent = totalSongs > 0 ? (unplayedCount / totalSongs) * 100 : 0;

  const mostPlayed = allSongs
    .filter((s) => s.count > 0)
    .slice()
    .sort((a, b) => b.count - a.count || a.number - b.number);

  const leastPlayed = allSongs
    .slice()
    .sort((a, b) => {
      if (a.count !== b.count) return a.count - b.count;
      if (!a.lastDate && !b.lastDate) return a.number - b.number;
      if (!a.lastDate) return -1;
      if (!b.lastDate) return 1;
      const cmp = a.lastDate.localeCompare(b.lastDate);
      return cmp !== 0 ? cmp : a.number - b.number;
    });

  const categories = getBaseCategories(edition);
  const categoryStats: CategoryUtilizationStat[] = categories.map((cat) => {
    const inCat = allSongs.filter((s) => s.category === cat.name);
    const playedSongs = inCat.filter((s) => s.count > 0);
    const unplayedSongs = inCat.filter((s) => s.count === 0);
    const catTotal = inCat.length;
    const catPlayed = playedSongs.length;
    const catUnplayed = unplayedSongs.length;
    const catExecs = inCat.reduce((acc, s) => acc + s.count, 0);

    return {
      name: cat.name,
      min: cat.min,
      max: cat.max,
      totalSongs: catTotal,
      playedCount: catPlayed,
      unplayedCount: catUnplayed,
      playedPercent: catTotal > 0 ? (catPlayed / catTotal) * 100 : 0,
      unplayedPercent: catTotal > 0 ? (catUnplayed / catTotal) * 100 : 0,
      totalExecutions: catExecs,
      playedSongs,
      unplayedSongs,
    };
  });

  // Preserva eventual categoria "Fora das Faixas (Conferência)" caso exista algum hino fora das faixas
  const knownNames = new Set(categories.map((c) => c.name));
  const extraSongs = allSongs.filter((s) => !knownNames.has(s.category));
  if (extraSongs.length > 0) {
    const playedSongs = extraSongs.filter((s) => s.count > 0);
    const unplayedSongs = extraSongs.filter((s) => s.count === 0);
    const catTotal = extraSongs.length;
    categoryStats.push({
      name: extraSongs[0].category,
      min: 0,
      max: 0,
      totalSongs: catTotal,
      playedCount: playedSongs.length,
      unplayedCount: unplayedSongs.length,
      playedPercent: catTotal > 0 ? (playedSongs.length / catTotal) * 100 : 0,
      unplayedPercent: catTotal > 0 ? (unplayedSongs.length / catTotal) * 100 : 0,
      totalExecutions: extraSongs.reduce((acc, s) => acc + s.count, 0),
      playedSongs,
      unplayedSongs,
    });
  }

  return {
    edition,
    totalSongs,
    playedCount,
    unplayedCount,
    playedPercent,
    unplayedPercent,
    totalExecutions,
    servicesWithEditionCount,
    allSongs,
    mostPlayed,
    leastPlayed,
    categoryStats,
  };
};

export const computeConsolidatedMusicStats = (
  history: ServiceRecord[],
  period?: PeriodFilter
): ConsolidatedMusicStat[] => {
  const byMusicId = new Map<string, ConsolidatedMusicStat>();

  for (const [musicId, identity] of MUSIC_IDENTITY_MAP.entries()) {
    byMusicId.set(musicId, {
      musicId,
      displayTitle: identity.title2027 || identity.title2018 || '',
      label2018: identity.entry2018?.originalLabel || null,
      number2018: identity.entry2018?.number ?? null,
      category2018: identity.entry2018?.category || null,
      label2027: identity.entry2027?.originalLabel || null,
      number2027: identity.entry2027?.number ?? null,
      category2027: identity.entry2027?.category || null,
      count2018: 0,
      count2027: 0,
      countIntegrated: 0,
      totalCount: 0,
      lastDate2018: null,
      lastDate2027: null,
      lastDateIntegrated: null,
      lastDate: null,
      lastEdition: null,
      occurrences: [],
    });
  }

  for (const record of history) {
    if (!record.date || !matchesPeriod(record.date, period)) continue;
    const usages = resolveRecordSongUsages(record);

    for (const usage of usages) {
      if (usage.edition !== '2018' && usage.edition !== '2027' && usage.edition !== 'integrated') {
        continue;
      }
      const item = byMusicId.get(usage.musicId);
      if (!item) continue;

      if (usage.edition === '2018') {
        item.count2018++;
        if (!item.lastDate2018 || record.date > item.lastDate2018) {
          item.lastDate2018 = record.date;
        }
      } else if (usage.edition === '2027') {
        item.count2027++;
        if (!item.lastDate2027 || record.date > item.lastDate2027) {
          item.lastDate2027 = record.date;
        }
      } else {
        item.countIntegrated++;
        if (!item.lastDateIntegrated || record.date > item.lastDateIntegrated) {
          item.lastDateIntegrated = record.date;
        }
      }

      item.totalCount++;
      item.occurrences.push({
        date: record.date,
        recordId: record.id,
        description: record.description,
        edition: usage.edition,
        number: usage.number ?? 0,
        originalLabel: usage.originalLabel,
        category: usage.category,
      });
    }
  }

  const list = Array.from(byMusicId.values()).map((item) => {
    item.occurrences.sort((a, b) => b.date.localeCompare(a.date));
    if (item.occurrences.length > 0) {
      item.lastDate = item.occurrences[0].date;
      item.lastEdition = item.occurrences[0].edition;
    }
    return item;
  });

  return list.sort((a, b) => {
    if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
    const na = a.number2018 ?? (a.number2027 !== null ? 10000 + a.number2027 : 99999);
    const nb = b.number2018 ?? (b.number2027 !== null ? 10000 + b.number2027 : 99999);
    return na - nb;
  });
};

export const computeAvulsoStats = (
  history: ServiceRecord[],
  period?: PeriodFilter
): AvulsoStatItem[] => {
  const map = new Map<string, AvulsoStatItem>();
  for (const record of history) {
    if (!record.date || !matchesPeriod(record.date, period)) continue;
    const usages = resolveRecordSongUsages(record);
    for (const usage of usages) {
      if (usage.edition !== 'avulso') continue;
      const existing = map.get(usage.musicId);
      if (!existing) {
        map.set(usage.musicId, {
          key: usage.musicId,
          title: usage.originalLabel,
          count: 1,
          lastDate: record.date,
          history: [record.date],
        });
      } else {
        existing.count++;
        existing.history.push(record.date);
        if (!existing.lastDate || record.date > existing.lastDate) {
          existing.lastDate = record.date;
        }
      }
    }
  }

  return Array.from(map.values())
    .map((item) => {
      item.history.sort((a, b) => b.localeCompare(a));
      return item;
    })
    .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
};
