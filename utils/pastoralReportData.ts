import { CatalogEdition, PraiseLearningItem, ServiceRecord, WorkerRole, WorkerRolesMap } from '../types';
import {
  computeAvulsoStats,
  computeEditionAnalytics,
  EditionAnalyticsSummary,
} from './praiseAnalytics';
import {
  DAY_NAMES_SHORT,
  allowsPropheticMeeting,
  isEbdService,
  normalizeServiceDescription,
  parseLocalDate,
  toLocalDateString,
} from './dateUtils';
import {
  CATEGORIES_2018,
  CATEGORIES_2027,
  CIAS_CATEGORIES,
  getEditionEntryByMusicId,
  resolveRecordSongUsages,
} from './praiseCatalog';
import {
  getWorkerRole,
  getWorkerRoleMeta,
  isServiceTypeEligibleForRole,
} from './workerRoles';

export interface PastoralReportOptions {
  churchName: string;
  startDate: string;
  endDate: string;
  periodLabel: string;
  primaryEdition: CatalogEdition;
  preparedBy?: string;
  recipient?: string;
  notes?: string;
  // Blocos gerais
  includeExecutiveSummary?: boolean;
  includeHighlights?: boolean;
  includeActionPlan?: boolean;
  includeNotesAndSignatures?: boolean;
  // Presença e Dons
  includeAttendance: boolean;
  includeAttendanceMonthly?: boolean;
  includeVisitorsBreakdown?: boolean;
  includeEbdBreakdown?: boolean;
  includeTopServices?: boolean;
  includeSpiritualGifts?: boolean;
  includeSpiritualGiftsMonthly?: boolean;
  // Louvores
  includePraises: boolean;
  includePraiseCoverage?: boolean;
  includePraiseRepetition?: boolean;
  includePraiseTopSongs?: boolean;
  includePraiseExtras?: boolean;
  // Equipe
  includeWorkers: boolean;
  includePropheticInWorkers?: boolean;
  includeWordOrigin?: boolean;
  includeWorkerRankings?: boolean;
  includeWorkerDayMap?: boolean;
  includeWorkerProfiles: boolean;
  // Extras e anexos
  includeScriptures: boolean;
  includeIntegrity: boolean;
  includeServiceList: boolean;
  workerRoles?: WorkerRolesMap;
  ignoredGaps?: string[];
}

export interface MonthlyAttendancePoint {
  monthKey: string;
  shortLabel: string;
  fullLabel: string;
  servicesCount: number;
  servicesWithAttendance: number;
  sumMembers: number;
  sumVisitors: number;
  sumTotal: number;
  avgTotal: number;
  avgMembers: number;
  avgVisitors: number;
  totalPraises: number;
}

export interface ServiceTypeAttendanceStat {
  key: string;
  label: string;
  count: number;
  validAttendanceCount: number;
  avgTotal: number;
  avgMembers: number;
  avgVisitors: number;
  sumTotal: number;
}

export interface EbdBreakdownStats {
  count: number;
  avgTotal: number;
  avgAdults: number;
  avgCias: number;
  adultsPercent: number;
  ciasPercent: number;
  totalAdultMembers: number;
  totalCiasMembers: number;
  totalAdultVisitors: number;
  totalCiasVisitors: number;
}

export interface AttendanceHighlight {
  date: string;
  description: string;
  members: number;
  visitors: number;
  total: number;
}

export interface PraiseSongRankItem {
  number: number;
  title: string;
  category: string;
  count: number;
  lastDate: string | null;
}

export interface PraiseGroupSummary {
  totalSongs: number;
  playedCount: number;
  unplayedCount: number;
  playedPercent: number;
  totalExecutions: number;
  topSongs: PraiseSongRankItem[];
}

export interface PraiseCategoryCoverage {
  name: string;
  totalSongs: number;
  playedCount: number;
  unplayedCount: number;
  playedPercent: number;
  totalExecutions: number;
  isClamor: boolean;
}

export interface RepetitionFrequencyBand {
  key: '1' | '2-4' | '5-7' | '8-11' | '12+';
  label: string;
  desc: string;
  count: number;
  percent: number;
}

export interface RepetitionSummary {
  totalNonClamorExecutions: number;
  distinctSongsPlayed: number;
  avgExecutionsPerSong: number;
  totalRepeatEpisodes: number;
  over30Count: number;
  over30Percent: number;
  under30Count: number;
  under30Percent: number;
  avgDaysBetweenRepeats: number | null;
  periodMonths: number;
  bands: RepetitionFrequencyBand[];
  level: 'baixa' | 'moderada' | 'alta' | 'sem_dados';
  label: string;
  explanation: string;
}

export interface WorkerRoleRankItem {
  rank: number;
  name: string;
  role: WorkerRole;
  roleLabel: string;
  count: number;
  percentOfRole: number;
}

export interface DayRoleBreakdown {
  key: string;
  shortLabel: string;
  gate: number;
  praise: number;
  word: number;
  propheticMeeting: number;
  total: number;
}

export interface WorkerReportRow {
  name: string;
  role: WorkerRole;
  roleLabel: string;
  gate: number;
  praise: number;
  word: number;
  propheticMeeting: number;
  total: number;
  distinctServicesCount: number;
  percentOfTeamActs: number;
  byDayRole: DayRoleBreakdown[];
  topServiceTypes: { label: string; count: number; pct: number }[];
  topScriptureBooks: { book: string; count: number }[];
  scriptureCount: number;
  lastDateInFullHistory: string | null;
  daysSinceLast: number | null;
  statusTag: 'alta' | 'regular' | 'baixa' | 'inativo';
  topSummary: string;
  lowSummary: string;
  adviceSummary: string;
  summaryText: string;
}

export interface SpiritualGiftsTypeStat {
  key: string;
  label: string;
  informedCount: number;
  withGiftsCount: number;
  percentWithGifts: number;
  totalGiftsCount: number;
  avgGiftsWhenPresent: number;
}

export interface SpiritualGiftsMonthlyPoint {
  monthKey: string;
  shortLabel: string;
  fullLabel: string;
  informedCount: number;
  withGiftsCount: number;
  percentWithGifts: number;
  totalGiftsCount: number;
  avgAttendance: number | null;
}

export interface SpiritualGiftsSummary {
  informedCount: number;
  withGiftsCount: number;
  withoutGiftsCount: number;
  percentWithGifts: number;
  totalGiftsCount: number;
  avgGiftsWhenPresent: number;
  avgGiftsPerInformedService: number;
  byType: SpiritualGiftsTypeStat[];
  byMonth: SpiritualGiftsMonthlyPoint[];
}

export interface WordOriginBreakdown {
  totalEligible: number;
  pastor: number;
  localTeam: number;
  visitors: number;
  transmission: number;
  unfilled: number;
}

export interface BiblicalBookCount {
  book: string;
  count: number;
  samples: string[];
}

export interface CalendarGapSummary {
  date: string;
  formattedDate: string;
  dayName: string;
  type: 'missing_service' | 'missing_ebd' | 'missing_dom';
}

export interface ChronologicalServiceRow {
  date: string;
  formattedDate: string;
  dayShort: string;
  description: string;
  songsCount: number;
  members: number | null;
  visitors: number | null;
  totalAttendance: number | null;
  gate: string;
  praise: string;
  word: string;
  propheticMeeting: string;
  spiritualGiftsLabel: string;
  scripture: string;
}

export interface AttentionItem {
  severity: 'info' | 'warning' | 'positive';
  category: 'Frequência' | 'Louvores' | 'Equipe' | 'Registros';
  title: string;
  detail: string;
}

export interface PastoralReportData {
  options: PastoralReportOptions;
  generatedAt: Date;
  totalServices: number;
  servicesWithAttendance: number;
  previousPeriodComparison: {
    label: string;
    servicesCount: number;
    avgAttendance: number | null;
    avgDiffPercent: number | null;
  } | null;
  attendance: {
    sumTotal: number;
    sumMembers: number;
    sumVisitors: number;
    avgTotal: number;
    avgMembers: number;
    avgVisitors: number;
    visitorPercent: number;
    trendPercent: number | null;
    peak: AttendanceHighlight | null;
    lowest: AttendanceHighlight | null;
    topServices: AttendanceHighlight[];
    byMonth: MonthlyAttendancePoint[];
    byType: ServiceTypeAttendanceStat[];
    ebd: EbdBreakdownStats | null;
  };
  praises: {
    totalExecutions: number;
    avgPerService: number;
    edition2018: EditionAnalyticsSummary;
    edition2027: EditionAnalyticsSummary;
    principalAll: PraiseGroupSummary;
    principalNoClamor: PraiseGroupSummary;
    clamor: PraiseGroupSummary;
    principalCategories: PraiseCategoryCoverage[];
    cias: PraiseGroupSummary;
    ciasNoClamor: PraiseGroupSummary;
    ciasCategories: PraiseCategoryCoverage[];
    avulsosTotalExecutions: number;
    topAvulsos: { title: string; count: number; lastDate: string | null }[];
    repetition: RepetitionSummary;
    learning: {
      total: number;
      notStarted: number;
      learning: number;
      correcting: number;
      learned: number;
      percent: number;
    };
  };
  workers: {
    pastorRows: WorkerReportRow[];
    teamRows: WorkerReportRow[];
    allRows: WorkerReportRow[];
    inactiveTeamRows: WorkerReportRow[];
    totalTeamActs: number;
    totalGateActs: number;
    totalPraiseActs: number;
    totalWordActs: number;
    totalPropheticActs: number;
    activeTeamCount: number;
    totalTeamRegistered: number;
    avgActsPerActiveMember: number;
    avgIntervalDays: number | null;
    wordOrigin: WordOriginBreakdown;
    rankingsByRole: {
      gate: WorkerRoleRankItem[];
      praise: WorkerRoleRankItem[];
      word: WorkerRoleRankItem[];
      propheticMeeting: WorkerRoleRankItem[];
    };
  };
  spiritualGifts: SpiritualGiftsSummary;
  integrity: {
    withAttendanceCount: number;
    withAttendancePercent: number;
    withGateCount: number;
    withPraiseWorkerCount: number;
    praiseWorkerEligibleCount: number;
    withWordCount: number;
    wordEligibleCount: number;
    withPropheticCount: number;
    propheticEligibleCount: number;
    withSongsCount: number;
    withScriptureCount: number;
    scriptureEligibleCount: number;
    incompleteCount: number;
    gaps: CalendarGapSummary[];
    topBiblicalBooks: BiblicalBookCount[];
  };
  chronologicalServices: ChronologicalServiceRow[];
  executiveParagraphs: string[];
  positiveItems: AttentionItem[];
  attentionItems: AttentionItem[];
  actionPlan: string[];
}

const MONTH_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MONTH_FULL = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const RESERVED_WORKERS = new Set(['VISITANTE', 'TRANSMISSÃO', 'TRANSMISSAO']);

export const REGULAR_DAYS_ORDER: { key: string; shortLabel: string; tableLabel: string }[] = [
  { key: 'domingoNoite', shortLabel: 'Dom', tableLabel: 'Domingo à Noite' },
  { key: 'ebd', shortLabel: 'EBD', tableLabel: 'EBD' },
  { key: 'segunda', shortLabel: 'Seg**', tableLabel: 'Segunda-feira' },
  { key: 'terca', shortLabel: 'Ter', tableLabel: 'Terça-feira' },
  { key: 'quarta', shortLabel: 'Qua*', tableLabel: 'Quarta-feira (Senhoras)' },
  { key: 'quinta', shortLabel: 'Qui', tableLabel: 'Quinta-feira' },
  { key: 'sabado', shortLabel: 'Sáb', tableLabel: 'Sábado' },
];

const isClamorNumber = (edition: CatalogEdition, num: number): boolean => {
  if (edition === '2027') {
    return (num >= 1 && num <= 56) || (num >= 823 && num <= 827);
  }
  return num >= 1 && num <= 56;
};

