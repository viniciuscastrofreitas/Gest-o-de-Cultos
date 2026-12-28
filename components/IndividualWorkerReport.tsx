import React, { useState, useMemo, useEffect } from 'react';
import { PastoralReportData, formatBrDate } from '../utils/pastoralReportData';
import {
  DEFAULT_INDIVIDUAL_SECTIONS,
  IndividualReportSections,
  buildIndividualWorkerReflection,
  generateIndividualWhatsAppSummary,
  getEffectiveWorkerMetrics,
  pctOf,
} from '../utils/individualWorkerReport';
import {
  generateIndividualWorkerPdf,
  generateIndividualWorkersZip,
} from '../utils/individualWorkerPdfGenerator';
import { getWorkerRoleMeta } from '../utils/workerRoles';
import { ICM_LOGO_URL, ICM_MAP_TEXTURE_URL } from '../utils/pdfBrandAssets';

interface Props {
  reportData: PastoralReportData;
  churchName: string;
  preparedBy: string;
  onNotify: (type: 'success' | 'info' | 'error', text: string) => void;
}

const SECTIONS_STORAGE_KEY = 'individual_worker_report_sections_v1';
const NOTES_STORAGE_KEY = 'individual_worker_report_notes_v1';

const ROLE_COLORS: Record<string, string> = {
  gate: '#2563eb',
  praise: '#10b981',
  word: '#f59e0b',
  propheticMeeting: '#0891b2',
};

