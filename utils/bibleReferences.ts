export interface BibleBook {
  name: string;
  testament: 'AT' | 'NT';
  chapters: number;
  aliases: string[];
}

export const BIBLE_BOOKS: BibleBook[] = [
  // Antigo Testamento (39)
  { name: 'Gênesis', testament: 'AT', chapters: 50, aliases: ['gn', 'gen', 'geneses', 'genesis'] },
  { name: 'Êxodo', testament: 'AT', chapters: 40, aliases: ['ex', 'exo', 'exod', 'exodo'] },
  { name: 'Levítico', testament: 'AT', chapters: 27, aliases: ['lv', 'lev', 'levitico'] },
  { name: 'Números', testament: 'AT', chapters: 36, aliases: ['nm', 'num', 'numero', 'numeros'] },
  { name: 'Deuteronômio', testament: 'AT', chapters: 34, aliases: ['dt', 'deut', 'deu', 'deuteronomio'] },
  { name: 'Josué', testament: 'AT', chapters: 24, aliases: ['js', 'jos', 'josue'] },
  { name: 'Juízes', testament: 'AT', chapters: 21, aliases: ['jz', 'jui', 'juiz', 'juizes'] },
  { name: 'Rute', testament: 'AT', chapters: 4, aliases: ['rt', 'rut', 'rute'] },
  { name: '1 Samuel', testament: 'AT', chapters: 31, aliases: ['1sm', '1sam', '1samuel', 'ism'] },
  { name: '2 Samuel', testament: 'AT', chapters: 24, aliases: ['2sm', '2sam', '2samuel', 'iism'] },
  { name: '1 Reis', testament: 'AT', chapters: 22, aliases: ['1rs', '1re', '1reis', 'irs'] },
  { name: '2 Reis', testament: 'AT', chapters: 25, aliases: ['2rs', '2re', '2reis', 'iirs'] },
  { name: '1 Crônicas', testament: 'AT', chapters: 29, aliases: ['1cr', '1cro', '1cron', '1cronicas', 'icr'] },
  { name: '2 Crônicas', testament: 'AT', chapters: 36, aliases: ['2cr', '2cro', '2cron', '2cronicas', 'iicr'] },
  { name: 'Esdras', testament: 'AT', chapters: 10, aliases: ['ed', 'esd', 'esdras'] },
  { name: 'Neemias', testament: 'AT', chapters: 13, aliases: ['ne', 'nee', 'neemias'] },
  { name: 'Ester', testament: 'AT', chapters: 10, aliases: ['et', 'est', 'ester'] },
  { name: 'Jó', testament: 'AT', chapters: 42, aliases: ['job'] },
  { name: 'Salmos', testament: 'AT', chapters: 150, aliases: ['sl', 'sal', 'slm', 'salmo', 'salmos', 'ps'] },
  { name: 'Provérbios', testament: 'AT', chapters: 31, aliases: ['pv', 'pro', 'prv', 'prov', 'proverbio', 'proverbios'] },
  { name: 'Eclesiastes', testament: 'AT', chapters: 12, aliases: ['ec', 'ecl', 'ecle', 'eclesiastes'] },
  {
    name: 'Cântico dos Cânticos',
    testament: 'AT',
    chapters: 8,
    aliases: ['ct', 'cnt', 'cant', 'cantico', 'canticos', 'cantares', 'canticodoscanticos', 'canticodos', 'cantaresdesalomao'],
  },
  { name: 'Isaías', testament: 'AT', chapters: 66, aliases: ['is', 'isa', 'isaias'] },
  { name: 'Jeremias', testament: 'AT', chapters: 52, aliases: ['jr', 'jer', 'jeremias'] },
  { name: 'Lamentações', testament: 'AT', chapters: 5, aliases: ['lm', 'lam', 'lamentacoes', 'lamentacoesdejeremias'] },
  { name: 'Ezequiel', testament: 'AT', chapters: 48, aliases: ['ez', 'eze', 'ezeq', 'ezequiel'] },
  { name: 'Daniel', testament: 'AT', chapters: 12, aliases: ['dn', 'dan', 'daniel'] },
  { name: 'Oséias', testament: 'AT', chapters: 14, aliases: ['os', 'ose', 'oseias', 'oseia'] },
  { name: 'Joel', testament: 'AT', chapters: 3, aliases: ['jl', 'joe', 'joel'] },
  { name: 'Amós', testament: 'AT', chapters: 9, aliases: ['am', 'amo', 'amos'] },
  { name: 'Obadias', testament: 'AT', chapters: 1, aliases: ['ob', 'oba', 'obd', 'obadias'] },
  { name: 'Jonas', testament: 'AT', chapters: 4, aliases: ['jn', 'jon', 'jonas'] },
  { name: 'Miquéias', testament: 'AT', chapters: 7, aliases: ['mq', 'miq', 'miqueias', 'miqueia'] },
  { name: 'Naum', testament: 'AT', chapters: 3, aliases: ['na', 'nau', 'naum'] },
  { name: 'Habacuque', testament: 'AT', chapters: 3, aliases: ['hc', 'hab', 'habacuque', 'habacuc'] },
  { name: 'Sofonias', testament: 'AT', chapters: 3, aliases: ['sf', 'sof', 'sofonias'] },
  { name: 'Ageu', testament: 'AT', chapters: 2, aliases: ['ag', 'age', 'ageu'] },
  { name: 'Zacarias', testament: 'AT', chapters: 14, aliases: ['zc', 'zac', 'zacarias'] },
  { name: 'Malaquias', testament: 'AT', chapters: 4, aliases: ['ml', 'mal', 'malaquias'] },

  // Novo Testamento (27)
  { name: 'Mateus', testament: 'NT', chapters: 28, aliases: ['mt', 'mat', 'mateus'] },
  { name: 'Marcos', testament: 'NT', chapters: 16, aliases: ['mc', 'mr', 'mar', 'mrc', 'marcos'] },
  { name: 'Lucas', testament: 'NT', chapters: 24, aliases: ['lc', 'luc', 'lucas'] },
  { name: 'João', testament: 'NT', chapters: 21, aliases: ['jo', 'joa', 'joao'] },
  { name: 'Atos', testament: 'NT', chapters: 28, aliases: ['at', 'ato', 'atos', 'atosdosapostolos'] },
  { name: 'Romanos', testament: 'NT', chapters: 16, aliases: ['rm', 'rom', 'romano', 'romanos'] },
  { name: '1 Coríntios', testament: 'NT', chapters: 16, aliases: ['1co', '1cor', '1corintios', 'ico'] },
  { name: '2 Coríntios', testament: 'NT', chapters: 13, aliases: ['2co', '2cor', '2corintios', 'iico'] },
  { name: 'Gálatas', testament: 'NT', chapters: 6, aliases: ['gl', 'gal', 'galatas'] },
  { name: 'Efésios', testament: 'NT', chapters: 6, aliases: ['ef', 'efe', 'efesios'] },
  { name: 'Filipenses', testament: 'NT', chapters: 4, aliases: ['fp', 'fl', 'fil', 'filipenses'] },
  { name: 'Colossenses', testament: 'NT', chapters: 4, aliases: ['cl', 'col', 'colossenses'] },
  { name: '1 Tessalonicenses', testament: 'NT', chapters: 5, aliases: ['1ts', '1tes', '1tess', '1tessalonicenses', 'its'] },
  { name: '2 Tessalonicenses', testament: 'NT', chapters: 3, aliases: ['2ts', '2tes', '2tess', '2tessalonicenses', 'iits'] },
  { name: '1 Timóteo', testament: 'NT', chapters: 6, aliases: ['1tm', '1tim', '1timoteo', 'itm'] },
  { name: '2 Timóteo', testament: 'NT', chapters: 4, aliases: ['2tm', '2tim', '2timoteo', 'iitm'] },
  { name: 'Tito', testament: 'NT', chapters: 3, aliases: ['tt', 'tit', 'tito'] },
  { name: 'Filemom', testament: 'NT', chapters: 1, aliases: ['fm', 'flm', 'filemom', 'filemon'] },
  { name: 'Hebreus', testament: 'NT', chapters: 13, aliases: ['hb', 'heb', 'hebreus'] },
  { name: 'Tiago', testament: 'NT', chapters: 5, aliases: ['tg', 'tgo', 'tiago'] },
  { name: '1 Pedro', testament: 'NT', chapters: 5, aliases: ['1pe', '1pd', '1ped', '1pedro', 'ipe'] },
  { name: '2 Pedro', testament: 'NT', chapters: 3, aliases: ['2pe', '2pd', '2ped', '2pedro', 'iipe'] },
  { name: '1 João', testament: 'NT', chapters: 5, aliases: ['1jo', '1joa', '1joao', 'ijo'] },
  { name: '2 João', testament: 'NT', chapters: 1, aliases: ['2jo', '2joa', '2joao', 'iijo'] },
  { name: '3 João', testament: 'NT', chapters: 1, aliases: ['3jo', '3joa', '3joao', 'iiijo'] },
  { name: 'Judas', testament: 'NT', chapters: 1, aliases: ['jd', 'jud', 'judas'] },
  { name: 'Apocalipse', testament: 'NT', chapters: 22, aliases: ['ap', 'apo', 'apoc', 'apocalipse'] },
];