export const formatBrDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  if (!d) return dateStr;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const computeRecordAttendance = (record: ServiceRecord) => {
  const att = record.attendance || {};
  const descUpper = normalizeServiceDescription(record.date, record.description).toUpperCase();
  const isEBD = descUpper.includes('EBD');

  if (isEBD) {
    const memAdult = att.ebdMembersAdult ?? 0;
    const memCias = att.ebdMembersCias ?? 0;
    const visAdult = att.ebdVisitorsAdult ?? 0;
    const visCias = att.ebdVisitorsCias ?? 0;
    const membersSum = memAdult + memCias;
    const visitorsSum = visAdult + visCias;
    const finalMembers = membersSum > 0 ? membersSum : (att.members || 0);
    const finalVisitors = visitorsSum > 0 ? visitorsSum : (att.visitors || 0);
    const total = finalMembers + finalVisitors;
    const hasField =
      memAdult > 0 ||
      memCias > 0 ||
      visAdult > 0 ||
      visCias > 0 ||
      att.members !== undefined ||
      att.visitors !== undefined;
    return {
      isEBD: true,
      members: finalMembers,
      visitors: finalVisitors,
      total,
      hasData: hasField && total > 0,
      memAdult,
      memCias,
      visAdult,
      visCias,
    };
  }

  const members = att.members ?? 0;
  const visitors = att.visitors ?? 0;
  const total = members + visitors;
  const hasField = att.members !== undefined || att.visitors !== undefined;
  return {
    isEBD: false,
    members,
    visitors,
    total,
    hasData: hasField && total > 0,
    memAdult: 0,
    memCias: 0,
    visAdult: 0,
    visCias: 0,
  };
};

const getServiceTypeKey = (dateStr: string, description: string): string => {
  const desc = normalizeServiceDescription(dateStr, description).toUpperCase();
  if (desc.includes('EBD')) return 'ebd';
  if (desc === 'DOM' || desc.includes('DOMINGO')) return 'domingoNoite';
  if (desc.includes('SEGUNDA')) return 'segunda';
  if (desc.includes('TERÇA') || desc.includes('TERCA')) return 'terca';
  if (desc.includes('QUARTA')) return 'quarta';
  if (desc.includes('QUINTA')) return 'quinta';
  if (desc.includes('SÁBADO') || desc.includes('SABADO')) return 'sabado';
  return 'outros';
};

const SERVICE_TYPE_LABELS: Record<string, string> = {
  domingoNoite: 'Domingo à Noite',
  ebd: 'EBD',
  segunda: 'Segunda-feira',
  terca: 'Terça-feira',
  quarta: 'Quarta-feira (Senhoras)',
  quinta: 'Quinta-feira',
  sabado: 'Sábado',
  outros: 'Outros Cultos',
};

const DAY_PHRASE: Record<string, { onDay: string; inService: string; bare: string }> = {
  domingoNoite: {
    onDay: 'aos domingos à noite',
    inService: 'nos cultos de domingo à noite',
    bare: 'domingo à noite',
  },
  ebd: {
    onDay: 'na EBD',
    inService: 'nos cultos de EBD',
    bare: 'EBD',
  },
  segunda: {
    onDay: 'às segundas-feiras',
    inService: 'nos cultos de segunda-feira',
    bare: 'segunda-feira',
  },
  terca: {
    onDay: 'às terças-feiras',
    inService: 'nos cultos de terça-feira',
    bare: 'terça-feira',
  },
  quarta: {
    onDay: 'às quartas-feiras (Senhoras)',
    inService: 'nos cultos de quarta-feira (apenas Portão)',
    bare: 'quarta-feira',
  },
  quinta: {
    onDay: 'às quintas-feiras',
    inService: 'nos cultos de quinta-feira',
    bare: 'quinta-feira',
  },
  sabado: {
    onDay: 'aos sábados',
    inService: 'nos cultos de sábado',
    bare: 'sábado',
  },
  outros: {
    onDay: 'em cultos especiais',
    inService: 'em cultos especiais',
    bare: 'outros cultos',
  },
};

const ROLE_PHRASE: Record<'gate' | 'praise' | 'word' | 'propheticMeeting', { inRole: string; short: string }> = {
  gate: { inRole: 'no Portão', short: 'Portão' },
  praise: { inRole: 'no Louvor', short: 'Louvor' },
  word: { inRole: 'na Palavra', short: 'Palavra' },
  propheticMeeting: { inRole: 'no Culto Profético', short: 'Profético' },
};

const extractBiblicalBook = (scripture: string): string | null => {
  if (!scripture) return null;
  const cleaned = scripture
    .trim()
    .replace(/^[•\-–—\s]+/, '')
    .replace(/[.;:,].*$/, '')
    .trim();
  if (!cleaned) return null;

  const match = cleaned.match(/^([1-3]\s*[A-Za-zÀ-ÿ]+|[A-Za-zÀ-ÿ]+(?:\s+dos?\s+[A-Za-zÀ-ÿ]+|\s+de\s+[A-Za-zÀ-ÿ]+)?)/i);
  if (!match) return null;

  let book = match[1].trim().replace(/\s+/g, ' ');
  const key = book
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '');

  const CANONICAL_BOOKS: Record<string, string> = {
    gn: 'Gênesis', genesis: 'Gênesis',
    ex: 'Êxodo', exodo: 'Êxodo',
    lv: 'Levítico', levitico: 'Levítico',
    nm: 'Números', numeros: 'Números',
    dt: 'Deuteronômio', deuteronomio: 'Deuteronômio',
    js: 'Josué', josue: 'Josué',
    jz: 'Juízes', juizes: 'Juízes',
    rt: 'Rute', rute: 'Rute',
    '1sm': '1 Samuel', '1samuel': '1 Samuel',
    '2sm': '2 Samuel', '2samuel': '2 Samuel',
    '1rs': '1 Reis', '1reis': '1 Reis',
    '2rs': '2 Reis', '2reis': '2 Reis',
    '1cr': '1 Crônicas', '1cronicas': '1 Crônicas',
    '2cr': '2 Crônicas', '2cronicas': '2 Crônicas',
    ed: 'Esdras', esdras: 'Esdras',
    ne: 'Neemias', neemias: 'Neemias',
    et: 'Ester', ester: 'Ester',
    jo: 'João', joao: 'João',
    job: 'Jó',
    sl: 'Salmos', salmo: 'Salmos', salmos: 'Salmos',
    pv: 'Provérbios', proverbio: 'Provérbios', proverbios: 'Provérbios',
    ec: 'Eclesiastes', eclesiastes: 'Eclesiastes',
    ct: 'Cânticos', canticos: 'Cânticos', cantares: 'Cânticos',
    is: 'Isaías', isaias: 'Isaías',
    jr: 'Jeremias', jeremias: 'Jeremias',
    lm: 'Lamentações', lamentacoes: 'Lamentações',
    ez: 'Ezequiel', ezequiel: 'Ezequiel',
    dn: 'Daniel', daniel: 'Daniel',
    os: 'Oséias', oseias: 'Oséias',
    jl: 'Joel', joel: 'Joel',
    am: 'Amós', amos: 'Amós',
    ob: 'Obadias', obadias: 'Obadias',
    jn: 'Jonas', jonas: 'Jonas',
    mq: 'Miquéias', miqueias: 'Miquéias',
    na: 'Naum', naum: 'Naum',
    hc: 'Habacuque', habacuque: 'Habacuque',
    sf: 'Sofonias', sofonias: 'Sofonias',
    ag: 'Ageu', ageu: 'Ageu',
    zc: 'Zacarias', zacarias: 'Zacarias',
    ml: 'Malaquias', malaquias: 'Malaquias',
    mt: 'Mateus', mateus: 'Mateus',
    mc: 'Marcos', marcos: 'Marcos',
    lc: 'Lucas', lucas: 'Lucas',
    at: 'Atos', atos: 'Atos',
    rm: 'Romanos', romanos: 'Romanos',
    '1co': '1 Coríntios', '1corintios': '1 Coríntios',
    '2co': '2 Coríntios', '2corintios': '2 Coríntios',
    gl: 'Gálatas', galatas: 'Gálatas',
    ef: 'Efésios', efesios: 'Efésios',
    fp: 'Filipenses', filipenses: 'Filipenses',
    cl: 'Colossenses', colossenses: 'Colossenses',
    '1ts': '1 Tessalonicenses', '1tessalonicenses': '1 Tessalonicenses',
    '2ts': '2 Tessalonicenses', '2tessalonicenses': '2 Tessalonicenses',
    '1tm': '1 Timóteo', '1timoteo': '1 Timóteo',
    '2tm': '2 Timóteo', '2timoteo': '2 Timóteo',
    tt: 'Tito', tito: 'Tito',
    fm: 'Filemom', filemom: 'Filemom',
    hb: 'Hebreus', hebreus: 'Hebreus',
    tg: 'Tiago', tiago: 'Tiago',
    '1pe': '1 Pedro', '1pedro': '1 Pedro',
    '2pe': '2 Pedro', '2pedro': '2 Pedro',
    '1jo': '1 João', '1joao': '1 João',
    '2jo': '2 João', '2joao': '2 João',
    '3jo': '3 João', '3joao': '3 João',
    jd: 'Judas', judas: 'Judas',
    ap: 'Apocalipse', apocalipse: 'Apocalipse',
  };

  if (CANONICAL_BOOKS[key]) return CANONICAL_BOOKS[key];
  if (book.length < 3) return null;
  return book.charAt(0).toUpperCase() + book.slice(1).toLowerCase();
};

const readIgnoredGaps = (): Set<string> => {
  try {
    const saved = localStorage.getItem('ignored_history_gaps');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // ignore
  }
  return new Set();
};

const roundPct = (num: number, den: number) =>
  den > 0 ? Math.round((num / den) * 1000) / 10 : 0;

