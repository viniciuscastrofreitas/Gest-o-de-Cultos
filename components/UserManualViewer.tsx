import React, { useEffect, useRef, useState } from 'react';
import { APP_VERSION, DEVELOPER_INFO } from '../utils/appInfo';
import {
  MANUAL_AUTH_INTRO,
  MANUAL_AUTH_METHODS,
  MANUAL_AUTH_RECOMMENDATION,
  MANUAL_CHAPTERS,
  MANUAL_FAQS,
  MANUAL_FLOW_STEPS,
  MANUAL_HEADER_INDICATORS,
  MANUAL_INSTALL_COLUMNS,
  MANUAL_INSTALL_NOTE,
  MANUAL_INTRO_TEXT,
  MANUAL_PILLARS,
  MANUAL_PRIVACY_NOTE,
  MANUAL_ROUTINE,
  MANUAL_RULES,
  MANUAL_TABS_OVERVIEW,
  MANUAL_TAB_GUIDES,
  ManualAccentKey,
  ManualChapterId,
} from '../utils/userManualContent';

interface UserManualViewerProps {
  open: boolean;
  initialChapter: ManualChapterId | null;
  onClose: () => void;
  onDownloadPdf: () => void;
  isGeneratingPdf?: boolean;
}

const ACCENT_CLASSES: Record<
  ManualAccentKey,
  { bg: string; border: string; text: string; pill: string; bar: string }
> = {
  indigo: {
    bg: 'bg-[#e8f0f2]',
    border: 'border-[#c4d8dd]',
    text: 'text-[#213d44]',
    pill: 'bg-[#213d44] text-white',
    bar: 'bg-[#2c525b]',
  },
  emerald: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    pill: 'bg-emerald-600 text-white',
    bar: 'bg-emerald-600',
  },
  amber: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    pill: 'bg-amber-600 text-white',
    bar: 'bg-amber-500',
  },
  rose: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-800',
    pill: 'bg-rose-600 text-white',
    bar: 'bg-rose-500',
  },
  violet: {
    bg: 'bg-violet-50',
    border: 'border-violet-200',
    text: 'text-violet-800',
    pill: 'bg-violet-600 text-white',
    bar: 'bg-violet-600',
  },
  sky: {
    bg: 'bg-sky-50',
    border: 'border-sky-200',
    text: 'text-sky-800',
    pill: 'bg-sky-600 text-white',
    bar: 'bg-sky-600',
  },
};

