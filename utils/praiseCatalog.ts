import { CatalogEdition, ServiceOriginEdition, ServiceRecord, ServiceSongEntry, SongEdition } from '../types';
import { PRINCIPAL_CATALOG, CIAS_CATALOG_LIST, CatalogSongEntry } from './praiseCatalogData';

export type { CatalogSongEntry };
export { PRINCIPAL_CATALOG, CIAS_CATALOG_LIST };

export interface CategoryRange {
  name: string;
  min: number;
  max: number;
}

export const CATEGORIES_2018: CategoryRange[] = [
  { name: 'CONTRA CAPA', min: 0, max: 0 },
  { name: 'CLAMOR', min: 1, max: 56 },
  { name: 'INVOCAÇÃO E COMUNHÃO', min: 57, max: 96 },
  { name: 'DEDICAÇÃO', min: 97, max: 200 },
  { name: 'MORTE, RESSURREIÇÃO E SALVAÇÃO', min: 201, max: 294 },
  { name: 'CONSOLO E ENCORAJAMENTO', min: 295, max: 385 },
  { name: 'SANTIFICAÇÃO E DERRAMAMENTO DO E.S.', min: 386, max: 477 },
  { name: 'VOLTA DE JESUS E ETERNIDADE', min: 478, max: 571 },
  { name: 'LOUVOR', min: 572, max: 649 },
  { name: 'SALMOS DE LOUVOR', min: 650, max: 665 },
  { name: 'GRUPO DE LOUVOR', min: 666, max: 730 },
  { name: 'CORINHOS', min: 731, max: 794 },
];

export const CATEGORIES_2027: CategoryRange[] = [
  { name: 'Clamor', min: 1, max: 56 },
  { name: 'Oração', min: 57, max: 71 },
  { name: 'Comunhão com o Senhor', min: 75, max: 100 },
  { name: 'Dedicação e Consagração', min: 105, max: 120 },
  { name: 'Servir o Senhor', min: 125, max: 138 },
  { name: 'Vida com Jesus', min: 141, max: 221 },
  { name: 'Amor', min: 226, max: 238 },
  { name: 'Morte e Ressurreição', min: 242, max: 269 },
  { name: 'Salvação', min: 276, max: 313 },
  { name: 'Convite para a Salvação', min: 319, max: 352 },
  { name: 'Consolo e Encorajamento', min: 356, max: 420 },
  { name: 'Santificação e Espírito Santo', min: 421, max: 449 },
  { name: 'Volta de Jesus', min: 450, max: 503 },
  { name: 'Eternidade', min: 507, max: 544 },
  { name: 'Louvor', min: 548, max: 570 },
  { name: 'Adoração e Exaltação do Senhor', min: 575, max: 663 },
  { name: 'Ação de Graças', min: 669, max: 679 },
  { name: 'A Obra do Espírito', min: 683, max: 702 },
  { name: 'Comunhão no Corpo', min: 706, max: 711 },
  { name: 'Evangelização', min: 715, max: 723 },
  { name: 'Cultos Especiais (Ceia, Consagração de Templo)', min: 727, max: 733 },
  { name: 'Corinhos', min: 740, max: 822 },
  { name: 'Corinhos de Clamor', min: 823, max: 827 },
];

export const UNCLASSIFIED_2027_CATEGORY = 'Fora das Faixas (Conferência)';

export const CIAS_CATEGORIES: CategoryRange[] = [
  { name: 'CLAMOR', min: 1, max: 13 },
  { name: 'INVOCAÇÃO E COMUNHÃO', min: 14, max: 22 },
  { name: 'DEDICAÇÃO', min: 23, max: 59 },
  { name: 'MORTE, RESSURREIÇÃO E SALVAÇÃO', min: 60, max: 108 },
  { name: 'CONSOLO E ENCORAJAMENTO', min: 109, max: 132 },
  { name: 'SANTIFICAÇÃO E DERRAMAMENTO DO E.S.', min: 133, max: 180 },
  { name: 'VOLTA DE JESUS E ETERNIDADE', min: 181, max: 219 },
  { name: 'LOUVOR', min: 220, max: 241 },
];

export interface EditionCatalogItem {
  catalogEntryId: string;
  musicId: string;
  edition: CatalogEdition;
  number: number;
  otherEditionNumber: number | null;
  title: string;
  originalLabel: string; // Ex.: "25 - SENHOR, A TI CLAMO" ou "21 - SENHOR, A TI CLAMO"
  dualPipeLabel: string; // Ex.: "25 | 21 — SENHOR, A TI CLAMO"
  category: string;
  aliases: string[];
}

export interface MusicIdentityRecord {
  musicId: string;
  title2018: string | null;
  title2027: string | null;
  entry2018: EditionCatalogItem | null;
  entry2027: EditionCatalogItem | null;
}

export interface IntegratedMusicItem {
  musicId: string;
  title: string;
  displayLabel: string;
  number2018: number | null;
  number2027: number | null;
  category2018: string | null;
  category2027: string | null;
  isExclusive2018: boolean;
  isExclusive2027: boolean;
  aliases: string[];
}