export const buildPastoralReportData = (
  fullHistory: ServiceRecord[],
  workers: string[],
  learningList: PraiseLearningItem[],
  options: PastoralReportOptions
): PastoralReportData => {
  const generatedAt = new Date();
  const normalizedFull = fullHistory
    .filter((r) => Boolean(r && r.date))
    .map((r) => {
      const cleanDate = toLocalDateString(r.date);
      return {
        ...r,
        date: cleanDate,
        description: normalizeServiceDescription(cleanDate, r.description),
      };
    });

  const periodRecords = normalizedFull
    .filter((r) => {
      if (options.startDate && r.date < options.startDate) return false;
      if (options.endDate && r.date > options.endDate) return false;
      return true;
    })
    .sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      if (cmp !== 0) return cmp;
      return (a.description || '').localeCompare(b.description || '');
    });

  // ======================== 1. FREQUÊNCIA ========================
  const monthlyMap = new Map<string, MonthlyAttendancePoint>();
  const typeMap = new Map<string, ServiceTypeAttendanceStat>();
  const validHighlights: AttendanceHighlight[] = [];
  const chronologicalServices: ChronologicalServiceRow[] = [];

  let sumTotal = 0;
  let sumMembers = 0;
  let sumVisitors = 0;
  let servicesWithAttendance = 0;
  let peak: AttendanceHighlight | null = null;
  let lowest: AttendanceHighlight | null = null;
  let totalExecutionsAll = 0;

  let ebdCount = 0;
  let ebdAdultMem = 0;
  let ebdCiasMem = 0;
  let ebdAdultVis = 0;
  let ebdCiasVis = 0;

  for (const r of periodRecords) {
    const d = parseLocalDate(r.date);
    const monthKey = d
      ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      : r.date.slice(0, 7);
    const monthIdx = d ? d.getMonth() : 0;
    const yearNum = d ? d.getFullYear() : 0;
    const dayShort = d ? DAY_NAMES_SHORT[d.getDay()] : '';
    const desc = normalizeServiceDescription(r.date, r.description);
    const att = computeRecordAttendance(r);
    const usages = resolveRecordSongUsages(r);
    const songsCount = usages.filter((u) => u.edition !== 'group').length;
    totalExecutionsAll += songsCount;

    let mEntry = monthlyMap.get(monthKey);
    if (!mEntry) {
      mEntry = {
        monthKey,
        shortLabel: `${MONTH_SHORT[monthIdx]}/${String(yearNum).slice(2)}`,
        fullLabel: `${MONTH_FULL[monthIdx]} de ${yearNum}`,
        servicesCount: 0,
        servicesWithAttendance: 0,
        sumMembers: 0,
        sumVisitors: 0,
        sumTotal: 0,
        avgTotal: 0,
        avgMembers: 0,
        avgVisitors: 0,
        totalPraises: 0,
      };
    }
    mEntry.servicesCount++;
    mEntry.totalPraises += songsCount;
    if (att.hasData) {
      mEntry.servicesWithAttendance++;
      mEntry.sumMembers += att.members;
      mEntry.sumVisitors += att.visitors;
      mEntry.sumTotal += att.total;
    }
    monthlyMap.set(monthKey, mEntry);

    const typeKey = getServiceTypeKey(r.date, desc);
    let tEntry = typeMap.get(typeKey);
    if (!tEntry) {
      tEntry = {
        key: typeKey,
        label: SERVICE_TYPE_LABELS[typeKey] || 'Outros Cultos',
        count: 0,
        validAttendanceCount: 0,
        avgTotal: 0,
        avgMembers: 0,
        avgVisitors: 0,
        sumTotal: 0,
      };
    }
    tEntry.count++;
    if (att.hasData) {
      tEntry.validAttendanceCount++;
      tEntry.sumTotal += att.total;
      tEntry.avgMembers += att.members;
      tEntry.avgVisitors += att.visitors;

      servicesWithAttendance++;
      sumTotal += att.total;
      sumMembers += att.members;
      sumVisitors += att.visitors;

      const highlight: AttendanceHighlight = {
        date: r.date,
        description: desc,
        members: att.members,
        visitors: att.visitors,
        total: att.total,
      };
      validHighlights.push(highlight);
      if (!peak || highlight.total > peak.total) peak = highlight;
      if (!lowest || highlight.total < lowest.total) lowest = highlight;

      if (att.isEBD) {
        ebdCount++;
        ebdAdultMem += att.memAdult;
        ebdCiasMem += att.memCias;
        ebdAdultVis += att.visAdult;
        ebdCiasVis += att.visCias;
      }
    }
    typeMap.set(typeKey, tEntry);

    // Exibe apenas Portão limpo (Alpendre contado como Portão)
    const cleanGateDisplay = r.roles?.gate
      ? r.roles.gate
          .split(',')
          .map((p) => p.replace(/\s*\(Alpendre\)\s*$/i, '').trim())
          .filter(Boolean)
          .join(', ')
      : '';

    const propheticClean =
      typeKey !== 'ebd' && typeKey !== 'quarta' && r.roles?.propheticMeeting
        ? r.roles.propheticMeeting.trim()
        : '';
    const spiritualGiftsLabel =
      r.spiritualGifts?.hasGifts === true
        ? `Sim (${r.spiritualGifts.count || 0})`
        : r.spiritualGifts?.hasGifts === false
        ? 'Não'
        : '';

    chronologicalServices.push({
      date: r.date,
      formattedDate: formatBrDate(r.date),
      dayShort,
      description: desc,
      songsCount,
      members: att.hasData ? att.members : null,
      visitors: att.hasData ? att.visitors : null,
      totalAttendance: att.hasData ? att.total : null,
      gate: cleanGateDisplay,
      praise: r.roles?.praise || '',
      word: r.roles?.word || '',
      propheticMeeting: propheticClean,
      spiritualGiftsLabel,
      scripture: options.includeScriptures ? r.roles?.scripture || '' : '',
    });
  }

  const byMonth = Array.from(monthlyMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((m) => ({
      ...m,
      avgTotal: m.servicesWithAttendance > 0 ? Math.round(m.sumTotal / m.servicesWithAttendance) : 0,
      avgMembers: m.servicesWithAttendance > 0 ? Math.round(m.sumMembers / m.servicesWithAttendance) : 0,
      avgVisitors:
        m.servicesWithAttendance > 0
          ? Math.round((m.sumVisitors / m.servicesWithAttendance) * 10) / 10
          : 0,
    }));

  const byType = Array.from(typeMap.values())
    .map((t) => ({
      ...t,
      avgTotal: t.validAttendanceCount > 0 ? Math.round(t.sumTotal / t.validAttendanceCount) : 0,
      avgMembers: t.validAttendanceCount > 0 ? Math.round(t.avgMembers / t.validAttendanceCount) : 0,
      avgVisitors:
        t.validAttendanceCount > 0
          ? Math.round((t.avgVisitors / t.validAttendanceCount) * 10) / 10
          : 0,
    }))
    .sort((a, b) => b.avgTotal - a.avgTotal || b.count - a.count);

  const avgTotal = servicesWithAttendance > 0 ? Math.round(sumTotal / servicesWithAttendance) : 0;
  const avgMembers = servicesWithAttendance > 0 ? Math.round(sumMembers / servicesWithAttendance) : 0;
  const avgVisitors =
    servicesWithAttendance > 0
      ? Math.round((sumVisitors / servicesWithAttendance) * 10) / 10
      : 0;
  const visitorPercent = sumTotal > 0 ? Math.round((sumVisitors / sumTotal) * 1000) / 10 : 0;

  let trendPercent: number | null = null;
  if (validHighlights.length >= 6) {
    const mid = Math.floor(validHighlights.length / 2);
    const firstHalfAvg =
      validHighlights.slice(0, mid).reduce((acc, h) => acc + h.total, 0) / mid;
    const secondHalfAvg =
      validHighlights.slice(mid).reduce((acc, h) => acc + h.total, 0) /
      (validHighlights.length - mid);
    if (firstHalfAvg > 0) {
      trendPercent = Math.round(((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 1000) / 10;
    }
  }

  let ebd: EbdBreakdownStats | null = null;
  const totalEbdAdults = ebdAdultMem + ebdAdultVis;
  const totalEbdCias = ebdCiasMem + ebdCiasVis;
  const ebdGrand = totalEbdAdults + totalEbdCias;
  if (ebdCount > 0 && ebdGrand > 0) {
    ebd = {
      count: ebdCount,
      avgTotal: Math.round(ebdGrand / ebdCount),
      avgAdults: Math.round(totalEbdAdults / ebdCount),
      avgCias: Math.round(totalEbdCias / ebdCount),
      adultsPercent: Math.round((totalEbdAdults / ebdGrand) * 100),
      ciasPercent: Math.round((totalEbdCias / ebdGrand) * 100),
      totalAdultMembers: ebdAdultMem,
      totalCiasMembers: ebdCiasMem,
      totalAdultVisitors: ebdAdultVis,
      totalCiasVisitors: ebdCiasVis,
    };
  }

  const topServices = validHighlights
    .slice()
    .sort((a, b) => b.total - a.total || b.date.localeCompare(a.date))
    .slice(0, 5);

  // Comparativo com ano anterior se o período for dentro de um único ano civil
  let previousPeriodComparison: PastoralReportData['previousPeriodComparison'] = null;
  if (
    options.startDate &&
    options.endDate &&
    options.startDate.slice(0, 4) === options.endDate.slice(0, 4)
  ) {
    const year = parseInt(options.startDate.slice(0, 4), 10);
    const prevYear = year - 1;
    const prevStart = `${prevYear}${options.startDate.slice(4)}`;
    const prevEnd = `${prevYear}${options.endDate.slice(4)}`;
    const prevRecords = normalizedFull.filter((r) => r.date >= prevStart && r.date <= prevEnd);
    if (prevRecords.length > 0) {
      const prevAtt = prevRecords.map(computeRecordAttendance).filter((a) => a.hasData);
      const prevAvg =
        prevAtt.length > 0
          ? Math.round(prevAtt.reduce((acc, a) => acc + a.total, 0) / prevAtt.length)
          : null;
      const diffPct =
        prevAvg && prevAvg > 0 && avgTotal > 0
          ? Math.round(((avgTotal - prevAvg) / prevAvg) * 1000) / 10
          : null;
      previousPeriodComparison = {
        label: `mesmo período de ${prevYear}`,
        servicesCount: prevRecords.length,
        avgAttendance: prevAvg,
        avgDiffPercent: diffPct,
      };
    }
  }

  // ======================== 2. LOUVORES (SEPARADOS) ========================
  const periodFilter = {
    startDate: options.startDate || undefined,
    endDate: options.endDate || undefined,
  };
  const edition2018 = computeEditionAnalytics(normalizedFull, '2018', periodFilter);
  const edition2027 = computeEditionAnalytics(normalizedFull, '2027', periodFilter);
  const editionCias = computeEditionAnalytics(normalizedFull, 'cias', periodFilter);
  const primarySummary = options.primaryEdition === '2027' ? edition2027 : edition2018;
  const avulsosStats = computeAvulsoStats(normalizedFull, periodFilter);
  const avulsosTotalExecutions = avulsosStats.reduce((acc, a) => acc + a.count, 0);

  // Separa Coletânea Principal SEM Clamor vs. Hinos de Clamor
  const principalSongsAll = primarySummary.allSongs.filter(
    (s) => !isClamorNumber(options.primaryEdition, s.number)
  );
  const clamorSongsAll = primarySummary.allSongs.filter((s) =>
    isClamorNumber(options.primaryEdition, s.number)
  );

  const buildPraiseGroup = (
    songs: typeof primarySummary.allSongs
  ): PraiseGroupSummary => {
    const totalSongs = songs.length;
    const played = songs.filter((s) => s.count > 0);
    const playedCount = played.length;
    const unplayedCount = Math.max(0, totalSongs - playedCount);
    const playedPercent = totalSongs > 0 ? Math.round((playedCount / totalSongs) * 1000) / 10 : 0;
    const totalExecutions = played.reduce((acc, s) => acc + s.count, 0);
    const topSongs: PraiseSongRankItem[] = played
      .slice()
      .sort((a, b) => b.count - a.count || a.number - b.number)
      .slice(0, 10)
      .map((s) => ({
        number: s.number,
        title: s.title,
        category: s.category,
        count: s.count,
        lastDate: s.lastDate,
      }));
    return {
      totalSongs,
      playedCount,
      unplayedCount,
      playedPercent,
      totalExecutions,
      topSongs,
    };
  };

  const principalAll = buildPraiseGroup(primarySummary.allSongs);
  const principalNoClamor = buildPraiseGroup(principalSongsAll);
  const clamor = buildPraiseGroup(clamorSongsAll);
  const cias = buildPraiseGroup(editionCias.allSongs);
  const ciasNoClamor = buildPraiseGroup(
    editionCias.allSongs.filter((s) => !(s.number >= 1 && s.number <= 13))
  );

  const buildCategoryCoverage = (
    songs: typeof primarySummary.allSongs,
    orderedCategoryNames: string[],
    isCiasCatalog: boolean
  ): PraiseCategoryCoverage[] => {
    const grouped = new Map<string, typeof primarySummary.allSongs>();
    for (const song of songs) {
      const catName = (song.category || 'OUTROS').trim();
      const list = grouped.get(catName) || [];
      list.push(song);
      grouped.set(catName, list);
    }

    const orderedKeys: string[] = [];
    for (const name of orderedCategoryNames) {
      if (grouped.has(name) && !orderedKeys.includes(name)) {
        orderedKeys.push(name);
      }
    }
    for (const key of grouped.keys()) {
      if (!orderedKeys.includes(key)) {
        orderedKeys.push(key);
      }
    }

    return orderedKeys
      .map((name) => {
        const items = grouped.get(name) || [];
        const totalSongs = items.length;
        const played = items.filter((s) => s.count > 0);
        const playedCount = played.length;
        const unplayedCount = Math.max(0, totalSongs - playedCount);
        const playedPercent =
          totalSongs > 0 ? Math.round((playedCount / totalSongs) * 1000) / 10 : 0;
        const totalExecutions = played.reduce((acc, s) => acc + s.count, 0);
        const normName = name
          .toUpperCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        const isClamor = isCiasCatalog
          ? normName === 'CLAMOR'
          : normName === 'CLAMOR' || normName === 'CORINHOS DE CLAMOR';

        return {
          name,
          totalSongs,
          playedCount,
          unplayedCount,
          playedPercent,
          totalExecutions,
          isClamor,
        };
      })
      .filter((c) => c.totalSongs > 0);
  };

  const principalCategoryOrder = (
    options.primaryEdition === '2027' ? CATEGORIES_2027 : CATEGORIES_2018
  ).map((c) => c.name);
  const principalCategories = buildCategoryCoverage(
    primarySummary.allSongs,
    principalCategoryOrder,
    false
  );
  const ciasCategories = buildCategoryCoverage(
    editionCias.allSongs,
    CIAS_CATEGORIES.map((c) => c.name),
    true
  );

  // Repetição no dia a dia: SOMENTE Coletânea Principal SEM Clamor!
  const nonClamorOccMap = new Map<string, string[]>();
  let totalNonClamorExecutions = 0;

  for (const r of periodRecords) {
    const usages = resolveRecordSongUsages(r);
    for (const u of usages) {
      if (u.edition === 'group' || u.edition === 'avulso' || u.edition === 'cias') continue;
      const edItem = getEditionEntryByMusicId(options.primaryEdition, u.musicId);
      if (!edItem) continue;
      if (isClamorNumber(options.primaryEdition, edItem.number)) continue;

      totalNonClamorExecutions++;
      const list = nonClamorOccMap.get(edItem.musicId) || [];
      list.push(r.date);
      nonClamorOccMap.set(edItem.musicId, list);
    }
  }

  let under30Count = 0;
  let over30Count = 0;
  let totalRepeatEpisodes = 0;
  let sumIntervalsDays = 0;

  let band1 = 0;
  let band2to4 = 0;
  let band5to7 = 0;
  let band8to11 = 0;
  let band12plus = 0;

  for (const dates of nonClamorOccMap.values()) {
    const qty = dates.length;
    if (qty === 1) band1++;
    else if (qty <= 4) band2to4++;
    else if (qty <= 7) band5to7++;
    else if (qty <= 11) band8to11++;
    else band12plus++;

    if (qty < 2) continue;
    const sortedDates = [...dates].sort((a, b) => a.localeCompare(b));
    for (let i = 0; i < sortedDates.length - 1; i++) {
      const d1 = parseLocalDate(sortedDates[i]);
      const d2 = parseLocalDate(sortedDates[i + 1]);
      if (!d1 || !d2) continue;
      const diffDays = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0) {
        totalRepeatEpisodes++;
        sumIntervalsDays += diffDays;
        if (diffDays < 30) {
          under30Count++;
        } else {
          over30Count++;
        }
      }
    }
  }

  const distinctSongsPlayed = nonClamorOccMap.size;
  const avgExecutionsPerSong =
    distinctSongsPlayed > 0
      ? Math.round((totalNonClamorExecutions / distinctSongsPlayed) * 10) / 10
      : 0;

  const over30Percent =
    totalRepeatEpisodes > 0 ? Math.round((over30Count / totalRepeatEpisodes) * 100) : 0;
  const under30Percent = totalRepeatEpisodes > 0 ? 100 - over30Percent : 0;
  const avgDaysBetweenRepeats =
    totalRepeatEpisodes > 0 ? Math.round(sumIntervalsDays / totalRepeatEpisodes) : null;

  // Duração efetiva do período em meses (usa as datas dos cultos no período para não distorcer)
  const recordDatesSorted = periodRecords
    .map((r) => r.date)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
  const spanStart = parseLocalDate(recordDatesSorted[0] || options.startDate);
  const spanEnd = parseLocalDate(
    recordDatesSorted[recordDatesSorted.length - 1] || options.endDate
  );
  const spanDays =
    spanStart && spanEnd
      ? Math.max(1, Math.round((spanEnd.getTime() - spanStart.getTime()) / (1000 * 60 * 60 * 24)))
      : 30;
  const periodMonths = Math.max(1, Math.round((spanDays / 30.4375) * 10) / 10);

  const bands: RepetitionFrequencyBand[] = [
    {
      key: '1',
      label: '1x',
      desc: 'Sem repetir',
      count: band1,
      percent: distinctSongsPlayed > 0 ? roundPct(band1, distinctSongsPlayed) : 0,
    },
    {
      key: '2-4',
      label: '2 a 4x',
      desc: 'Saudável',
      count: band2to4,
      percent: distinctSongsPlayed > 0 ? roundPct(band2to4, distinctSongsPlayed) : 0,
    },
    {
      key: '5-7',
      label: '5 a 7x',
      desc: 'Moderado',
      count: band5to7,
      percent: distinctSongsPlayed > 0 ? roundPct(band5to7, distinctSongsPlayed) : 0,
    },
    {
      key: '8-11',
      label: '8 a 11x',
      desc: 'Frequente',
      count: band8to11,
      percent: distinctSongsPlayed > 0 ? roundPct(band8to11, distinctSongsPlayed) : 0,
    },
    {
      key: '12+',
      label: '12+x',
      desc: 'Alta repetição',
      count: band12plus,
      percent: distinctSongsPlayed > 0 ? roundPct(band12plus, distinctSongsPlayed) : 0,
    },
  ];

  // Referência de alta frequência ajustada à duração do período (~0,67x/mês ≈ 8x/ano)
  let highFreqCount = 0;
  for (const dates of nonClamorOccMap.values()) {
    if (periodMonths >= 9) {
      if (dates.length >= 8) highFreqCount++;
    } else if (dates.length >= Math.max(3, Math.ceil(periodMonths * 0.75))) {
      highFreqCount++;
    }
  }
  const highFreqShare = distinctSongsPlayed > 0 ? (highFreqCount / distinctSongsPlayed) * 100 : 0;
  const avgPerMonthPerSong = avgExecutionsPerSong / Math.max(1, periodMonths);

  let repetition: RepetitionSummary;
  if (totalNonClamorExecutions < 5 || distinctSongsPlayed < 3) {
    repetition = {
      totalNonClamorExecutions,
      distinctSongsPlayed,
      avgExecutionsPerSong,
      totalRepeatEpisodes,
      over30Count,
      over30Percent,
      under30Count,
      under30Percent,
      avgDaysBetweenRepeats,
      periodMonths,
      bands,
      level: 'sem_dados',
      label: 'Poucos dados',
      explanation:
        'Ainda há poucos louvores registrados no período para avaliar a repetição no dia a dia.',
    };
  } else if (
    totalRepeatEpisodes === 0 ||
    ((avgDaysBetweenRepeats === null || avgDaysBetweenRepeats >= 45) &&
      over30Percent >= 65 &&
      highFreqShare <= 10 &&
      avgPerMonthPerSong <= 0.4)
  ) {
    const intervalNote =
      totalRepeatEpisodes === 0
        ? 'Nenhum hino precisou se repetir neste período.'
        : `Quando um hino repetiu, demorou em média ${avgDaysBetweenRepeats} dias para voltar (${over30Percent}% das repetições esperaram 30 dias ou mais).`;
    repetition = {
      totalNonClamorExecutions,
      distinctSongsPlayed,
      avgExecutionsPerSong,
      totalRepeatEpisodes,
      over30Count,
      over30Percent,
      under30Count,
      under30Percent,
      avgDaysBetweenRepeats,
      periodMonths,
      bands,
      level: 'baixa',
      label: 'Saudável',
      explanation: `Foram cantados ${totalNonClamorExecutions} louvores em ${distinctSongsPlayed} hinos diferentes (média de ${avgExecutionsPerSong.toLocaleString('pt-BR')}x por hino). ${intervalNote}`,
    };
  } else if (
    (avgDaysBetweenRepeats !== null && avgDaysBetweenRepeats < 30) ||
    over30Percent < 40 ||
    highFreqShare > 25 ||
    avgPerMonthPerSong >= 0.85
  ) {
    repetition = {
      totalNonClamorExecutions,
      distinctSongsPlayed,
      avgExecutionsPerSong,
      totalRepeatEpisodes,
      over30Count,
      over30Percent,
      under30Count,
      under30Percent,
      avgDaysBetweenRepeats,
      periodMonths,
      bands,
      level: 'alta',
      label: 'Alta repetição',
      explanation: `Foram cantados ${totalNonClamorExecutions} louvores em ${distinctSongsPlayed} hinos diferentes (média de ${avgExecutionsPerSong.toLocaleString('pt-BR')}x por hino). Em média, os hinos que repetiram voltaram após ${avgDaysBetweenRepeats ?? 0} dias (${under30Percent}% voltaram em menos de 30 dias). Vale ampliar o rodízio usando hinos ainda não cantados.`,
    };
  } else {
    repetition = {
      totalNonClamorExecutions,
      distinctSongsPlayed,
      avgExecutionsPerSong,
      totalRepeatEpisodes,
      over30Count,
      over30Percent,
      under30Count,
      under30Percent,
      avgDaysBetweenRepeats,
      periodMonths,
      bands,
      level: 'moderada',
      label: 'Repetição moderada',
      explanation: `Foram cantados ${totalNonClamorExecutions} louvores em ${distinctSongsPlayed} hinos diferentes (média de ${avgExecutionsPerSong.toLocaleString('pt-BR')}x por hino). Quando repetiram, esperaram em média ${avgDaysBetweenRepeats ?? 0} dias (${over30Percent}% após 30 dias ou mais e ${under30Percent}% em menos de 30 dias).`,
    };
  }

  const learningCounts = {
    total: learningList.length,
    notStarted: learningList.filter((i) => i.status === 'not_started').length,
    learning: learningList.filter((i) => i.status === 'learning').length,
    correcting: learningList.filter((i) => i.status === 'correcting').length,
    learned: learningList.filter((i) => i.status === 'learned').length,
    percent:
      learningList.length > 0
        ? Math.round(
            (learningList.filter((i) => i.status === 'learned').length / learningList.length) * 100
          )
        : 0,
  };

  // ======================== 3. EQUIPE E OBREIROS (ALPENDRE = PORTÃO) ========================
  const officialWorkers = workers.filter(
    (w) => w && !RESERVED_WORKERS.has(w.trim().toUpperCase())
  );

  interface WorkerAcc {
    name: string;
    role: WorkerRole;
    roleLabel: string;
    gate: number;
    praise: number;
    word: number;
    propheticMeeting: number;
    lastDateInFullHistory: string | null;
    serviceIds: Set<string>;
    serviceTypes: Map<string, number>;
    serviceTypeKeys: Map<string, number>;
    wordDayKeys: Map<string, number>;
    byDayMap: Map<string, { gate: number; praise: number; word: number; propheticMeeting: number }>;
    scriptureBooks: Map<string, number>;
    scriptureCount: number;
  }

  const createEmptyDayMap = () => {
    const m = new Map<string, { gate: number; praise: number; word: number; propheticMeeting: number }>();
    REGULAR_DAYS_ORDER.forEach((d) => m.set(d.key, { gate: 0, praise: 0, word: 0, propheticMeeting: 0 }));
    return m;
  };

  const workerAccMap = new Map<string, WorkerAcc>();
  officialWorkers.forEach((name) => {
    const wRole = getWorkerRole(name, options.workerRoles);
    const wRoleMeta = getWorkerRoleMeta(wRole);
    workerAccMap.set(name, {
      name,
      role: wRole,
      roleLabel: wRoleMeta.label,
      gate: 0,
      praise: 0,
      word: 0,
      propheticMeeting: 0,
      lastDateInFullHistory: null,
      serviceIds: new Set<string>(),
      serviceTypes: new Map<string, number>(),
      serviceTypeKeys: new Map<string, number>(),
      wordDayKeys: new Map<string, number>(),
      byDayMap: createEmptyDayMap(),
      scriptureBooks: new Map<string, number>(),
      scriptureCount: 0,
    });
  });

  const recordLastDate = (rawName: string, date: string) => {
    const clean = rawName.replace(/\s*\(Alpendre\)\s*$/i, '').trim();
    const acc = workerAccMap.get(clean);
    if (!acc) return;
    if (!acc.lastDateInFullHistory || date > acc.lastDateInFullHistory) {
      acc.lastDateInFullHistory = date;
    }
  };

  for (const r of normalizedFull) {
    if (r.roles?.gate) {
      r.roles.gate.split(',').forEach((part) => recordLastDate(part, r.date));
    }
    if (r.roles?.praise) recordLastDate(r.roles.praise.trim(), r.date);
    if (r.roles?.word) recordLastDate(r.roles.word.trim(), r.date);
    if (r.roles?.propheticMeeting && allowsPropheticMeeting(r.date, r.description)) {
      recordLastDate(r.roles.propheticMeeting.trim(), r.date);
    }
  }

  const trackActMeta = (
    acc: WorkerAcc,
    r: ServiceRecord,
    roleType: 'gate' | 'praise' | 'word' | 'propheticMeeting'
  ) => {
    const sid = r.id || `${r.date}_${r.description}`;
    acc.serviceIds.add(sid);

    const typeKey = getServiceTypeKey(r.date, r.description);
    const typeLabel = SERVICE_TYPE_LABELS[typeKey] || 'Outros Cultos';
    acc.serviceTypes.set(typeLabel, (acc.serviceTypes.get(typeLabel) || 0) + 1);
    acc.serviceTypeKeys.set(typeKey, (acc.serviceTypeKeys.get(typeKey) || 0) + 1);

    const dayEntry = acc.byDayMap.get(typeKey);
    if (dayEntry) {
      dayEntry[roleType]++;
    }

    if (roleType === 'word') {
      acc.wordDayKeys.set(typeKey, (acc.wordDayKeys.get(typeKey) || 0) + 1);
      if (options.includeScriptures && r.roles?.scripture?.trim()) {
        acc.scriptureCount++;
        const book = extractBiblicalBook(r.roles.scripture);
        if (book) {
          acc.scriptureBooks.set(book, (acc.scriptureBooks.get(book) || 0) + 1);
        }
      }
    }
  };

  // Origem da Palavra (gráfico de rosca — apenas cultos elegíveis: sem Quarta e sem Segunda)
  const wordOrigin: WordOriginBreakdown = {
    totalEligible: 0,
    pastor: 0,
    localTeam: 0,
    visitors: 0,
    transmission: 0,
    unfilled: 0,
  };

  // Dons Espirituais (todos os cultos que informaram Sim ou Não)
  let sgInformedCount = 0;
  let sgWithGiftsCount = 0;
  let sgTotalGiftsCount = 0;
  const sgByTypeMap = new Map<
    string,
    { label: string; informedCount: number; withGiftsCount: number; totalGiftsCount: number }
  >();
  const sgByMonthMap = new Map<
    string,
    { monthKey: string; shortLabel: string; fullLabel: string; informedCount: number; withGiftsCount: number; totalGiftsCount: number }
  >();

  for (const r of periodRecords) {
    const typeKey = getServiceTypeKey(r.date, r.description);
    const wordEligible = isServiceTypeEligibleForRole(typeKey, 'word');
    const propheticEligible = isServiceTypeEligibleForRole(typeKey, 'propheticMeeting');

    // Dons Espirituais
    if (r.spiritualGifts?.hasGifts !== undefined) {
      sgInformedCount++;
      const tLabel = SERVICE_TYPE_LABELS[typeKey] || 'Outros Cultos';
      const sgEntry = sgByTypeMap.get(typeKey) || {
        label: tLabel,
        informedCount: 0,
        withGiftsCount: 0,
        totalGiftsCount: 0,
      };
      sgEntry.informedCount++;

      const dSg = parseLocalDate(r.date);
      const sgMonthKey = dSg
        ? `${dSg.getFullYear()}-${String(dSg.getMonth() + 1).padStart(2, '0')}`
        : r.date.slice(0, 7);
      const sgMonthIdx = dSg ? dSg.getMonth() : Math.max(0, Math.min(11, (parseInt(sgMonthKey.slice(5, 7), 10) || 1) - 1));
      const sgYearNum = dSg ? dSg.getFullYear() : parseInt(sgMonthKey.slice(0, 4), 10) || 0;
      const sgMonthEntry = sgByMonthMap.get(sgMonthKey) || {
        monthKey: sgMonthKey,
        shortLabel: `${MONTH_SHORT[sgMonthIdx]}/${String(sgYearNum).slice(2)}`,
        fullLabel: `${MONTH_FULL[sgMonthIdx]} de ${sgYearNum}`,
        informedCount: 0,
        withGiftsCount: 0,
        totalGiftsCount: 0,
      };
      sgMonthEntry.informedCount++;

      if (r.spiritualGifts.hasGifts === true) {
        const gCount = Math.max(0, Number(r.spiritualGifts.count) || 0);
        sgWithGiftsCount++;
        sgTotalGiftsCount += gCount;
        sgEntry.withGiftsCount++;
        sgEntry.totalGiftsCount += gCount;
        sgMonthEntry.withGiftsCount++;
        sgMonthEntry.totalGiftsCount += gCount;
      }
      sgByTypeMap.set(typeKey, sgEntry);
      sgByMonthMap.set(sgMonthKey, sgMonthEntry);
    }

    // Portão (Alpendre conta exatamente como Portão!)
    if (r.roles?.gate) {
      r.roles.gate.split(',').forEach((rawPart) => {
        const cleanName = rawPart.replace(/\s*\(Alpendre\)\s*$/i, '').trim();
        if (!cleanName) return;
        const acc = workerAccMap.get(cleanName);
        if (acc) {
          acc.gate++;
          trackActMeta(acc, r, 'gate');
        }
      });
    }

    // Louvor
    if (r.roles?.praise) {
      const acc = workerAccMap.get(r.roles.praise.trim());
      if (acc) {
        acc.praise++;
        trackActMeta(acc, r, 'praise');
      }
    }

    // Reunião de Culto Profético (exceto EBD e Quarta)
    if (propheticEligible && r.roles?.propheticMeeting) {
      const pName = r.roles.propheticMeeting.trim();
      if (!RESERVED_WORKERS.has(pName.toUpperCase())) {
        const acc = workerAccMap.get(pName);
        if (acc) {
          acc.propheticMeeting++;
          trackActMeta(acc, r, 'propheticMeeting');
        }
      }
    }

    // Palavra
    const wordVal = (r.roles?.word || '').trim();
    const upperWord = wordVal.toUpperCase();
    if (wordEligible) wordOrigin.totalEligible++;

    if (!wordVal) {
      if (wordEligible) wordOrigin.unfilled++;
    } else if (upperWord === 'VISITANTE') {
      if (wordEligible) wordOrigin.visitors++;
    } else if (upperWord === 'TRANSMISSÃO' || upperWord === 'TRANSMISSAO') {
      if (wordEligible) wordOrigin.transmission++;
    } else {
      const acc = workerAccMap.get(wordVal);
      if (acc) {
        acc.word++;
        trackActMeta(acc, r, 'word');
        if (wordEligible) {
          if (acc.role === 'pastor') wordOrigin.pastor++;
          else wordOrigin.localTeam++;
        }
      } else if (wordEligible) {
        wordOrigin.localTeam++;
      }
    }
  }

  const sgWithoutGiftsCount = sgInformedCount - sgWithGiftsCount;
  const spiritualGifts: SpiritualGiftsSummary = {
    informedCount: sgInformedCount,
    withGiftsCount: sgWithGiftsCount,
    withoutGiftsCount: sgWithoutGiftsCount,
    percentWithGifts: sgInformedCount > 0 ? roundPct(sgWithGiftsCount, sgInformedCount) : 0,
    totalGiftsCount: sgTotalGiftsCount,
    avgGiftsWhenPresent:
      sgWithGiftsCount > 0 ? Math.round((sgTotalGiftsCount / sgWithGiftsCount) * 10) / 10 : 0,
    avgGiftsPerInformedService:
      sgInformedCount > 0 ? Math.round((sgTotalGiftsCount / sgInformedCount) * 10) / 10 : 0,
    byType: Array.from(sgByTypeMap.entries())
      .map(([key, v]) => ({
        key,
        label: v.label,
        informedCount: v.informedCount,
        withGiftsCount: v.withGiftsCount,
        percentWithGifts: v.informedCount > 0 ? roundPct(v.withGiftsCount, v.informedCount) : 0,
        totalGiftsCount: v.totalGiftsCount,
        avgGiftsWhenPresent:
          v.withGiftsCount > 0 ? Math.round((v.totalGiftsCount / v.withGiftsCount) * 10) / 10 : 0,
      }))
      .sort((a, b) => b.totalGiftsCount - a.totalGiftsCount || b.withGiftsCount - a.withGiftsCount),
    byMonth: Array.from(sgByMonthMap.values())
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
      .map((m) => {
        const attMonth = monthlyMap.get(m.monthKey);
        return {
          monthKey: m.monthKey,
          shortLabel: m.shortLabel,
          fullLabel: m.fullLabel,
          informedCount: m.informedCount,
          withGiftsCount: m.withGiftsCount,
          percentWithGifts: m.informedCount > 0 ? roundPct(m.withGiftsCount, m.informedCount) : 0,
          totalGiftsCount: m.totalGiftsCount,
          avgAttendance:
            attMonth && attMonth.servicesWithAttendance > 0 ? attMonth.avgTotal : null,
        };
      }),
  };

  const todayNoon = new Date();
  todayNoon.setHours(12, 0, 0, 0);

  const allAccs = Array.from(workerAccMap.values());
  const teamAccs = allAccs.filter((a) => a.role !== 'pastor');

  const totalGateActs = teamAccs.reduce((s, a) => s + a.gate, 0);
  const totalPraiseActs = teamAccs.reduce((s, a) => s + a.praise, 0);
  const totalWordActs = teamAccs.reduce((s, a) => s + a.word, 0);
  const totalPropheticActs = teamAccs.reduce((s, a) => s + a.propheticMeeting, 0);
  const totalTeamActs = totalGateActs + totalPraiseActs + totalWordActs + totalPropheticActs;

  const activeTeamAccs = teamAccs.filter(
    (a) => a.gate + a.praise + a.word + a.propheticMeeting > 0
  );
  const avgActsPerActiveMember =
    activeTeamAccs.length > 0
      ? Math.round((totalTeamActs / activeTeamAccs.length) * 10) / 10
      : 0;

  // Duração aproximada do período em dias para dizer "em média 1 atuação a cada X dias"
  let periodSpanDays: number | null = null;
  if (periodRecords.length >= 2) {
    const firstD = parseLocalDate(periodRecords[0].date);
    const lastD = parseLocalDate(periodRecords[periodRecords.length - 1].date);
    if (firstD && lastD) {
      periodSpanDays = Math.max(
        1,
        Math.round((lastD.getTime() - firstD.getTime()) / (1000 * 60 * 60 * 24)) + 1
      );
    }
  }
  const avgIntervalDays =
    periodSpanDays && avgActsPerActiveMember > 0
      ? Math.max(1, Math.round(periodSpanDays / avgActsPerActiveMember))
      : null;

  const regularPeriodDayKeys = REGULAR_DAYS_ORDER.map((d) => d.key).filter((k) =>
    typeMap.has(k)
  );
  const getEligibleDaysForRole = (
    rKey: 'gate' | 'praise' | 'word' | 'propheticMeeting',
    forRole?: WorkerRole
  ): string[] => {
    const base = regularPeriodDayKeys.filter((k) => isServiceTypeEligibleForRole(k, rKey));
    // Domingo à noite e EBD (Palavra) são normalmente com o Pastor ou satélite — não sugerir para Ungidos/Diáconos/Obreiros
    if (rKey === 'word' && forRole && forRole !== 'pastor') {
      const restrictedWordDays = base.filter((k) => k !== 'domingoNoite' && k !== 'ebd');
      return restrictedWordDays.length > 0 ? restrictedWordDays : base;
    }
    return base;
  };

  const buildRow = (acc: WorkerAcc): WorkerReportRow => {
    const total = acc.gate + acc.praise + acc.word + acc.propheticMeeting;
    let daysSinceLast: number | null = null;
    if (acc.lastDateInFullHistory) {
      const ld = parseLocalDate(acc.lastDateInFullHistory);
      if (ld) {
        daysSinceLast = Math.max(
          0,
          Math.floor((todayNoon.getTime() - ld.getTime()) / (1000 * 60 * 60 * 24))
        );
      }
    }

    const byDayRole: DayRoleBreakdown[] = REGULAR_DAYS_ORDER.map((d) => {
      const val = acc.byDayMap.get(d.key) || { gate: 0, praise: 0, word: 0, propheticMeeting: 0 };
      return {
        key: d.key,
        shortLabel: d.shortLabel,
        gate: val.gate,
        praise: val.praise,
        word: val.word,
        propheticMeeting: val.propheticMeeting,
        total: val.gate + val.praise + val.word + val.propheticMeeting,
      };
    });

    const topServiceTypes = Array.from(acc.serviceTypes.entries())
      .map(([label, count]) => ({ label, count, pct: roundPct(count, total) }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 3);

    const topScriptureBooks = Array.from(acc.scriptureBooks.entries())
      .map(([book, count]) => ({ book, count }))
      .sort((a, b) => b.count - a.count || a.book.localeCompare(b.book))
      .slice(0, 3);

    let statusTag: WorkerReportRow['statusTag'] = 'inativo';
    if (acc.role === 'pastor') {
      statusTag = total === 0 ? 'inativo' : 'regular';
    } else if (total === 0) {
      statusTag = 'inativo';
    } else if (avgActsPerActiveMember > 0 && total >= avgActsPerActiveMember * 1.25) {
      statusTag = 'alta';
    } else if (avgActsPerActiveMember > 0 && total < avgActsPerActiveMember * 0.6) {
      statusTag = 'baixa';
    } else {
      statusTag = 'regular';
    }

    const subjectLabel =
      acc.role === 'pastor'
        ? 'o pastor'
        : acc.role === 'ungido'
        ? 'este ungido'
        : acc.role === 'diacono'
        ? 'este diácono'
        : 'esse obreiro';

    let topSummary = '';
    let lowSummary = '';
    let adviceSummary = '';

    if (acc.role === 'pastor') {
      if (total === 0) {
        topSummary = 'Sem registros de ministração no período.';
        lowSummary = '—';
        adviceSummary = 'Caso tenha ministrado, conferir se os lançamentos da Palavra estão sendo preenchidos.';
      } else {
        const wordEligibleDays = getEligibleDaysForRole('word', 'pastor');
        const mainWordDay = wordEligibleDays
          .map((k) => ({ key: k, count: acc.wordDayKeys.get(k) || 0 }))
          .filter((e) => e.count > 0)
          .sort((a, b) => b.count - a.count)[0];
        const dayText = mainWordDay && DAY_PHRASE[mainWordDay.key] ? `, principalmente ${DAY_PHRASE[mainWordDay.key].onDay}` : '';

        if (acc.word > 0) {
          const extras: string[] = [];
          if (acc.praise > 0) extras.push(`${acc.praise} no Louvor`);
          if (acc.gate > 0) extras.push(`${acc.gate} no Portão`);
          if (acc.propheticMeeting > 0) extras.push(`${acc.propheticMeeting} no Culto Profético`);
          topSummary = `Palavra (${acc.word}x)${dayText}${extras.length > 0 ? ` — também atuou ${extras.join(' e ')}` : ''}.`;
        } else if (acc.praise > 0) {
          const mainPraiseDay = getEligibleDaysForRole('praise', 'pastor')
            .map((k) => ({ key: k, count: acc.byDayMap.get(k)?.praise || 0 }))
            .filter((e) => e.count > 0)
            .sort((a, b) => b.count - a.count)[0];
          const praiseDayText =
            mainPraiseDay && DAY_PHRASE[mainPraiseDay.key]
              ? `, principalmente ${DAY_PHRASE[mainPraiseDay.key].onDay}`
              : '';
          topSummary = `Louvor (${acc.praise}x)${praiseDayText}, sem registro lançado na Palavra.`;
        } else {
          topSummary = `${total} participação(ões) pontual(is) no período.`;
        }

        if (options.includeScriptures && topScriptureBooks.length > 0) {
          lowSummary = `Livros mais abordados: ${topScriptureBooks.slice(0, 3).map((b) => b.book).join(', ')}.`;
        } else {
          lowSummary = 'Atuação focada no ministério pastoral.';
        }

        adviceSummary = 'Conforme sua função pastoral, não é necessário compor o rodízio regular do Portão.';
      }
    } else if (total === 0) {
      const suggestedRole: 'gate' | 'praise' | 'word' = acc.role === 'ungido' ? 'word' : 'gate';
      const eligibleDays = getEligibleDaysForRole(suggestedRole, acc.role);
      const firstSuggestedDay = [...eligibleDays].sort(
        (a, b) => (typeMap.get(b)?.count || 0) - (typeMap.get(a)?.count || 0)
      )[0];
      const dayHint = firstSuggestedDay ? DAY_PHRASE[firstSuggestedDay]?.inService : 'nos cultos semanais';
      topSummary = 'Sem atuação registrada neste período.';
      lowSummary = 'Nenhuma função ou dia preenchido.';
      adviceSummary = `Confirmar disponibilidade e retomar a participação ${ROLE_PHRASE[suggestedRole].inRole}, principalmente ${dayHint}.`;
    } else {
      const allRoleCounts: { key: 'gate' | 'praise' | 'word'; count: number }[] = [
        { key: 'gate' as const, count: acc.gate },
        { key: 'praise' as const, count: acc.praise },
        { key: 'word' as const, count: acc.word },
      ].sort((a, b) => b.count - a.count);

      const strongestRole = allRoleCounts[0];
      const middleRole = allRoleCounts[1];
      const weakestRole = allRoleCounts[2];

      const candidateWeakRoles =
        acc.role === 'ungido'
          ? allRoleCounts.filter((r) => r.key !== 'gate').sort((a, b) => a.count - b.count)
          : [weakestRole];
      const recommendedRole = candidateWeakRoles[0] || weakestRole;

      const roleSpread = strongestRole.count - weakestRole.count;
      const isAllBalanced = roleSpread <= 1 || (total >= 6 && strongestRole.count / total <= 0.43);
      const othersBalanced =
        middleRole.count > 0 && Math.abs(middleRole.count - weakestRole.count) <= 1;

      // Dia mais forte geral (para o caso equilibrado entre as 3 funções)
      const strongestDayOverall = regularPeriodDayKeys
        .map((k) => ({
          key: k,
          workerCount: acc.serviceTypeKeys.get(k) || 0,
          churchCount: typeMap.get(k)?.count || 0,
        }))
        .sort((a, b) => b.workerCount - a.workerCount || b.churchCount - a.churchCount)[0];

      // Dia mais forte ESPECIFICAMENTE na função principal (nunca cruza ex: Louvor + Quarta-feira do Portão)
      const strongestDayForRole = regularPeriodDayKeys
        .map((k) => ({
          key: k,
          workerCount: acc.byDayMap.get(k)?.[strongestRole.key] || 0,
          churchCount: typeMap.get(k)?.count || 0,
        }))
        .sort((a, b) => b.workerCount - a.workerCount || b.churchCount - a.churchCount)[0];

      // Menor dia APENAS entre os dias elegíveis (sem Quarta p/ Louvor/Palavra, sem Segunda p/ Palavra, e sem Domingo à noite p/ Palavra de não-pastores!)
      const recEligibleDays = getEligibleDaysForRole(recommendedRole.key, acc.role);
      const recDayPool = (recEligibleDays.length > 0 ? recEligibleDays : regularPeriodDayKeys).map(
        (k) => ({
          key: k,
          roleCount: acc.byDayMap.get(k)?.[recommendedRole.key] || 0,
          workerCount: acc.serviceTypeKeys.get(k) || 0,
          churchCount: typeMap.get(k)?.count || 0,
        })
      );

      const weakestDayForRec = [...recDayPool].sort(
        (a, b) =>
          a.roleCount - b.roleCount ||
          a.workerCount - b.workerCount ||
          b.churchCount - a.churchCount
      )[0];
      const maxRecRoleCount = recDayPool.reduce((m, d) => Math.max(m, d.roleCount), 0);

      const weakestOverallDay = regularPeriodDayKeys
        .map((k) => ({
          key: k,
          workerCount: acc.serviceTypeKeys.get(k) || 0,
          churchCount: typeMap.get(k)?.count || 0,
        }))
        .sort((a, b) => a.workerCount - b.workerCount || b.churchCount - a.churchCount)[0];

      const strongDayOverallPhrase =
        strongestDayOverall && strongestDayOverall.workerCount > 0 && DAY_PHRASE[strongestDayOverall.key]
          ? `, principalmente ${DAY_PHRASE[strongestDayOverall.key].onDay}`
          : '';
      const strongDayForRolePhrase =
        strongestDayForRole && strongestDayForRole.workerCount > 0 && DAY_PHRASE[strongestDayForRole.key]
          ? `, principalmente ${DAY_PHRASE[strongestDayForRole.key].onDay}`
          : '';

      if (isAllBalanced && weakestRole.count > 0) {
        topSummary = `Equilibrado entre Portão, Louvor e Palavra${strongDayOverallPhrase}`;
      } else {
        topSummary = `${ROLE_PHRASE[strongestRole.key].short}${strongDayForRolePhrase}${
          othersBalanced && middleRole.count > 0 && weakestRole.count > 0
            ? ' (equilibrado nas demais)'
            : ''
        }`;
      }

      const showWeakRole =
        acc.role === 'ungido'
          ? recommendedRole.count < strongestRole.count &&
            (strongestRole.key !== 'gate' || recommendedRole.count === 0 || recommendedRole.count < middleRole.count)
          : weakestRole.count < strongestRole.count;

      const weakRoleText =
        recommendedRole.count === 0
          ? `${ROLE_PHRASE[recommendedRole.key].short} (sem participação)`
          : ROLE_PHRASE[recommendedRole.key].short;

      const hasDistinctWeakDayForRec = Boolean(
        weakestDayForRec &&
          DAY_PHRASE[weakestDayForRec.key] &&
          (maxRecRoleCount > weakestDayForRec.roleCount ||
            (strongestDayOverall && weakestDayForRec.workerCount < strongestDayOverall.workerCount))
      );

      const hasDistinctWeakOverallDay = Boolean(
        weakestOverallDay &&
          strongestDayOverall &&
          weakestOverallDay.key !== strongestDayOverall.key &&
          weakestOverallDay.workerCount < strongestDayOverall.workerCount
      );

      if (showWeakRole && hasDistinctWeakDayForRec && weakestDayForRec && DAY_PHRASE[weakestDayForRec.key]) {
        lowSummary = `${weakRoleText} • ${DAY_PHRASE[weakestDayForRec.key].bare}${
          weakestDayForRec.roleCount === 0 ? ' (sem registro)' : ''
        }`;
        adviceSummary = `Escalar mais ${subjectLabel} ${ROLE_PHRASE[recommendedRole.key].inRole}, principalmente ${DAY_PHRASE[weakestDayForRec.key].inService}, para distribuir melhor a escala.`;
      } else if (showWeakRole) {
        lowSummary = `${weakRoleText}`;
        adviceSummary = `Dar mais oportunidades para ${subjectLabel} ${ROLE_PHRASE[recommendedRole.key].inRole} para equilibrar as funções.`;
      } else if (hasDistinctWeakOverallDay && weakestOverallDay && DAY_PHRASE[weakestOverallDay.key]) {
        lowSummary = `${DAY_PHRASE[weakestOverallDay.key].bare}${
          weakestOverallDay.workerCount === 0 ? ' (sem registro)' : ''
        }`;
        adviceSummary = `Incluir ${subjectLabel} também ${DAY_PHRASE[weakestOverallDay.key].inService} para equilibrar sua presença na semana.`;
      } else {
        lowSummary = 'Boa distribuição entre funções e dias.';
        adviceSummary = 'Manter o ritmo atual, respeitando apenas o descanso natural do rodízio.';
      }
    }

    const summaryText =
      acc.role === 'pastor'
        ? `${topSummary} ${adviceSummary}`
        : `Mais atua: ${topSummary}. Menos atua: ${lowSummary}. Sugestão: ${adviceSummary}`;

    return {
      name: acc.name,
      role: acc.role,
      roleLabel: acc.roleLabel,
      gate: acc.gate,
      praise: acc.praise,
      word: acc.word,
      propheticMeeting: acc.propheticMeeting,
      total,
      distinctServicesCount: acc.serviceIds.size,
      percentOfTeamActs: acc.role === 'pastor' ? 0 : roundPct(total, totalTeamActs),
      byDayRole,
      topServiceTypes,
      topScriptureBooks,
      scriptureCount: acc.scriptureCount,
      lastDateInFullHistory: acc.lastDateInFullHistory,
      daysSinceLast,
      statusTag,
      topSummary,
      lowSummary,
      adviceSummary,
      summaryText,
    };
  };

  const allRows = allAccs.map(buildRow);
  const pastorRows = allRows
    .filter((w) => w.role === 'pastor')
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const teamRows = allRows
    .filter((w) => w.role !== 'pastor')
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const inactiveTeamRows = teamRows.filter((w) => w.total === 0);

  const buildRoleRanking = (
    role: 'gate' | 'praise' | 'word' | 'propheticMeeting',
    roleTotal: number
  ): WorkerRoleRankItem[] => {
    return teamRows
      .filter((w) => w[role] > 0)
      .slice()
      .sort((a, b) => b[role] - a[role] || a.name.localeCompare(b.name))
      .map((w, idx) => ({
        rank: idx + 1,
        name: w.name,
        role: w.role,
        roleLabel: w.roleLabel,
        count: w[role],
        percentOfRole: roundPct(w[role], roleTotal),
      }));
  };

  const rankingsByRole = {
    gate: buildRoleRanking('gate', totalGateActs),
    praise: buildRoleRanking('praise', totalPraiseActs),
    word: buildRoleRanking('word', totalWordActs),
    propheticMeeting: buildRoleRanking('propheticMeeting', totalPropheticActs),
  };

  // ======================== 4. INTEGRIDADE & TEXTOS BÍBLICOS ========================
  let withGateCount = 0;
  let withPraiseWorkerCount = 0;
  let praiseWorkerEligibleCount = 0;
  let withWordCount = 0;
  let wordEligibleCount = 0;
  let withPropheticCount = 0;
  let propheticEligibleCount = 0;
  let withSongsCount = 0;
  let withScriptureCount = 0;
  let scriptureEligibleCount = 0;
  let incompleteCount = 0;

  const booksMap = new Map<string, { count: number; samples: Set<string> }>();

  for (const r of periodRecords) {
    const att = computeRecordAttendance(r);
    const typeKey = getServiceTypeKey(r.date, r.description);
    const praiseEligible = isServiceTypeEligibleForRole(typeKey, 'praise');
    const wordEligible = isServiceTypeEligibleForRole(typeKey, 'word');
    const propheticEligible = isServiceTypeEligibleForRole(typeKey, 'propheticMeeting');

    const hasGate = Boolean(r.roles?.gate?.trim());
    const hasPraiseW = Boolean(r.roles?.praise?.trim());
    const hasWord = Boolean(r.roles?.word?.trim());
    const hasProphetic = Boolean(r.roles?.propheticMeeting?.trim());
    const isTransmission = (r.roles?.word || '').trim().toUpperCase().startsWith('TRANSMISS');
    const hasScripture = Boolean(r.roles?.scripture?.trim());
    const hasSongs = resolveRecordSongUsages(r).some((u) => u.edition !== 'group');

    if (hasGate) withGateCount++;
    if (praiseEligible) {
      praiseWorkerEligibleCount++;
      if (hasPraiseW) withPraiseWorkerCount++;
    }
    if (wordEligible) {
      wordEligibleCount++;
      if (hasWord) withWordCount++;
    }
    if (propheticEligible) {
      propheticEligibleCount++;
      if (hasProphetic) withPropheticCount++;
    }
    if (hasSongs) withSongsCount++;

    if (options.includeScriptures && wordEligible && !isTransmission) {
      scriptureEligibleCount++;
      if (hasScripture) {
        withScriptureCount++;
        const book = extractBiblicalBook(r.roles.scripture);
        if (book) {
          const bEntry = booksMap.get(book) || { count: 0, samples: new Set<string>() };
          bEntry.count++;
          if (bEntry.samples.size < 3) bEntry.samples.add(r.roles.scripture.trim());
          booksMap.set(book, bEntry);
        }
      }
    }

    const isThursday = typeKey === 'quinta';
    const hasDirigente = hasPraiseW || hasWord;
    if (
      !att.hasData ||
      !hasGate ||
      (isThursday
        ? !hasDirigente
        : (praiseEligible && !hasPraiseW) || (wordEligible && !hasWord)) ||
      !hasSongs
    ) {
      incompleteCount++;
    }
  }

  const topBiblicalBooks: BiblicalBookCount[] = Array.from(booksMap.entries())
    .map(([book, v]) => ({
      book,
      count: v.count,
      samples: Array.from(v.samples),
    }))
    .sort((a, b) => b.count - a.count || a.book.localeCompare(b.book))
    .slice(0, 10);

  // Lacunas de calendário
  const ignoredGaps = options.ignoredGaps ? new Set(options.ignoredGaps) : readIgnoredGaps();
  const gaps: CalendarGapSummary[] = [];
  if (periodRecords.length > 0 || (options.startDate && options.endDate)) {
    const startScan = parseLocalDate(options.startDate || periodRecords[0]?.date || '');
    const endCandidate = parseLocalDate(options.endDate || '');
    const yesterday = new Date(todayNoon.getTime() - 24 * 60 * 60 * 1000);
    const endScan =
      endCandidate && endCandidate.getTime() < yesterday.getTime() ? endCandidate : yesterday;

    if (startScan && endScan && startScan.getTime() <= endScan.getTime()) {
      const maxDays = Math.min(
        370,
        Math.floor((endScan.getTime() - startScan.getTime()) / (1000 * 60 * 60 * 24)) + 1
      );
      const effectiveStart = new Date(
        endScan.getTime() - (maxDays - 1) * 24 * 60 * 60 * 1000
      );

      const recordsByDate = new Map<string, ServiceRecord[]>();
      normalizedFull.forEach((r) => {
        const list = recordsByDate.get(r.date) || [];
        list.push(r);
        recordsByDate.set(r.date, list);
      });

      const dayNamesFull = [
        'DOMINGO',
        'SEGUNDA-FEIRA',
        'TERÇA-FEIRA',
        'QUARTA-FEIRA',
        'QUINTA-FEIRA',
        'SEXTA-FEIRA',
        'SÁBADO',
      ];

      for (let i = 0; i < maxDays; i++) {
        const d = new Date(effectiveStart.getTime() + i * 24 * 60 * 60 * 1000);
        const dow = d.getDay();
        if (dow === 5) continue;

        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${day}`;
        const formattedDate = `${day}/${m}/${y}`;
        const dayRecords = recordsByDate.get(dateStr) || [];

        if (dow === 0) {
          const hasEBD = dayRecords.some((r) => isEbdService(r.date, r.description));
          const hasDOM = dayRecords.some((r) => !isEbdService(r.date, r.description));
          if (!hasEBD && !ignoredGaps.has(`${dateStr}_missing_ebd`)) {
            gaps.push({ date: dateStr, formattedDate, dayName: 'Domingo (EBD)', type: 'missing_ebd' });
          }
          if (!hasDOM && !ignoredGaps.has(`${dateStr}_missing_dom`)) {
            gaps.push({ date: dateStr, formattedDate, dayName: 'Domingo (Noite)', type: 'missing_dom' });
          }
        } else {
          const prefix = dayNamesFull[dow].split('-')[0];
          const hasRec = dayRecords.some((r) => {
            const desc = normalizeServiceDescription(r.date, r.description).toUpperCase();
            return desc === dayNamesFull[dow] || desc.includes(prefix);
          });
          if (!hasRec && !ignoredGaps.has(`${dateStr}_missing_service`)) {
            gaps.push({
              date: dateStr,
              formattedDate,
              dayName: dayNamesFull[dow].charAt(0) + dayNamesFull[dow].slice(1).toLowerCase(),
              type: 'missing_service',
            });
          }
        }
      }
    }
  }

  // ======================== 5. RESUMO EM 3 FRASES, DESTAQUES E PLANO PRÁTICO ========================
  const totalServices = periodRecords.length;
  const avgPraisesPerService =
    totalServices > 0 ? Math.round((totalExecutionsAll / totalServices) * 10) / 10 : 0;

  const executiveParagraphs: string[] = [];
  const positiveItems: AttentionItem[] = [];
  const attentionItems: AttentionItem[] = [];
  const actionPlan: string[] = [];

  if (totalServices === 0) {
    executiveParagraphs.push(
      `Não foram encontrados cultos registrados em ${options.periodLabel}. Ajuste o período para gerar o relatório.`
    );
  } else {
    // Frase 1: Presença
    if (servicesWithAttendance > 0) {
      let s1 = `Nos ${totalServices} cultos do período (${servicesWithAttendance} com presença anotada), a média foi de ${avgTotal} pessoas por culto (${avgMembers} membros e ${avgVisitors.toLocaleString('pt-BR')} visitantes).`;
      if (previousPeriodComparison && previousPeriodComparison.avgDiffPercent !== null) {
        const sign = previousPeriodComparison.avgDiffPercent > 0 ? '+' : '';
        s1 += ` Em comparação com o ${previousPeriodComparison.label}, houve variação de ${sign}${previousPeriodComparison.avgDiffPercent.toLocaleString('pt-BR')}%.`;
      }
      executiveParagraphs.push(s1);
    } else {
      executiveParagraphs.push(
        `Foram registrados ${totalServices} cultos em ${options.periodLabel}, ainda sem números de frequência preenchidos.`
      );
    }

    // Frase 2: Louvor
    let s2 = `Na Coletânea ${options.primaryEdition} (sem contar os hinos de Clamor), foram cantados ${principalNoClamor.playedCount} de ${principalNoClamor.totalSongs} hinos diferentes (${principalNoClamor.playedPercent.toFixed(1)}%), com média de ${repetition.avgExecutionsPerSong.toLocaleString('pt-BR')}x por hino.`;
    if (repetition.level !== 'sem_dados' && repetition.totalRepeatEpisodes > 0) {
      s2 += ` Quando repetiram, o intervalo médio foi de ${repetition.avgDaysBetweenRepeats} dias (${repetition.label.toLowerCase()}).`;
    }
    executiveParagraphs.push(s2);

    // Frase 3: Equipe
    if (teamRows.length > 0) {
      let s3 = `Na equipe (Ungidos, Diáconos e Obreiros), ${activeTeamAccs.length} de ${teamRows.length} irmãos atuaram no período`;
      if (avgIntervalDays) {
        s3 += `, com média de 1 atuação a cada ${avgIntervalDays} dias por irmão ativo`;
      }
      s3 += '.';
      if (pastorRows.length > 0) {
        const pWord = pastorRows.reduce((s, p) => s + p.word, 0);
        if (pWord > 0) {
          s3 += ` O Pastor ministrou a Palavra em ${pWord} culto(s).`;
        }
      }
      executiveParagraphs.push(s3);
    }

    // Pontos Positivos e Pontos de Atenção (linguagem simples, zero jargão)
    if (trendPercent !== null && trendPercent >= 5) {
      positiveItems.push({
        severity: 'positive',
        category: 'Frequência',
        title: `Crescimento na presença (+${trendPercent.toLocaleString('pt-BR')}%)`,
        detail: 'A segunda metade do período teve média maior de pessoas que a primeira.',
      });
    } else if (trendPercent !== null && trendPercent <= -8) {
      attentionItems.push({
        severity: 'warning',
        category: 'Frequência',
        title: `Queda na média de presentes (${trendPercent.toLocaleString('pt-BR')}%)`,
        detail: 'Vale observar fatores sazonais e reforçar visitas e convites aos membros.',
      });
    }

    if (visitorPercent >= 8) {
      positiveItems.push({
        severity: 'positive',
        category: 'Frequência',
        title: `Boa presença de visitantes (${visitorPercent.toLocaleString('pt-BR')}%)`,
        detail: `Média de ${avgVisitors.toLocaleString('pt-BR')} visitantes por culto (${visitorPercent.toLocaleString('pt-BR')}% da média de público).`,
      });
    }

    if (repetition.level === 'baixa') {
      positiveItems.push({
        severity: 'positive',
        category: 'Louvores',
        title: 'Repertório saudável e bem variado',
        detail:
          repetition.totalRepeatEpisodes === 0
            ? 'Nenhum hino principal (sem Clamor) se repetiu neste período.'
            : `Média de ${repetition.avgExecutionsPerSong.toLocaleString('pt-BR')}x por hino, e ${repetition.over30Percent}% das repetições esperaram 30 dias ou mais.`,
      });
    } else if (repetition.level === 'moderada' || repetition.level === 'alta') {
      attentionItems.push({
        severity: 'warning',
        category: 'Louvores',
        title: `${repetition.label} no dia a dia`,
        detail: `Média de ${repetition.avgExecutionsPerSong.toLocaleString('pt-BR')}x por hino. Somando todos os hinos que repetiram, ${repetition.under30Percent}% das repetições voltaram em menos de 30 dias (intervalo médio de ${repetition.avgDaysBetweenRepeats ?? 0} dias).`,
      });
    }

    if (inactiveTeamRows.length > 0 && teamRows.length >= 3) {
      const names = inactiveTeamRows.slice(0, 4).map((w) => w.name).join(', ');
      const extra = inactiveTeamRows.length > 4 ? ` e mais ${inactiveTeamRows.length - 4}` : '';
      attentionItems.push({
        severity: 'info',
        category: 'Equipe',
        title: `${inactiveTeamRows.length} irmão(s) sem atuação no período`,
        detail: `Sem registro: ${names}${extra}. Vale confirmar disponibilidade.`,
      });
    } else if (teamRows.length >= 3 && activeTeamAccs.length === teamRows.length) {
      positiveItems.push({
        severity: 'positive',
        category: 'Equipe',
        title: 'Toda a equipe participou',
        detail: 'Todos os irmãos cadastrados tiveram ao menos uma atuação no período.',
      });
    }

    const missingAttendance = totalServices - servicesWithAttendance;
    if (missingAttendance > 0) {
      attentionItems.push({
        severity: 'warning',
        category: 'Registros',
        title: `${missingAttendance} culto(s) sem frequência preenchida`,
        detail: 'Anotar membros e visitantes deixa as médias mais fiéis.',
      });
    }

    if (gaps.length > 0) {
      attentionItems.push({
        severity: 'info',
        category: 'Registros',
        title: `${gaps.length} data(s) regular(es) sem lançamento`,
        detail: 'Confira em Histórico > Lacunas se houve culto nesses dias.',
      });
    }

    if (options.includeScriptures) {
      const missingScripture = Math.max(0, scriptureEligibleCount - withScriptureCount);
      if (missingScripture > 0 && scriptureEligibleCount >= 5 && missingScripture / scriptureEligibleCount > 0.35) {
        attentionItems.push({
          severity: 'info',
          category: 'Registros',
          title: `${missingScripture} culto(s) sem texto bíblico`,
          detail: 'Preencher livro e versículo ajuda a acompanhar as mensagens.',
        });
      }
    }

    // ======== Plano Prático para o Próximo Período (3 a 5 ações objetivas) ========
    if (repetition.level === 'alta' || repetition.level === 'moderada') {
      actionPlan.push(
        `Reduzir repetições no mês: consultar a lista de Hinos Restantes antes dos cultos (ainda há ${principalNoClamor.unplayedCount} hinos da Coletânea ${options.primaryEdition} sem cantar no período).`
      );
    } else if (principalNoClamor.unplayedCount > 0 && totalServices >= 10) {
      actionPlan.push(
        `Continuar variando o repertório: incluir gradualmente parte dos ${principalNoClamor.unplayedCount} hinos da Coletânea ${options.primaryEdition} ainda não cantados.`
      );
    }

    // Identifica função/dia mais desigual entre os irmãos ativos
    const lowBalanceWorkers = teamRows.filter(
      (w) => w.total >= 2 && w.adviceSummary && !w.adviceSummary.startsWith('Manter o ritmo')
    );
    if (lowBalanceWorkers.length > 0) {
      const roleCounts = { gate: 0, praise: 0, word: 0 };
      lowBalanceWorkers.forEach((w) => {
        if (w.adviceSummary.includes('no Portão')) roleCounts.gate++;
        else if (w.adviceSummary.includes('no Louvor')) roleCounts.praise++;
        else if (w.adviceSummary.includes('na Palavra')) roleCounts.word++;
      });
      const mainNeedRole = (Object.entries(roleCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
        'gate') as 'gate' | 'praise' | 'word';
      actionPlan.push(
        `Equilibrar melhor a escala ${ROLE_PHRASE[mainNeedRole].inRole}: usar o mapa visual de colunas para distribuir os irmãos nos dias em que ainda atuam menos.`
      );
    }

    if (inactiveTeamRows.length > 0) {
      actionPlan.push(
        `Conversar com os ${inactiveTeamRows.length} irmão(s) sem atuação registrada no período para confirmar disponibilidade e definir retorno gradual.`
      );
    }

    if (missingAttendance > 0 || gaps.length > 0) {
      const partsReg: string[] = [];
      if (missingAttendance > 0) partsReg.push(`frequência nos ${missingAttendance} culto(s) em branco`);
      if (gaps.length > 0) partsReg.push(`as ${gaps.length} data(s) regular(es) sem lançamento`);
      actionPlan.push(`Atualizar registros pendentes: revisar ${partsReg.join(' e ')}.`);
    }

    if (trendPercent !== null && trendPercent <= -8) {
      actionPlan.push(
        'Reforçar acompanhamento e visitas para recuperar a média de presença observada no início do período.'
      );
    }

    if (actionPlan.length === 0) {
      actionPlan.push(
        'Manter o bom ritmo atual de registros, variedade de louvores e distribuição equilibrada da equipe.'
      );
    }
  }

  return {
    options,
    generatedAt,
    totalServices,
    servicesWithAttendance,
    previousPeriodComparison,
    attendance: {
      sumTotal,
      sumMembers,
      sumVisitors,
      avgTotal,
      avgMembers,
      avgVisitors,
      visitorPercent,
      trendPercent,
      peak,
      lowest,
      topServices,
      byMonth,
      byType,
      ebd,
    },
    praises: {
      totalExecutions: totalExecutionsAll,
      avgPerService: avgPraisesPerService,
      edition2018,
      edition2027,
      principalAll,
      principalNoClamor,
      clamor,
      principalCategories,
      cias,
      ciasNoClamor,
      ciasCategories,
      avulsosTotalExecutions,
      topAvulsos: avulsosStats.slice(0, 8).map((a) => ({
        title: a.title,
        count: a.count,
        lastDate: a.lastDate,
      })),
      repetition,
      learning: learningCounts,
    },
    workers: {
      pastorRows,
      teamRows,
      allRows,
      inactiveTeamRows,
      totalTeamActs,
      totalGateActs,
      totalPraiseActs,
      totalWordActs,
      totalPropheticActs,
      activeTeamCount: activeTeamAccs.length,
      totalTeamRegistered: teamRows.length,
      avgActsPerActiveMember,
      avgIntervalDays,
      wordOrigin,
      rankingsByRole,
    },
    spiritualGifts,
    integrity: {
      withAttendanceCount: servicesWithAttendance,
      withAttendancePercent:
        totalServices > 0 ? Math.round((servicesWithAttendance / totalServices) * 100) : 0,
      withGateCount,
      withPraiseWorkerCount,
      praiseWorkerEligibleCount,
      withWordCount,
      wordEligibleCount,
      withPropheticCount,
      propheticEligibleCount,
      withSongsCount,
      withScriptureCount,
      scriptureEligibleCount,
      incompleteCount,
      gaps,
      topBiblicalBooks,
    },
    chronologicalServices,
    executiveParagraphs,
    positiveItems,
    attentionItems,
    actionPlan: actionPlan.slice(0, 5),
  };
};

export const generatePastoralWhatsAppSummary = (data: PastoralReportData): string => {
  const opts = data.options;
  const church =
    opts.churchName && opts.churchName !== 'Clique aqui'
      ? opts.churchName.toUpperCase()
      : 'IGREJA CRISTÃ MARANATA';
  const showVisitors = opts.includeVisitorsBreakdown !== false;
  const showGifts = opts.includeSpiritualGifts !== false;
  const showCoverage = opts.includePraiseCoverage !== false;
  const showRepetition = opts.includePraiseRepetition !== false;
  const showProphetic = opts.includePropheticInWorkers !== false;

  const lines: string[] = [
    `*${church}*`,
    `*RELATÓRIO PASTORAL*`,
    `Período: ${opts.periodLabel}`,
    '',
    `*Resumo:*`,
    `• Cultos realizados: ${data.totalServices}`,
  ];
  if (opts.includeAttendance && data.servicesWithAttendance > 0) {
    const visitorsSuffix = showVisitors
      ? ` | ${data.attendance.avgVisitors.toLocaleString('pt-BR')} visitantes`
      : '';
    lines.push(
      `• Média de presença: ${data.attendance.avgTotal} pessoas (${data.attendance.avgMembers} membros${visitorsSuffix})`
    );
  }
  if (showGifts && data.spiritualGifts.informedCount > 0) {
    lines.push(
      `• Dons espirituais: ${data.spiritualGifts.withGiftsCount}/${data.spiritualGifts.informedCount} cultos (${data.spiritualGifts.percentWithGifts}%) — ${data.spiritualGifts.totalGiftsCount} ${data.spiritualGifts.totalGiftsCount === 1 ? 'dom' : 'dons'}`
    );
  }
  if (opts.includePraises && showCoverage) {
    lines.push(
      `• Coletânea ${opts.primaryEdition} (Geral): ${data.praises.principalAll.playedCount}/${data.praises.principalAll.totalSongs} hinos (${data.praises.principalAll.playedPercent.toFixed(1)}%)`,
      `• Coletânea CIAS (Geral): ${data.praises.cias.playedCount}/${data.praises.cias.totalSongs} hinos (${data.praises.cias.playedPercent.toFixed(1)}%)`
    );
  }
  if (opts.includePraises && showRepetition) {
    lines.push(
      `• Ritmo de repetição: ${data.praises.repetition.label}${data.praises.repetition.avgDaysBetweenRepeats !== null ? ` (média de ${data.praises.repetition.avgDaysBetweenRepeats} dias | ${data.praises.repetition.over30Percent}% após 30+ dias)` : ''}`
    );
  }
  if (opts.includeWorkers) {
    const effectiveActs = showProphetic
      ? data.workers.totalTeamActs
      : data.workers.totalTeamActs - data.workers.totalPropheticActs;
    const effectiveActive = showProphetic
      ? data.workers.activeTeamCount
      : data.workers.teamRows.filter((w) => w.gate + w.praise + w.word > 0).length;
    lines.push(
      `• Equipe ativa: ${effectiveActive}/${data.workers.totalTeamRegistered} irmãos (${effectiveActs} atuações)`
    );
  }
  lines.push('', `Segue em anexo o relatório completo em PDF.`, `_Maranata: O Senhor Jesus Vem!_`);
  return lines.join('\n');
};