export const UserManualViewer: React.FC<UserManualViewerProps> = ({
  open,
  initialChapter,
  onClose,
  onDownloadPdf,
  isGeneratingPdf = false,
}) => {
  const [activeChapter, setActiveChapter] = useState<ManualChapterId | null>(initialChapter);
  const [expandedTabNum, setExpandedTabNum] = useState<string>('1');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setActiveChapter(initialChapter);
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
    }
  }, [open, initialChapter]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeChapter]);

  if (!open) return null;

  const chapterIndex = activeChapter
    ? MANUAL_CHAPTERS.findIndex((c) => c.id === activeChapter)
    : -1;
  const currentMeta = chapterIndex >= 0 ? MANUAL_CHAPTERS[chapterIndex] : null;
  const prevChapter = chapterIndex > 0 ? MANUAL_CHAPTERS[chapterIndex - 1] : null;
  const nextChapter =
    chapterIndex >= 0 && chapterIndex < MANUAL_CHAPTERS.length - 1
      ? MANUAL_CHAPTERS[chapterIndex + 1]
      : null;

  const jumpToTabGuide = (tabNum: string) => {
    setExpandedTabNum(tabNum);
    setActiveChapter('05');
  };

  const renderChapterContent = () => {
    if (!activeChapter) {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#213d44] text-white p-5 border-l-4 border-l-[#b41926]">
            <span className="text-[9px] font-black uppercase tracking-[0.25em] text-[#8ec0c9] block mb-1">
              Guia Oficial do Aplicativo • v{APP_VERSION}
            </span>
            <h4 className="text-lg font-black uppercase tracking-tight">
              Manual do Usuário — Gestão de Culto
            </h4>
            <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">
              Toque em qualquer capítulo abaixo para ler diretamente no aplicativo ou use o botão para baixar tudo em PDF.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MANUAL_CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChapter(ch.id)}
                className="text-left bg-white hover:bg-[#eff5f6] border border-slate-200 hover:border-[#2c525b]/40 rounded-2xl p-4 flex items-start gap-3 transition-all shadow-sm active:scale-[0.99]"
              >
                <span className="w-9 h-9 rounded-xl bg-[#213d44] text-white font-black text-xs flex items-center justify-center shrink-0">
                  {ch.id}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-black text-[#213d44] text-xs leading-snug">{ch.title}</p>
                    <span className="material-icons text-slate-300 text-base shrink-0">chevron_right</span>
                  </div>
                  <p className="text-slate-500 text-[11px] mt-1 leading-snug">{ch.shortDesc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (activeChapter === '01') {
      return (
        <div className="space-y-5">
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{MANUAL_INTRO_TEXT}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MANUAL_PILLARS.map((p) => {
              const cls = ACCENT_CLASSES[p.accent];
              return (
                <div
                  key={p.title}
                  className={`${cls.bg} ${cls.border} border rounded-2xl p-4 space-y-1`}
                >
                  <p className={`text-xs font-black uppercase tracking-wide ${cls.text}`}>
                    {p.title}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="space-y-2.5">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#213d44]">
              Fluxo de Segurança dos Dados (Offline + Nuvem)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {MANUAL_FLOW_STEPS.map((st) => {
                const cls = ACCENT_CLASSES[st.accent];
                return (
                  <div
                    key={st.step}
                    className={`bg-white border ${cls.border} rounded-2xl p-3 text-center space-y-1.5`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full ${cls.bar} text-white text-[10px] font-black inline-flex items-center justify-center`}
                    >
                      {st.step}
                    </span>
                    <p className="text-[11px] font-black text-[#213d44]">{st.title}</p>
                    <p className="text-[10px] text-slate-500 whitespace-pre-line leading-snug">
                      {st.sub}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#213d44]">
              Indicadores do Cabeçalho e Seletor de Ano
            </h4>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
              {MANUAL_HEADER_INDICATORS.map(([label, desc]) => (
                <div key={label} className="p-3.5 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                  <span className="text-xs font-black text-[#213d44] sm:w-48 shrink-0">{label}</span>
                  <span className="text-xs text-slate-600 leading-relaxed">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeChapter === '02') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {MANUAL_INSTALL_COLUMNS.map((col) => {
              const cls = ACCENT_CLASSES[col.accent];
              return (
                <div
                  key={col.title}
                  className={`bg-white border ${cls.border} rounded-2xl overflow-hidden flex flex-col`}
                >
                  <div className={`${cls.bg} px-4 py-3 text-center border-b ${cls.border}`}>
                    <p className={`font-black text-sm ${cls.text}`}>{col.title}</p>
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mt-0.5">
                      {col.browser}
                    </p>
                  </div>
                  <div className="p-4 space-y-2.5 text-xs text-slate-700">
                    {col.steps.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <span
                          className={`w-5 h-5 rounded-full ${cls.bar} text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          {idx + 1}
                        </span>
                        <p className="leading-snug">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
            <span className="material-icons text-amber-600 text-lg shrink-0 mt-0.5">warning_amber</span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-amber-800">
                Importante (WhatsApp e Primeiro Acesso)
              </p>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{MANUAL_INSTALL_NOTE}</p>
            </div>
          </div>
        </div>
      );
    }

    if (activeChapter === '03') {
      return (
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{MANUAL_AUTH_INTRO}</p>

          <div className="rounded-2xl bg-[#e8f0f2] border border-[#c4d8dd] border-l-4 border-l-[#213d44] p-4">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#213d44]">
              Recomendação: Use um E-mail Próprio da Equipe
            </p>
            <p className="text-xs text-slate-700 mt-1 leading-relaxed">
              {MANUAL_AUTH_RECOMMENDATION}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
            {MANUAL_AUTH_METHODS.map(([option, how]) => (
              <div key={option} className="p-3.5 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                <span className="text-xs font-black text-[#213d44] sm:w-48 shrink-0">{option}</span>
                <span className="text-xs text-slate-600 leading-relaxed">{how}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#213d44]">
              Privacidade, Segurança e Exigências Legais
            </p>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{MANUAL_PRIVACY_NOTE}</p>
          </div>
        </div>
      );
    }

    if (activeChapter === '04') {
      return (
        <div className="space-y-5">
          <p className="text-xs text-slate-500 font-medium">
            Toque em qualquer aba abaixo para abrir diretamente a explicação completa no Capítulo 05.
          </p>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
            {MANUAL_TABS_OVERVIEW.map((row) => (
              <button
                key={row.num}
                type="button"
                onClick={() => jumpToTabGuide(row.num)}
                className="w-full text-left p-3.5 hover:bg-[#eff5f6] transition-colors flex items-start gap-3"
              >
                <span className="w-6 h-6 rounded-lg bg-[#e8f0f2] text-[#213d44] font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                  {row.num}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black text-[#213d44]">{row.name}</span>
                    <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                      {row.group}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-snug">{row.purpose}</p>
                </div>
                <span className="material-icons text-slate-300 text-base shrink-0 mt-1">
                  chevron_right
                </span>
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#213d44]">
              Rotina Sugerida de Uso Semanal e Mensal
            </h4>
            <div className="space-y-2">
              {MANUAL_ROUTINE.map((rt) => {
                const cls = ACCENT_CLASSES[rt.accent];
                return (
                  <div key={rt.when} className="flex items-start gap-2.5 text-xs">
                    <span className={`w-2 h-2 rounded-full ${cls.bar} shrink-0 mt-1.5`} />
                    <p className="text-slate-700 leading-snug">
                      <strong className={cls.text}>{rt.when}:</strong> {rt.action}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    if (activeChapter === '05') {
      return (
        <div className="space-y-3">
          {MANUAL_TAB_GUIDES.map((tab) => {
            const cls = ACCENT_CLASSES[tab.accent];
            const isExpanded = expandedTabNum === tab.num;
            return (
              <div
                key={tab.num}
                className={`bg-white rounded-2xl border overflow-hidden transition-all ${
                  isExpanded ? cls.border + ' shadow-md' : 'border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedTabNum(isExpanded ? '' : tab.num)}
                  className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isExpanded ? cls.bg : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full ${cls.bar} text-white text-[11px] font-black flex items-center justify-center shrink-0`}
                    >
                      {tab.num}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-xs sm:text-sm text-[#213d44]">
                          {tab.name}
                        </span>
                        <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/80 text-slate-500 border border-slate-200/80">
                          {tab.group}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5">{tab.purpose}</p>
                    </div>
                  </div>
                  <span
                    className={`material-icons text-slate-400 transition-transform shrink-0 ${
                      isExpanded ? 'rotate-180 text-[#213d44]' : ''
                    }`}
                  >
                    expand_more
                  </span>
                </button>

                {isExpanded && (
                  <div className="p-4 space-y-3 border-t border-slate-100">
                    <p className="text-xs text-slate-600 font-medium leading-relaxed">
                      {tab.purpose}
                    </p>
                    <ul className="space-y-2">
                      {tab.bullets.map((b, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                          <span className={`w-1.5 h-1.5 rounded-full ${cls.bar} shrink-0 mt-1.5`} />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="rounded-xl bg-[#f8f7f3] border border-[#e6e3db] p-3">
                      <p className={`text-[11px] font-bold leading-relaxed ${cls.text}`}>
                        Dica prática: <span className="font-medium text-slate-700">{tab.tip}</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    if (activeChapter === '06') {
      return (
        <div className="space-y-3">
          {MANUAL_RULES.map((row) => (
            <div
              key={row.rule}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
            >
              <p className="text-xs font-black uppercase tracking-wide text-[#213d44]">
                {row.rule}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-0.5">
                    Como é contabilizado
                  </span>
                  <span className="text-slate-700 leading-snug">{row.accounting}</span>
                </div>
                <div className="bg-[#eff5f6] rounded-xl p-2.5 border border-[#dce8ea]">
                  <span className="text-[9px] font-black uppercase tracking-wider text-[#2c525b] block mb-0.5">
                    Nas sugestões e relatórios
                  </span>
                  <span className="text-slate-700 leading-snug">{row.reports}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    // Chapter 07 - FAQ
    return (
      <div className="space-y-2.5">
        {MANUAL_FAQS.map((fq, idx) => {
          const isOpen = openFaqIndex === idx;
          return (
            <div
              key={fq.q}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#213d44] text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                    ?
                  </span>
                  <span className="text-xs font-black text-[#213d44] leading-snug">{fq.q}</span>
                </div>
                <span
                  className={`material-icons text-slate-400 text-lg shrink-0 transition-transform ${
                    isOpen ? 'rotate-180 text-[#213d44]' : ''
                  }`}
                >
                  expand_more
                </span>
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-0 pl-11 text-xs text-slate-600 leading-relaxed">
                  {fq.a}
                </div>
              )}
            </div>
          );
        })}

        <div className="mt-4 rounded-2xl bg-[#213d44] text-white p-4 border-l-4 border-l-[#b41926] space-y-1">
          <p className="text-xs font-black">Suporte Técnico — Gestão de Culto (v{APP_VERSION})</p>
          <p className="text-[11px] text-slate-200">
            Desenvolvido por {DEVELOPER_INFO.name} • {DEVELOPER_INFO.email} • {DEVELOPER_INFO.phoneDisplay}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[9500] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="Manual do Usuário"
    >
      <div className="absolute inset-0 bg-[#172c31]/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-4xl h-[92vh] sm:h-[88vh] bg-[#f8f7f3] rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl border border-[#e2e4df] border-t-4 border-t-[#b41926] flex flex-col overflow-hidden text-slate-900">
        {/* Top Header */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {activeChapter && (
              <button
                type="button"
                onClick={() => setActiveChapter(null)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#213d44] flex items-center justify-center shrink-0 transition-colors"
                title="Voltar ao Sumário"
              >
                <span className="material-icons text-lg">arrow_back</span>
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#2c525b]">
                  {currentMeta ? `Capítulo ${currentMeta.id} de 07` : 'Manual Interativo'}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#e8f0f2] text-[#213d44] text-[8px] font-black">
                  v{APP_VERSION}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-[#213d44] truncate leading-tight">
                {currentMeta ? currentMeta.title : 'Manual do Usuário — Gestão de Culto'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={onDownloadPdf}
              className="px-3 sm:px-4 py-2 bg-[#213d44] hover:bg-[#2c525b] disabled:opacity-60 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
              title="Baixar manual completo em PDF"
            >
              <span className={`material-icons text-sm ${isGeneratingPdf ? 'animate-spin' : ''}`}>
                {isGeneratingPdf ? 'sync' : 'picture_as_pdf'}
              </span>
              <span className="hidden sm:inline">{isGeneratingPdf ? 'Gerando...' : 'Baixar PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
              aria-label="Fechar manual"
            >
              <span className="material-icons text-lg">close</span>
            </button>
          </div>
        </div>

        {/* Chapter quick-jump chips */}
        <div className="bg-white border-b border-slate-100 px-4 sm:px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={() => setActiveChapter(null)}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all ${
              activeChapter === null
                ? 'bg-[#213d44] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Sumário
          </button>
          {MANUAL_CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveChapter(ch.id)}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeChapter === ch.id
                  ? 'bg-[#213d44] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{ch.id}</span>
              <span className="hidden md:inline">{ch.title.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        {/* Scrollable body */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
          {currentMeta && (
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">{currentMeta.subtitle}</p>
          )}
          {renderChapterContent()}
        </div>

        {/* Footer navigation */}
        <div className="bg-white border-t border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-2 shrink-0">
          {activeChapter ? (
            <>
              <button
                type="button"
                disabled={!prevChapter}
                onClick={() => prevChapter && setActiveChapter(prevChapter.id)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-[#213d44] text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all"
              >
                <span className="material-icons text-sm">chevron_left</span>
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setActiveChapter(null)}
                className="text-[10px] font-black uppercase tracking-wider text-slate-500 hover:text-[#213d44]"
              >
                Sumário
              </button>
              <button
                type="button"
                disabled={!nextChapter}
                onClick={() => nextChapter && setActiveChapter(nextChapter.id)}
                className="px-3.5 py-2 rounded-xl bg-[#213d44] hover:bg-[#2c525b] disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all"
              >
                Próximo
                <span className="material-icons text-sm">chevron_right</span>
              </button>
            </>
          ) : (
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                7 capítulos • 13 módulos
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-wider"
              >
                Fechar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserManualViewer;
