import jsPDF from 'jspdf';
import JSZip from 'jszip';
import {
  PastoralReportData,
  WorkerReportRow,
  formatBrDate,
} from './pastoralReportData';
import {
  IndividualReportSections,
  buildIndividualWorkerReflection,
  fmtCountPct,
  getEffectiveWorkerMetrics,
  pctOf,
  slugifyFileName,
} from './individualWorkerReport';
import { loadPdfBrandAssets } from './pdfBrandAssets';
import { APP_VERSION, DEVELOPER_INFO } from './appInfo';

type RGB = [number, number, number];

const COLORS = {
  navy: [33, 61, 68] as RGB,          // #213d44 (petróleo profundo)
  navyLight: [41, 78, 86] as RGB,     // #294e56 (oceano do mapa)
  primary: [44, 82, 91] as RGB,       // #2c525b (mapa-múndi)
  primaryMid: [48, 89, 96] as RGB,    // #305960
  slateDark: [27, 51, 57] as RGB,
  slate: [71, 85, 105] as RGB,
  slateLight: [148, 163, 184] as RGB,
  border: [220, 224, 221] as RGB,
  bgSoft: [248, 247, 243] as RGB,     // #f8f7f3 (marfim)
  bgAlt: [245, 245, 245] as RGB,      // #f5f5f5
  bgTeal: [232, 240, 242] as RGB,
  crimson: [180, 25, 38] as RGB,      // #b41926
  amber: [245, 158, 11] as RGB,
  amberDark: [180, 83, 9] as RGB,
  amberBg: [255, 251, 235] as RGB,
  emerald: [16, 185, 129] as RGB,
  emeraldDark: [4, 120, 87] as RGB,
  blue: [37, 99, 235] as RGB,
  cyan: [8, 145, 178] as RGB,
  violet: [109, 40, 217] as RGB,
  violetBg: [245, 243, 255] as RGB,
  white: [255, 255, 255] as RGB,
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

export interface GenerateIndividualPdfParams {
  reportData: PastoralReportData;
  worker: WorkerReportRow;
  sections: IndividualReportSections;
  customNote?: string;
  preparedBy?: string;
}

export const generateIndividualWorkerPdf = async ({
  reportData,
  worker,
  sections,
  customNote,
  preparedBy,
}: GenerateIndividualPdfParams): Promise<{ doc: jsPDF; fileName: string }> => {
  const brandAssets = await loadPdfBrandAssets();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const PAGE_W = doc.internal.pageSize.getWidth(); // 210
  const PAGE_H = doc.internal.pageSize.getHeight(); // 297
  const MARGIN_X = 14;
  const CONTENT_W = PAGE_W - MARGIN_X * 2; // 182
  const BOTTOM_LIMIT = PAGE_H - 16;

  const churchTitle = safeText(
    reportData.options.churchName &&
      reportData.options.churchName !== 'Clique aqui'
      ? reportData.options.churchName.toUpperCase()
      : 'IGREJA CRISTÃ MARANATA'
  );
  const periodLabel = safeText(reportData.options.periodLabel);
  const generatedLabel = `${formatBrDate(
    `${reportData.generatedAt.getFullYear()}-${String(
      reportData.generatedAt.getMonth() + 1
    ).padStart(2, '0')}-${String(reportData.generatedAt.getDate()).padStart(2, '0')}`
  )} às ${String(reportData.generatedAt.getHours()).padStart(2, '0')}:${String(
    reportData.generatedAt.getMinutes()
  ).padStart(2, '0')}`;

  const metrics = getEffectiveWorkerMetrics(
    worker,
    reportData.totalServices,
    sections.includePropheticInWorker
  );
  const reflection = buildIndividualWorkerReflection(
    worker,
    reportData.totalServices,
    sections.includePropheticInWorker
  );

  // ======================== CABEÇALHO OFICIAL ========================
  const headerH = 44;
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, PAGE_W, headerH, 'F');
  if (brandAssets.pastoralBanner) {
    try {
      doc.addImage(brandAssets.pastoralBanner, 'JPEG', 0, 0, PAGE_W, headerH);
    } catch {
      // fallback sólido
    }
  }
  doc.setFillColor(...COLORS.crimson);
  doc.rect(0, headerH, PAGE_W, 2, 'F');

  // Selo oficial com a logo transparente "im" em alta resolução
  if (brandAssets.logo?.dataUrl) {
    try {
      const badgeW = 42;
      const badgeH = 15;
      const badgeX = PAGE_W - MARGIN_X - badgeW;
      const badgeY = 14;
      doc.setFillColor(...COLORS.bgSoft);
      doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 2.2, 2.2, 'F');
      doc.setFillColor(...COLORS.crimson);
      doc.rect(badgeX + 2.5, badgeY + badgeH - 1.1, badgeW - 5, 0.7, 'F');

      const padX = 3;
      const padY = 2.2;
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
      // fallback silencioso
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...COLORS.amber);
  doc.text('IGREJA CRISTÃ MARANATA  |  ACOMPANHAMENTO INDIVIDUAL', MARGIN_X, 12.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18.5);
  doc.setTextColor(...COLORS.white);
  doc.text(safeText(worker.name), MARGIN_X, 23);

  // Selo de cargo
  doc.setFillColor(...COLORS.primaryMid);
  const roleText = safeText(worker.roleLabel.toUpperCase());
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  const roleW = Math.max(20, doc.getTextWidth(roleText) + 6);
  doc.roundedRect(MARGIN_X, 26.2, roleW, 5.2, 1.3, 1.3, 'F');
  doc.setTextColor(...COLORS.white);
  doc.text(roleText, MARGIN_X + roleW / 2, 29.8, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(224, 235, 237);
  doc.text(
    safeText(`${churchTitle}  |  Período: ${periodLabel}`),
    MARGIN_X,
    38.2
  );

  let y = headerH + 8;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > BOTTOM_LIMIT) {
      doc.addPage();
      y = 18;
    }
  };

  const drawSectionBar = (numLabel: string, title: string, rightNote?: string) => {
    ensureSpace(14);
    doc.setFillColor(...COLORS.primary);
    doc.roundedRect(MARGIN_X, y, 7, 6.6, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.white);
    doc.text(numLabel, MARGIN_X + 3.5, y + 4.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(safeText(title), MARGIN_X + 9.5, y + 4.6);

    if (rightNote) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(...COLORS.slate);
      doc.text(safeText(rightNote), PAGE_W - MARGIN_X, y + 4.5, { align: 'right' });
    }

    y += 8.2;
    doc.setDrawColor(...COLORS.crimson);
    doc.setLineWidth(0.45);
    doc.line(MARGIN_X, y, MARGIN_X + CONTENT_W, y);
    y += 3.5;
  };

  const drawKpiRow = (
    cards: { label: string; value: string; sub: string; accent: RGB }[],
    cardH = 17.5
  ) => {
    const gap = 2.8;
    const cardW = (CONTENT_W - gap * (cards.length - 1)) / cards.length;
    ensureSpace(cardH + 4);
    cards.forEach((c, idx) => {
      const cx = MARGIN_X + idx * (cardW + gap);
      doc.setFillColor(...COLORS.bgSoft);
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.26);
      doc.roundedRect(cx, y, cardW, cardH, 1.8, 1.8, 'FD');

      doc.setFillColor(...c.accent);
      doc.rect(cx, y + 2, 1.4, cardH - 4, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.9);
      doc.setTextColor(...COLORS.slate);
      doc.text(safeText(c.label.toUpperCase()), cx + 3.8, y + 4.6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...COLORS.navy);
      doc.text(safeText(c.value), cx + 3.8, y + 10.6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...COLORS.slate);
      const line = doc.splitTextToSize(safeText(c.sub), cardW - 5.5)[0] || '';
      doc.text(line, cx + 3.8, y + 14.8);
    });
    y += cardH + 4;
  };

  let secIdx = 1;
  const nextSec = () => String(secIdx++).padStart(2, '0');

  // ======================== PARTE 1: PANORAMA DA IGREJA (FREQUÊNCIA) ========================
  if (sections.includeChurchAttendance) {
    drawSectionBar(
      nextSec(),
      'Panorama Geral da Igreja (Frequência)',
      'Visão geral sem comparação entre obreiros'
    );

    const att = reportData.attendance;
    const avgBase = Math.max(1, att.avgMembers + att.avgVisitors);
    const prevDiff = reportData.previousPeriodComparison?.avgDiffPercent;
    const prevText =
      typeof prevDiff === 'number'
        ? ` (${prevDiff > 0 ? '+' : ''}${prevDiff}% vs anterior)`
        : '';

    const churchCards: { label: string; value: string; sub: string; accent: RGB }[] = [
      {
        label: 'Cultos no Período',
        value: String(reportData.totalServices),
        sub: `${reportData.servicesWithAttendance} com presença (${pctOf(
          reportData.servicesWithAttendance,
          reportData.totalServices
        )}%)`,
        accent: COLORS.primary,
      },
      {
        label: 'Média por Culto',
        value: reportData.servicesWithAttendance > 0 ? String(att.avgTotal) : '-',
        sub:
          reportData.servicesWithAttendance > 0
            ? `Presentes por culto${prevText}`
            : 'Sem presença lançada',
        accent: COLORS.emeraldDark,
      },
      {
        label: 'Membros / Visitantes',
        value:
          reportData.servicesWithAttendance > 0
            ? `${att.avgMembers} (${pctOf(att.avgMembers, avgBase)}%)`
            : '-',
        sub:
          reportData.servicesWithAttendance > 0
            ? `Visitantes: ${att.avgVisitors} (${pctOf(att.avgVisitors, avgBase)}%)`
            : '—',
        accent: COLORS.blue,
      },
    ];

    if (sections.includeChurchGifts) {
      const sg = reportData.spiritualGifts;
      churchCards.push({
        label: 'Dons Espirituais',
        value:
          sg.informedCount > 0
            ? `${sg.withGiftsCount}/${sg.informedCount} (${sg.percentWithGifts}%)`
            : '-',
        sub:
          sg.informedCount > 0
            ? `${sg.totalGiftsCount} dons registrados`
            : 'Sem registros no período',
        accent: COLORS.violet,
      });
    }

    drawKpiRow(churchCards, 17);

    // Gráfico mensal compacto de frequência
    if (sections.includeChurchMonthly && reportData.attendance.byMonth.length > 1) {
      const months = reportData.attendance.byMonth.slice(-12);
      const maxVal = Math.max(1, ...months.map((m) => m.avgTotal));
      const boxH = 27;
      ensureSpace(boxH + 4);
      doc.setFillColor(...COLORS.bgAlt);
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.24);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 1.8, 1.8, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(...COLORS.navy);
      doc.text('Evolução mensal da média de presentes', MARGIN_X + 4, y + 4.4);

      const plotX = MARGIN_X + 5;
      const plotW = CONTENT_W - 10;
      const baseLineY = y + 21.5;
      const maxBarH = 13;
      const slotW = plotW / months.length;
      const barW = Math.min(10, slotW * 0.56);

      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.22);
      doc.line(plotX, baseLineY, plotX + plotW, baseLineY);

      months.forEach((m, i) => {
        const cx = plotX + i * slotW + slotW / 2;
        const bh = m.avgTotal > 0 ? Math.max(1.2, (m.avgTotal / maxVal) * maxBarH) : 0;
        if (bh > 0) {
          doc.setFillColor(...COLORS.primary);
          doc.roundedRect(cx - barW / 2, baseLineY - bh, barW, bh, 0.8, 0.8, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(5.5);
          doc.setTextColor(...COLORS.navy);
          doc.text(String(m.avgTotal), cx, baseLineY - bh - 1, { align: 'center' });
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.6);
        doc.setTextColor(...COLORS.slate);
        doc.text(safeText(m.shortLabel), cx, baseLineY + 3.4, { align: 'center' });
      });

      y += boxH + 4.5;
    }
  }

  // ======================== PARTE 2: ATUAÇÃO INDIVIDUAL ========================
  drawSectionBar(
    nextSec(),
    'Sua Atuação Individual no Período',
    'Porcentagens calculadas apenas sobre os seus próprios números'
  );

  drawKpiRow(
    [
      {
        label: 'Total de Atuações',
        value: String(metrics.totalActs),
        sub: sections.includePropheticInWorker
          ? 'Portão, Louvor, Palavra e Profético'
          : 'Portão, Louvor e Palavra',
        accent: COLORS.primary,
      },
      {
        label: 'Cultos Servidos',
        value: `${metrics.effectiveDistinctServices} (${metrics.serviceParticipationPct}%)`,
        sub: `De ${reportData.totalServices} culto(s) no período`,
        accent: COLORS.emeraldDark,
      },
      {
        label: 'Última Atuação',
        value: worker.lastDateInFullHistory
          ? formatBrDate(worker.lastDateInFullHistory)
          : 'Sem registro',
        sub:
          worker.daysSinceLast !== null && worker.daysSinceLast !== undefined
            ? worker.daysSinceLast === 0
              ? 'Registrada hoje'
              : `Há ${worker.daysSinceLast} dia(s)`
            : 'Nenhuma data encontrada',
        accent: COLORS.amberDark,
      },
    ],
    17.5
  );

  // Barras / Cards de divisão por função (número real + % sobre o total próprio)
  ensureSpace(22);
  const roleGap = 2.8;
  const roleCardW = (CONTENT_W - roleGap * (metrics.roles.length - 1)) / metrics.roles.length;
  const roleCardH = 19;
  const roleColorMap: Record<string, RGB> = {
    gate: COLORS.blue,
    praise: COLORS.emerald,
    word: COLORS.amber,
    propheticMeeting: COLORS.cyan,
  };

  metrics.roles.forEach((role, idx) => {
    const rx = MARGIN_X + idx * (roleCardW + roleGap);
    const col = roleColorMap[role.key] || COLORS.primary;
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.26);
    doc.roundedRect(rx, y, roleCardW, roleCardH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLORS.slate);
    doc.text(safeText(role.label.toUpperCase()), rx + 3.4, y + 4.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.navy);
    doc.text(`${role.count}`, rx + 3.4, y + 11.4);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...col);
    doc.text(`${role.pct}%`, rx + roleCardW - 3.4, y + 11.2, { align: 'right' });

    // Barra de progresso proporcional
    const bx = rx + 3.4;
    const by = y + 14;
    const bw = roleCardW - 6.8;
    doc.setFillColor(230, 234, 235);
    doc.roundedRect(bx, by, bw, 2.3, 1, 1, 'F');
    const fw = role.pct > 0 ? Math.max(1.2, (role.pct / 100) * bw) : 0;
    if (fw > 0) {
      doc.setFillColor(...col);
      doc.roundedRect(bx, by, fw, 2.3, 1, 1, 'F');
    }
  });
  y += roleCardH + 5;

  // Gráfico por dia da semana e função + livros bíblicos lado a lado (quando ambos ativos!)
  const hasScriptures = sections.includeScriptures && metrics.scriptureBooks.length > 0;
  const showDayMap = sections.includeDayMap;

  if (showDayMap || hasScriptures) {
    const blockH = 44;
    ensureSpace(blockH + 4);

    const dayBoxW = hasScriptures ? CONTENT_W * 0.65 : CONTENT_W;
    const scrBoxX = MARGIN_X + dayBoxW + 3.5;
    const scrBoxW = CONTENT_W - dayBoxW - 3.5;

    if (showDayMap) {
      doc.setFillColor(...COLORS.bgSoft);
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.25);
      doc.roundedRect(MARGIN_X, y, dayBoxW, blockH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(...COLORS.navy);
      doc.text('Distribuição por dia da semana e função', MARGIN_X + 4, y + 5.2);

      // Legenda compacta
      let legX = MARGIN_X + 4;
      const legY = y + 9.2;
      metrics.roles.forEach((r) => {
        const col = roleColorMap[r.key] || COLORS.primary;
        doc.setFillColor(...col);
        doc.rect(legX, legY - 2, 2.3, 2.3, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.7);
        doc.setTextColor(...COLORS.slate);
        const lbl = safeText(r.label === 'Culto Profético' ? 'Profético' : r.label);
        doc.text(lbl, legX + 3.1, legY);
        legX += doc.getTextWidth(lbl) + 6.5;
      });

      const days = metrics.byDay;
      const maxDay = Math.max(1, ...days.map((d) => d.total));
      const chartX = MARGIN_X + 5;
      const chartW = dayBoxW - 10;
      const baseLine = y + 34.5;
      const maxH = 19;
      const slot = chartW / Math.max(1, days.length);
      const colW = Math.min(11, slot * 0.56);

      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.25);
      doc.line(chartX, baseLine, chartX + chartW, baseLine);

      days.forEach((d, idx) => {
        const cx = chartX + idx * slot + slot / 2;
        if (d.total > 0) {
          const totalH = Math.max(2.6, (d.total / maxDay) * maxH);
          let curY = baseLine;
          const segments: { val: number; col: RGB }[] = [
            { val: d.gate, col: COLORS.blue },
            { val: d.praise, col: COLORS.emerald },
            { val: d.word, col: COLORS.amber },
            { val: d.propheticMeeting, col: COLORS.cyan },
          ];
          segments.forEach((seg) => {
            if (seg.val <= 0) return;
            const sh = (seg.val / d.total) * totalH;
            doc.setFillColor(...seg.col);
            doc.rect(cx - colW / 2, curY - sh, colW, sh, 'F');
            curY -= sh;
          });
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(5.9);
          doc.setTextColor(...COLORS.navy);
          doc.text(String(d.total), cx, curY - 1.1, { align: 'center' });
        } else {
          doc.setFillColor(225, 229, 230);
          doc.rect(cx - colW / 2, baseLine - 0.8, colW, 0.8, 'F');
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.9);
        doc.setTextColor(...COLORS.slateDark);
        doc.text(safeText(d.shortLabel), cx, baseLine + 3.6, { align: 'center' });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.2);
        doc.setTextColor(...COLORS.slate);
        doc.text(`${d.pctOfSelf}%`, cx, baseLine + 6.9, { align: 'center' });
      });
    }

    if (hasScriptures) {
      const bx = showDayMap ? scrBoxX : MARGIN_X;
      const bw = showDayMap ? scrBoxW : CONTENT_W;
      doc.setFillColor(...COLORS.bgSoft);
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.25);
      doc.roundedRect(bx, y, bw, blockH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(...COLORS.navy);
      doc.text('Livros bíblicos mais lidos', bx + 4, y + 5.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.9);
      doc.setTextColor(...COLORS.slate);
      doc.text(
        `${metrics.scripturesTotal} leitura(s) registrada(s)`,
        bx + 4,
        y + 9
      );

      let sy = y + 14.5;
      metrics.scriptureBooks.slice(0, 4).forEach((book) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(...COLORS.slateDark);
        doc.text(safeText(book.book), bx + 4, sy);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.6);
        doc.setTextColor(...COLORS.primary);
        doc.text(`${book.count}x (${book.pct}%)`, bx + bw - 4, sy, {
          align: 'right',
        });

        doc.setFillColor(225, 229, 230);
        doc.roundedRect(bx + 4, sy + 1.4, bw - 8, 1.9, 0.8, 0.8, 'F');
        const fw = Math.max(1.2, (Math.min(100, book.pct) / 100) * (bw - 8));
        doc.setFillColor(...COLORS.amber);
        doc.roundedRect(bx + 4, sy + 1.4, fw, 1.9, 0.8, 0.8, 'F');
        sy += 7.2;
      });
    }

    y += blockH + 5;
  }

  // ======================== ANÁLISE INDIVIDUAL E REFLEXÃO ========================
  if (sections.includeAnalysis) {
    const items: { label: string; text: string; accent: RGB }[] = [
      {
        label: 'ONDE MAIS SERVIU',
        text: reflection.whereServedMost,
        accent: COLORS.primary,
      },
      {
        label: 'OPORTUNIDADES DE EQUILÍBRIO',
        text: reflection.balanceOpportunities,
        accent: COLORS.amberDark,
      },
      {
        label: 'REFLEXÃO / PRÓXIMO PASSO',
        text: reflection.reflection,
        accent: COLORS.emeraldDark,
      },
    ];

    const boxPadding = 4.2;
    let totalTextH = 10;
    const prepared = items.map((item) => {
      const lines = doc.splitTextToSize(safeText(item.text), CONTENT_W - 14);
      const itemH = 4 + lines.length * 3.7 + 2.4;
      totalTextH += itemH;
      return { ...item, lines, itemH };
    });

    ensureSpace(totalTextH + 4);
    doc.setFillColor(...COLORS.bgTeal);
    doc.setDrawColor(195, 212, 216);
    doc.setLineWidth(0.28);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, totalTextH, 2.2, 2.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.navy);
    doc.text('Análise Individual e Reflexão', MARGIN_X + boxPadding, y + 5.6);

    let iy = y + 9.2;
    prepared.forEach((p) => {
      doc.setFillColor(...p.accent);
      doc.rect(MARGIN_X + boxPadding, iy + 0.5, 1.3, p.itemH - 2.6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...p.accent);
      doc.text(p.label, MARGIN_X + boxPadding + 3.4, iy + 2.6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(...COLORS.slateDark);
      doc.text(p.lines, MARGIN_X + boxPadding + 3.4, iy + 6.1);
      iy += p.itemH;
    });

    y += totalTextH + 5;
  }

  // ======================== OBSERVAÇÃO INDIVIDUAL E ASSINATURA ========================
  if (sections.includeNotesAndSignature) {
    const cleanNote = customNote?.trim() || '';
    if (cleanNote) {
      const noteLines = doc.splitTextToSize(safeText(cleanNote), CONTENT_W - 10);
      const noteH = 10 + noteLines.length * 3.9;
      ensureSpace(noteH + 5);
      doc.setFillColor(...COLORS.amberBg);
      doc.setDrawColor(246, 216, 150);
      doc.setLineWidth(0.25);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, noteH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...COLORS.amberDark);
      doc.text('MENSAGEM / OBSERVAÇÃO PASTORAL', MARGIN_X + 4.5, y + 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.9);
      doc.setTextColor(...COLORS.slateDark);
      doc.text(noteLines, MARGIN_X + 4.5, y + 9.2);
      y += noteH + 6;
    }

    ensureSpace(22);
    y = Math.max(y + 4, PAGE_H - 36);
    if (y > BOTTOM_LIMIT - 12) {
      doc.addPage();
      y = 26;
    }
    const sigW = (CONTENT_W - 22) / 2;
    doc.setDrawColor(...COLORS.slateLight);
    doc.setLineWidth(0.32);
    doc.line(MARGIN_X, y + 8, MARGIN_X + sigW, y + 8);
    doc.line(PAGE_W - MARGIN_X - sigW, y + 8, PAGE_W - MARGIN_X, y + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(
      safeText(preparedBy?.trim() || 'Pastor / Responsável'),
      MARGIN_X + sigW / 2,
      y + 12.2,
      { align: 'center' }
    );
    doc.text(
      safeText(worker.name),
      PAGE_W - MARGIN_X - sigW / 2,
      y + 12.2,
      { align: 'center' }
    );
  }

  // ======================== RODAPÉ ========================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, PAGE_H - 11.5, PAGE_W - MARGIN_X, PAGE_H - 11.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLORS.slateLight);
    doc.text(
      safeText(
        `${churchTitle}  |  Individual: ${worker.name}  |  Emitido em ${generatedLabel}  |  v${APP_VERSION} - ${DEVELOPER_INFO.name}`
      ),
      MARGIN_X,
      PAGE_H - 7.2
    );
    doc.text(`Página ${p} de ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 7.2, {
      align: 'right',
    });
  }

  const fileName = `atuacao_${slugifyFileName(worker.name)}_${slugifyFileName(
    periodLabel
  )}.pdf`;
  return { doc, fileName };
};

export interface GenerateIndividualZipParams {
  reportData: PastoralReportData;
  workers: WorkerReportRow[];
  sections: IndividualReportSections;
  workerNotes: Record<string, string>;
  preparedBy?: string;
  onProgress?: (current: number, total: number, workerName: string) => void;
}

export const generateIndividualWorkersZip = async ({
  reportData,
  workers,
  sections,
  workerNotes,
  preparedBy,
  onProgress,
}: GenerateIndividualZipParams): Promise<{ blob: Blob; fileName: string }> => {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (let i = 0; i < workers.length; i++) {
    const worker = workers[i];
    onProgress?.(i + 1, workers.length, worker.name);

    const { doc, fileName } = await generateIndividualWorkerPdf({
      reportData,
      worker,
      sections,
      customNote: workerNotes[worker.name] || '',
      preparedBy,
    });

    // Garante nomes únicos no ZIP caso haja homônimos
    let uniqueName = fileName;
    const count = usedNames.get(fileName) || 0;
    if (count > 0) {
      uniqueName = fileName.replace(/\.pdf$/i, `_${count + 1}.pdf`);
    }
    usedNames.set(fileName, count + 1);

    const arrayBuffer = doc.output('arraybuffer');
    zip.file(uniqueName, arrayBuffer);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const zipFileName = `relatorios_individuais_${slugifyFileName(
    reportData.options.periodLabel
  )}.zip`;
  return { blob, fileName: zipFileName };
};