const IndividualWorkerReport: React.FC<Props> = ({
  reportData,
  churchName,
  preparedBy,
  onNotify,
}) => {
  const [sections, setSections] = useState<IndividualReportSections>(() => {
    try {
      const saved = localStorage.getItem(SECTIONS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_INDIVIDUAL_SECTIONS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_INDIVIDUAL_SECTIONS;
  });

  const [workerNotes, setWorkerNotes] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(NOTES_STORAGE_KEY);
      if (saved) return JSON.parse(saved) || {};
    } catch {
      // ignore
    }
    return {};
  });

  const [showZeroActivity, setShowZeroActivity] = useState(false);
  const [workerSearch, setWorkerSearch] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [zipProgress, setZipProgress] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(sections));
    } catch {
      // ignore
    }
  }, [sections]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(workerNotes));
    } catch {
      // ignore
    }
  }, [workerNotes]);

  const eligibleWorkers = useMemo(() => {
    const base = [...reportData.workers.teamRows].sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR')
    );
    const filteredByActivity = showZeroActivity
      ? base
      : base.filter((w) => {
          const m = getEffectiveWorkerMetrics(
            w,
            reportData.totalServices,
            sections.includePropheticInWorker
          );
          return m.totalActs > 0;
        });

    const q = workerSearch.trim().toLowerCase();
    if (!q) return filteredByActivity;
    return filteredByActivity.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.roleLabel.toLowerCase().includes(q)
    );
  }, [
    reportData.workers.teamRows,
    reportData.totalServices,
    sections.includePropheticInWorker,
    showZeroActivity,
    workerSearch,
  ]);

  const [selectedName, setSelectedName] = useState<string>('');

  useEffect(() => {
    if (eligibleWorkers.length === 0) {
      setSelectedName('');
      return;
    }
    if (!eligibleWorkers.some((w) => w.name === selectedName)) {
      setSelectedName(eligibleWorkers[0].name);
    }
  }, [eligibleWorkers, selectedName]);

  const selectedWorker = useMemo(
    () => eligibleWorkers.find((w) => w.name === selectedName) || null,
    [eligibleWorkers, selectedName]
  );

  const selectedMetrics = useMemo(() => {
    if (!selectedWorker) return null;
    return getEffectiveWorkerMetrics(
      selectedWorker,
      reportData.totalServices,
      sections.includePropheticInWorker
    );
  }, [selectedWorker, reportData.totalServices, sections.includePropheticInWorker]);

  const selectedReflection = useMemo(() => {
    if (!selectedWorker) return null;
    return buildIndividualWorkerReflection(
      selectedWorker,
      reportData.totalServices,
      sections.includePropheticInWorker
    );
  }, [selectedWorker, reportData.totalServices, sections.includePropheticInWorker]);

  const updateSection = (key: keyof IndividualReportSections, value: boolean) => {
    setSections((prev) => ({ ...prev, [key]: value }));
  };

  const currentNote = selectedWorker ? workerNotes[selectedWorker.name] || '' : '';

  const handleDownloadPdf = async () => {
    if (!selectedWorker) return;
    try {
      setIsGenerating(true);
      const { doc, fileName } = await generateIndividualWorkerPdf({
        reportData,
        worker: selectedWorker,
        sections,
        customNote: currentNote,
        preparedBy,
      });
      doc.save(fileName);
      onNotify('success', `PDF individual de ${selectedWorker.name} baixado com sucesso!`);
    } catch (e) {
      console.error('Erro ao gerar PDF individual:', e);
      onNotify('error', 'Não foi possível gerar o PDF individual neste aparelho.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSharePdf = async () => {
    if (!selectedWorker) return;
    try {
      setIsGenerating(true);
      const { doc, fileName } = await generateIndividualWorkerPdf({
        reportData,
        worker: selectedWorker,
        sections,
        customNote: currentNote,
        preparedBy,
      });
      const blob = doc.output('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Atuação Individual — ${selectedWorker.name}`,
          text: `Relatório individual (${reportData.options.periodLabel})`,
        });
        onNotify('success', 'PDF pronto para envio privado!');
      } else {
        doc.save(fileName);
        onNotify(
          'info',
          'PDF baixado! Seu navegador não suporta envio direto — anexe o arquivo no WhatsApp.'
        );
      }
    } catch (e: unknown) {
      const errName = (e as { name?: string })?.name;
      if (errName === 'AbortError') return;
      console.error('Erro ao compartilhar PDF individual:', e);
      onNotify('error', 'Não foi possível compartilhar o PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopySummary = async () => {
    if (!selectedWorker) return;
    const text = generateIndividualWhatsAppSummary(
      reportData,
      selectedWorker,
      sections,
      currentNote
    );
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', `Resumo privado de ${selectedWorker.name} copiado para o WhatsApp!`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      onNotify('success', 'Resumo privado copiado!');
    }
  };

  const handleDownloadZip = async () => {
    if (eligibleWorkers.length === 0) return;
    try {
      setIsGenerating(true);
      setZipProgress(`Preparando 1/${eligibleWorkers.length}...`);
      const { blob, fileName } = await generateIndividualWorkersZip({
        reportData,
        workers: eligibleWorkers,
        sections,
        workerNotes,
        preparedBy,
        onProgress: (curr, total, name) => {
          setZipProgress(`Gerando ${curr}/${total}: ${name}`);
        },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify(
        'success',
        `ZIP com ${eligibleWorkers.length} PDFs separados baixado com sucesso!`
      );
    } catch (e) {
      console.error('Erro ao gerar ZIP individual:', e);
      onNotify('error', 'Não foi possível gerar o pacote ZIP neste aparelho.');
    } finally {
      setIsGenerating(false);
      setZipProgress(null);
    }
  };

  const churchDisplay =
    churchName && churchName !== 'Clique aqui'
      ? churchName.toUpperCase()
      : 'IGREJA CRISTÃ MARANATA';

  const att = reportData.attendance;
  const avgBase = Math.max(1, att.avgMembers + att.avgVisitors);
  const prevDiff = reportData.previousPeriodComparison?.avgDiffPercent;
  const maxMonthAvg = Math.max(1, ...att.byMonth.map((m) => m.avgTotal));
  const totalTeamAvailable = reportData.workers.teamRows.length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Seletor do obreiro + caixinhas */}
      <div className="bg-[#f8f7f3] rounded-3xl border border-[#e6e3db] shadow-sm p-5 space-y-5">
        <div className="flex items-start gap-3 bg-[#eff5f6] border border-[#b7d0d5] rounded-2xl p-3.5 text-xs text-[#213d44]">
          <span className="material-icons text-lg text-[#2c525b] shrink-0 mt-0.5">
            shield
          </span>
          <p className="font-medium leading-relaxed">
            <strong>Modo privado por obreiro:</strong> não exibe rankings, nomes de
            outros irmãos nem percentual sobre a equipe. As porcentagens usam apenas os
            números do próprio obreiro e a visão geral de frequência da igreja.
          </p>
        </div>

        {/* Seleção do irmão */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-600">
              1. Selecione o obreiro ({eligibleWorkers.length} exibido
              {eligibleWorkers.length === 1 ? '' : 's'})
            </p>
            <label className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showZeroActivity}
                onChange={(e) => setShowZeroActivity(e.target.checked)}
                className="rounded border-slate-300 text-[#2c525b] focus:ring-[#2c525b]"
              />
              <span>Incluir quem não teve atuação ({totalTeamAvailable} no total)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={workerSearch}
              onChange={(e) => setWorkerSearch(e.target.value)}
              placeholder="Buscar obreiro ou cargo..."
              className="bg-white border border-[#d8d5cc] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#213d44] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2c525b]"
            />
            <select
              value={selectedName}
              onChange={(e) => setSelectedName(e.target.value)}
              disabled={eligibleWorkers.length === 0}
              className="bg-white border border-[#d8d5cc] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#213d44] focus:outline-none focus:ring-2 focus:ring-[#2c525b] disabled:opacity-60"
            >
              {eligibleWorkers.length === 0 ? (
                <option value="">Nenhum obreiro encontrado</option>
              ) : (
                eligibleWorkers.map((w) => {
                  const m = getEffectiveWorkerMetrics(
                    w,
                    reportData.totalServices,
                    sections.includePropheticInWorker
                  );
                  return (
                    <option key={w.name} value={w.name}>
                      {w.name} ({w.roleLabel}) — {m.totalActs} atuação
                      {m.totalActs === 1 ? '' : 'ões'}
                    </option>
                  );
                })
              )}
            </select>
          </div>
        </div>

        {/* Caixinhas do que incluir */}
        <div className="space-y-3 pt-2 border-t border-[#e6e3db]">
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-600">
            2. O que incluir no relatório individual
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-white border border-[#e6e3db] rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[#213d44] pb-1 border-b border-slate-100">
                <span className="material-icons text-sm text-[#2c525b]">groups</span>
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Panorama da Igreja (Frequência)
                </span>
              </div>
              {(
                [
                  {
                    key: 'includeChurchAttendance',
                    label: 'Frequência geral dos cultos (sem louvores)',
                  },
                  {
                    key: 'includeChurchMonthly',
                    label: 'Gráfico de evolução mensal de presença',
                    parent: 'includeChurchAttendance',
                  },
                  {
                    key: 'includeChurchGifts',
                    label: 'Dons Espirituais no período (com %)',
                    parent: 'includeChurchAttendance',
                  },
                ] as {
                  key: keyof IndividualReportSections;
                  label: string;
                  parent?: keyof IndividualReportSections;
                }[]
              ).map((item) => {
                const disabled = item.parent ? !sections[item.parent] : false;
                const checked = disabled ? false : sections[item.key];
                return (
                  <label
                    key={item.key}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-bold transition-colors select-none ${
                      disabled
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-slate-700 hover:bg-[#f8f7f3] cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={(e) => updateSection(item.key, e.target.checked)}
                      className="rounded border-slate-300 text-[#2c525b] focus:ring-[#2c525b] shrink-0"
                    />
                    <span className="leading-tight">{item.label}</span>
                  </label>
                );
              })}
            </div>

            <div className="bg-white border border-[#e6e3db] rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[#213d44] pb-1 border-b border-slate-100">
                <span className="material-icons text-sm text-[#2c525b]">person</span>
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Atuação Individual
                </span>
              </div>
              {(
                [
                  {
                    key: 'includePropheticInWorker',
                    label: 'Incluir Culto Profético nos números',
                  },
                  {
                    key: 'includeDayMap',
                    label: 'Gráfico por dia da semana e função',
                  },
                  {
                    key: 'includeScriptures',
                    label: 'Livros bíblicos mais lidos (com %)',
                  },
                  {
                    key: 'includeAnalysis',
                    label: 'Análise individual e reflexão final',
                  },
                  {
                    key: 'includeNotesAndSignature',
                    label: 'Mensagem pastoral e assinaturas',
                  },
                ] as { key: keyof IndividualReportSections; label: string }[]
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-bold text-slate-700 hover:bg-[#f8f7f3] cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={sections[item.key]}
                    onChange={(e) => updateSection(item.key, e.target.checked)}
                    className="rounded border-slate-300 text-[#2c525b] focus:ring-[#2c525b] shrink-0"
                  />
                  <span className="leading-tight">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Mensagem individual para este obreiro */}
        {selectedWorker && sections.includeNotesAndSignature && (
          <div className="space-y-1 pt-2 border-t border-[#e6e3db]">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-600">
              Mensagem / observação exclusiva para {selectedWorker.name} (opcional)
            </label>
            <textarea
              rows={2}
              value={currentNote}
              onChange={(e) =>
                setWorkerNotes((prev) => ({
                  ...prev,
                  [selectedWorker.name]: e.target.value,
                }))
              }
              placeholder="Ex.: Agradecemos pelo apoio constante neste semestre..."
              className="w-full bg-white border border-[#d8d5cc] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#213d44] focus:outline-none focus:ring-2 focus:ring-[#2c525b] resize-none"
            />
          </div>
        )}

        {/* Ações individuais + Lote ZIP */}
        <div className="space-y-2.5 pt-2 border-t border-[#e6e3db]">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGenerating || !selectedWorker || reportData.totalServices === 0}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#213d44] hover:bg-[#2c525b] disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all"
            >
              <span className="material-icons text-lg">picture_as_pdf</span>
              {isGenerating && !zipProgress ? 'Gerando PDF...' : 'Baixar PDF Individual'}
            </button>

            <button
              type="button"
              onClick={handleSharePdf}
              disabled={isGenerating || !selectedWorker || reportData.totalServices === 0}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#2c525b] hover:bg-[#35646e] disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all"
            >
              <span className="material-icons text-lg">share</span>
              Enviar PDF
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              disabled={!selectedWorker || reportData.totalServices === 0}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all"
            >
              <span className="material-icons text-lg">content_copy</span>
              Copiar Resumo
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={isGenerating || eligibleWorkers.length === 0 || reportData.totalServices === 0}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white hover:bg-[#eff5f6] disabled:opacity-60 border-2 border-[#2c525b]/30 text-[#213d44] text-xs font-black uppercase tracking-wider transition-all"
          >
            <span className="material-icons text-lg text-[#b41926]">folder_zip</span>
            {zipProgress
              ? zipProgress
              : `Baixar ZIP com ${eligibleWorkers.length} PDF${
                  eligibleWorkers.length === 1 ? '' : 's'
                } separados (1 por obreiro)`}
          </button>
        </div>
      </div>

      {/* Prévia Individual na Tela */}
      {!selectedWorker || !selectedMetrics || !selectedReflection ? (
        <div className="bg-[#f8f7f3] rounded-3xl border border-[#e6e3db] p-10 text-center space-y-2">
          <span className="material-icons text-4xl text-slate-300">person_search</span>
          <p className="text-sm font-black text-[#213d44]">
            Nenhum obreiro selecionado para este período
          </p>
          <p className="text-xs text-slate-500">
            Marque &quot;Incluir quem não teve atuação&quot; acima ou ajuste a busca.
          </p>
        </div>
      ) : (
        <div className="bg-[#f8f7f3] rounded-3xl border border-[#e6e3db] shadow-sm overflow-hidden">
          {/* Banner oficial */}
          <div className="bg-[#213d44] border-b-4 border-[#b41926] text-white p-6 relative overflow-hidden">
            <img
              src={ICM_MAP_TEXTURE_URL}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#213d44]/70 via-[#213d44]/40 to-[#2c525b]/45 pointer-events-none" />
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 block">
                  Acompanhamento Individual · {reportData.options.periodLabel}
                </span>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight truncate">
                  {selectedWorker.name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border bg-white/95 ${
                      getWorkerRoleMeta(selectedWorker.role).badgeClass
                    }`}
                  >
                    {selectedWorker.roleLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-200">
                    {churchDisplay}
                  </span>
                </div>
              </div>
              <div className="hidden sm:flex h-12 px-4 py-2 rounded-2xl bg-[#f8f7f3] border border-white/30 shadow-lg items-center justify-center shrink-0">
                <img
                  src={ICM_LOGO_URL}
                  alt="Logo Igreja Cristã Maranata"
                  className="h-full w-auto object-contain"
                />
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Parte 1: Panorama Geral da Igreja (Frequência) */}
            {sections.includeChurchAttendance && (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#d8d5cc]">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-[#2c525b] text-white text-[10px] font-black flex items-center justify-center">
                      01
                    </span>
                    <h4 className="text-sm font-black text-[#213d44]">
                      Panorama Geral da Igreja (Frequência)
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 hidden sm:inline">
                    Sem bloco de louvores
                  </span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white border border-[#e6e3db] rounded-2xl p-3.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Cultos no Período
                    </p>
                    <p className="text-xl font-black text-[#213d44] mt-1 tabular-nums">
                      {reportData.totalServices}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 mt-0.5 tabular-nums">
                      {reportData.servicesWithAttendance} com presença (
                      {pctOf(reportData.servicesWithAttendance, reportData.totalServices)}%)
                    </p>
                  </div>

                  <div className="bg-white border border-[#e6e3db] rounded-2xl p-3.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Média por Culto
                    </p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <p className="text-xl font-black text-[#213d44] tabular-nums">
                        {reportData.servicesWithAttendance > 0 ? att.avgTotal : '-'}
                      </p>
                      {typeof prevDiff === 'number' && (
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                            prevDiff >= 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {prevDiff > 0 ? `+${prevDiff}%` : `${prevDiff}%`}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                      Presentes por culto
                    </p>
                  </div>

                  <div className="bg-white border border-[#e6e3db] rounded-2xl p-3.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Membros / Visitantes
                    </p>
                    <p className="text-xl font-black text-[#213d44] mt-1 tabular-nums">
                      {reportData.servicesWithAttendance > 0
                        ? `${att.avgMembers} (${pctOf(att.avgMembers, avgBase)}%)`
                        : '-'}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 mt-0.5 tabular-nums">
                      Visit.: {att.avgVisitors} ({pctOf(att.avgVisitors, avgBase)}%)
                    </p>
                  </div>

                  {sections.includeChurchGifts && (
                    <div className="bg-white border border-violet-200/80 rounded-2xl p-3.5">
                      <p className="text-[10px] font-black uppercase tracking-wider text-violet-700">
                        Dons Espirituais
                      </p>
                      <p className="text-xl font-black text-[#213d44] mt-1 tabular-nums">
                        {reportData.spiritualGifts.informedCount > 0
                          ? `${reportData.spiritualGifts.withGiftsCount}/${reportData.spiritualGifts.informedCount} (${reportData.spiritualGifts.percentWithGifts}%)`
                          : '-'}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500 mt-0.5 tabular-nums">
                        {reportData.spiritualGifts.totalGiftsCount} dons registrados
                      </p>
                    </div>
                  )}
                </div>

                {sections.includeChurchMonthly && att.byMonth.length > 1 && (
                  <div className="bg-white border border-[#e6e3db] rounded-2xl p-4 space-y-2">
                    <p className="text-[11px] font-black text-[#213d44]">
                      Evolução mensal da média de presentes
                    </p>
                    <div className="flex items-end gap-2 h-24 pt-4 border-b border-slate-200 overflow-x-auto">
                      {att.byMonth.slice(-12).map((m) => {
                        const hPct =
                          m.avgTotal > 0 ? Math.max(12, Math.round((m.avgTotal / maxMonthAvg) * 100)) : 0;
                        return (
                          <div
                            key={m.monthKey}
                            className="flex-1 min-w-[28px] flex flex-col items-center justify-end h-full"
                          >
                            <span className="text-[9px] font-black text-[#213d44] mb-0.5 tabular-nums">
                              {m.avgTotal > 0 ? m.avgTotal : ''}
                            </span>
                            <div
                              className="w-full max-w-[30px] rounded-t-md bg-[#2c525b] transition-all"
                              style={{ height: m.avgTotal > 0 ? `${hPct}%` : '4px' }}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex gap-2 overflow-x-auto">
                      {att.byMonth.slice(-12).map((m) => (
                        <span
                          key={m.monthKey}
                          className="flex-1 min-w-[28px] text-center text-[9px] font-bold text-slate-500"
                        >
                          {m.shortLabel}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Parte 2: Sua Atuação Individual */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#d8d5cc]">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#2c525b] text-white text-[10px] font-black flex items-center justify-center">
                    {sections.includeChurchAttendance ? '02' : '01'}
                  </span>
                  <h4 className="text-sm font-black text-[#213d44]">
                    Sua Atuação Individual
                  </h4>
                </div>
                <span className="text-[10px] font-bold text-slate-500">
                  % calculada apenas sobre seus próprios números
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white border border-[#e6e3db] rounded-2xl p-3.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Total de Atuações
                  </p>
                  <p className="text-2xl font-black text-[#213d44] mt-1 tabular-nums">
                    {selectedMetrics.totalActs}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                    {sections.includePropheticInWorker
                      ? 'Portão, Louvor, Palavra e Profético'
                      : 'Portão, Louvor e Palavra'}
                  </p>
                </div>

                <div className="bg-white border border-[#e6e3db] rounded-2xl p-3.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Cultos Servidos
                  </p>
                  <p className="text-2xl font-black text-[#213d44] mt-1 tabular-nums">
                    {selectedMetrics.effectiveDistinctServices}{' '}
                    <span className="text-sm font-black text-emerald-700">
                      ({selectedMetrics.serviceParticipationPct}%)
                    </span>
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                    De {reportData.totalServices} culto(s) no período
                  </p>
                </div>

                <div className="bg-white border border-[#e6e3db] rounded-2xl p-3.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Última Atuação
                  </p>
                  <p className="text-xl font-black text-[#213d44] mt-1 tabular-nums">
                    {selectedWorker.lastDateInFullHistory
                      ? formatBrDate(selectedWorker.lastDateInFullHistory)
                      : 'Sem registro'}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                    {selectedWorker.daysSinceLast !== null &&
                    selectedWorker.daysSinceLast !== undefined
                      ? selectedWorker.daysSinceLast === 0
                        ? 'Registrada hoje'
                        : `Há ${selectedWorker.daysSinceLast} dia(s)`
                      : 'Nenhuma data encontrada'}
                  </p>
                </div>
              </div>

              {/* Cards de divisão por função */}
              <div
                className={`grid grid-cols-2 ${
                  selectedMetrics.roles.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                } gap-3`}
              >
                {selectedMetrics.roles.map((r) => (
                  <div
                    key={r.key}
                    className="bg-white border border-[#e6e3db] rounded-2xl p-3.5 space-y-2"
                  >
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      {r.label}
                    </p>
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <span className="text-2xl font-black text-[#213d44]">{r.count}</span>
                      <span
                        className="text-sm font-black"
                        style={{ color: ROLE_COLORS[r.key] }}
                      >
                        {r.pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, r.pct)}%`,
                          backgroundColor: ROLE_COLORS[r.key],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Gráfico por dia da semana + Livros bíblicos */}
              {(sections.includeDayMap ||
                (sections.includeScriptures && selectedMetrics.scriptureBooks.length > 0)) && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {sections.includeDayMap && (
                    <div
                      className={`bg-white border border-[#e6e3db] rounded-2xl p-4 space-y-3 ${
                        sections.includeScriptures && selectedMetrics.scriptureBooks.length > 0
                          ? 'lg:col-span-2'
                          : 'lg:col-span-3'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-black text-[#213d44]">
                          Distribuição por dia da semana e função
                        </p>
                        <div className="flex flex-wrap gap-2.5 text-[10px] font-bold text-slate-600">
                          {selectedMetrics.roles.map((r) => (
                            <span key={r.key} className="inline-flex items-center gap-1">
                              <span
                                className="w-2 h-2 rounded-sm"
                                style={{ backgroundColor: ROLE_COLORS[r.key] }}
                              />
                              {r.label === 'Culto Profético' ? 'Profético' : r.label}
                            </span>
                          ))}
                        </div>
                      </div>

                      {(() => {
                        const maxDay = Math.max(1, ...selectedMetrics.byDay.map((d) => d.total));
                        return (
                          <>
                            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-5 border-b border-slate-200">
                              {selectedMetrics.byDay.map((d) => {
                                const hPct =
                                  d.total > 0 ? Math.max(14, Math.round((d.total / maxDay) * 100)) : 0;
                                return (
                                  <div
                                    key={d.key}
                                    className="flex flex-col items-center justify-end h-full"
                                  >
                                    {d.total > 0 && (
                                      <span className="text-[10px] font-black text-[#213d44] mb-0.5 tabular-nums">
                                        {d.total}
                                      </span>
                                    )}
                                    <div
                                      className="w-full max-w-[30px] rounded-t-md overflow-hidden flex flex-col-reverse bg-slate-100"
                                      style={{ height: d.total > 0 ? `${hPct}%` : '4px' }}
                                    >
                                      {d.gate > 0 && (
                                        <div
                                          style={{
                                            height: `${(d.gate / d.total) * 100}%`,
                                            backgroundColor: ROLE_COLORS.gate,
                                          }}
                                        />
                                      )}
                                      {d.praise > 0 && (
                                        <div
                                          style={{
                                            height: `${(d.praise / d.total) * 100}%`,
                                            backgroundColor: ROLE_COLORS.praise,
                                          }}
                                        />
                                      )}
                                      {d.word > 0 && (
                                        <div
                                          style={{
                                            height: `${(d.word / d.total) * 100}%`,
                                            backgroundColor: ROLE_COLORS.word,
                                          }}
                                        />
                                      )}
                                      {d.propheticMeeting > 0 && (
                                        <div
                                          style={{
                                            height: `${(d.propheticMeeting / d.total) * 100}%`,
                                            backgroundColor: ROLE_COLORS.propheticMeeting,
                                          }}
                                        />
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                            <div className="grid grid-cols-7 gap-2 text-center">
                              {selectedMetrics.byDay.map((d) => (
                                <div key={d.key} className="leading-tight">
                                  <span className="block text-[10px] font-black text-[#213d44]">
                                    {d.shortLabel}
                                  </span>
                                  <span className="block text-[9px] font-bold text-slate-500 tabular-nums">
                                    {d.pctOfSelf}%
                                  </span>
                                </div>
                              ))}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}

                  {sections.includeScriptures && selectedMetrics.scriptureBooks.length > 0 && (
                    <div className="bg-white border border-[#e6e3db] rounded-2xl p-4 space-y-3">
                      <div>
                        <p className="text-xs font-black text-[#213d44]">
                          Livros bíblicos mais lidos
                        </p>
                        <p className="text-[10px] font-semibold text-slate-500">
                          {selectedMetrics.scripturesTotal} leitura(s) registrada(s)
                        </p>
                      </div>
                      <div className="space-y-2.5">
                        {selectedMetrics.scriptureBooks.map((book) => (
                          <div key={book.book} className="space-y-1">
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-bold text-[#213d44] truncate">
                                {book.book}
                              </span>
                              <span className="font-black text-[#2c525b] tabular-nums shrink-0">
                                {book.count}x ({book.pct}%)
                              </span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-amber-500"
                                style={{ width: `${Math.min(100, book.pct)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Análise Individual e Reflexão */}
              {sections.includeAnalysis && (
                <div className="bg-[#eff5f6] border border-[#b7d0d5] rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#213d44]">
                    <span className="material-icons text-lg text-[#2c525b]">
                      psychology
                    </span>
                    <h5 className="text-xs font-black uppercase tracking-wider">
                      Análise Individual e Reflexão
                    </h5>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="border-l-2 border-[#2c525b] pl-3">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#2c525b] block">
                        Onde mais serviu
                      </span>
                      <p className="text-[#213d44] font-medium leading-relaxed mt-0.5">
                        {selectedReflection.whereServedMost}
                      </p>
                    </div>
                    <div className="border-l-2 border-amber-500 pl-3">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 block">
                        Oportunidades de equilíbrio
                      </span>
                      <p className="text-[#213d44] font-medium leading-relaxed mt-0.5">
                        {selectedReflection.balanceOpportunities}
                      </p>
                    </div>
                    <div className="border-l-2 border-emerald-600 pl-3">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 block">
                        Reflexão / Próximo passo
                      </span>
                      <p className="text-[#213d44] font-medium leading-relaxed mt-0.5">
                        {selectedReflection.reflection}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Mensagem pastoral na prévia */}
              {sections.includeNotesAndSignature && currentNote.trim() && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 block">
                    Mensagem / Observação Pastoral
                  </span>
                  <p className="text-xs text-slate-700 font-medium whitespace-pre-line leading-relaxed">
                    {currentNote.trim()}
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

export default IndividualWorkerReport;
