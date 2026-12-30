import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  PastoralReportData,
  PraiseCategoryCoverage,
  PraiseGroupSummary,
  WorkerReportRow,
  formatBrDate,
} from './pastoralReportData';
import { getWorkerRoleMeta } from './workerRoles';
import { APP_VERSION, DEVELOPER_INFO } from './appInfo';
import { loadPdfBrandAssets } from './pdfBrandAssets';

const COLORS = {
  navy: [33, 61, 68] as [number, number, number],          // #213d44 (petróleo profundo)
  slateDark: [27, 51, 57] as [number, number, number],
  slate: [71, 85, 105] as [number, number, number],
  slateLight: [148, 163, 184] as [number, number, number],
  border: [220, 224, 221] as [number, number, number],
  bgSoft: [248, 247, 243] as [number, number, number],     // #f8f7f3
  bgIndigo: [232, 240, 242] as [number, number, number],
  indigo: [44, 82, 91] as [number, number, number],        // #2c525b (mapa-múndi)
  indigoMid: [48, 89, 96] as [number, number, number],     // #305960
  crimson: [180, 25, 38] as [number, number, number],      // #b41926
  darkred: [139, 0, 0] as [number, number, number],        // #8B0000
  amber: [180, 83, 9] as [number, number, number],
  amberBright: [245, 158, 11] as [number, number, number],
  amberBg: [255, 251, 235] as [number, number, number],
  emerald: [4, 120, 87] as [number, number, number],
  emeraldBright: [16, 185, 129] as [number, number, number],
  emeraldBg: [236, 253, 245] as [number, number, number],
  rose: [190, 18, 60] as [number, number, number],
  roseBg: [255, 241, 242] as [number, number, number],
  cyan: [8, 145, 178] as [number, number, number],
  violet: [109, 40, 217] as [number, number, number],
  violetBg: [245, 243, 255] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

const safeText = (text: string | number | null | undefined): string => {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
};

const getLastTableY = (doc: jsPDF, fallback: number): number => {
  const anyDoc = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return typeof anyDoc.lastAutoTable?.finalY === 'number' ? anyDoc.lastAutoTable.finalY : fallback;
};

const drawArcWedge = (
  doc: jsPDF,
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number,
  fill: [number, number, number]
) => {
  const sweep = endDeg - startDeg;
  if (sweep <= 0.1) return;
  const steps = Math.max(4, Math.ceil(sweep / 6));
  doc.setFillColor(...fill);
  for (let i = 0; i < steps; i++) {
    const a1 = ((startDeg + (sweep * i) / steps) * Math.PI) / 180;
    const a2 = ((startDeg + (sweep * (i + 1)) / steps) * Math.PI) / 180;
    const x1 = cx + radius * Math.cos(a1);
    const y1 = cy + radius * Math.sin(a1);
    const x2 = cx + radius * Math.cos(a2);
    const y2 = cy + radius * Math.sin(a2);
    doc.triangle(cx, cy, x1, y1, x2, y2, 'F');
  }
};

export const generatePastoralPdf = async (
  data: PastoralReportData
): Promise<{ doc: jsPDF; fileName: string }> => {
  const brandAssets = await loadPdfBrandAssets();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const PAGE_W = doc.internal.pageSize.getWidth();
  const PAGE_H = doc.internal.pageSize.getHeight();
  const MARGIN_X = 14;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const TOP_Y = 20;
  const BOTTOM_LIMIT = PAGE_H - 18;

  const churchTitle = safeText(
    data.options.churchName && data.options.churchName !== 'Clique aqui'
      ? data.options.churchName.toUpperCase()
      : 'IGREJA CRISTÃ MARANATA'
  );
  const periodLabel = safeText(data.options.periodLabel);
  const generatedLabel = `${formatBrDate(
    `${data.generatedAt.getFullYear()}-${String(data.generatedAt.getMonth() + 1).padStart(2, '0')}-${String(data.generatedAt.getDate()).padStart(2, '0')}`
  )} às ${String(data.generatedAt.getHours()).padStart(2, '0')}:${String(data.generatedAt.getMinutes()).padStart(2, '0')}`;

  let y = TOP_Y;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > BOTTOM_LIMIT) {
      doc.addPage();
      y = TOP_Y;
    }
  };

  const drawSectionHeader = (numLabel: string, title: string, subtitle?: string) => {
    ensureSpace(22);
    doc.setFillColor(...COLORS.indigo);
    doc.roundedRect(MARGIN_X, y, 8.5, 8.5, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.white);
    doc.text(numLabel, MARGIN_X + 4.25, y + 5.7, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...COLORS.navy);
    doc.text(safeText(title), MARGIN_X + 11.5, y + 5.9);

    y += 10.5;
    doc.setDrawColor(...COLORS.crimson);
    doc.setLineWidth(0.55);
    doc.line(MARGIN_X, y, MARGIN_X + CONTENT_W, y);
    y += 3.5;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.slate);
      const lines = doc.splitTextToSize(safeText(subtitle), CONTENT_W);
      doc.text(lines, MARGIN_X, y + 1);
      y += lines.length * 3.7 + 2.5;
    }
  };

  const drawSubTitle = (title: string, note?: string) => {
    ensureSpace(note ? 16 : 10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.6);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(safeText(title), MARGIN_X, y + 3);
    y += 5;
    if (note) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.1);
      doc.setTextColor(...COLORS.slate);
      const lines = doc.splitTextToSize(safeText(note), CONTENT_W);
      doc.text(lines, MARGIN_X, y + 1.2);
      y += lines.length * 3.2 + 2.2;
    } else {
      y += 0.5;
    }
  };

  const drawKpiCards = (
    cards: { label: string; value: string; sub: string; accent: [number, number, number] }[]
  ) => {
    const gap = 3;
    const cardW = (CONTENT_W - gap * (cards.length - 1)) / cards.length;
    const cardH = 22;
    ensureSpace(cardH + 5);

    cards.forEach((c, idx) => {
      const cx = MARGIN_X + idx * (cardW + gap);
      doc.setFillColor(...COLORS.bgSoft);
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.28);
      doc.roundedRect(cx, y, cardW, cardH, 2, 2, 'FD');

      doc.setFillColor(...c.accent);
      doc.rect(cx, y + 2, 1.5, cardH - 4, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(...COLORS.slate);
      doc.text(safeText(c.label.toUpperCase()), cx + 4, y + 5.6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13.5);
      doc.setTextColor(...COLORS.navy);
      doc.text(safeText(c.value), cx + 4, y + 13.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.7);
      doc.setTextColor(...COLORS.slate);
      const subLines = doc.splitTextToSize(safeText(c.sub), cardW - 6);
      doc.text(subLines[0] || '', cx + 4, y + 18.2);
    });

    y += cardH + 5;
  };

  const formatCategoryLabelPdf = (raw: string): string => {
    if (!raw) return '';
    const upper = raw.toUpperCase();
    if (upper !== raw) return raw;
    const lowerWords = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'para', 'no', 'na', 'com', 'a', 'o']);
    return raw
      .toLowerCase()
      .split(/\s+/)
      .map((word, idx) => {
        if (word === 'e.s.') return 'E.S.';
        if (word === 'cias') return 'CIAS';
        if (idx > 0 && lowerWords.has(word)) return word;
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');
  };

  const drawCollectionCoverageSection = (
    title: string,
    subtitle: string,
    overall: PraiseGroupSummary,
    categories: PraiseCategoryCoverage[],
    overallColor: [number, number, number],
    categoryColor: [number, number, number]
  ) => {
    // Cabeçalho + Barra Geral (mantém juntos)
    ensureSpace(34);
    const headerBoxH = 22.5;
    doc.setFillColor(...COLORS.bgSoft);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, headerBoxH, 2.2, 2.2, 'FD');

    doc.setFillColor(...overallColor);
    doc.rect(MARGIN_X, y, 2.2, headerBoxH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(safeText(title), MARGIN_X + 5.5, y + 6.0);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(...COLORS.slate);
    doc.text(safeText(subtitle), MARGIN_X + 5.5, y + 9.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(...overallColor);
    doc.text(`${overall.playedPercent.toFixed(1)}%`, PAGE_W - MARGIN_X - 4.5, y + 7.2, {
      align: 'right',
    });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.7);
    doc.setTextColor(...COLORS.slateLight);
    doc.text('TOTAL CANTADO', PAGE_W - MARGIN_X - 4.5, y + 10.2, { align: 'right' });

    // Barra geral
    const barX = MARGIN_X + 5.5;
    const barW = CONTENT_W - 10;
    const barY = y + 12.2;
    doc.setFillColor(...COLORS.border);
    doc.roundedRect(barX, barY, barW, 4.2, 1.4, 1.4, 'F');
    const overallFillW = Math.min(barW, Math.max(0, (overall.playedPercent / 100) * barW));
    if (overallFillW > 0.6) {
      doc.setFillColor(...overallColor);
      doc.roundedRect(barX, barY, overallFillW, 4.2, 1.4, 1.4, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.9);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(
      safeText(
        `${overall.playedCount} de ${overall.totalSongs} hinos cantados  |  Restam ${overall.unplayedCount}  |  ${overall.totalExecutions} execuções`
      ),
      barX,
      barY + 7.4
    );

    y += headerBoxH + 2.8;

    // Rótulo das categorias
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...COLORS.slate);
    doc.text(
      safeText(`COBERTURA POR CATEGORIA (${categories.length})`),
      MARGIN_X,
      y + 2.6
    );
    y += 4.3;

    // Grade de 2 colunas com barras por categoria
    const colGap = 3.5;
    const cellW = (CONTENT_W - colGap) / 2;
    const cellH = 11.4;
    const rowGap = 2.0;

    for (let i = 0; i < categories.length; i += 2) {
      ensureSpace(cellH + rowGap + 2);
      const pair = [categories[i], categories[i + 1]].filter(Boolean);
      pair.forEach((cat, colIdx) => {
        const cx = MARGIN_X + colIdx * (cellW + colGap);
        const bgCol: [number, number, number] = cat.isClamor ? COLORS.amberBg : COLORS.white;
        const borderCol: [number, number, number] = cat.isClamor
          ? [253, 230, 138]
          : COLORS.border;
        const barCol: [number, number, number] = cat.isClamor
          ? COLORS.amberBright
          : categoryColor;

        doc.setFillColor(...bgCol);
        doc.setDrawColor(...borderCol);
        doc.setLineWidth(0.22);
        doc.roundedRect(cx, y, cellW, cellH, 1.4, 1.4, 'FD');

        if (cat.isClamor) {
          doc.setFillColor(...COLORS.amberBright);
          doc.rect(cx, y, 1.5, cellH, 'F');
        }

        const innerX = cx + 3.0;
        const innerW = cellW - 6.0;
        const rawLabel = formatCategoryLabelPdf(cat.name);
        const shortLabel =
          rawLabel.length > 34 ? `${rawLabel.slice(0, 32).trim()}...` : rawLabel;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.6);
        doc.setTextColor(...(cat.isClamor ? COLORS.amber : COLORS.slateDark));
        doc.text(safeText(shortLabel), innerX, y + 3.8);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(...COLORS.navy);
        doc.text(`${cat.playedPercent.toFixed(1)}%`, innerX + innerW, y + 3.8, {
          align: 'right',
        });

        doc.setFillColor(...COLORS.border);
        doc.roundedRect(innerX, y + 5.0, innerW, 2.1, 0.8, 0.8, 'F');
        const cFillW = Math.min(innerW, Math.max(0, (cat.playedPercent / 100) * innerW));
        if (cFillW > 0.4) {
          doc.setFillColor(...barCol);
          doc.roundedRect(innerX, y + 5.0, cFillW, 2.1, 0.8, 0.8, 'F');
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.0);
        doc.setTextColor(...COLORS.slate);
        doc.text(
          safeText(`${cat.playedCount}/${cat.totalSongs} hinos  |  Restam ${cat.unplayedCount}`),
          innerX,
          y + 9.7
        );
        if (cat.totalExecutions > 0) {
          doc.text(`${cat.totalExecutions}x`, innerX + innerW, y + 9.7, { align: 'right' });
        }
      });
      y += cellH + rowGap;
    }

    y += 4.5;
  };

  const drawPraiseTopTable = (title: string, note: string, group: PraiseGroupSummary, headColor: [number, number, number]) => {
    if (group.topSongs.length === 0) return;
    drawSubTitle(title, note);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN_X, right: MARGIN_X },
      head: [['#', 'Número', 'Título do Hino', 'Vezes', 'Última Vez']],
      body: group.topSongs.map((s, idx) => [
        String(idx + 1),
        String(s.number),
        safeText(s.title),
        `${s.count}x`,
        formatBrDate(s.lastDate),
      ]),
      theme: 'striped',
      styles: { fontSize: 7.4, cellPadding: 1.9, textColor: COLORS.slateDark },
      headStyles: { fillColor: headColor, textColor: COLORS.white, fontSize: 7.1 },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10, fontStyle: 'bold' },
        1: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
        3: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
        4: { halign: 'center', cellWidth: 26 },
      },
    });
    y = getLastTableY(doc, y) + 6;
  };

  // ======================== FOLHA 1: VISÃO GERAL (LEITURA EM 1 MINUTO) ========================
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, PAGE_W, 56, 'F');
  if (brandAssets.pastoralBanner) {
    try {
      doc.addImage(brandAssets.pastoralBanner, 'JPEG', 0, 0, PAGE_W, 56);
    } catch {
      // Fallback silencioso: mantém fundo sólido #03223f
    }
  }
  doc.setFillColor(...COLORS.crimson);
  doc.rect(0, 56, PAGE_W, 2.2, 'F');

  // Selo oficial com a logo transparente "im" em alta resolução à direita
  if (brandAssets.logo?.dataUrl) {
    try {
      const badgeW = 44;
      const badgeH = 16;
      const badgeX = PAGE_W - MARGIN_X - badgeW;
      const badgeY = 19;
      doc.setFillColor(...COLORS.bgSoft);
      doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 2.5, 2.5, 'F');
      doc.setFillColor(...COLORS.crimson);
      doc.rect(badgeX + 2.5, badgeY + badgeH - 1.1, badgeW - 5, 0.7, 'F');

      const padX = 3.2;
      const padY = 2.4;
      const maxW = badgeW - padX * 2;
      const maxH = badgeH - padY * 2 - 0.8;
      let drawW = maxW;
      let drawH = drawW / Math.max(0.2, brandAssets.logo.aspectRatio);
      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * brandAssets.logo.aspectRatio;
      }
      const lx = badgeX + (badgeW - drawW) / 2;
      const ly = badgeY + (badgeH - 0.8 - drawH) / 2;
      doc.addImage(brandAssets.logo.dataUrl, 'PNG', lx, ly, drawW, drawH);
    } catch {
      // Fallback silencioso caso a imagem não possa ser incorporada
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.amberBright);
  doc.text('IGREJA CRISTÃ MARANATA', MARGIN_X, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(225, 232, 240);
  doc.text(churchTitle, MARGIN_X, 22.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...COLORS.white);
  doc.text('Relatório Pastoral', MARGIN_X, 34.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(235, 240, 245);
  doc.text(safeText(`Período: ${periodLabel}`), MARGIN_X, 42.5);

  doc.setFontSize(7.8);
  doc.setTextColor(186, 204, 224);
  doc.text(
    safeText(`Coletânea de referência: ${data.options.primaryEdition}  |  Emitido em ${generatedLabel}`),
    MARGIN_X,
    49
  );

  // Meta destinatário / elaborado por
  y = 64;
  if (data.options.recipient?.trim() || data.options.preparedBy?.trim()) {
    doc.setFillColor(...COLORS.bgSoft);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, 13, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.slate);
    if (data.options.recipient?.trim()) {
      doc.text('DESTINATÁRIO:', MARGIN_X + 4, y + 5.2);
      doc.setTextColor(...COLORS.navy);
      doc.text(safeText(data.options.recipient.trim()), MARGIN_X + 28, y + 5.2);
    }
    if (data.options.preparedBy?.trim()) {
      doc.setTextColor(...COLORS.slate);
      doc.text('ELABORADO POR:', MARGIN_X + 4, y + 10);
      doc.setTextColor(...COLORS.navy);
      doc.text(safeText(data.options.preparedBy.trim()), MARGIN_X + 32, y + 10);
    }
    y += 18;
  }

  // Bandeiras de controle fino (padrão = true quando omitidas)
  const opts = data.options;
  const showExec = opts.includeExecutiveSummary !== false;
  const showHighlights = opts.includeHighlights !== false;
  const showActionPlan = opts.includeActionPlan !== false;
  const showNotesAndSig = opts.includeNotesAndSignatures !== false;
  const showAttMonthly = opts.includeAttendanceMonthly !== false;
  const showVisitors = opts.includeVisitorsBreakdown !== false;
  const showEbd = opts.includeEbdBreakdown !== false;
  const showTopServices = opts.includeTopServices !== false;
  const showGifts = opts.includeSpiritualGifts !== false;
  const showGiftsMonthly = opts.includeSpiritualGiftsMonthly !== false;
  const showPraiseCoverage = opts.includePraiseCoverage !== false;
  const showPraiseRepetition = opts.includePraiseRepetition !== false;
  const showPraiseTopSongs = opts.includePraiseTopSongs !== false;
  const showPraiseExtras = opts.includePraiseExtras !== false;
  const anyPraiseSub =
    showPraiseCoverage || showPraiseRepetition || showPraiseTopSongs || showPraiseExtras;
  const showProphetic = opts.includePropheticInWorkers !== false;
  const showWordOrigin = opts.includeWordOrigin !== false;
  const showWorkerRankings = opts.includeWorkerRankings !== false;
  const showWorkerDayMap = opts.includeWorkerDayMap !== false;
  const effectiveTeamActs = showProphetic
    ? data.workers.totalTeamActs
    : data.workers.totalTeamActs - data.workers.totalPropheticActs;
  const effectiveActiveTeamCount = showProphetic
    ? data.workers.activeTeamCount
    : data.workers.teamRows.filter((w) => w.gate + w.praise + w.word > 0).length;

  let sectionNum = 1;
  const nextSec = () => String(sectionNum++).padStart(2, '0');

  // 4 KPIs principais limpos
  const prevDiff =
    data.previousPeriodComparison?.avgDiffPercent !== null &&
    data.previousPeriodComparison?.avgDiffPercent !== undefined
      ? ` (${data.previousPeriodComparison.avgDiffPercent > 0 ? '+' : ''}${data.previousPeriodComparison.avgDiffPercent.toLocaleString('pt-BR')}% vs anterior)`
      : '';

  drawKpiCards([
    {
      label: 'Cultos Realizados',
      value: String(data.totalServices),
      sub: `${data.servicesWithAttendance} com presença anotada`,
      accent: COLORS.indigoMid,
    },
    {
      label: 'Média por Culto',
      value: data.servicesWithAttendance > 0 ? String(data.attendance.avgTotal) : '-',
      sub:
        data.servicesWithAttendance > 0
          ? showVisitors
            ? `${data.attendance.avgMembers} mem. / ${data.attendance.avgVisitors.toLocaleString('pt-BR')} vis.${prevDiff}`
            : `${data.attendance.avgMembers} membros${prevDiff}`
          : 'Sem presença lançada',
      accent: COLORS.emeraldBright,
    },
    {
      label: `Col. ${data.options.primaryEdition} (s/ Clamor)`,
      value: `${data.praises.principalNoClamor.playedCount}/${data.praises.principalNoClamor.totalSongs}`,
      sub: `${data.praises.principalNoClamor.playedPercent.toFixed(1)}% cantados no período`,
      accent: COLORS.amberBright,
    },
    {
      label: 'Equipe Ativa',
      value: `${effectiveActiveTeamCount}/${data.workers.totalTeamRegistered}`,
      sub: `${effectiveTeamActs} atuações registradas`,
      accent: COLORS.indigo,
    },
  ]);

  // Resumo em 3 frases curtas
  if (showExec) {
    drawSectionHeader(nextSec(), 'Resumo em 1 Minuto', 'Visão direta do que aconteceu no período.');

    if (data.executiveParagraphs.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      const wrapped = data.executiveParagraphs.map((p) =>
        doc.splitTextToSize(safeText(p), CONTENT_W - 10)
      );
      const boxH =
        wrapped.reduce((s, lines) => s + lines.length * 4.5 + 2.5, 0) + 6;
      ensureSpace(boxH + 4);
      doc.setFillColor(...COLORS.bgSoft);
      doc.setDrawColor(...COLORS.border);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 2.2, 2.2, 'FD');
      doc.setFillColor(...COLORS.indigo);
      doc.rect(MARGIN_X, y + 2, 1.5, boxH - 4, 'F');

      let py = y + 6.5;
      doc.setTextColor(...COLORS.slateDark);
      wrapped.forEach((lines) => {
        doc.text(lines, MARGIN_X + 5.5, py);
        py += lines.length * 4.5 + 2.5;
      });
      y += boxH + 7;
    }
  }

  // Pontos Positivos e O que Merece Atenção (lado a lado se ambos existirem!)
  if (showHighlights && (data.positiveItems.length > 0 || data.attentionItems.length > 0)) {
    const colGap = 4;
    const colW = (CONTENT_W - colGap) / 2;

    const measureItems = (items: typeof data.positiveItems) => {
      doc.setFontSize(7.6);
      return (
        items.reduce((sum, it) => {
          const t = doc.splitTextToSize(safeText(it.title), colW - 8);
          const d = doc.splitTextToSize(safeText(it.detail), colW - 8);
          return sum + t.length * 3.5 + d.length * 3.3 + 4.5;
        }, 0) + 10
      );
    };

    const hPos = data.positiveItems.length > 0 ? measureItems(data.positiveItems) : 0;
    const hAtt = data.attentionItems.length > 0 ? measureItems(data.attentionItems) : 0;
    const blockH = Math.max(hPos, hAtt, 20);
    ensureSpace(blockH + 4);

    const drawSideBox = (
      x: number,
      w: number,
      title: string,
      items: typeof data.positiveItems,
      bg: [number, number, number],
      border: [number, number, number],
      accent: [number, number, number]
    ) => {
      doc.setFillColor(...bg);
      doc.setDrawColor(...border);
      doc.roundedRect(x, y, w, blockH, 2.2, 2.2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...accent);
      doc.text(title, x + 4, y + 5.8);

      let iy = y + 10.5;
      if (items.length === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.slate);
        doc.text('Nenhum item destacado neste período.', x + 4, iy);
        return;
      }

      items.forEach((it) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...COLORS.slateDark);
        const tl = doc.splitTextToSize(safeText(it.title), w - 8);
        doc.text(tl, x + 4, iy);
        iy += tl.length * 3.4;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.1);
        doc.setTextColor(...COLORS.slate);
        const dl = doc.splitTextToSize(safeText(it.detail), w - 8);
        doc.text(dl, x + 4, iy + 0.5);
        iy += dl.length * 3.2 + 3.2;
      });
    };

    drawSideBox(
      MARGIN_X,
      colW,
      'PONTOS POSITIVOS',
      data.positiveItems,
      COLORS.emeraldBg,
      [167, 243, 208],
      COLORS.emerald
    );
    drawSideBox(
      MARGIN_X + colW + colGap,
      colW,
      'O QUE MERECE ATENÇÃO',
      data.attentionItems,
      COLORS.amberBg,
      [253, 230, 138],
      COLORS.amber
    );
    y += blockH + 8;
  }

  // Mini índice amigável do que contém o relatório
  const includedParts: string[] = [];
  if (data.options.includeAttendance) includedParts.push('Presença nos cultos');
  if (showGifts && data.spiritualGifts.informedCount > 0) includedParts.push('Dons espirituais');
  if (data.options.includePraises && anyPraiseSub) includedParts.push('Louvores e coletâneas');
  if (data.options.includeWorkers) includedParts.push('Equipe e escala');
  if (data.options.includeScriptures) includedParts.push('Textos bíblicos');
  if (data.options.includeIntegrity) includedParts.push('Pendências de registro');
  if (showActionPlan && data.actionPlan.length > 0) includedParts.push('Plano prático');

  if (includedParts.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.3);
    doc.setTextColor(...COLORS.slateLight);
    doc.text(
      safeText(`Conteúdo deste relatório: ${includedParts.join('  |  ')}.`),
      MARGIN_X,
      y + 2,
      { maxWidth: CONTENT_W }
    );
    y += 8;
  }

  // ======================== FOLHA 2: PRESENÇA NOS CULTOS ========================
  if (data.options.includeAttendance) {
    doc.addPage();
    y = TOP_Y;
    drawSectionHeader(
      nextSec(),
      'Presença nos Cultos',
      'Média de pessoas presentes (membros e visitantes) ao longo do período.'
    );

    if (data.servicesWithAttendance === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.slate);
      doc.text('Ainda não há registros de frequência preenchidos neste período.', MARGIN_X, y + 3);
      y += 10;
    } else {
      drawKpiCards([
        {
          label: 'Média Geral',
          value: String(data.attendance.avgTotal),
          sub: showVisitors
            ? `${data.attendance.avgMembers} membros + ${data.attendance.avgVisitors.toLocaleString('pt-BR')} vis.`
            : `${data.attendance.avgMembers} membros por culto`,
          accent: COLORS.indigoMid,
        },
        ...(showVisitors
          ? [
              {
                label: 'Média de Visitantes / Culto',
                value: data.attendance.avgVisitors.toLocaleString('pt-BR'),
                sub: `${data.attendance.visitorPercent.toLocaleString('pt-BR')}% da média de público`,
                accent: COLORS.emeraldBright,
              },
            ]
          : [
              {
                label: 'Cultos com Presença',
                value: String(data.servicesWithAttendance),
                sub: `Total acumulado: ${data.attendance.sumTotal}`,
                accent: COLORS.emeraldBright,
              },
            ]),
        {
          label: 'Maior Público',
          value: data.attendance.peak ? String(data.attendance.peak.total) : '-',
          sub: data.attendance.peak
            ? `${formatBrDate(data.attendance.peak.date)} (${data.attendance.peak.description})`
            : '-',
          accent: COLORS.amberBright,
        },
        {
          label: 'Menor Público',
          value: data.attendance.lowest ? String(data.attendance.lowest.total) : '-',
          sub: data.attendance.lowest
            ? `${formatBrDate(data.attendance.lowest.date)} (${data.attendance.lowest.description})`
            : '-',
          accent: COLORS.slateLight,
        },
      ]);

      // Gráfico mensal vetorial
      const monthsWithData = data.attendance.byMonth.filter((m) => m.servicesWithAttendance > 0);
      if (showAttMonthly && monthsWithData.length > 0) {
        const mList = data.attendance.byMonth.slice(-12);
        const chartH = 42;
        ensureSpace(chartH + 14);
        drawSubTitle('Média de Pessoas Mês a Mês');

        const plotX = MARGIN_X + 9;
        const plotW = CONTENT_W - 11;
        const plotY = y + 3;
        const plotH = chartH - 10;
        const maxVal = Math.max(10, ...mList.map((m) => m.avgTotal));

        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.2);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.4);
        doc.setTextColor(...COLORS.slateLight);
        [0, 0.5, 1].forEach((f) => {
          const gy = plotY + plotH - f * plotH;
          doc.line(plotX, gy, plotX + plotW, gy);
          doc.text(String(Math.round(maxVal * f)), plotX - 2, gy + 1.3, { align: 'right' });
        });

        const slotW = plotW / mList.length;
        const barW = Math.min(11, slotW * 0.56);
        mList.forEach((m, idx) => {
          const bx = plotX + idx * slotW + (slotW - barW) / 2;
          if (m.avgTotal > 0) {
            const bh = Math.max(1, (m.avgTotal / maxVal) * plotH);
            const by = plotY + plotH - bh;
            doc.setFillColor(...COLORS.indigoMid);
            doc.roundedRect(bx, by, barW, bh, 1, 1, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.6);
            doc.setTextColor(...COLORS.navy);
            doc.text(String(m.avgTotal), bx + barW / 2, by - 1.2, { align: 'center' });
          }
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.2);
          doc.setTextColor(...COLORS.slate);
          doc.text(m.shortLabel, bx + barW / 2, plotY + plotH + 3.8, { align: 'center' });
        });

        y = plotY + plotH + 9;
      }

      // Tabela por tipo de culto
      if (data.attendance.byType.length > 0) {
        drawSubTitle('Média por Tipo de Culto');
        const attHead = showVisitors
          ? [['Culto', 'Qtd. Cultos', 'Média Membros', 'Média Visitantes', 'Média Total']]
          : [['Culto', 'Qtd. Cultos', 'Média Membros', 'Média Total']];
        const attBody = data.attendance.byType.map((t) =>
          showVisitors
            ? [
                safeText(t.label),
                String(t.count),
                t.validAttendanceCount > 0 ? String(t.avgMembers) : '-',
                t.validAttendanceCount > 0 ? t.avgVisitors.toLocaleString('pt-BR') : '-',
                t.validAttendanceCount > 0 ? String(t.avgTotal) : '-',
              ]
            : [
                safeText(t.label),
                String(t.count),
                t.validAttendanceCount > 0 ? String(t.avgMembers) : '-',
                t.validAttendanceCount > 0 ? String(t.avgTotal) : '-',
              ]
        );
        autoTable(doc, {
          startY: y,
          margin: { left: MARGIN_X, right: MARGIN_X },
          head: attHead,
          body: attBody,
          theme: 'grid',
          styles: { fontSize: 7.7, cellPadding: 2.2, textColor: COLORS.slateDark, lineColor: COLORS.border },
          headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.4, halign: 'center' },
          alternateRowStyles: { fillColor: COLORS.bgSoft },
          columnStyles: showVisitors
            ? {
                0: { halign: 'left', fontStyle: 'bold' },
                1: { halign: 'center', cellWidth: 22 },
                2: { halign: 'center', cellWidth: 28 },
                3: { halign: 'center', cellWidth: 28 },
                4: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
              }
            : {
                0: { halign: 'left', fontStyle: 'bold' },
                1: { halign: 'center', cellWidth: 24 },
                2: { halign: 'center', cellWidth: 30 },
                3: { halign: 'center', cellWidth: 28, fontStyle: 'bold' },
              },
        });
        y = getLastTableY(doc, y) + 6;
      }

      // EBD resumida (se houver e selecionada)
      if (showEbd && data.attendance.ebd) {
        const ebd = data.attendance.ebd;
        ensureSpace(22);
        drawSubTitle('Resumo da EBD (Adultos e Crianças)');
        doc.setFillColor(...COLORS.bgIndigo);
        doc.setDrawColor(...COLORS.border);
        doc.roundedRect(MARGIN_X, y, CONTENT_W, 13, 2, 2, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.indigo);
        doc.text(
          safeText(
            `${ebd.count} EBD(s) analisadas  |  Média: ${ebd.avgTotal} pessoas  |  Adultos: ${ebd.avgAdults} (${ebd.adultsPercent}%)  |  Crianças/CIAS: ${ebd.avgCias} (${ebd.ciasPercent}%)`
          ),
          MARGIN_X + 4.5,
          y + 7.8
        );
        y += 19;
      }

      // Top 5 maiores públicos
      if (showTopServices && data.attendance.topServices.length > 0) {
        drawSubTitle('5 Cultos com Maior Público');
        autoTable(doc, {
          startY: y,
          margin: { left: MARGIN_X, right: MARGIN_X },
          head: showVisitors
            ? [['Data', 'Culto', 'Membros', 'Visitantes', 'Total']]
            : [['Data', 'Culto', 'Membros', 'Total']],
          body: data.attendance.topServices.map((s) =>
            showVisitors
              ? [formatBrDate(s.date), safeText(s.description), String(s.members), String(s.visitors), String(s.total)]
              : [formatBrDate(s.date), safeText(s.description), String(s.members), String(s.total)]
          ),
          theme: 'striped',
          styles: { fontSize: 7.5, cellPadding: 1.9, textColor: COLORS.slateDark },
          headStyles: { fillColor: COLORS.emerald, textColor: COLORS.white, fontSize: 7.2, halign: 'center' },
          columnStyles: showVisitors
            ? {
                0: { halign: 'center', cellWidth: 26 },
                2: { halign: 'center', cellWidth: 22 },
                3: { halign: 'center', cellWidth: 22 },
                4: { halign: 'center', cellWidth: 22, fontStyle: 'bold' },
              }
            : {
                0: { halign: 'center', cellWidth: 26 },
                2: { halign: 'center', cellWidth: 24 },
                3: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
              },
        });
        y = getLastTableY(doc, y) + 6;
      }
    }
  }

  // ======================== SEÇÃO INDEPENDENTE: DONS ESPIRITUAIS ========================
  if (showGifts && data.spiritualGifts.informedCount > 0) {
    const sg = data.spiritualGifts;
    ensureSpace(46);
    drawSectionHeader(
      nextSec(),
      'Dons Espirituais',
      'Total de dons registrados, frequência por tipo de culto e evolução mensal.'
    );

    drawKpiCards([
      {
        label: 'Total de Dons',
        value: String(sg.totalGiftsCount),
        sub: `${sg.informedCount} cultos informados`,
        accent: COLORS.violet,
      },
      {
        label: 'Cultos com Dons',
        value: `${sg.percentWithGifts}%`,
        sub: `${sg.withGiftsCount} de ${sg.informedCount} cultos`,
        accent: COLORS.indigoMid,
      },
      {
        label: 'Média p/ Culto c/ Dons',
        value: sg.avgGiftsWhenPresent.toLocaleString('pt-BR'),
        sub: 'Quando houve manifestação',
        accent: COLORS.emeraldBright,
      },
      {
        label: 'Média Geral',
        value: sg.avgGiftsPerInformedService.toLocaleString('pt-BR'),
        sub: `${sg.withoutGiftsCount} sem dons`,
        accent: COLORS.amberBright,
      },
    ]);

    if (showGiftsMonthly && sg.byMonth.length > 0) {
      const mList = sg.byMonth.slice(-12);
      const chartH = 40;
      ensureSpace(chartH + 16);
      drawSubTitle(
        'Evolução Mensal de Dons Espirituais',
        'Total de dons por mês. Abaixo de cada barra: média de presença (quando lançada).'
      );

      const plotX = MARGIN_X + 9;
      const plotW = CONTENT_W - 11;
      const plotY = y + 3;
      const plotH = chartH - 12;
      const maxVal = Math.max(1, ...mList.map((m) => m.totalGiftsCount));

      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...COLORS.slateLight);
      [0, 0.5, 1].forEach((f) => {
        const gy = plotY + plotH - f * plotH;
        doc.line(plotX, gy, plotX + plotW, gy);
        doc.text(String(Math.round(maxVal * f)), plotX - 2, gy + 1.3, { align: 'right' });
      });

      const slotW = plotW / mList.length;
      const barW = Math.min(11, slotW * 0.56);
      mList.forEach((m, idx) => {
        const bx = plotX + idx * slotW + (slotW - barW) / 2;
        if (m.totalGiftsCount > 0) {
          const bh = Math.max(1.5, (m.totalGiftsCount / maxVal) * plotH);
          const by = plotY + plotH - bh;
          doc.setFillColor(...COLORS.violet);
          doc.roundedRect(bx, by, barW, bh, 1, 1, 'F');
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(...COLORS.violet);
        const labelTopY =
          m.totalGiftsCount > 0
            ? plotY + plotH - Math.max(1.5, (m.totalGiftsCount / maxVal) * plotH) - 1.2
            : plotY + plotH - 1.2;
        doc.text(String(m.totalGiftsCount), bx + barW / 2, labelTopY, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6);
        doc.setTextColor(...COLORS.slateDark);
        doc.text(m.shortLabel, bx + barW / 2, plotY + plotH + 3.6, { align: 'center' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.4);
        doc.setTextColor(...COLORS.slateLight);
        doc.text(
          m.avgAttendance !== null ? `pres. ${m.avgAttendance}` : `${m.percentWithGifts}%`,
          bx + barW / 2,
          plotY + plotH + 6.4,
          { align: 'center' }
        );
      });

      y = plotY + plotH + 11;
    }

    if (sg.byType.length > 0) {
      drawSubTitle('Dons Espirituais por Tipo de Culto');
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN_X, right: MARGIN_X },
        head: [['Culto', 'Informados', 'Com Dons', '%', 'Total de Dons', 'Média p/ Culto c/ Dons']],
        body: sg.byType.map((st) => [
          safeText(st.label),
          String(st.informedCount),
          String(st.withGiftsCount),
          `${st.percentWithGifts}%`,
          String(st.totalGiftsCount),
          st.withGiftsCount > 0 ? st.avgGiftsWhenPresent.toLocaleString('pt-BR') : '-',
        ]),
        theme: 'striped',
        styles: { fontSize: 7.3, cellPadding: 1.9, textColor: COLORS.slateDark },
        headStyles: { fillColor: COLORS.violet, textColor: COLORS.white, fontSize: 7, halign: 'center' },
        columnStyles: {
          0: { halign: 'left', fontStyle: 'bold' },
          1: { halign: 'center', cellWidth: 22 },
          2: { halign: 'center', cellWidth: 20 },
          3: { halign: 'center', cellWidth: 16 },
          4: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
          5: { halign: 'center', cellWidth: 32 },
        },
      });
      y = getLastTableY(doc, y) + 6;
    }
  }

  // ======================== FOLHA 3: LOUVORES SEPARADOS ========================
  if (data.options.includePraises && anyPraiseSub) {
    doc.addPage();
    y = TOP_Y;
    drawSectionHeader(
      nextSec(),
      'Louvores e Coletâneas',
      'Cobertura geral e por categoria da Coletânea Principal (Clamor e demais) e da Coletânea CIAS.'
    );

    const pr = data.praises;

    // Barras de cobertura geral e por categoria (Coletânea Principal e CIAS)
    if (showPraiseCoverage) {
      drawSubTitle('Cobertura no Período');
      drawCollectionCoverageSection(
        `Coletânea ${data.options.primaryEdition} - Cobertura Geral`,
        'Total geral da coletânea (Clamor e demais categorias) com detalhamento por categoria.',
        pr.principalAll,
        pr.principalCategories,
        COLORS.navy,
        COLORS.indigoMid
      );

      drawCollectionCoverageSection(
        'Coletânea CIAS - Cobertura Geral',
        'Total do repertório de crianças/adolescentes com detalhamento por categoria.',
        pr.cias,
        pr.ciasCategories,
        COLORS.emerald,
        COLORS.emeraldBright
      );
      y += 1;
    }

    // Cartão de Repetição no Dia a Dia (SOMENTE Coletânea Principal sem Clamor)
    if (showPraiseRepetition) {
    const rep = pr.repetition;
    const repStyle =
      rep.level === 'baixa'
        ? { bg: COLORS.emeraldBg, border: [167, 243, 208] as [number, number, number], text: COLORS.emerald }
        : rep.level === 'moderada'
        ? { bg: COLORS.amberBg, border: [253, 230, 138] as [number, number, number], text: COLORS.amber }
        : rep.level === 'alta'
        ? { bg: COLORS.roseBg, border: [254, 205, 211] as [number, number, number], text: COLORS.rose }
        : { bg: COLORS.bgSoft, border: COLORS.border, text: COLORS.slate };

    ensureSpace(64);
    drawSubTitle(
      'Repetição no Dia a Dia (sem contar Clamor)',
      'Hinos de Clamor ficam fora desta conta porque são cantados em todos os cultos e só existem cerca de 55 opções.'
    );

    const bandColors: Record<string, [number, number, number]> = {
      '1': [14, 165, 233],     // Sky - Sem repetir
      '2-4': [16, 185, 129],   // Emerald - Saudável
      '5-7': [245, 158, 11],   // Amber - Moderado
      '8-11': [249, 115, 22],  // Orange - Frequente
      '12+': [225, 29, 72],    // Rose - Alta repetição
    };

    const expLines = doc.splitTextToSize(safeText(rep.explanation), CONTENT_W - 10);
    const hasIntervalBar = rep.totalRepeatEpisodes > 0;
    const shortPeriodNote = rep.periodMonths < 9;
    const repBoxH =
      (hasIntervalBar ? 48 : 39) + expLines.length * 3.6 + (shortPeriodNote ? 4.5 : 0);

    doc.setFillColor(...repStyle.bg);
    doc.setDrawColor(...repStyle.border);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, repBoxH, 2.2, 2.2, 'FD');

    // Selo do nível
    doc.setFillColor(...repStyle.text);
    doc.roundedRect(MARGIN_X + 4.5, y + 3.6, 36, 6, 1.4, 1.4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.white);
    doc.text(safeText(rep.label.toUpperCase()), MARGIN_X + 22.5, y + 7.6, { align: 'center' });

    // Resumo numérico claro
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.navy);
    const avgText =
      rep.avgDaysBetweenRepeats !== null
        ? `   |   Intervalo médio: ${rep.avgDaysBetweenRepeats} dias`
        : '';
    doc.text(
      safeText(
        `${rep.totalNonClamorExecutions} louvores  |  ${rep.distinctSongsPlayed} hinos diferentes  |  Média: ${rep.avgExecutionsPerSong.toLocaleString('pt-BR')}x/hino${avgText}`
      ),
      MARGIN_X + 43.5,
      y + 7.7
    );

    let innerY = y + 13.5;

    // Explicação simples
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(expLines, MARGIN_X + 4.5, innerY);
    innerY += expLines.length * 3.6 + 2.2;

    // Barra de 30+ dias (saudável) vs < 30 dias
    if (hasIntervalBar) {
      const barW = CONTENT_W - 9;
      const barH = 3.2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(...COLORS.emerald);
      doc.text(
        safeText(`Esperaram 30 dias ou mais (saudável): ${rep.over30Percent}%`),
        MARGIN_X + 4.5,
        innerY
      );
      doc.setTextColor(...COLORS.rose);
      doc.text(
        safeText(`Voltaram em menos de 30 dias: ${rep.under30Percent}%`),
        MARGIN_X + 4.5 + barW,
        innerY,
        { align: 'right' }
      );
      innerY += 1.4;
      doc.setFillColor(226, 232, 240);
      doc.roundedRect(MARGIN_X + 4.5, innerY, barW, barH, 1, 1, 'F');
      if (rep.over30Percent > 0) {
        doc.setFillColor(...COLORS.emeraldBright);
        doc.roundedRect(MARGIN_X + 4.5, innerY, (barW * rep.over30Percent) / 100, barH, 1, 1, 'F');
      }
      if (rep.under30Percent > 0) {
        const uW = (barW * rep.under30Percent) / 100;
        doc.setFillColor(...COLORS.rose);
        doc.rect(MARGIN_X + 4.5 + barW - uW, innerY, uW, barH, 'F');
      }
      innerY += barH + 3.6;
    }

    // Título e barra empilhada das 5 faixas
    const bandsBarW = CONTENT_W - 9;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...COLORS.slate);
    doc.text(
      safeText('Distribuição dos hinos diferentes cantados (soma = 100%):'),
      MARGIN_X + 4.5,
      innerY
    );
    innerY += 1.6;

    const bandsBarH = 4.2;
    doc.setFillColor(226, 232, 240);
    doc.rect(MARGIN_X + 4.5, innerY, bandsBarW, bandsBarH, 'F');
    let bx = MARGIN_X + 4.5;
    rep.bands.forEach((b) => {
      if (b.count <= 0 || rep.distinctSongsPlayed <= 0) return;
      const segW = (bandsBarW * b.count) / rep.distinctSongsPlayed;
      doc.setFillColor(...(bandColors[b.key] || COLORS.slate));
      doc.rect(bx, innerY, segW, bandsBarH, 'F');
      bx += segW;
    });
    innerY += bandsBarH + 2.2;

    // 5 cartões de legenda compactos
    const cardGap = 2;
    const cardW = (bandsBarW - cardGap * 4) / 5;
    rep.bands.forEach((b, idx) => {
      const cx = MARGIN_X + 4.5 + idx * (cardW + cardGap);
      doc.setFillColor(...COLORS.white);
      doc.setDrawColor(...COLORS.border);
      doc.roundedRect(cx, innerY, cardW, 10.5, 1.2, 1.2, 'FD');

      doc.setFillColor(...(bandColors[b.key] || COLORS.slate));
      doc.rect(cx, innerY, 1.6, 10.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(...COLORS.slateDark);
      doc.text(safeText(b.label), cx + 3.2, innerY + 3.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLORS.navy);
      doc.text(safeText(`${b.percent.toLocaleString('pt-BR')}%`), cx + 3.2, innerY + 7.4);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.7);
      doc.setTextColor(...COLORS.slate);
      doc.text(
        safeText(`${b.count} ${b.count === 1 ? 'hino' : 'hinos'}`),
        cx + cardW - 1.8,
        innerY + 7.4,
        { align: 'right' }
      );
      doc.text(safeText(b.desc), cx + 3.2, innerY + 9.7);
    });

    if (shortPeriodNote) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.3);
      doc.setTextColor(...COLORS.slate);
      doc.text(
        safeText(
          `Nota: faixas pensadas para referência anual (12 meses). Para este período (~${rep.periodMonths.toLocaleString('pt-BR')} meses), o selo geral já considera a duração.`
        ),
        MARGIN_X + 4.5,
        y + repBoxH - 2.3
      );
    }

    y += repBoxH + 7;
    }

    // Top 10 separados!
    if (showPraiseTopSongs) {
      drawPraiseTopTable(
        `Mais Cantados - Coletânea ${data.options.primaryEdition} (Principal, sem Clamor)`,
        'Hinos da coletânea principal mais cantados no período, sem misturar com Clamor ou CIAS.',
        pr.principalNoClamor,
        COLORS.navy
      );

      drawPraiseTopTable(
        'Mais Cantados - Hinos de Clamor (Separado)',
        'Acompanhamento exclusivo dos hinos de clamor cantados na abertura dos cultos.',
        pr.clamor,
        COLORS.amber
      );

      drawPraiseTopTable(
        'Mais Cantados - Coletânea CIAS (Separado)',
        'Hinos da coletânea das crianças mais cantados no período.',
        pr.cias,
        COLORS.emerald
      );
    }

    // Avulsos (só se houver)
    if (showPraiseExtras && pr.topAvulsos.length > 0) {
      drawSubTitle(`Louvores Avulsos (${pr.avulsosTotalExecutions} execuções)`);
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN_X, right: MARGIN_X },
        head: [['Louvor Avulso', 'Vezes', 'Última Vez']],
        body: pr.topAvulsos.map((a) => [safeText(a.title), `${a.count}x`, formatBrDate(a.lastDate)]),
        theme: 'striped',
        styles: { fontSize: 7.4, cellPadding: 1.8, textColor: COLORS.slateDark },
        headStyles: { fillColor: COLORS.slateDark, textColor: COLORS.white, fontSize: 7.1 },
        columnStyles: {
          1: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
          2: { halign: 'center', cellWidth: 26 },
        },
      });
      y = getLastTableY(doc, y) + 6;
    }

    // Aprendizado (só se houver)
    if (showPraiseExtras && pr.learning.total > 0) {
      const lr = pr.learning;
      ensureSpace(18);
      drawSubTitle(`Hinos em Aprendizado (${lr.total} monitorados - ${lr.percent}% aprendidos)`);
      const barH = 4;
      doc.setFillColor(...COLORS.border);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, barH, 1.2, 1.2, 'F');
      let bx = MARGIN_X;
      const wL = (lr.learned / lr.total) * CONTENT_W;
      const wC = (lr.correcting / lr.total) * CONTENT_W;
      const wA = (lr.learning / lr.total) * CONTENT_W;
      if (wL > 0) {
        doc.setFillColor(...COLORS.emerald);
        doc.rect(bx, y, wL, barH, 'F');
        bx += wL;
      }
      if (wC > 0) {
        doc.setFillColor(...COLORS.amberBright);
        doc.rect(bx, y, wC, barH, 'F');
        bx += wC;
      }
      if (wA > 0) {
        doc.setFillColor(...COLORS.indigoMid);
        doc.rect(bx, y, wA, barH, 'F');
      }
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...COLORS.slate);
      doc.text(
        `Aprendidos: ${lr.learned}   |   Corrigindo: ${lr.correcting}   |   Aprendendo: ${lr.learning}   |   Não iniciados: ${lr.notStarted}`,
        MARGIN_X,
        y
      );
      y += 6;
    }
  }

  // ======================== FOLHA 4+: EQUIPE E ESCALA ========================
  if (data.options.includeWorkers) {
    doc.addPage();
    y = TOP_Y;
    drawSectionHeader(
      nextSec(),
      'Equipe e Escala',
      'Atuação separada por cargo (Alpendre = Portão). Quarta: só Portão. Segunda: sem Palavra. Dom. à noite e EBD (Palavra): Pastor/satélite.'
    );

    const wk = data.workers;

    // 1. Quadro Próprio do Pastor (respeitosamente separado!)
    if (wk.pastorRows.length > 0) {
      for (const p of wk.pastorRows) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        const topL = doc.splitTextToSize(safeText(p.topSummary), CONTENT_W - 10);
        const lowL = doc.splitTextToSize(safeText(p.lowSummary), CONTENT_W - 10);
        const pH = 15 + topL.length * 3.8 + lowL.length * 3.6 + 4;
        ensureSpace(pH + 5);

        doc.setFillColor(...COLORS.amberBg);
        doc.setDrawColor(253, 230, 138);
        doc.setLineWidth(0.35);
        doc.roundedRect(MARGIN_X, y, CONTENT_W, pH, 2.2, 2.2, 'FD');
        doc.setFillColor(...COLORS.amberBright);
        doc.rect(MARGIN_X, y + 2, 1.8, pH - 4, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.6);
        doc.setTextColor(...COLORS.amber);
        doc.text('MINISTÉRIO PASTORAL', MARGIN_X + 5, y + 5.2);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(...COLORS.navy);
        doc.text(safeText(p.name), MARGIN_X + 5, y + 10.2);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...COLORS.amber);
        doc.text(
          safeText(
            `${p.word} ministrações na Palavra${showProphetic && p.propheticMeeting > 0 ? `  |  ${p.propheticMeeting} no Culto Profético` : ''}`
          ),
          PAGE_W - MARGIN_X - 4.5,
          y + 10,
          { align: 'right' }
        );

        let py = y + 15.2;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(...COLORS.slateDark);
        doc.text(topL, MARGIN_X + 5, py);
        py += topL.length * 3.8 + 1;

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.3);
        doc.setTextColor(...COLORS.slate);
        doc.text(lowL, MARGIN_X + 5, py);

        y += pH + 6;
      }
    }

    // 2. Gráfico de Rosca (Origem da Palavra) + Ritmo da Equipe lado a lado
    const wo = wk.wordOrigin;
    if (showWordOrigin && wo.totalEligible > 0) {
      ensureSpace(46);
      drawSubTitle(
        'Origem da Palavra nos Cultos',
        'Distribuição de quem trouxe a Palavra (exceto Quarta-feira das Senhoras e Segunda-feira).'
      );

      const donutBoxH = 38;
      doc.setFillColor(...COLORS.bgSoft);
      doc.setDrawColor(...COLORS.border);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, donutBoxH, 2.2, 2.2, 'FD');

      const slices: { label: string; value: number; color: [number, number, number] }[] = [
        { label: 'Pastor', value: wo.pastor, color: COLORS.amberBright },
        { label: 'Ungidos e Irmãos Locais', value: wo.localTeam, color: COLORS.indigoMid },
        { label: 'Visitantes', value: wo.visitors, color: COLORS.emeraldBright },
        { label: 'Transmissão', value: wo.transmission, color: [100, 116, 139] as [number, number, number] },
        { label: 'Sem registro', value: wo.unfilled, color: [203, 213, 225] as [number, number, number] },
      ].filter((s) => s.value > 0);

      const cx = MARGIN_X + 26;
      const cy = y + donutBoxH / 2;
      const outerR = 14.5;
      const innerR = 8;

      let startAngle = -90;
      slices.forEach((s) => {
        const sweep = (s.value / wo.totalEligible) * 360;
        drawArcWedge(doc, cx, cy, outerR, startAngle, startAngle + sweep, s.color);
        startAngle += sweep;
      });
      doc.setFillColor(...COLORS.bgSoft);
      doc.circle(cx, cy, innerR, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...COLORS.navy);
      doc.text(String(wo.totalEligible), cx, cy + 0.5, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.4);
      doc.setTextColor(...COLORS.slate);
      doc.text('cultos', cx, cy + 4, { align: 'center' });

      // Legenda ao lado da rosca
      let lx = MARGIN_X + 52;
      let ly = y + 9;
      slices.forEach((s) => {
        const pct = ((s.value / wo.totalEligible) * 100).toFixed(1).replace('.', ',');
        doc.setFillColor(...s.color);
        doc.roundedRect(lx, ly - 2.6, 3.4, 3.4, 0.7, 0.7, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor(...COLORS.slateDark);
        doc.text(safeText(`${s.label}:`), lx + 5.2, ly);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...COLORS.slate);
        doc.text(`${s.value} cultos (${pct}%)`, lx + 48, ly);
        ly += 6;
      });

      // Caixinha de ritmo da equipe à direita
      const paceX = PAGE_W - MARGIN_X - 46;
      doc.setDrawColor(...COLORS.border);
      doc.line(paceX - 4, y + 6, paceX - 4, y + donutBoxH - 6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(...COLORS.slate);
      doc.text('RITMO DA EQUIPE', paceX, y + 10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...COLORS.indigo);
      doc.text(`${wk.activeTeamCount}/${wk.totalTeamRegistered}`, paceX, y + 18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(...COLORS.slate);
      doc.text('irmãos ativos no período', paceX, y + 22);
      if (wk.avgIntervalDays) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(...COLORS.navy);
        doc.text(`Média: 1 vez / ${wk.avgIntervalDays} dias`, paceX, y + 29);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(...COLORS.slate);
        doc.text(`(${wk.avgActsPerActiveMember} atos por irmão ativo)`, paceX, y + 33);
      }

      y += donutBoxH + 7;
    }

    // 3. Quadro Geral da Equipe (Ungidos, Diáconos e Obreiros - Alpendre = Portão!)
    const hasPropheticActs = showProphetic && wk.totalPropheticActs > 0;
    if (wk.teamRows.length > 0) {
      drawSubTitle(
        'Quadro Geral da Equipe (Ungidos, Diáconos e Obreiros)',
        'Cada célula mostra o número real e a % da atuação daquele irmão (ex.: 16 (80%)). Alpendre contado como Portão.'
      );
      const fmtRoleCell = (count: number, total: number) =>
        count > 0 && total > 0 ? `${count} (${Math.round((count / total) * 100)}%)` : '-';
      const teamHead = hasPropheticActs
        ? [['Nome', 'Cargo', 'Portão', 'Louvor', 'Palavra', 'Profét.', 'Total', '% Eq.', 'Cultos']]
        : [['Nome', 'Cargo', 'Portão', 'Louvor', 'Palavra', 'Total', '% Equipe', 'Cultos']];
      const teamBody = wk.teamRows.map((w) => {
        const wEffTotal = hasPropheticActs ? w.total : w.gate + w.praise + w.word;
        const wEffPct =
          effectiveTeamActs > 0
            ? Math.round((wEffTotal / effectiveTeamActs) * 1000) / 10
            : 0;
        const base = [
          safeText(w.name),
          safeText(w.roleLabel),
          fmtRoleCell(w.gate, wEffTotal),
          fmtRoleCell(w.praise, wEffTotal),
          fmtRoleCell(w.word, wEffTotal),
        ];
        if (hasPropheticActs) base.push(fmtRoleCell(w.propheticMeeting, wEffTotal));
        base.push(
          String(wEffTotal),
          `${wEffPct.toLocaleString('pt-BR')}%`,
          String(w.distinctServicesCount)
        );
        return base;
      });
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN_X, right: MARGIN_X },
        head: teamHead,
        body: teamBody,
        theme: 'grid',
        styles: {
          fontSize: hasPropheticActs ? 6.8 : 7.2,
          cellPadding: hasPropheticActs ? 1.6 : 1.9,
          textColor: COLORS.slateDark,
          lineColor: COLORS.border,
          valign: 'middle',
        },
        headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: hasPropheticActs ? 6.5 : 6.9, halign: 'center' },
        alternateRowStyles: { fillColor: COLORS.bgSoft },
        columnStyles: hasPropheticActs
          ? {
              0: { halign: 'left', fontStyle: 'bold' },
              1: { halign: 'center', cellWidth: 16 },
              2: { halign: 'center', cellWidth: 17 },
              3: { halign: 'center', cellWidth: 17 },
              4: { halign: 'center', cellWidth: 17 },
              5: { halign: 'center', cellWidth: 17 },
              6: { halign: 'center', cellWidth: 11, fontStyle: 'bold' },
              7: { halign: 'center', cellWidth: 13, fontStyle: 'bold' },
              8: { halign: 'center', cellWidth: 12 },
            }
          : {
              0: { halign: 'left', fontStyle: 'bold' },
              1: { halign: 'center', cellWidth: 17 },
              2: { halign: 'center', cellWidth: 20 },
              3: { halign: 'center', cellWidth: 20 },
              4: { halign: 'center', cellWidth: 20 },
              5: { halign: 'center', cellWidth: 12, fontStyle: 'bold' },
              6: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
              7: { halign: 'center', cellWidth: 13 },
            },
      });
      y = getLastTableY(doc, y) + 6;
    }

    // 4. Rankings por Função
    const roleBlocks: {
      title: string;
      color: [number, number, number];
      items: typeof wk.rankingsByRole.gate;
    }[] = [
      { title: `Ranking - Portão (${wk.totalGateActs} atuações)`, color: COLORS.indigo, items: wk.rankingsByRole.gate.slice(0, 10) },
      { title: `Ranking - Louvor (${wk.totalPraiseActs} atuações)`, color: COLORS.emerald, items: wk.rankingsByRole.praise.slice(0, 10) },
      { title: `Ranking - Palavra (${wk.totalWordActs} atuações)`, color: COLORS.amber, items: wk.rankingsByRole.word.slice(0, 10) },
    ];
    if (hasPropheticActs && wk.rankingsByRole.propheticMeeting.length > 0) {
      roleBlocks.push({
        title: `Ranking - Reunião de Culto Profético (${wk.totalPropheticActs} atuações)`,
        color: COLORS.cyan,
        items: wk.rankingsByRole.propheticMeeting.slice(0, 10),
      });
    }
    if (showWorkerRankings && roleBlocks.some((b) => b.items.length > 0)) {
      drawSubTitle(
        'Ranking por Função',
        'A porcentagem mostra a parte de cada irmão dentro daquela função específica.'
      );
      roleBlocks.forEach((blk) => {
        if (blk.items.length === 0) return;
        ensureSpace(22);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(...blk.color);
        doc.text(safeText(blk.title), MARGIN_X, y);
        y += 2.2;
        autoTable(doc, {
          startY: y,
          margin: { left: MARGIN_X, right: MARGIN_X },
          head: [['#', 'Nome', 'Cargo', 'Atuações', '% da Função']],
          body: blk.items.map((it) => [
            `${it.rank}º`,
            safeText(it.name),
            safeText(it.roleLabel),
            String(it.count),
            `${it.percentOfRole.toLocaleString('pt-BR')}%`,
          ]),
          theme: 'striped',
          styles: { fontSize: 7.2, cellPadding: 1.7, textColor: COLORS.slateDark },
          headStyles: { fillColor: blk.color, textColor: COLORS.white, fontSize: 7 },
          columnStyles: {
            0: { halign: 'center', cellWidth: 11, fontStyle: 'bold' },
            2: { halign: 'center', cellWidth: 20 },
            3: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
            4: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
          },
        });
        y = getLastTableY(doc, y) + 5;
      });
    }

    // 5. MAPA VISUAL: COLUNAS EMPILHADAS POR DIA E FUNÇÃO (2 irmãos lado a lado!)
    const activeChartTeam = wk.teamRows.filter((w) =>
      hasPropheticActs ? w.total > 0 : w.gate + w.praise + w.word > 0
    );
    if (showWorkerDayMap && activeChartTeam.length > 0) {
      drawSubTitle(
        'Mapa Visual por Dia e Função (Colunas Empilhadas)',
        'A altura mostra o total no dia e as cores mostram a função. *Qua (Senhoras): só Portão. **Seg: sem Palavra.'
      );

      // Legenda única
      ensureSpace(9);
      const leg = [
        { label: 'Portão', color: COLORS.indigoMid },
        { label: 'Louvor', color: COLORS.emeraldBright },
        { label: 'Palavra', color: COLORS.amberBright },
        ...(hasPropheticActs ? [{ label: 'Profético', color: COLORS.cyan }] : []),
      ];
      let lx = MARGIN_X;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      leg.forEach((li) => {
        doc.setFillColor(...li.color);
        doc.roundedRect(lx, y - 2.3, 3.2, 2.8, 0.5, 0.5, 'F');
        doc.setTextColor(...COLORS.slateDark);
        doc.text(li.label, lx + 4.3, y);
        lx += 24;
      });
      y += 5;

      const cardGap = 4;
      const cardW = (CONTENT_W - cardGap) / 2;
      const cardH = 38;

      for (let i = 0; i < activeChartTeam.length; i += 2) {
        ensureSpace(cardH + 3.5);
        const pair = [activeChartTeam[i], activeChartTeam[i + 1]].filter(Boolean) as WorkerReportRow[];

        pair.forEach((w, pIdx) => {
          const cx = MARGIN_X + pIdx * (cardW + cardGap);
          doc.setFillColor(...COLORS.white);
          doc.setDrawColor(...COLORS.border);
          doc.setLineWidth(0.26);
          doc.roundedRect(cx, y, cardW, cardH, 2, 2, 'FD');

          // Cabeçalho do mini-gráfico
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.6);
          doc.setTextColor(...COLORS.navy);
          doc.text(safeText(w.name).slice(0, 22), cx + 3.5, y + 5.2);

          const wChartTotal = hasPropheticActs ? w.total : w.gate + w.praise + w.word;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.3);
          doc.setTextColor(...COLORS.slate);
          doc.text(
            safeText(`${w.roleLabel}  |  ${wChartTotal} atu.`),
            cx + cardW - 3.5,
            y + 5.2,
            { align: 'right' }
          );

          // Área das 7 colunas empilhadas
          const plotX = cx + 3.5;
          const plotW = cardW - 7;
          const plotBottom = y + cardH - 7;
          const plotH = 21;
          const maxDay = Math.max(
            3,
            ...w.byDayRole.map((d) =>
              hasPropheticActs ? d.total : d.gate + d.praise + d.word
            )
          );

          doc.setDrawColor(...COLORS.border);
          doc.setLineWidth(0.2);
          doc.line(plotX, plotBottom, plotX + plotW, plotBottom);

          const slotW = plotW / 7;
          const barW = Math.min(7.5, slotW * 0.65);

          w.byDayRole.forEach((d, dIdx) => {
            const bx = plotX + dIdx * slotW + (slotW - barW) / 2;
            let topY = plotBottom;
            const dEffTotal = hasPropheticActs ? d.total : d.gate + d.praise + d.word;

            const segs: { val: number; color: [number, number, number] }[] = [
              { val: d.gate, color: COLORS.indigoMid },
              { val: d.praise, color: COLORS.emeraldBright },
              { val: d.word, color: COLORS.amberBright },
              ...(hasPropheticActs
                ? [{ val: d.propheticMeeting, color: COLORS.cyan }]
                : []),
            ];

            segs.forEach((seg) => {
              if (seg.val <= 0) return;
              const sh = (seg.val / maxDay) * plotH;
              topY -= sh;
              doc.setFillColor(...seg.color);
              doc.rect(bx, topY, barW, sh, 'F');
              if (sh >= 3.3) {
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(5);
                doc.setTextColor(...COLORS.white);
                doc.text(String(seg.val), bx + barW / 2, topY + sh / 2 + 1.1, { align: 'center' });
              }
            });

            if (dEffTotal > 0) {
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(5.5);
              doc.setTextColor(...COLORS.navy);
              doc.text(String(dEffTotal), bx + barW / 2, topY - 1, { align: 'center' });
            }

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.6);
            doc.setTextColor(...COLORS.slate);
            doc.text(d.shortLabel, bx + barW / 2, plotBottom + 3.5, { align: 'center' });
          });
        });

        y += cardH + 3.5;
      }
      y += 2;
    }

    // 6. Fichas Individuais Curtas e Diretas (3 linhas!)
    if (data.options.includeWorkerProfiles && wk.teamRows.length > 0) {
      drawSubTitle(
        'Ficha Individual (Resumo e Sugestão)',
        'Leitura rápida de cada irmão da equipe para apoiar a montagem das próximas escalas.'
      );

      for (const w of wk.teamRows) {
        const roleMeta = getWorkerRoleMeta(w.role);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.4);
        const topLines = doc.splitTextToSize(safeText(w.topSummary), CONTENT_W - 28);
        const lowLines = doc.splitTextToSize(safeText(w.lowSummary), CONTENT_W - 28);
        const advLines = doc.splitTextToSize(safeText(w.adviceSummary), CONTENT_W - 28);

        const cardH =
          9.5 +
          (topLines.length + lowLines.length + advLines.length) * 3.5 +
          5;
        ensureSpace(cardH + 2.5);

        const leftColor =
          w.statusTag === 'alta'
            ? COLORS.emeraldBright
            : w.statusTag === 'regular'
            ? COLORS.indigoMid
            : w.statusTag === 'baixa'
            ? COLORS.amberBright
            : COLORS.rose;

        doc.setFillColor(...COLORS.white);
        doc.setDrawColor(...COLORS.border);
        doc.roundedRect(MARGIN_X, y, CONTENT_W, cardH, 2, 2, 'FD');

        doc.setFillColor(...COLORS.bgSoft);
        doc.roundedRect(MARGIN_X, y, CONTENT_W, 7.6, 2, 2, 'F');
        doc.rect(MARGIN_X, y + 4.5, CONTENT_W, 3.1, 'F');
        doc.setFillColor(...leftColor);
        doc.rect(MARGIN_X, y + 1.5, 1.5, cardH - 3, 'F');

        // Nome + Cargo + Contagens simples
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.4);
        doc.setTextColor(...COLORS.navy);
        const nm = safeText(w.name);
        doc.text(nm, MARGIN_X + 4.5, y + 5.1);
        const nw = doc.getTextWidth(nm);

        doc.setFontSize(5.4);
        const rt = safeText(roleMeta.label.toUpperCase());
        const rtw = doc.getTextWidth(rt) + 4;
        doc.setFillColor(...roleMeta.pdfBg);
        doc.roundedRect(MARGIN_X + 4.5 + nw + 2.5, y + 1.9, rtw, 3.9, 1, 1, 'F');
        doc.setTextColor(...roleMeta.pdfText);
        doc.text(rt, MARGIN_X + 4.5 + nw + 2.5 + rtw / 2, y + 4.6, { align: 'center' });

        const wProfTotal = hasPropheticActs ? w.total : w.gate + w.praise + w.word;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.4);
        doc.setTextColor(...COLORS.slate);
        doc.text(
          safeText(
            `${wProfTotal}x  |  Portão: ${w.gate} (${wProfTotal > 0 ? Math.round((w.gate / wProfTotal) * 100) : 0}%) · Louvor: ${w.praise} (${wProfTotal > 0 ? Math.round((w.praise / wProfTotal) * 100) : 0}%) · Pal.: ${w.word} (${wProfTotal > 0 ? Math.round((w.word / wProfTotal) * 100) : 0}%)${hasPropheticActs && w.propheticMeeting > 0 ? ` · Prof.: ${w.propheticMeeting} (${wProfTotal > 0 ? Math.round((w.propheticMeeting / wProfTotal) * 100) : 0}%)` : ''}`
          ),
          PAGE_W - MARGIN_X - 4,
          y + 5,
          { align: 'right' }
        );

        let cy = y + 11.2;
        const drawFieldLine = (
          lbl: string,
          lines: string[],
          lblColor: [number, number, number]
        ) => {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.2);
          doc.setTextColor(...lblColor);
          doc.text(lbl, MARGIN_X + 4.5, cy);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.3);
          doc.setTextColor(...COLORS.slateDark);
          doc.text(lines, MARGIN_X + 24, cy);
          cy += lines.length * 3.5 + 1.1;
        };

        drawFieldLine('Mais atua:', topLines, COLORS.indigo);
        drawFieldLine('Menos atua:', lowLines, COLORS.slate);
        drawFieldLine('Sugestão:', advLines, COLORS.emerald);

        y += cardH + 2.5;
      }
      y += 2;
    }
  }

  // ======================== TEXTOS BÍBLICOS (OPCIONAL) ========================
  if (data.options.includeScriptures) {
    ensureSpace(34);
    drawSectionHeader(
      nextSec(),
      'Textos Bíblicos',
      'Livros bíblicos mais usados nas ministrações registradas no período.'
    );
    const ig = data.integrity;
    if (ig.topBiblicalBooks.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLORS.slate);
      doc.text('Nenhum texto bíblico foi registrado neste período.', MARGIN_X, y + 3);
      y += 10;
    } else {
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN_X, right: MARGIN_X },
        head: [['Livro Bíblico', 'Vezes', 'Exemplos']],
        body: ig.topBiblicalBooks.map((b) => [
          safeText(b.book),
          String(b.count),
          safeText(b.samples.join('; ')),
        ]),
        theme: 'striped',
        styles: { fontSize: 7.4, cellPadding: 1.9, textColor: COLORS.slateDark },
        headStyles: { fillColor: COLORS.indigo, textColor: COLORS.white, fontSize: 7.1 },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 38 },
          1: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
        },
      });
      y = getLastTableY(doc, y) + 6;
    }
  }

  // ======================== PENDÊNCIAS DE REGISTRO (OPCIONAL) ========================
  if (data.options.includeIntegrity) {
    ensureSpace(44);
    drawSectionHeader(
      nextSec(),
      'Pendências de Registro',
      'Conferência simples do preenchimento dos cultos (Quarta = só Portão; Segunda = sem Palavra).'
    );
    const ig = data.integrity;
    const rows: string[][] = [
      ['Frequência (membros e visitantes)', String(ig.withAttendanceCount), String(data.totalServices), `${ig.withAttendancePercent}%`],
      ['Lista de louvores', String(ig.withSongsCount), String(data.totalServices), `${data.totalServices > 0 ? Math.round((ig.withSongsCount / data.totalServices) * 100) : 0}%`],
      ['Portão', String(ig.withGateCount), String(data.totalServices), `${data.totalServices > 0 ? Math.round((ig.withGateCount / data.totalServices) * 100) : 0}%`],
      ['Louvor (exceto Quarta - Senhoras)', String(ig.withPraiseWorkerCount), String(ig.praiseWorkerEligibleCount), `${ig.praiseWorkerEligibleCount > 0 ? Math.round((ig.withPraiseWorkerCount / ig.praiseWorkerEligibleCount) * 100) : 0}%`],
      ['Palavra (exceto Quarta e Segunda)', String(ig.withWordCount), String(ig.wordEligibleCount), `${ig.wordEligibleCount > 0 ? Math.round((ig.withWordCount / ig.wordEligibleCount) * 100) : 0}%`],
    ];
    if (showProphetic && ig.withPropheticCount > 0) {
      rows.push([
        'Reunião de Culto Profético (exceto EBD e Quarta)',
        String(ig.withPropheticCount),
        String(ig.propheticEligibleCount),
        `${ig.propheticEligibleCount > 0 ? Math.round((ig.withPropheticCount / ig.propheticEligibleCount) * 100) : 0}%`,
      ]);
    }
    if (data.options.includeScriptures) {
      rows.push([
        'Texto bíblico (exceto Quarta, Segunda e Transmissões)',
        String(ig.withScriptureCount),
        String(ig.scriptureEligibleCount),
        `${ig.scriptureEligibleCount > 0 ? Math.round((ig.withScriptureCount / ig.scriptureEligibleCount) * 100) : 0}%`,
      ]);
    }

    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN_X, right: MARGIN_X },
      head: [['Item Conferido', 'Preenchidos', 'Esperados', '% Completo']],
      body: rows,
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2, textColor: COLORS.slateDark, lineColor: COLORS.border },
      headStyles: { fillColor: COLORS.slateDark, textColor: COLORS.white, fontSize: 7.2 },
      alternateRowStyles: { fillColor: COLORS.bgSoft },
      columnStyles: {
        1: { halign: 'center', cellWidth: 24 },
        2: { halign: 'center', cellWidth: 24 },
        3: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
      },
    });
    y = getLastTableY(doc, y) + 5;

    if (ig.gaps.length > 0) {
      drawSubTitle(`Datas Regulares Sem Lançamento (${ig.gaps.length})`);
      const gapText = ig.gaps
        .slice(0, 18)
        .map((g) => `${g.formattedDate} (${g.dayName})`)
        .join('  |  ');
      const extra = ig.gaps.length > 18 ? ` ... e mais ${ig.gaps.length - 18} data(s).` : '';
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...COLORS.slate);
      const gl = doc.splitTextToSize(safeText(gapText + extra), CONTENT_W);
      ensureSpace(gl.length * 3.7 + 4);
      doc.text(gl, MARGIN_X, y);
      y += gl.length * 3.7 + 5;
    }
  }

  // ======================== FECHAMENTO: PLANO PRÁTICO ========================
  if (showActionPlan && data.actionPlan.length > 0) {
    ensureSpace(34);
    drawSectionHeader(
      nextSec(),
      'Plano Prático para o Próximo Período',
      'Sugestões diretas baseadas nos dados acima, prontas para alinhamento com o pastor e a equipe.'
    );

    data.actionPlan.forEach((stepText, idx) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      const lines = doc.splitTextToSize(safeText(stepText), CONTENT_W - 15);
      const rowH = Math.max(9.5, lines.length * 4 + 4.5);
      ensureSpace(rowH + 2.5);

      doc.setFillColor(...COLORS.bgSoft);
      doc.setDrawColor(...COLORS.border);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, rowH, 2, 2, 'FD');

      doc.setFillColor(...COLORS.indigoMid);
      doc.circle(MARGIN_X + 6, y + rowH / 2, 3.2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(...COLORS.white);
      doc.text(String(idx + 1), MARGIN_X + 6, y + rowH / 2 + 1.1, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.1);
      doc.setTextColor(...COLORS.slateDark);
      doc.text(lines, MARGIN_X + 12, y + 5.2);

      y += rowH + 2.5;
    });
    y += 4;
  }

  // Observações opcionais
  const notesTrimmed = showNotesAndSig ? data.options.notes?.trim() : undefined;
  if (notesTrimmed) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    const noteLines = doc.splitTextToSize(safeText(notesTrimmed), CONTENT_W - 10);
    const boxH = noteLines.length * 4.2 + 10;
    ensureSpace(boxH + 6);
    drawSubTitle('Observações Adicionais');
    doc.setFillColor(...COLORS.bgSoft);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH - 3, 2, 2, 'FD');
    doc.setTextColor(...COLORS.slateDark);
    doc.text(noteLines, MARGIN_X + 5, y + 5);
    y += boxH + 4;
  }

  // Anexo opcional: Lista cronológica de cultos
  if (data.options.includeServiceList && data.chronologicalServices.length > 0) {
    doc.addPage();
    y = TOP_Y;
    drawSectionHeader(
      'AN',
      'Anexo - Lista Cronológica dos Cultos',
      `Relação dos ${data.chronologicalServices.length} cultos registrados em ${periodLabel}.`
    );

    const includePropheticCol = showProphetic && data.workers.totalPropheticActs > 0;
    const includeGiftsCol = showGifts && data.spiritualGifts.informedCount > 0;
    const headRow = ['Data', 'Culto', 'Hinos', 'Mem.', 'Vis.', 'Tot.', 'Portão', 'Louvor', 'Palavra'];
    if (includePropheticCol) headRow.push('Profét.');
    if (includeGiftsCol) headRow.push('Dons');
    if (data.options.includeScriptures) headRow.push('Texto');
    const head = [headRow];

    const body = data.chronologicalServices.map((s) => {
      const base = [
        s.formattedDate,
        safeText(s.description),
        String(s.songsCount),
        s.members !== null ? String(s.members) : '-',
        s.visitors !== null ? String(s.visitors) : '-',
        s.totalAttendance !== null ? String(s.totalAttendance) : '-',
        safeText(s.gate || '-'),
        safeText(s.praise || '-'),
        safeText(s.word || '-'),
      ];
      if (includePropheticCol) base.push(safeText(s.propheticMeeting || '-'));
      if (includeGiftsCol) base.push(safeText(s.spiritualGiftsLabel || '-'));
      if (data.options.includeScriptures) base.push(safeText(s.scripture || '-'));
      return base;
    });

    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN_X, right: MARGIN_X },
      head,
      body,
      theme: 'grid',
      styles: { fontSize: 6.4, cellPadding: 1.4, textColor: COLORS.slateDark, lineColor: COLORS.border },
      headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 6.3, halign: 'center' },
      alternateRowStyles: { fillColor: COLORS.bgSoft },
    });
    y = getLastTableY(doc, y) + 6;
  }

  // Bloco de assinatura limpo
  if (showNotesAndSig) {
    ensureSpace(26);
    y += 8;
    const sigW = (CONTENT_W - 18) / 2;
    doc.setDrawColor(...COLORS.slateLight);
    doc.setLineWidth(0.35);
    doc.line(MARGIN_X, y + 10, MARGIN_X + sigW, y + 10);
    doc.line(PAGE_W - MARGIN_X - sigW, y + 10, PAGE_W - MARGIN_X, y + 10);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(
      safeText(data.options.preparedBy?.trim() || 'Secretaria / Responsável'),
      MARGIN_X + sigW / 2,
      y + 14.5,
      { align: 'center' }
    );
    doc.text(
      safeText(data.options.recipient?.trim() || 'Pastor da Igreja'),
      PAGE_W - MARGIN_X - sigW / 2,
      y + 14.5,
      { align: 'center' }
    );
  }

  // Rodapé em todas as páginas
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, PAGE_H - 12, PAGE_W - MARGIN_X, PAGE_H - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...COLORS.slateLight);
    doc.text(
      safeText(`${churchTitle}  |  Relatório Pastoral (${periodLabel})  |  v${APP_VERSION} - ${DEVELOPER_INFO.name}`),
      MARGIN_X,
      PAGE_H - 7.5
    );
    doc.text(`Página ${p} de ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 7.5, { align: 'right' });
  }

  const slug = periodLabel
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return {
    doc,
    fileName: `relatorio_pastoral_${slug || 'periodo'}.pdf`,
  };
};