const normalizeKey = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');

const normalizeSoft = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export interface ParsedScriptureParts {
  bookQuery: string;
  remainder: string;
}

/**
 * Separa o início que representa o nome/sigla do livro do restante (capítulo/versículo).
 * Ex.: "sl 23 6 a 10" -> { bookQuery: "sl", remainder: "23 6 a 10" }
 * Ex.: "1 co 13:4-7" -> { bookQuery: "1 co", remainder: "13:4-7" }
 * Ex.: "Cântico dos Cânticos 2 1" -> { bookQuery: "Cântico dos Cânticos", remainder: "2 1" }
 */
export const parseBookAndRemainder = (raw: string): ParsedScriptureParts => {
  const trimmed = raw.trim().replace(/^[•\-–—\s]+/, '');
  if (!trimmed) return { bookQuery: '', remainder: '' };

  // Reconhece primeiro nomes compostos conhecidos no início
  const lowerSoft = normalizeSoft(trimmed);
  const multiWordPatterns = [
    /^cantico\s+dos\s+canticos\b/i,
    /^cantares\s+de\s+salomao\b/i,
    /^atos\s+dos\s+apostolos\b/i,
    /^lamentacoes\s+de\s+jeremias\b/i,
  ];
  for (const pat of multiWordPatterns) {
    const m = lowerSoft.match(pat);
    if (m) {
      const len = m[0].length;
      const wordsCount = m[0].trim().split(/\s+/).length;
      const rawTokens = trimmed.split(/\s+/);
      if (rawTokens.length >= wordsCount) {
        return {
          bookQuery: rawTokens.slice(0, wordsCount).join(' '),
          remainder: trimmed.slice(rawTokens.slice(0, wordsCount).join(' ').length).trim(),
        };
      }
      return {
        bookQuery: trimmed.slice(0, len).trim(),
        remainder: trimmed.slice(len).trim(),
      };
    }
  }

  // Prefixo numérico opcional (1, 2, 3 ou I, II, III) seguido de letras
  const match = trimmed.match(/^((?:[1-3]\s*|I{1,3}\s+)[A-Za-zÀ-ÿ]+|[A-Za-zÀ-ÿ]+)(.*)$/i);
  if (!match) return { bookQuery: '', remainder: trimmed };

  return {
    bookQuery: match[1].trim(),
    remainder: (match[2] || '').trim(),
  };
};

