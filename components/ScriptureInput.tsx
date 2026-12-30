import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BibleBook,
  composeScriptureFromFields,
  findExactBibleBook,
  formatVerseSpec,
  parseScriptureIntoFields,
  searchBibleBooks,
} from '../utils/bibleReferences';

interface ScriptureInputProps {
  value: string;
  onChange: (nextValue: string) => void;
}

const ScriptureInput: React.FC<ScriptureInputProps> = ({ value, onChange }) => {
  const [bookText, setBookText] = useState('');
  const [chapterText, setChapterText] = useState('');
  const [versesText, setVersesText] = useState('');
  const [isFreeText, setIsFreeText] = useState(false);

  const [isBookFocused, setIsBookFocused] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const lastEmittedRef = useRef<string | null>(null);
  const chapterRef = useRef<HTMLInputElement>(null);
  const versesRef = useRef<HTMLInputElement>(null);
  const bookRef = useRef<HTMLInputElement>(null);

  // Sincroniza quando `value` muda externamente (ex.: editar registro do histórico, limpar rascunho)
  useEffect(() => {
    if (lastEmittedRef.current === value) {
      return;
    }
    lastEmittedRef.current = value;
    const parsed = parseScriptureIntoFields(value);
    if (parsed.isFreeText) {
      setIsFreeText(true);
    } else {
      setIsFreeText(false);
      setBookText(parsed.book);
      setChapterText(parsed.chapter);
      setVersesText(parsed.verses);
    }
  }, [value]);

  const emitStructured = (
    nextBook: string,
    nextChapter: string,
    nextVerses: string,
    normalizeVerses = false
  ) => {
    const composed = composeScriptureFromFields(
      nextBook,
      nextChapter,
      nextVerses,
      normalizeVerses
    );
    lastEmittedRef.current = composed;
    onChange(composed);
  };

  const suggestions = useMemo(() => {
    const q = bookText.trim();
    if (!q) return [];
    const results = searchBibleBooks(q, 6);
    if (
      results.length === 1 &&
      results[0].name.toLowerCase() === q.toLowerCase()
    ) {
      return [];
    }
    return results;
  }, [bookText]);

  const matchedBook = useMemo(() => findExactBibleBook(bookText), [bookText]);

  const chapterWarning = useMemo(() => {
    if (!matchedBook || !chapterText || matchedBook.chapters <= 1) return null;
    const ch = Number(chapterText);
    if (Number.isFinite(ch) && ch > matchedBook.chapters) {
      return `${matchedBook.name} tem ${matchedBook.chapters} capítulos.`;
    }
    return null;
  }, [matchedBook, chapterText]);

  const showBookDropdown = isBookFocused && suggestions.length > 0;

  const handleSelectBook = (book: BibleBook) => {
    setBookText(book.name);
    setHighlightedIdx(0);
    setIsBookFocused(false);
    emitStructured(book.name, chapterText, versesText);
    window.setTimeout(() => chapterRef.current?.focus(), 0);
  };

  const handleBookBlur = () => {
    setIsBookFocused(false);
    setHighlightedIdx(0);
    const exact = findExactBibleBook(bookText);
    if (exact && exact.name !== bookText) {
      setBookText(exact.name);
      emitStructured(exact.name, chapterText, versesText);
    }
  };

  const handleBookKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showBookDropdown) {
      if (e.key === 'Enter') {
        e.preventDefault();
        chapterRef.current?.focus();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelectBook(suggestions[highlightedIdx] || suggestions[0]);
    } else if (e.key === 'Escape') {
      setIsBookFocused(false);
    }
  };

  const handleVersesBlur = () => {
    if (!versesText.trim()) return;
    const normalized = formatVerseSpec(versesText);
    if (normalized !== null && normalized !== versesText) {
      setVersesText(normalized);
      emitStructured(bookText, chapterText, normalized, true);
    }
  };

  const handleClearAll = () => {
    setBookText('');
    setChapterText('');
    setVersesText('');
    setHighlightedIdx(0);
    lastEmittedRef.current = '';
    onChange('');
    window.setTimeout(() => bookRef.current?.focus(), 0);
  };

  const handleToggleMode = () => {
    if (isFreeText) {
      const parsed = parseScriptureIntoFields(value);
      setBookText(parsed.book);
      setChapterText(parsed.chapter);
      setVersesText(parsed.verses);
      setIsFreeText(false);
    } else {
      setIsFreeText(true);
    }
  };

  const previewText = value.trim();

  if (isFreeText) {
    return (
      <div className="space-y-2">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-1 shadow-sm transition-all focus-within:shadow-md focus-within:bg-white focus-within:border-indigo-500/50 relative flex items-center">
          <input
            type="text"
            value={value}
            onChange={(e) => {
              lastEmittedRef.current = e.target.value;
              onChange(e.target.value);
            }}
            placeholder="Ex.: Salmos 23 e João 10"
            className="w-full bg-transparent font-black text-base text-slate-900 text-center outline-none py-2 px-6 placeholder:text-slate-300"
          />
          {value && (
            <button
              type="button"
              tabIndex={-1}
              onClick={handleClearAll}
              aria-label="Limpar texto bíblico"
              className="absolute right-2 w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
            >
              <span className="material-icons text-sm">close</span>
            </button>
          )}
        </div>
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={handleToggleMode}
            className="text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            Usar campos separados
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* Campo 1: Livro (com busca inteligente) */}
      <div className="relative">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-1.5 shadow-sm transition-all focus-within:shadow-md focus-within:bg-white focus-within:border-indigo-500/50 relative">
          <span className="block text-[9px] font-black uppercase tracking-[0.16em] text-slate-400 leading-none mb-0.5">
            Livro
          </span>
          <input
            ref={bookRef}
            type="text"
            value={bookText}
            onChange={(e) => {
              const next = e.target.value;
              setBookText(next);
              setHighlightedIdx(0);
              emitStructured(next, chapterText, versesText);
            }}
            onFocus={() => setIsBookFocused(true)}
            onBlur={handleBookBlur}
            onKeyDown={handleBookKeyDown}
            placeholder="Ex.: Salmos, sl, 1co..."
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent font-black text-sm text-slate-900 outline-none py-0.5 pr-6 placeholder:text-slate-300 placeholder:font-bold"
          />
          {bookText && (
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => {
                e.preventDefault();
                setBookText('');
                setHighlightedIdx(0);
                emitStructured('', chapterText, versesText);
                bookRef.current?.focus();
              }}
              aria-label="Limpar livro"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
            >
              <span className="material-icons text-sm">close</span>
            </button>
          )}
        </div>

        {showBookDropdown && (
          <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden text-left animate-fadeIn">
            <div className="py-1 max-h-56 overflow-y-auto">
              {suggestions.map((book, idx) => {
                const isActive = idx === highlightedIdx;
                return (
                  <button
                    key={book.name}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectBook(book);
                    }}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                      isActive ? 'bg-slate-100' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                          book.testament === 'AT'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {book.testament}
                      </span>
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {book.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                      {book.chapters} {book.chapters === 1 ? 'cap.' : 'caps.'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Campos 2 e 3: Capítulo + Versículo(s) */}
      <div className="grid grid-cols-5 gap-2">
        <div className="col-span-2 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-1.5 shadow-sm transition-all focus-within:shadow-md focus-within:bg-white focus-within:border-indigo-500/50">
          <span className="block text-[9px] font-black uppercase tracking-[0.16em] text-slate-400 leading-none mb-0.5 text-center">
            Cap.
          </span>
          <input
            ref={chapterRef}
            type="text"
            inputMode="numeric"
            value={chapterText}
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/[^\d]/g, '');
              setChapterText(digitsOnly);
              emitStructured(bookText, digitsOnly, versesText);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                versesRef.current?.focus();
              }
            }}
            placeholder="23"
            autoComplete="off"
            className="w-full bg-transparent font-black text-sm text-slate-900 text-center outline-none py-0.5 placeholder:text-slate-300 tabular-nums"
          />
        </div>

        <div className="col-span-3 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-1.5 shadow-sm transition-all focus-within:shadow-md focus-within:bg-white focus-within:border-indigo-500/50">
          <span className="block text-[9px] font-black uppercase tracking-[0.16em] text-slate-400 leading-none mb-0.5 text-center">
            Versículo(s)
          </span>
          <input
            ref={versesRef}
            type="text"
            value={versesText}
            onChange={(e) => {
              const next = e.target.value;
              setVersesText(next);
              emitStructured(bookText, chapterText, next, false);
            }}
            onBlur={handleVersesBlur}
            placeholder="6-10 ou 6, 10"
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent font-black text-sm text-slate-900 text-center outline-none py-0.5 placeholder:text-slate-300 placeholder:font-bold"
          />
        </div>
      </div>

      {/* Resumo / aviso / atalho texto livre */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0">
          {chapterWarning ? (
            <p className="text-[10px] font-bold text-amber-700 leading-tight">
              {chapterWarning}
            </p>
          ) : previewText ? (
            <p className="text-[11px] font-black text-[#213d44] truncate">
              {previewText}
            </p>
          ) : (
            <p className="text-[10px] font-medium text-slate-400 leading-tight">
              Use <span className="font-bold text-slate-500">-</span> (ex.: 6-10) ou{' '}
              <span className="font-bold text-slate-500">,</span> (ex.: 6, 10)
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleMode}
          className="text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-indigo-600 transition-colors shrink-0"
        >
          Texto livre
        </button>
      </div>
    </div>
  );
};

export default ScriptureInput;