export const normalizePraiseText = (text: string): string => {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘'´`]/g, "'")
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const isGroupMarkerText = (song: string): boolean => {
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

const padNum = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

const extractMainTitleFromDisplay = (display: string): string => {
  const emIdx = display.indexOf('—');
  if (emIdx !== -1) return display.slice(emIdx + 1).trim();
  const dashIdx = display.indexOf('-');
  if (dashIdx !== -1) return display.slice(dashIdx + 1).trim();
  return display.trim();
};

export const getCategory2018 = (n18: number): string => {
  for (const cat of CATEGORIES_2018) {
    if (n18 >= cat.min && n18 <= cat.max) return cat.name;
  }
  return 'AVULSOS';
};

export const getCategory2027 = (n27: number): string => {
  for (const cat of CATEGORIES_2027) {
    if (n27 >= cat.min && n27 <= cat.max) return cat.name;
  }
  return UNCLASSIFIED_2027_CATEGORY;
};

export const getCategoryCias = (nCias: number): string => {
  for (const cat of CIAS_CATEGORIES) {
    if (nCias >= cat.min && nCias <= cat.max) return cat.name;
  }
  return 'CIAS';
};

export const formatDualPipeFromNumbers = (
  n18: number | null,
  n27: number | null,
  title: string
): string => {
  const left = n18 !== null ? padNum(n18) : 'Avulso';
  const right = n27 !== null ? padNum(n27) : 'Avulso';
  return `${left} / ${right} — ${title}`;
};

// Construção dos índices oficiais independentes e do mapa de identidade musical
const byDisplayMap = new Map<string, CatalogSongEntry>();
const byNormDisplayMap = new Map<string, CatalogSongEntry>();
const byN18Map = new Map<number, CatalogSongEntry>();
const byN27Map = new Map<number, CatalogSongEntry>();
const ciasByNumMap = new Map<number, string>();
const ciasByNormMap = new Map<string, string>();

const catalog2018List: EditionCatalogItem[] = [];
const catalog2027List: EditionCatalogItem[] = [];
const catalog2018ByNum = new Map<number, EditionCatalogItem>();
const catalog2027ByNum = new Map<number, EditionCatalogItem>();
const catalog2018ByMusicId = new Map<string, EditionCatalogItem>();
const catalog2027ByMusicId = new Map<string, EditionCatalogItem>();
const catalog2018ByLabel = new Map<string, EditionCatalogItem>();
const catalog2027ByLabel = new Map<string, EditionCatalogItem>();
const musicIdentityMap = new Map<string, MusicIdentityRecord>();
const integratedMusicList: IntegratedMusicItem[] = [];

for (const entry of PRINCIPAL_CATALOG) {
  byDisplayMap.set(entry.display, entry);
  byNormDisplayMap.set(normalizePraiseText(entry.display), entry);
  if (entry.n18 !== null) byN18Map.set(entry.n18, entry);
  if (entry.n27 !== null) byN27Map.set(entry.n27, entry);

  const mainTitle = extractMainTitleFromDisplay(entry.display);
  const aliases = entry.aliases || [];

  let item18: EditionCatalogItem | null = null;
  let item27: EditionCatalogItem | null = null;

  if (entry.n18 !== null) {
    const title18 = aliases.length > 0 ? aliases[0].toUpperCase() : mainTitle;
    const originalLabel = `${padNum(entry.n18)} - ${title18}`;
    const dualPipeLabel = formatDualPipeFromNumbers(entry.n18, entry.n27, mainTitle);
    item18 = {
      catalogEntryId: `c18:${entry.n18}`,
      musicId: entry.id,
      edition: '2018',
      number: entry.n18,
      otherEditionNumber: entry.n27,
      title: title18,
      originalLabel,
      dualPipeLabel,
      category: getCategory2018(entry.n18),
      aliases: Array.from(new Set([mainTitle, ...aliases])),
    };
    catalog2018List.push(item18);
    catalog2018ByNum.set(entry.n18, item18);
    catalog2018ByMusicId.set(entry.id, item18);
    catalog2018ByLabel.set(normalizePraiseText(originalLabel), item18);
    catalog2018ByLabel.set(normalizePraiseText(dualPipeLabel), item18);
    catalog2018ByLabel.set(normalizePraiseText(entry.display), item18);
  }

  if (entry.n27 !== null) {
    const title27 = mainTitle;
    const originalLabel = `${padNum(entry.n27)} - ${title27}`;
    const dualPipeLabel = formatDualPipeFromNumbers(entry.n18, entry.n27, title27);
    item27 = {
      catalogEntryId: `c27:${entry.n27}`,
      musicId: entry.id,
      edition: '2027',
      number: entry.n27,
      otherEditionNumber: entry.n18,
      title: title27,
      originalLabel,
      dualPipeLabel,
      category: getCategory2027(entry.n27),
      aliases: Array.from(new Set([title27, ...aliases])),
    };
    catalog2027List.push(item27);
    catalog2027ByNum.set(entry.n27, item27);
    catalog2027ByMusicId.set(entry.id, item27);
    catalog2027ByLabel.set(normalizePraiseText(originalLabel), item27);
    catalog2027ByLabel.set(normalizePraiseText(dualPipeLabel), item27);
    catalog2027ByLabel.set(normalizePraiseText(entry.display), item27);
  }

  musicIdentityMap.set(entry.id, {
    musicId: entry.id,
    title2018: item18 ? item18.title : null,
    title2027: item27 ? item27.title : null,
    entry2018: item18,
    entry2027: item27,
  });

  const resolvedTitle = item27?.title || item18?.title || mainTitle;
  integratedMusicList.push({
    musicId: entry.id,
    title: resolvedTitle,
    displayLabel: formatDualPipeFromNumbers(entry.n18, entry.n27, resolvedTitle),
    number2018: entry.n18,
    number2027: entry.n27,
    category2018: item18?.category || null,
    category2027: item27?.category || null,
    isExclusive2018: entry.n18 !== null && entry.n27 === null,
    isExclusive2027: entry.n18 === null && entry.n27 !== null,
    aliases: Array.from(new Set([resolvedTitle, ...(item18 ? [item18.title] : []), ...aliases])),
  });
}

catalog2018List.sort((a, b) => a.number - b.number);
catalog2027List.sort((a, b) => a.number - b.number);
integratedMusicList.sort((a, b) => {
  const rankA = a.number2018 !== null ? a.number2018 : 10000 + (a.number2027 ?? 0);
  const rankB = b.number2018 !== null ? b.number2018 : 10000 + (b.number2027 ?? 0);
  return rankA - rankB;
});

export const CATALOG_2018: EditionCatalogItem[] = catalog2018List;
export const CATALOG_2027: EditionCatalogItem[] = catalog2027List;
export const INTEGRATED_MUSIC_CATALOG: IntegratedMusicItem[] = integratedMusicList;
export const MUSIC_IDENTITY_MAP: ReadonlyMap<string, MusicIdentityRecord> = musicIdentityMap;

for (const ciasEntry of CIAS_CATALOG_LIST) {
  ciasByNormMap.set(normalizePraiseText(ciasEntry), ciasEntry);
  const m = ciasEntry.match(/^\(CIAS\)\s*(\d+)/i);
  if (m) {
    ciasByNumMap.set(parseInt(m[1], 10), ciasEntry);
  }
}

export const getEditionCatalog = (edition: CatalogEdition): EditionCatalogItem[] =>
  edition === '2027' ? CATALOG_2027 : CATALOG_2018;

export const getCategoriesForEdition = (edition: CatalogEdition): CategoryRange[] =>
  edition === '2027' ? CATEGORIES_2027 : CATEGORIES_2018;

export const getMusicIdentity = (musicId: string): MusicIdentityRecord | undefined =>
  musicIdentityMap.get(musicId);

export const getEditionEntryByNumber = (
  edition: CatalogEdition,
  num: number
): EditionCatalogItem | undefined =>
  edition === '2027' ? catalog2027ByNum.get(num) : catalog2018ByNum.get(num);

export const getEditionEntryByMusicId = (
  edition: CatalogEdition,
  musicId: string
): EditionCatalogItem | undefined =>
  edition === '2027' ? catalog2027ByMusicId.get(musicId) : catalog2018ByMusicId.get(musicId);

const titleMatchesEntry = (candidateTitle: string, entry: CatalogSongEntry): boolean => {
  const normCandidate = normalizePraiseText(candidateTitle);
  if (!normCandidate) return false;
  const displayTitlePart = extractMainTitleFromDisplay(entry.display);
  if (normalizePraiseText(displayTitlePart) === normCandidate) return true;
  if (entry.aliases) {
    for (const alias of entry.aliases) {
      if (normalizePraiseText(alias) === normCandidate) return true;
    }
  }
  return false;
};

export const resolveCatalogEntry = (song: string): CatalogSongEntry | null => {
  if (!song) return null;
  const trimmed = song.trim();
  if (!trimmed || isGroupMarkerText(trimmed)) return null;
  if (/^\(?CIAS\)?/i.test(trimmed)) return null;

  const exact = byDisplayMap.get(trimmed);
  if (exact) return exact;

  const normFull = byNormDisplayMap.get(normalizePraiseText(trimmed));
  if (normFull) return normFull;

  // Formato com separador "/" ou "|": "25 / 21 — ..." ou "25 | 21 — ..." ou "Avulso | 566 — ..."
  const dualMatch = trimmed.match(/^(Avulso|\d{1,3})\s*[|/]\s*(Avulso|\d{1,3})\s*[—–-]\s*(.+)$/i);
  if (dualMatch) {
    const left = dualMatch[1].toLowerCase();
    const right = dualMatch[2].toLowerCase();
    if (left !== 'avulso') {
      const n18 = parseInt(left, 10);
      const found = byN18Map.get(n18);
      if (found) return found;
    }
    if (right !== 'avulso') {
      const n27 = parseInt(right, 10);
      const found = byN27Map.get(n27);
      if (found) return found;
    }
  }

  // Formato simples: "00 - ...", "25 - ...", "793 - ..."
  const singleMatch = trimmed.match(/^(\d{1,3})\s*[—–-]\s*(.+)$/);
  if (singleMatch) {
    const num = parseInt(singleMatch[1], 10);
    const titlePart = singleMatch[2].trim();

    if (num >= 0 && num <= 794) {
      const entry18 = byN18Map.get(num);
      if (entry18 && titleMatchesEntry(titlePart, entry18)) {
        return entry18;
      }
      const entry27 = byN27Map.get(num);
      if (entry27 && titleMatchesEntry(titlePart, entry27)) {
        return entry27;
      }
      if (entry18 && !/\(AVULSO\)/i.test(trimmed)) {
        return entry18;
      }
    } else if (num > 794 && num <= 827) {
      const entry27 = byN27Map.get(num);
      if (entry27 && (titleMatchesEntry(titlePart, entry27) || !/\(AVULSO\)/i.test(trimmed))) {
        return entry27;
      }
    }
  }

  return null;
};

export const resolveEditionItem = (
  song: string,
  preferredEdition: CatalogEdition = '2018'
): EditionCatalogItem | null => {
  if (!song) return null;
  const trimmed = song.trim();
  if (!trimmed || isGroupMarkerText(trimmed) || /^\(?CIAS\)?/i.test(trimmed)) return null;
  if (/\(AVULSO\)/i.test(trimmed)) return null;

  const norm = normalizePraiseText(trimmed);
  if (preferredEdition === '2027') {
    const exact27 = catalog2027ByLabel.get(norm);
    if (exact27) return exact27;
  } else {
    const exact18 = catalog2018ByLabel.get(norm);
    if (exact18) return exact18;
  }

  // Formato com "/" ou "|"
  const dualMatch = trimmed.match(/^(Avulso|\d{1,3})\s*[|/]\s*(Avulso|\d{1,3})\s*[—–-]\s*(.+)$/i);
  if (dualMatch) {
    const left = dualMatch[1].toLowerCase();
    const right = dualMatch[2].toLowerCase();
    if (left === 'avulso' && right !== 'avulso') {
      return catalog2027ByNum.get(parseInt(right, 10)) || null;
    }
    if (right === 'avulso' && left !== 'avulso') {
      return catalog2018ByNum.get(parseInt(left, 10)) || null;
    }
    if (preferredEdition === '2027' && right !== 'avulso') {
      return catalog2027ByNum.get(parseInt(right, 10)) || null;
    }
    if (left !== 'avulso') {
      return catalog2018ByNum.get(parseInt(left, 10)) || null;
    }
  }

  // Formato simples "NN - Título"
  const singleMatch = trimmed.match(/^(\d{1,3})\s*[—–-]\s*(.+)$/);
  if (singleMatch) {
    const num = parseInt(singleMatch[1], 10);
    const titlePart = singleMatch[2].trim();

    if (preferredEdition === '2027') {
      const c27 = catalog2027ByNum.get(num);
      const entry27 = byN27Map.get(num);
      if (c27 && entry27 && titleMatchesEntry(titlePart, entry27)) return c27;
      if (c27 && num > 794) return c27;
      // Fallback caso seja registro exclusivo da 2018 digitado manualmente
      const c18 = catalog2018ByNum.get(num);
      const entry18 = byN18Map.get(num);
      if (c18 && entry18 && titleMatchesEntry(titlePart, entry18)) return c18;
      if (c27) return c27;
    } else {
      const c18 = catalog2018ByNum.get(num);
      const entry18 = byN18Map.get(num);
      if (c18 && entry18 && titleMatchesEntry(titlePart, entry18)) return c18;
      const c27 = catalog2027ByNum.get(num);
      const entry27 = byN27Map.get(num);
      if (c27 && entry27 && titleMatchesEntry(titlePart, entry27) && num > 794) return c27;
      if (c18) return c18;
      if (c27 && num > 794) return c27;
    }
  }

  return null;
};

export const resolveCiasCanonical = (song: string): string | null => {
  if (!song) return null;
  const trimmed = song.trim();
  if (!trimmed.toUpperCase().startsWith('(CIAS)')) return null;

  const byNorm = ciasByNormMap.get(normalizePraiseText(trimmed));
  if (byNorm) return byNorm;

  const m = trimmed.match(/^\(CIAS\)\s*(\d+)/i);
  if (m) {
    const num = parseInt(m[1], 10);
    const official = ciasByNumMap.get(num);
    if (official) return official;
  }
  return null;
};

/**
 * Retorna a chave de identidade musical permanente (musicId) para consolidar histórico entre edições.
 */
export const getCanonicalSongKey = (song: string): string => {
  if (!song) return '';
  const trimmed = song.trim();
  if (isGroupMarkerText(trimmed)) {
    return `GROUP:${normalizePraiseText(trimmed)}`;
  }

  if (trimmed.toUpperCase().startsWith('(CIAS)')) {
    const m = trimmed.match(/^\(CIAS\)\s*(\d+)/i);
    if (m) {
      const num = parseInt(m[1], 10);
      if (num >= 1 && num <= 241) return `CIAS:${num}`;
    }
    return `CUSTOM:${normalizePraiseText(trimmed)}`;
  }

  const catalogEntry = resolveCatalogEntry(trimmed);
  if (catalogEntry) return catalogEntry.id;

  return `CUSTOM:${normalizePraiseText(trimmed)}`;
};

/**
 * Formata no padrão de montagem do culto: "2018 | 2027 — Título" (2018 primeiro, 2027 depois).
 */
export const formatDualPipeDisplay = (
  song: string,
  preferredEdition?: CatalogEdition
): string => {
  if (!song) return song;
  const trimmed = song.trim();
  if (!trimmed || isGroupMarkerText(trimmed)) return song;

  if (trimmed.toUpperCase().startsWith('(CIAS)')) {
    return resolveCiasCanonical(trimmed) || trimmed;
  }

  const entry = resolveCatalogEntry(trimmed);
  if (entry) {
    const mainTitle = extractMainTitleFromDisplay(entry.display);
    if (preferredEdition === '2018' && entry.aliases && entry.aliases.length > 0) {
      return formatDualPipeFromNumbers(entry.n18, entry.n27, entry.aliases[0].toUpperCase());
    }
    return formatDualPipeFromNumbers(entry.n18, entry.n27, mainTitle);
  }

  return song;
};

/**
 * Formata para exibição da edição original ("NN - TÍTULO") sem misturar numerações.
 */
export const formatEditionSongDisplay = (
  song: string,
  edition: CatalogEdition = '2018'
): string => {
  if (!song) return song;
  const trimmed = song.trim();
  if (!trimmed || isGroupMarkerText(trimmed)) return song;
  if (trimmed.toUpperCase().startsWith('(CIAS)')) {
    return resolveCiasCanonical(trimmed) || trimmed;
  }

  const item = resolveEditionItem(trimmed, edition);
  if (item) return item.originalLabel;
  return song;
};

// Compatibilidade com assinatura anterior onde necessário
export const formatSongDisplay = (song: string): string => formatDualPipeDisplay(song);

/**
 * Resolve um item salvo em um ServiceRecord (legado ou estruturado) para sua edição real,
 * categoria daquela edição e identidade musical compartilhada (musicId).
 */
export interface ResolvedServiceSongUsage {
  edition: SongEdition;
  catalogEntryId?: string;
  musicId: string;
  number: number | null;
  title: string;
  category: string;
  originalLabel: string;
  dualPipeLabel: string;
  rawLabel: string;
}

export const resolveSongEntryFromText = (
  rawSong: string,
  serviceEdition: ServiceOriginEdition = 'integrated'
): ServiceSongEntry => {
  const trimmed = rawSong.trim();

  if (isGroupMarkerText(trimmed)) {
    return {
      edition: 'group',
      musicId: `GROUP:${normalizePraiseText(trimmed)}`,
      number: null,
      title: trimmed,
      category: 'ORGANIZADOR',
      label: trimmed,
    };
  }

  if (trimmed.toUpperCase().startsWith('(CIAS)')) {
    const canonicalCias = resolveCiasCanonical(trimmed);
    const m = trimmed.match(/^\(CIAS\)\s*(\d+)\s*[-–—]?\s*(.*)$/i);
    const num = m ? parseInt(m[1], 10) : null;
    if (canonicalCias && num !== null && num >= 1 && num <= 241) {
      const title = canonicalCias.replace(/^\(CIAS\)\s*\d+\s*[-–—]\s*/i, '').trim();
      return {
        edition: 'cias',
        catalogEntryId: `cias:${num}`,
        musicId: `CIAS:${num}`,
        number: num,
        title,
        category: getCategoryCias(num),
        label: canonicalCias,
      };
    }
    return {
      edition: 'avulso',
      musicId: `CUSTOM:${normalizePraiseText(trimmed)}`,
      number: null,
      title: trimmed,
      category: 'AVULSOS',
      label: trimmed,
    };
  }

  // Formato integrado explícito "N18 / N27 — ..." ou "N18 | N27 — ..."
  const isDualInput = /^(Avulso|\d{1,3})\s*[|/]\s*(Avulso|\d{1,3})\s*[—–-]\s*(.+)$/i.test(trimmed);
  if (serviceEdition === 'integrated' || isDualInput) {
    const catalogEntry = resolveCatalogEntry(trimmed);
    if (catalogEntry) {
      const identity = musicIdentityMap.get(catalogEntry.id);
      if (identity) {
        if (identity.entry2018 && identity.entry2027) {
          return {
            edition: 'integrated',
            catalogEntryId: identity.entry2027.catalogEntryId,
            musicId: identity.musicId,
            number: identity.entry2027.number,
            title: identity.entry2027.title,
            category: identity.entry2027.category,
            label: identity.entry2027.dualPipeLabel,
          };
        }
        if (identity.entry2027) {
          return {
            edition: '2027',
            catalogEntryId: identity.entry2027.catalogEntryId,
            musicId: identity.musicId,
            number: identity.entry2027.number,
            title: identity.entry2027.title,
            category: identity.entry2027.category,
            label: identity.entry2027.dualPipeLabel,
          };
        }
        if (identity.entry2018) {
          return {
            edition: '2018',
            catalogEntryId: identity.entry2018.catalogEntryId,
            musicId: identity.musicId,
            number: identity.entry2018.number,
            title: identity.entry2018.title,
            category: identity.entry2018.category,
            label: identity.entry2018.dualPipeLabel,
          };
        }
      }
    }
  }

  const preferredEdition: CatalogEdition = serviceEdition === '2027' ? '2027' : '2018';
  const item = resolveEditionItem(trimmed, preferredEdition);
  if (item) {
    return {
      edition: item.edition,
      catalogEntryId: item.catalogEntryId,
      musicId: item.musicId,
      number: item.number,
      title: item.title,
      category: item.category,
      label: item.dualPipeLabel,
    };
  }

  return {
    edition: 'avulso',
    musicId: `CUSTOM:${normalizePraiseText(trimmed)}`,
    number: null,
    title: trimmed,
    category: 'AVULSOS',
    label: trimmed,
  };
};

export const resolveRecordSongUsages = (record: ServiceRecord): ResolvedServiceSongUsage[] => {
  const defaultEdition: ServiceOriginEdition = record.collectionEdition || '2018';
  const songs = Array.isArray(record.songs) ? record.songs : [];
  const storedEntries = Array.isArray(record.songEntries) ? record.songEntries : [];

  return songs.map((rawSong, index) => {
    const stored = storedEntries[index];
    if (stored && stored.edition) {
      if (stored.edition === 'group') {
        return {
          edition: 'group',
          musicId: stored.musicId || `GROUP:${normalizePraiseText(rawSong)}`,
          number: null,
          title: stored.title || rawSong,
          category: 'ORGANIZADOR',
          originalLabel: rawSong,
          dualPipeLabel: rawSong,
          rawLabel: rawSong,
        };
      }
      if (stored.edition === 'cias') {
        const num = stored.number ?? null;
        const canonical = resolveCiasCanonical(rawSong) || stored.label || rawSong;
        return {
          edition: 'cias',
          catalogEntryId: stored.catalogEntryId || (num !== null ? `cias:${num}` : undefined),
          musicId: stored.musicId || (num !== null ? `CIAS:${num}` : `CUSTOM:${normalizePraiseText(rawSong)}`),
          number: num,
          title: stored.title,
          category: stored.category || (num !== null ? getCategoryCias(num) : 'CIAS'),
          originalLabel: canonical,
          dualPipeLabel: canonical,
          rawLabel: rawSong,
        };
      }
      if (stored.edition === 'integrated') {
        const identity = stored.musicId ? musicIdentityMap.get(stored.musicId) : undefined;
        const resolvedEntry = identity?.entry2027 || identity?.entry2018 || resolveEditionItem(rawSong, '2027');
        if (resolvedEntry) {
          return {
            edition: 'integrated',
            catalogEntryId: resolvedEntry.catalogEntryId,
            musicId: resolvedEntry.musicId,
            number: resolvedEntry.number,
            title: resolvedEntry.title,
            category: resolvedEntry.category,
            originalLabel: resolvedEntry.dualPipeLabel,
            dualPipeLabel: resolvedEntry.dualPipeLabel,
            rawLabel: rawSong,
          };
        }
      }
      if (stored.edition === '2018' || stored.edition === '2027') {
        const editionItem =
          (stored.number !== null && stored.number !== undefined
            ? getEditionEntryByNumber(stored.edition, stored.number)
            : null) || resolveEditionItem(rawSong, stored.edition);
        if (editionItem) {
          return {
            edition: editionItem.edition,
            catalogEntryId: editionItem.catalogEntryId,
            musicId: editionItem.musicId,
            number: editionItem.number,
            title: editionItem.title,
            category: editionItem.category,
            originalLabel: editionItem.originalLabel,
            dualPipeLabel: editionItem.dualPipeLabel,
            rawLabel: rawSong,
          };
        }
        return {
          edition: stored.edition,
          catalogEntryId: stored.catalogEntryId,
          musicId: stored.musicId || `CUSTOM:${normalizePraiseText(rawSong)}`,
          number: stored.number ?? null,
          title: stored.title,
          category: stored.category || 'AVULSOS',
          originalLabel: stored.label || rawSong,
          dualPipeLabel: stored.label || rawSong,
          rawLabel: rawSong,
        };
      }
      return {
        edition: 'avulso',
        musicId: stored.musicId || `CUSTOM:${normalizePraiseText(rawSong)}`,
        number: null,
        title: stored.title || rawSong,
        category: 'AVULSOS',
        originalLabel: rawSong,
        dualPipeLabel: rawSong,
        rawLabel: rawSong,
      };
    }

    // Retrocompatibilidade para registros existentes sem songEntries
    const resolved = resolveSongEntryFromText(rawSong, defaultEdition);
    if (resolved.edition === '2018' || resolved.edition === '2027') {
      const editionItem =
        resolved.number !== null && resolved.number !== undefined
          ? getEditionEntryByNumber(resolved.edition, resolved.number)
          : null;
      return {
        edition: resolved.edition,
        catalogEntryId: resolved.catalogEntryId,
        musicId: resolved.musicId || `CUSTOM:${normalizePraiseText(rawSong)}`,
        number: resolved.number ?? null,
        title: resolved.title,
        category: resolved.category || 'AVULSOS',
        originalLabel: editionItem ? editionItem.originalLabel : rawSong,
        dualPipeLabel: editionItem ? editionItem.dualPipeLabel : rawSong,
        rawLabel: rawSong,
      };
    }
    if (resolved.edition === 'integrated') {
      const identity = resolved.musicId ? musicIdentityMap.get(resolved.musicId) : undefined;
      const dual = identity?.entry2027?.dualPipeLabel || identity?.entry2018?.dualPipeLabel || resolved.label;
      return {
        edition: 'integrated',
        catalogEntryId: resolved.catalogEntryId,
        musicId: resolved.musicId || `CUSTOM:${normalizePraiseText(rawSong)}`,
        number: resolved.number ?? null,
        title: resolved.title,
        category: resolved.category || 'AVULSOS',
        originalLabel: dual,
        dualPipeLabel: dual,
        rawLabel: rawSong,
      };
    }

    return {
      edition: resolved.edition,
      catalogEntryId: resolved.catalogEntryId,
      musicId: resolved.musicId || `CUSTOM:${normalizePraiseText(rawSong)}`,
      number: resolved.number ?? null,
      title: resolved.title,
      category: resolved.category || 'AVULSOS',
      originalLabel: rawSong,
      dualPipeLabel: rawSong,
      rawLabel: rawSong,
    };
  });
};

export const isPreserved2018OnlySong = (song: string): boolean => {
  const entry = resolveCatalogEntry(song);
  return Boolean(entry && entry.n18 !== null && entry.n18 !== 0 && entry.n27 === null);
};

export const isNew2027OnlySong = (song: string): boolean => {
  const entry = resolveCatalogEntry(song);
  return Boolean(entry && entry.n18 === null && entry.n27 !== null);
};

export const matchesIntegratedItemSearch = (
  item: IntegratedMusicItem,
  query: string,
  editionScope: '2018' | '2027' | 'all' = 'all'
): boolean => {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return true;

  const numOnlyMatch = trimmedQuery.replace(/[|/\s]/g, '').match(/^\d+$/);
  if (editionScope === '2018' || editionScope === '2027') {
    const targetNum = editionScope === '2018' ? item.number2018 : item.number2027;
    if (targetNum === null) return false;

    if (numOnlyMatch) {
      const qNum = parseInt(numOnlyMatch[0], 10);
      return targetNum === qNum;
    }

    const normQuery = normalizePraiseText(trimmedQuery);
    if (!normQuery) return true;
    const ownLabel = `${targetNum} ${item.title}`;
    if (normalizePraiseText(ownLabel).includes(normQuery)) return true;
    if (normalizePraiseText(item.title).includes(normQuery)) return true;
    return false;
  }

  const normQuery = normalizePraiseText(trimmedQuery);
  if (normQuery) {
    if (normalizePraiseText(item.displayLabel).includes(normQuery)) return true;
    for (const alias of item.aliases) {
      if (normalizePraiseText(alias).includes(normQuery)) return true;
    }
  }

  if (numOnlyMatch) {
    const qNum = parseInt(numOnlyMatch[0], 10);
    if (item.number2018 === qNum || item.number2027 === qNum) return true;
  }

  return false;
};

export const getIntegratedItemSearchScore = (
  item: IntegratedMusicItem,
  query: string,
  editionScope: '2018' | '2027' | 'all' = 'all'
): number => {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return 0;

  if (/^\d+$/.test(trimmedQuery)) {
    const qNum = parseInt(trimmedQuery, 10);
    if (editionScope === '2018') return item.number2018 === qNum ? 1 : 30;
    if (editionScope === '2027') return item.number2027 === qNum ? 1 : 30;
    if (item.number2018 === qNum && item.number2027 === qNum) return 1;
    if (item.number2027 === qNum || item.number2018 === qNum) return 2;
    return 30;
  }

  const normQuery = normalizePraiseText(trimmedQuery);
  const normTitle = normalizePraiseText(item.title);
  if (normTitle.startsWith(normQuery)) return 5;
  if (normTitle.includes(normQuery)) return 10;
  return 20;
};

export const matchesEditionItemSearch = (item: EditionCatalogItem, query: string): boolean => {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return true;

  const normQuery = normalizePraiseText(trimmedQuery);
  if (normQuery) {
    if (normalizePraiseText(item.originalLabel).includes(normQuery)) return true;
    if (normalizePraiseText(item.dualPipeLabel).includes(normQuery)) return true;
    for (const alias of item.aliases) {
      if (normalizePraiseText(alias).includes(normQuery)) return true;
    }
  }

  const numOnlyMatch = trimmedQuery.replace(/[|/\s]/g, '').match(/^\d+$/);
  if (numOnlyMatch) {
    const qNum = parseInt(numOnlyMatch[0], 10);
    if (item.number === qNum || item.otherEditionNumber === qNum) return true;
  }

  return false;
};

export const getEditionItemSearchScore = (item: EditionCatalogItem, query: string): number => {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return 0;

  if (/^\d+$/.test(trimmedQuery)) {
    const qNum = parseInt(trimmedQuery, 10);
    if (item.number === qNum) return 1;
    if (item.otherEditionNumber === qNum) return 2;
    return 30;
  }

  const normQuery = normalizePraiseText(trimmedQuery);
  const normTitle = normalizePraiseText(item.title);
  if (normTitle.startsWith(normQuery)) return 5;
  if (normTitle.includes(normQuery)) return 10;
  return 20;
};

export const matchesSongSearch = (song: string, query: string): boolean => {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return true;

  const normQuery = normalizePraiseText(trimmedQuery);
  if (normQuery && normalizePraiseText(song).includes(normQuery)) {
    return true;
  }

  const formattedPipe = formatDualPipeDisplay(song);
  if (formattedPipe !== song && normQuery && normalizePraiseText(formattedPipe).includes(normQuery)) {
    return true;
  }

  const entry = resolveCatalogEntry(song);
  if (entry) {
    if (entry.aliases && normQuery) {
      for (const alias of entry.aliases) {
        if (normalizePraiseText(alias).includes(normQuery)) return true;
      }
    }

    const numOnlyMatch = trimmedQuery.replace(/[|/\s]/g, '').match(/^\d+$/);
    if (numOnlyMatch) {
      const qNum = parseInt(numOnlyMatch[0], 10);
      if (entry.n18 === qNum || entry.n27 === qNum) return true;
    }
  }

  return false;
};

export const getSongSearchScore = (song: string, query: string): number => {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return 0;

  const isNumericQuery = /^\d+$/.test(trimmedQuery);
  const qNum = isNumericQuery ? parseInt(trimmedQuery, 10) : null;
  const entry = resolveCatalogEntry(song);
  const isCias = song.trim().toUpperCase().startsWith('(CIAS)');

  const score = isCias ? 100 : 0;

  if (qNum !== null) {
    if (entry) {
      if (entry.n27 === qNum && entry.n18 === qNum) return score + 1;
      if (entry.n27 === qNum) return score + 2;
      if (entry.n18 === qNum) return score + 3;
      return score + 50;
    }
    if (isCias) {
      const m = song.match(/^\(CIAS\)\s*(\d+)/i);
      if (m && parseInt(m[1], 10) === qNum) return score + 4;
    }
    return score + 60;
  }

  const normQuery = normalizePraiseText(trimmedQuery);
  const normSong = normalizePraiseText(song);
  if (normSong.startsWith(normQuery)) return score + 5;
  if (normSong.includes(normQuery)) return score + 10;
  return score + 20;
};

export const compareSongsByNumber = (a: string, b: string): number => {
  const entryA = resolveCatalogEntry(a);
  const entryB = resolveCatalogEntry(b);
  const ciasA = a.trim().toUpperCase().startsWith('(CIAS)');
  const ciasB = b.trim().toUpperCase().startsWith('(CIAS)');

  const getRank = (s: string, entry: CatalogSongEntry | null, isCias: boolean): number => {
    if (entry) {
      if (entry.n18 !== null) return entry.n18;
      if (entry.n27 !== null) return 10000 + entry.n27;
    }
    if (isCias) {
      const m = s.match(/^\(CIAS\)\s*(\d+)/i);
      const n = m ? parseInt(m[1], 10) : 999;
      return 20000 + n;
    }
    return 30000;
  };

  const rankA = getRank(a, entryA, ciasA);
  const rankB = getRank(b, entryB, ciasB);
  if (rankA !== rankB) return rankA - rankB;
  return a.localeCompare(b, undefined, { numeric: true });
};

export const hasDualCatalogFormat = (collection?: string[]): boolean => {
  if (!Array.isArray(collection) || collection.length === 0) return false;
  return collection.some(
    (s) =>
      typeof s === 'string' &&
      (/^\d+\s*[|/]\s*(\d+|Avulso)\s*[—–-]/i.test(s) || /^Avulso\s*[|/]\s*\d+\s*[—–-]/i.test(s))
  );
};

export const buildInitialPraiseList = (): string[] => [
  ...CATALOG_2018.map((e) => e.originalLabel),
  ...CIAS_CATALOG_LIST,
];

export const buildInitial2027List = (): string[] =>
  CATALOG_2027.map((e) => e.originalLabel);

/**
 * Converte uma coletânea (legada, temporária com barra "/" ou atual) para o catálogo independente da edição 2018 + CIAS + Avulsos.
 * Remove automaticamente itens exclusivos de 2027 ("Avulso / N27") da coleção 2018, preservando 100% os avulsos personalizados.
 */
export const sanitizeCollection2018 = (
  savedCollection?: string[],
  customSongs?: string[]
): string[] => {
  const byKey = new Map<string, string>();

  for (const entry of CATALOG_2018) {
    byKey.set(entry.catalogEntryId, entry.originalLabel);
  }
  for (const cias of CIAS_CATALOG_LIST) {
    byKey.set(getCanonicalSongKey(cias), cias);
  }

  const extras = [...(savedCollection || []), ...(customSongs || [])];
  for (const item of extras) {
    if (!item || typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || isGroupMarkerText(trimmed)) continue;

    if (trimmed.toUpperCase().startsWith('(CIAS)')) {
      const key = getCanonicalSongKey(trimmed);
      if (!byKey.has(key)) byKey.set(key, trimmed);
      continue;
    }

    const catalogEntry = resolveCatalogEntry(trimmed);
    if (catalogEntry) {
      // Se for exclusivo da 2027 (n18 === null), não deve entrar no catálogo da 2018
      continue;
    }

    const customKey = `CUSTOM:${normalizePraiseText(trimmed)}`;
    if (!byKey.has(customKey)) {
      byKey.set(customKey, trimmed);
    }
  }

  return Array.from(byKey.values()).sort(compareSongsByNumber);
};

export const sanitizeCollection2027 = (savedCollection2027?: string[]): string[] => {
  const byKey = new Map<string, string>();

  for (const entry of CATALOG_2027) {
    byKey.set(entry.catalogEntryId, entry.originalLabel);
  }

  for (const item of savedCollection2027 || []) {
    if (!item || typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || isGroupMarkerText(trimmed)) continue;
    const edItem = resolveEditionItem(trimmed, '2027');
    if (edItem && edItem.edition === '2027' && !byKey.has(edItem.catalogEntryId)) {
      byKey.set(edItem.catalogEntryId, trimmed);
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const na = parseInt(a.match(/^(\d+)/)?.[1] || '9999', 10);
    const nb = parseInt(b.match(/^(\d+)/)?.[1] || '9999', 10);
    return na - nb;
  });
};

export const extractCustomAvulsosFromCollection = (
  savedCollection?: string[],
  customSongs?: string[]
): string[] => {
  const seen = new Map<string, string>();
  const all = [...(customSongs || []), ...(savedCollection || [])];
  for (const item of all) {
    if (!item || typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || isGroupMarkerText(trimmed)) continue;
    if (trimmed.toUpperCase().startsWith('(CIAS)')) {
      const m = trimmed.match(/^\(CIAS\)\s*(\d+)/i);
      const num = m ? parseInt(m[1], 10) : null;
      if (num !== null && num >= 1 && num <= 241) continue;
    }
    if (resolveCatalogEntry(trimmed)) continue;
    const k = normalizePraiseText(trimmed);
    if (!seen.has(k)) seen.set(k, trimmed);
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
};

// Alias retrocompatível
export const upgradePraiseCollection = sanitizeCollection2018;
export const getCatalogThematicCategory2027 = getCategory2027;