export const findExactBibleBook = (bookQuery: string): BibleBook | null => {
  const clean = bookQuery.trim();
  if (!clean) return null;

  const soft = normalizeSoft(clean);
  if (soft === 'jó' || (clean.toLowerCase() === 'jó')) {
    return BIBLE_BOOKS.find((b) => b.name === 'Jó') || null;
  }

  const key = normalizeKey(clean);
  if (!key) return null;

  // Prioridade: nome exato (com acento) -> nome normalizado -> alias exato
  const byExactName = BIBLE_BOOKS.find((b) => b.name.toLowerCase() === clean.toLowerCase());
  if (byExactName) return byExactName;

  const byNormName = BIBLE_BOOKS.find((b) => normalizeKey(b.name) === key);
  if (byNormName) return byNormName;

  const byAlias = BIBLE_BOOKS.find((b) => b.aliases.includes(key));
  if (byAlias) return byAlias;

  return null;
};

export const searchBibleBooks = (query: string, limit = 6): BibleBook[] => {
  const clean = query.trim();
  if (!clean) return [];

  const lowerClean = clean.toLowerCase();
  const key = normalizeKey(clean);
  if (!key) return [];

  // Caso especial: usuário digitou exatamente "jó" com acento
  if (lowerClean === 'jó') {
    const jobBook = BIBLE_BOOKS.find((b) => b.name === 'Jó');
    return jobBook ? [jobBook] : [];
  }

  const scored = BIBLE_BOOKS.map((book) => {
    const normName = normalizeKey(book.name);
    let score = 0;

    if (book.name.toLowerCase() === lowerClean) score = 1000;
    else if (normName === key) score = 950;
    else if (book.aliases.includes(key)) score = 900;
    else if (normName.startsWith(key)) score = 700 - (normName.length - key.length);
    else if (book.aliases.some((a) => a.startsWith(key))) score = 620;
    else if (normName.includes(key)) score = 400;
    else if (book.aliases.some((a) => a.includes(key))) score = 300;

    return { book, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || BIBLE_BOOKS.indexOf(a.book) - BIBLE_BOOKS.indexOf(b.book));

  return scored.slice(0, limit).map((x) => x.book);
};

/**
 * Normaliza a parte de versículos/intervalos:
 * - "6 a 10", "6 ao 10", "6 até 10", "6-10" -> "6-10"
 * - "6 e 10", "6,10", "6; 10" -> "6, 10"
 * - "6 e 8 a 10" -> "6, 8-10"
 */
export const formatVerseSpec = (rawSpec: string): string | null => {
  let s = rawSpec
    .trim()
    .replace(/[–—]/g, '-')
    .replace(/\b(vv?\.?)\s*/gi, '')
    .trim();

  if (!s) return '';

  // Verifica se só contém números, separadores e conectivos permitidos (a, ao, ate, até, e)
  const checkClean = s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(ate|ao|a|e)\b/g, ' ');
  if (/[^0-9,\-;\s]/.test(checkClean)) {
    return null; // Contém texto extra (ex.: outro livro ou observação)
  }

  // Conectivos de intervalo entre números
  s = s.replace(/(\d+)\s*(?:at[eé]|ao|a)\s*(\d+)/gi, '$1-$2');
  // Conectivos de lista entre números
  s = s.replace(/(\d+)\s+e\s+(\d+)/gi, '$1, $2');
  // Ponto-e-vírgula ou vírgula viram ", "
  s = s.replace(/[;,]+/g, ', ');
  // Normaliza espaços ao redor de hífens e vírgulas
  s = s.replace(/\s*-\s*/g, '-');
  s = s.replace(/\s*,\s*/g, ', ');
  s = s.replace(/\s+/g, ' ').replace(/^[,\-\s]+|[,\-\s]+$/g, '');

  // Evita dois números soltos separados apenas por espaço (ex: "6 10" -> "6, 10")
  s = s.replace(/(\d)\s+(\d)/g, '$1, $2');

  return s || null;
};

export interface SmartScriptureResult {
  formatted: string;
  matchedBook: BibleBook | null;
  isChanged: boolean;
  warning?: string;
}

/**
 * Formata uma referência bíblica digitada de forma natural para o padrão limpo:
 * - "sl 23" -> "Salmos 23"
 * - "sl 23 6" -> "Salmos 23:6"
 * - "sl 23 6 a 10" -> "Salmos 23:6-10"
 * - "sl 23 6 e 10" -> "Salmos 23:6, 10"
 * - "sl 23 6 e 8 a 10" -> "Salmos 23:6, 8-10"
 * - "jo 1-3" -> "João 1-3"
 * - "Salmos 23 e João 10" -> mantém intacto (múltiplos livros)
 */
export const formatSmartScripture = (
  raw: string,
  forcedBook?: BibleBook | null
): SmartScriptureResult => {
  const original = raw.trim();
  if (!original) {
    return { formatted: '', matchedBook: null, isChanged: false };
  }

  const { bookQuery, remainder } = parseBookAndRemainder(original);
  const book = forcedBook || findExactBibleBook(bookQuery);

  if (!book) {
    return { formatted: original, matchedBook: null, isChanged: false };
  }

  // Sem capítulo/versículo ainda: retorna apenas o nome completo do livro
  if (!remainder) {
    const formatted = book.name;
    return {
      formatted,
      matchedBook: book,
      isChanged: formatted !== original,
    };
  }

  const cleanRem = remainder
    .trim()
    .replace(/^[.,;:\s]+/, '')
    .replace(/\bcap(?:[íi]tulo|\.)?\s*/gi, '')
    .replace(/[–—]/g, '-')
    .trim();

  if (!cleanRem) {
    return {
      formatted: book.name,
      matchedBook: book,
      isChanged: book.name !== original,
    };
  }

  // Verifica se há referência cruzando capítulos (ex.: "5:1-7:29")
  const crossChapterMatch = cleanRem.match(/^(\d+)\s*[:.]\s*(\d+)\s*-\s*(\d+)\s*[:.]\s*(\d+)$/);
  if (crossChapterMatch) {
    const [, c1, v1, c2, v2] = crossChapterMatch;
    const formatted = `${book.name} ${c1}:${v1}-${c2}:${v2}`;
    return {
      formatted,
      matchedBook: book,
      isChanged: formatted !== original,
      warning:
        book.chapters > 1 && (Number(c1) > book.chapters || Number(c2) > book.chapters)
          ? `${book.name} tem ${book.chapters} capítulos.`
          : undefined,
    };
  }

  // Caso 1: apenas capítulo ou faixa/lista de capítulos ("23", "1-3", "1 a 3", "23 e 24", "23, 24")
  const chapterOnlyRangeOrList = cleanRem.match(/^(\d+)\s*(?:at[eé]|ao|a|-|e|,|;)\s*(\d+)$/i);
  if (chapterOnlyRangeOrList && !/[:.]/.test(cleanRem)) {
    const [, n1, n2] = chapterOnlyRangeOrList;
    const isRange = /(?:at[eé]|ao|a|-)/i.test(cleanRem);
    const formatted = isRange
      ? `${book.name} ${n1}-${n2}`
      : `${book.name} ${n1}, ${n2}`;
    const maxCh = Math.max(Number(n1), Number(n2));
    return {
      formatted,
      matchedBook: book,
      isChanged: formatted !== original,
      warning:
        book.chapters > 1 && maxCh > book.chapters
          ? `${book.name} tem ${book.chapters} capítulos.`
          : undefined,
    };
  }

  // Caso 2: capítulo único ("23")
  if (/^\d+$/.test(cleanRem)) {
    const ch = Number(cleanRem);
    const formatted = `${book.name} ${cleanRem}`;
    return {
      formatted,
      matchedBook: book,
      isChanged: formatted !== original,
      warning:
        book.chapters > 1 && ch > book.chapters
          ? `${book.name} tem ${book.chapters} capítulos.`
          : undefined,
    };
  }

  // Caso 3: capítulo + separador (":", ".", ou espaço) + versículos
  const chapVerseMatch = cleanRem.match(/^(\d+)\s*(?:[:.]\s*|\s+)(.+)$/);
  if (chapVerseMatch) {
    const chapterStr = chapVerseMatch[1];
    const verseSpecRaw = chapVerseMatch[2];
    const formattedVerses = formatVerseSpec(verseSpecRaw);

    if (formattedVerses === null) {
      // Parece texto livre / múltiplas leituras (ex.: "Salmos 23 e João 10"): mantém intacto!
      return { formatted: original, matchedBook: book, isChanged: false };
    }

    const formatted = formattedVerses
      ? `${book.name} ${chapterStr}:${formattedVerses}`
      : `${book.name} ${chapterStr}`;
    const ch = Number(chapterStr);
    return {
      formatted,
      matchedBook: book,
      isChanged: formatted !== original,
      warning:
        book.chapters > 1 && ch > book.chapters
          ? `${book.name} tem ${book.chapters} capítulos.`
          : undefined,
    };
  }

  // Qualquer outro texto livre: mantém como o usuário digitou
  return { formatted: original, matchedBook: book, isChanged: false };
};

export interface ScriptureFields {
  book: string;
  chapter: string;
  verses: string;
  isFreeText: boolean;
}

/**
 * Divide um texto bíblico salvo nos 3 campos (Livro, Capítulo, Versículo(s)).
 * Se for algo fora do padrão (ex.: "Salmos 23 e João 10"), sinaliza `isFreeText: true`.
 */
export const parseScriptureIntoFields = (raw: string): ScriptureFields => {
  const original = raw.trim();
  if (!original) {
    return { book: '', chapter: '', verses: '', isFreeText: false };
  }

  const { bookQuery, remainder } = parseBookAndRemainder(original);
  const matched = findExactBibleBook(bookQuery);

  if (!matched) {
    // Ainda pode ser o usuário digitando o nome de um livro sem número
    if (!remainder) {
      return { book: original, chapter: '', verses: '', isFreeText: false };
    }
    return { book: '', chapter: '', verses: '', isFreeText: true };
  }

  if (!remainder) {
    return { book: matched.name, chapter: '', verses: '', isFreeText: false };
  }

  const cleanRem = remainder.trim().replace(/^[.,;:\s]+/, '').replace(/[–—]/g, '-');
  if (/^\d+$/.test(cleanRem)) {
    return { book: matched.name, chapter: cleanRem, verses: '', isFreeText: false };
  }

  const chapVerseMatch = cleanRem.match(/^(\d+)\s*(?:[:.]\s*|\s+)(.+)$/);
  if (chapVerseMatch) {
    const [, chap, verseRaw] = chapVerseMatch;
    const formattedVerses = formatVerseSpec(verseRaw);
    if (formattedVerses !== null) {
      return {
        book: matched.name,
        chapter: chap,
        verses: formattedVerses,
        isFreeText: false,
      };
    }
  }

  // Ex.: "João 1-3" (faixa de capítulos) ou duas leituras ("Salmos 23 e João 10")
  return { book: '', chapter: '', verses: '', isFreeText: true };
};

/**
 * Monta o texto bíblico final a partir dos 3 campos.
 * - "Salmos", "23", "" -> "Salmos 23"
 * - "Salmos", "23", "6-10" -> "Salmos 23:6-10"
 * - "Salmos", "23", "6 e 10" -> "Salmos 23:6, 10"
 */
export const composeScriptureFromFields = (
  bookRaw: string,
  chapterRaw: string,
  versesRaw: string,
  normalizeVerses = false
): string => {
  const bookClean = bookRaw.trim();
  const chapterClean = chapterRaw.trim().replace(/[^\d]/g, '');
  const rawVersesTrim = versesRaw.trim();

  let versesPart = rawVersesTrim;
  if (normalizeVerses && rawVersesTrim) {
    const normalized = formatVerseSpec(rawVersesTrim);
    if (normalized !== null) {
      versesPart = normalized;
    }
  }

  if (!bookClean && !chapterClean && !versesPart) return '';
  if (!chapterClean && !versesPart) return bookClean;
  if (chapterClean && !versesPart) return `${bookClean} ${chapterClean}`.trim();
  if (!chapterClean && versesPart) return `${bookClean} ${versesPart}`.trim();
  return `${bookClean} ${chapterClean}:${versesPart}`.trim();
};

