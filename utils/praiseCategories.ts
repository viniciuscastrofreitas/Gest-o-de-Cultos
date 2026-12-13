/**
 * Utilitário centralizado para classificação dos louvores respeitando a edição (2018, 2027, CIAS, Avulsos).
 */
import { CatalogEdition } from '../types';
import {
  getCategory2018,
  getCategory2027,
  resolveCatalogEntry,
  resolveEditionItem,
} from './praiseCatalog';

export type SongCategory = 'principais' | 'cias' | 'clamor' | 'avulsos';

export const isGroupHeaderOrMarker = (song: string): boolean => {
  if (!song) return false;
  const trimmed = song.trim();

  if (
    /^\(?CIAS\)?\s*\d+/i.test(trimmed) ||
    /^\d+\s*[-–—/|]/i.test(trimmed) ||
    /^Avulso\s*[|/]\s*\d+/i.test(trimmed)
  ) {
    return false;
  }

  const normalized = trimmed
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const markers = [
    'GRUPO DE LOUVOR',
    'GRUPO DE SENHORAS',
    'GRUPO DE JOVENS',
    'GRUPO DE CRIANCAS',
    'GRUPO DE ADOLESCENTES',
    'GRUPO DE VAROES',
    'GRUPO DE HOMENS',
    'GRUPO DE INTERMEDIARIOS',
    'GRUPO DOS JOVENS',
    'GRUPO DAS SENHORAS',
    'GRUPO DAS CRIANCAS',
    'GRUPO DOS VAROES',
    'GRUPO INSTRUMENTAL',
    'GRUPO DE INSTRUMENTISTAS',
  ];

  if (markers.includes(normalized)) return true;

  const stripped = normalized.replace(/^[-–—=*#\s]+|[-–—=*#\s:]+$/g, '');
  if (markers.includes(stripped)) return true;

  if (/^GRUPO\s+(DE|DOS|DAS)\s+/i.test(normalized) && !/\d+/.test(normalized)) {
    return true;
  }

  return false;
};

export const extractSongNumber = (song: string, edition?: CatalogEdition): number | null => {
  if (!song) return null;
  const trimmed = song.trim();

  if (!trimmed.toUpperCase().startsWith('(CIAS)')) {
    if (edition) {
      const item = resolveEditionItem(trimmed, edition);
      if (item) return item.number;
    }
    const entry = resolveCatalogEntry(trimmed);
    if (entry) {
      return edition === '2027'
        ? (entry.n27 !== null ? entry.n27 : entry.n18)
        : (entry.n18 !== null ? entry.n18 : entry.n27);
    }
  }

  const match = trimmed.match(/(?:^\(CIAS\)\s*|^)(\d+)/i) || trimmed.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : null;
};

export const isClamorSong = (song: string, edition?: CatalogEdition): boolean => {
  if (!song || isGroupHeaderOrMarker(song)) return false;
  const trimmed = song.trim();
  if (trimmed.toUpperCase().startsWith('(CIAS)')) return false;

  if (edition === '2027') {
    const item = resolveEditionItem(trimmed, '2027');
    if (item && item.edition === '2027') {
      return (item.number >= 1 && item.number <= 56) || (item.number >= 823 && item.number <= 827);
    }
    return false;
  }

  if (edition === '2018') {
    const item = resolveEditionItem(trimmed, '2018');
    if (item && item.edition === '2018') {
      return item.number >= 1 && item.number <= 56;
    }
    return false;
  }

  const entry = resolveCatalogEntry(trimmed);
  if (entry) {
    if (entry.n18 !== null) return entry.n18 >= 1 && entry.n18 <= 56;
    if (entry.n27 !== null) return (entry.n27 >= 1 && entry.n27 <= 56) || (entry.n27 >= 823 && entry.n27 <= 827);
    return false;
  }

  const num = extractSongNumber(trimmed);
  if (num === null) return false;
  return num >= 1 && num <= 56;
};

export const isCiasSong = (song: string): boolean => {
  if (!song || isGroupHeaderOrMarker(song)) return false;
  return song.trim().toUpperCase().startsWith('(CIAS)');
};

export const isAvulsoSong = (song: string): boolean => {
  if (!song || isGroupHeaderOrMarker(song)) return false;
  const trimmed = song.trim();

  if (trimmed.toUpperCase().startsWith('(CIAS)')) {
    const m = trimmed.match(/^\(CIAS\)\s*(\d+)/i);
    const num = m ? parseInt(m[1], 10) : null;
    return num === null || num < 1 || num > 241;
  }

  const entry = resolveCatalogEntry(trimmed);
  if (entry) return false;

  const num = extractSongNumber(trimmed);
  return num === null || num < 0 || num > 827;
};

export const isPrincipalSong = (song: string, edition?: CatalogEdition): boolean => {
  if (!song || isGroupHeaderOrMarker(song)) return false;
  const trimmed = song.trim();
  if (trimmed.toUpperCase().startsWith('(CIAS)')) return false;

  if (edition) {
    const item = resolveEditionItem(trimmed, edition);
    if (!item || item.edition !== edition) return false;
    return !isClamorSong(trimmed, edition);
  }

  const entry = resolveCatalogEntry(trimmed);
  if (entry) {
    return !isClamorSong(trimmed);
  }

  const num = extractSongNumber(trimmed);
  if (num === null) return false;
  return num === 0 || (num >= 57 && num <= 827);
};

export const getSongCategoryName = (song: string, edition: CatalogEdition): string => {
  const item = resolveEditionItem(song, edition);
  if (!item) return 'AVULSOS';
  return edition === '2027' ? getCategory2027(item.number) : getCategory2018(item.number);
};

export const matchesCategory = (
  song: string,
  category: 'all' | 'principais' | 'cias' | 'clamor' | 'avulsos',
  edition?: CatalogEdition
): boolean => {
  if (!song || isGroupHeaderOrMarker(song)) return false;
  if (category === 'all') return true;

  const isCias = isCiasSong(song);
  const isClamor = isClamorSong(song, edition);
  const isAvulso = isAvulsoSong(song);

  switch (category) {
    case 'avulsos':
      return isAvulso;
    case 'cias':
      return isCias && !isAvulso;
    case 'clamor':
      return isClamor;
    case 'principais':
      return isPrincipalSong(song, edition);
    default:
      return true;
  }
};
