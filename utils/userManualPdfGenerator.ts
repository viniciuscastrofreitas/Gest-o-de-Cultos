import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { APP_VERSION, DEVELOPER_INFO } from './appInfo';
import { loadPdfBrandAssets } from './pdfBrandAssets';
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
  ManualTabGuideData,
} from './userManualContent';

export interface UserManualPdfOptions {
  totalServices?: number;
  totalSongs2018?: number;
  totalSongs2027?: number;
  totalWorkers?: number;
  generatedAt?: Date;
}

type RGB = [number, number, number];

const COLORS = {
  navy: [33, 61, 68] as RGB,           // #213d44 (petróleo profundo)
  navyLight: [41, 78, 86] as RGB,      // #294e56 (oceano do mapa)
  slateDark: [27, 51, 57] as RGB,
  slate: [71, 85, 105] as RGB,
  slateMuted: [100, 116, 139] as RGB,
  slateLight: [148, 163, 184] as RGB,
  border: [220, 224, 221] as RGB,
  bgSoft: [248, 247, 243] as RGB,      // #f8f7f3
  bgIndigo: [232, 240, 242] as RGB,
  indigo: [44, 82, 91] as RGB,         // #2c525b (mapa-múndi)
  indigoMid: [48, 89, 96] as RGB,      // #305960
  indigoBright: [63, 118, 128] as RGB, // #3f7680
  crimson: [180, 25, 38] as RGB,       // #b41926
  emerald: [4, 120, 87] as RGB,
  emeraldBright: [16, 185, 129] as RGB,
  emeraldBg: [236, 253, 245] as RGB,
  amber: [180, 83, 9] as RGB,
  amberBright: [245, 158, 11] as RGB,
  amberBg: [255, 251, 235] as RGB,
  rose: [190, 18, 60] as RGB,
  roseBg: [255, 241, 242] as RGB,
  violet: [109, 40, 217] as RGB,
  violetBg: [245, 243, 255] as RGB,
  sky: [3, 105, 161] as RGB,
  skyBg: [240, 249, 255] as RGB,
  white: [255, 255, 255] as RGB,
};

const ACCENT_MAP: Record<ManualAccentKey, { color: RGB; bg: RGB }> = {
  indigo: { color: COLORS.indigo, bg: COLORS.bgIndigo },
  emerald: { color: COLORS.emerald, bg: COLORS.emeraldBg },
  amber: { color: COLORS.amber, bg: COLORS.amberBg },
  rose: { color: COLORS.rose, bg: COLORS.roseBg },
  violet: { color: COLORS.violet, bg: COLORS.violetBg },
  sky: { color: COLORS.sky, bg: COLORS.skyBg },
};

/** Remove caracteres fora do Latin-1 suportado pela fonte Helvetica nativa do jsPDF */
const safeText = (text: string | number | null | undefined): string => {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
};

const getLastTableY = (doc: jsPDF, fallback: number): number => {
  const anyDoc = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return typeof anyDoc.lastAutoTable?.finalY === 'number'
    ? anyDoc.lastAutoTable.finalY
    : fallback;
};

interface TocEntry {
  num: string;
  title: string;
  subtitle: string;
  page: number;
}

interface TabGuideData extends Omit<ManualTabGuideData, 'accent'> {
  accent: RGB;
  accentBg: RGB;
}

export const generateUserManualPdf = async (
  options: UserManualPdfOptions = {}
): Promise<{ doc: jsPDF; fileName: string }> => {
  const brandAssets = await loadPdfBrandAssets();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const PAGE_W = doc.internal.pageSize.getWidth();
  const PAGE_H = doc.internal.pageSize.getHeight();
  const MARGIN_X = 14;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const TOP_Y = 20;
  const BOTTOM_LIMIT = PAGE_H - 18;

  const now = options.generatedAt || new Date();
  const dateLabel = `${String(now.getDate()).padStart(2, '0')}/${String(
    now.getMonth() + 1
  ).padStart(2, '0')}/${now.getFullYear()}`;

  let y = TOP_Y;
  const tocEntries: TocEntry[] = [];

  const getCurrentPage = (): number => doc.getNumberOfPages();

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > BOTTOM_LIMIT) {
      doc.addPage();
      y = TOP_Y;
    }
  };

  const drawSectionHeader = (num: string, title: string, subtitle?: string) => {
    doc.setFillColor(...COLORS.indigo);
    doc.roundedRect(MARGIN_X, y, 9.5, 8.8, 1.8, 1.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.white);
    doc.text(num, MARGIN_X + 4.75, y + 6.0, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(safeText(title), MARGIN_X + 12.5, y + 6.0);

    y += 10.8;
    doc.setDrawColor(...COLORS.crimson);
    doc.setLineWidth(0.65);
    doc.line(MARGIN_X, y, MARGIN_X + CONTENT_W, y);
    y += 3.5;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(...COLORS.slate);
      const lines = doc.splitTextToSize(safeText(subtitle), CONTENT_W);
      doc.text(lines, MARGIN_X, y);
      y += lines.length * 4 + 2.5;
    }
  };

  const registerChapter = (
    num: string,
    title: string,
    subtitle: string,
    minSpace = 36
  ) => {
    ensureSpace(minSpace);
    tocEntries.push({
      num,
      title,
      subtitle,
      page: getCurrentPage(),
    });
    drawSectionHeader(num, title, subtitle);
  };

  const drawArrowRight = (x1: number, x2: number, cy: number, color: RGB) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(0.5);
    doc.line(x1, cy, x2 - 1.3, cy);
    doc.setFillColor(...color);
    doc.triangle(x2, cy, x2 - 2.1, cy - 1.15, x2 - 2.1, cy + 1.15, 'F');
  };

  // =========================================================================
  // PÁGINA 1: CAPA EDITORIAL + SUMÁRIO DINÂMICO
  // =========================================================================
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, PAGE_W, 134, 'F');

  if (brandAssets.manualBanner) {
    try {
      doc.addImage(brandAssets.manualBanner, 'JPEG', 0, 0, PAGE_W, 134);
    } catch {
      doc.setFillColor(41, 78, 86);
      doc.circle(PAGE_W - 18, 28, 42, 'F');
      doc.setFillColor(48, 89, 96);
      doc.circle(PAGE_W - 6, 118, 30, 'F');
    }
  } else {
    doc.setFillColor(41, 78, 86);
    doc.circle(PAGE_W - 18, 28, 42, 'F');
    doc.setFillColor(48, 89, 96);
    doc.circle(PAGE_W - 6, 118, 30, 'F');
  }

  // Barra vertical carmesim oficial
  doc.setFillColor(...COLORS.crimson);
  doc.rect(MARGIN_X, 24, 3.2, 74, 'F');

  // Selo oficial com a logo transparente
  if (brandAssets.logo?.dataUrl) {
    try {
      const badgeW = 46;
      const badgeH = 17;
      const badgeX = PAGE_W - MARGIN_X - badgeW;
      const badgeY = 23.5;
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
      // Fallback silencioso
    }
  }

  // Selo superior
  doc.setFillColor(...COLORS.indigo);
  doc.roundedRect(MARGIN_X + 8.5, 25, 76, 7.2, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLORS.white);
  doc.text('GUIA COMPLETO - OFFLINE-FIRST & NUVEM', MARGIN_X + 46.5, 29.8, {
    align: 'center',
  });

  // Identificação neutra do aplicativo (sem nome de igreja específica)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.amberBright);
  doc.text('GUIA OFICIAL DO APLICATIVO', MARGIN_X + 8.5, 42);

  // Título principal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(31);
  doc.setTextColor(...COLORS.white);
  doc.text('Manual do Usuário', MARGIN_X + 8.5, 58);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(198, 222, 226);
  doc.text('Aplicativo Gestão de Culto', MARGIN_X + 8.5, 67.5);

  // Subtítulo descritivo
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(228, 236, 238);
  const coverSubLines = doc.splitTextToSize(
    safeText(
      'Referência completa e contínua para secretários, regentes e obreiros: instalação, conta na nuvem, registro de cultos, louvores, escalas, relatórios pastorais e segurança dos dados.'
    ),
    CONTENT_W - 22
  );
  doc.text(coverSubLines, MARGIN_X + 8.5, 79);

  // Faixa de resumo rápido na capa
  doc.setFillColor(23, 44, 49);
  doc.roundedRect(MARGIN_X + 8.5, 106, CONTENT_W - 16, 15, 2.5, 2.5, 'F');
  const coverStats: { label: string; value: string }[] = [
    { label: 'EDIÇÃO ATUAL', value: `v${APP_VERSION}` },
    { label: 'MÓDULOS', value: '13 abas' },
    { label: 'ACESSO', value: 'Offline + Nuvem' },
    { label: 'EMISSÃO', value: dateLabel },
  ];
  const statW = (CONTENT_W - 16) / coverStats.length;
  coverStats.forEach((st, idx) => {
    const sx = MARGIN_X + 8.5 + idx * statW;
    if (idx > 0) {
      doc.setDrawColor(63, 118, 128);
      doc.setLineWidth(0.3);
      doc.line(sx, 109, sx, 118);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(178, 207, 212);
    doc.text(st.label, sx + statW / 2, 111.3, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...COLORS.white);
    doc.text(st.value, sx + statW / 2, 117.2, { align: 'center' });
  });

  // Filete carmesim
  doc.setFillColor(...COLORS.crimson);
  doc.rect(0, 134, PAGE_W, 1.8, 'F');

  // Espaço do Sumário Dinâmico (preenchido ao final com páginas reais)
  const tocStartY = 146;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.navy);
  doc.text('SUMÁRIO DO MANUAL', MARGIN_X, tocStartY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.slateMuted);
  doc.text('Todo o funcionamento do aplicativo organizado em sete capítulos diretos.', MARGIN_X, tocStartY + 5);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.4);
  doc.line(MARGIN_X, tocStartY + 8, MARGIN_X + CONTENT_W, tocStartY + 8);

  // Nota institucional no rodapé da capa
  const welcomeY = 260;
  doc.setFillColor(...COLORS.bgIndigo);
  doc.roundedRect(MARGIN_X, welcomeY, CONTENT_W, 21, 3, 3, 'F');
  doc.setFillColor(...COLORS.indigo);
  doc.rect(MARGIN_X, welcomeY, 2.5, 21, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.indigo);
  doc.text('COMO USAR ESTE MANUAL', MARGIN_X + 6.5, welcomeY + 6.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.7);
  doc.setTextColor(...COLORS.slateDark);
  const welcomeText = doc.splitTextToSize(
    safeText(
      `Este guia reflete o funcionamento integral do aplicativo na edição v${APP_VERSION}, pronto para consulta no celular, computador ou impressão. Desenvolvido por ${DEVELOPER_INFO.name} | ${DEVELOPER_INFO.email} | WhatsApp: ${DEVELOPER_INFO.phoneDisplay}.`
    ),
    CONTENT_W - 12
  );
  doc.text(welcomeText, MARGIN_X + 6.5, welcomeY + 11.4);

  // =========================================================================
  // CAPÍTULO 01 - VISÃO GERAL E COMO FUNCIONA
  // =========================================================================
  doc.addPage();
  y = TOP_Y;

  registerChapter(
    MANUAL_CHAPTERS[0].id,
    MANUAL_CHAPTERS[0].title,
    MANUAL_CHAPTERS[0].subtitle
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.1);
  doc.setTextColor(...COLORS.slateDark);
  const introLines = doc.splitTextToSize(safeText(MANUAL_INTRO_TEXT), CONTENT_W);
  doc.text(introLines, MARGIN_X, y);
  y += introLines.length * 4.3 + 4;

  // 4 pilares em grade 2x2
  const pillars = MANUAL_PILLARS.map((p) => ({
    title: p.title,
    desc: p.desc,
    color: ACCENT_MAP[p.accent].color,
    bg: ACCENT_MAP[p.accent].bg,
  }));
  const pGap = 4;
  const pW = (CONTENT_W - pGap) / 2;
  const pH = 22.5;
  pillars.forEach((p, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const px = MARGIN_X + col * (pW + pGap);
    const py = y + row * (pH + 3.5);
    doc.setFillColor(...p.bg);
    doc.roundedRect(px, py, pW, pH, 2.5, 2.5, 'F');
    doc.setFillColor(...p.color);
    doc.roundedRect(px, py, 2.4, pH, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.7);
    doc.setTextColor(...p.color);
    doc.text(safeText(p.title), px + 5.5, py + 6.8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slateDark);
    const lines = doc.splitTextToSize(safeText(p.desc), pW - 9);
    doc.text(lines, px + 5.5, py + 11.7);
  });
  y += pH * 2 + 10;

  // Diagrama: Fluxo Offline-First + Nuvem
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...COLORS.navy);
  doc.text('FLUXO DE SEGURANÇA DOS DADOS (OFFLINE + NUVEM)', MARGIN_X, y);
  y += 4;

  const boxH = 24;
  doc.setFillColor(...COLORS.bgSoft);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH + 8, 3, 3, 'FD');

  const flowSteps = MANUAL_FLOW_STEPS.map((st) => ({
    ...st,
    color: st.accent === 'indigo' ? COLORS.indigoMid : ACCENT_MAP[st.accent].color,
  }));
  const fGap = 5.5;
  const fW = (CONTENT_W - 8 - fGap * 3) / 4;
  const fy = y + 4;
  flowSteps.forEach((st, idx) => {
    const fx = MARGIN_X + 4 + idx * (fW + fGap);
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...st.color);
    doc.setLineWidth(0.5);
    doc.roundedRect(fx, fy, fW, boxH, 2.2, 2.2, 'FD');

    doc.setFillColor(...st.color);
    doc.circle(fx + fW / 2, fy + 6.2, 3.3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.white);
    doc.text(st.step, fx + fW / 2, fy + 7.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.navy);
    doc.text(st.title, fx + fW / 2, fy + 13.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...COLORS.slate);
    doc.text(st.sub.split('\n'), fx + fW / 2, fy + 17.6, { align: 'center' });

    if (idx < flowSteps.length - 1) {
      drawArrowRight(fx + fW + 0.6, fx + fW + fGap - 0.6, fy + boxH / 2, COLORS.slateLight);
    }
  });
  y += boxH + 13;

  // Indicadores do topo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...COLORS.navy);
  doc.text('INDICADORES DO CABEÇALHO E SELETOR DE ANO', MARGIN_X, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['Indicador na Tela', 'Significado']],
    body: MANUAL_HEADER_INDICATORS.map(([k, v]) => [safeText(k), safeText(v)]),
    theme: 'grid',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.8, cellPadding: 2.5 },
    bodyStyles: { fontSize: 7.6, textColor: COLORS.slateDark, cellPadding: 2.2 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 52, textColor: COLORS.indigo },
      1: { cellWidth: CONTENT_W - 52 },
    },
  });
  y = getLastTableY(doc, y + 40) + 8;

  // =========================================================================
  // CAPÍTULO 02 - INSTALAÇÃO NO CELULAR E NO COMPUTADOR (PWA)
  // =========================================================================
  registerChapter(
    MANUAL_CHAPTERS[1].id,
    MANUAL_CHAPTERS[1].title,
    MANUAL_CHAPTERS[1].subtitle,
    92
  );

  const installCols = MANUAL_INSTALL_COLUMNS.map((col) => ({
    ...col,
    color: ACCENT_MAP[col.accent].color,
    bg: ACCENT_MAP[col.accent].bg,
  }));
  const iGap = 4;
  const iW = (CONTENT_W - iGap * 2) / 3;
  const iH = 66;
  installCols.forEach((col, idx) => {
    const cx = MARGIN_X + idx * (iW + iGap);
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...col.color);
    doc.setLineWidth(0.45);
    doc.roundedRect(cx, y, iW, iH, 2.5, 2.5, 'FD');

    doc.setFillColor(...col.bg);
    doc.roundedRect(cx + 0.5, y + 0.5, iW - 1, 13, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...col.color);
    doc.text(col.title, cx + iW / 2, y + 6.2, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(col.browser.toUpperCase(), cx + iW / 2, y + 10.7, { align: 'center' });

    let sy = y + 18;
    col.steps.forEach((step, sIdx) => {
      doc.setFillColor(...col.color);
      doc.circle(cx + 5.5, sy - 0.9, 2.3, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(...COLORS.white);
      doc.text(String(sIdx + 1), cx + 5.5, sy + 0.2, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.85);
      doc.setTextColor(...COLORS.slateDark);
      const sl = doc.splitTextToSize(safeText(step), iW - 11.5);
      doc.text(sl, cx + 9.2, sy);
      sy += sl.length * 3.15 + 2.0;
    });
  });
  y += iH + 5;

  doc.setFillColor(...COLORS.amberBg);
  doc.setDrawColor(...COLORS.amberBright);
  doc.setLineWidth(0.4);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 18, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.amber);
  doc.text('IMPORTANTE (WHATSAPP E PRIMEIRO ACESSO):', MARGIN_X + 4, y + 5.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.25);
  doc.setTextColor(...COLORS.slateDark);
  doc.text(safeText(MANUAL_INSTALL_NOTE), MARGIN_X + 4, y + 9.7, { maxWidth: CONTENT_W - 8 });
  y += 22;

  // =========================================================================
  // CAPÍTULO 03 - CONTA NA NUVEM, ACESSO GOOGLE E GESTÃO COMPARTILHADA
  // =========================================================================
  doc.addPage();
  y = TOP_Y;

  registerChapter(
    MANUAL_CHAPTERS[2].id,
    MANUAL_CHAPTERS[2].title,
    MANUAL_CHAPTERS[2].subtitle
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.0);
  doc.setTextColor(...COLORS.slateDark);
  const authIntro = doc.splitTextToSize(safeText(MANUAL_AUTH_INTRO), CONTENT_W);
  doc.text(authIntro, MARGIN_X, y);
  y += authIntro.length * 4.2 + 4;

  // Recomendação destacada: E-mail dedicado compartilhável
  doc.setFillColor(...COLORS.bgIndigo);
  doc.setDrawColor(...COLORS.indigo);
  doc.setLineWidth(0.45);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 19, 2.5, 2.5, 'FD');
  doc.setFillColor(...COLORS.indigo);
  doc.rect(MARGIN_X, y, 2.6, 19, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...COLORS.indigo);
  doc.text('RECOMENDAÇÃO: USE UM E-MAIL PRÓPRIO DA EQUIPE', MARGIN_X + 6.5, y + 6.0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...COLORS.slateDark);
  const recText = doc.splitTextToSize(safeText(MANUAL_AUTH_RECOMMENDATION), CONTENT_W - 11);
  doc.text(recText, MARGIN_X + 6.5, y + 10.7);
  y += 23.5;

  // Tabela dos métodos de acesso
  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['Opção na Tela de Login', 'Como Funciona']],
    body: MANUAL_AUTH_METHODS.map(([k, v]) => [safeText(k), safeText(v)]),
    theme: 'grid',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.8, cellPadding: 2.6 },
    bodyStyles: { fontSize: 7.5, textColor: COLORS.slateDark, cellPadding: 2.4 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, textColor: COLORS.indigo },
      1: { cellWidth: CONTENT_W - 50 },
    },
  });
  y = getLastTableY(doc, y + 52) + 6;

  // Bloco de privacidade resumida
  doc.setFillColor(...COLORS.bgSoft);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 18.5, 2.2, 2.2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(...COLORS.navy);
  doc.text('PRIVACIDADE, SEGURANÇA E EXIGÊNCIAS LEGAIS', MARGIN_X + 5, y + 5.8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...COLORS.slate);
  const privLines = doc.splitTextToSize(safeText(MANUAL_PRIVACY_NOTE), CONTENT_W - 10);
  doc.text(privLines, MARGIN_X + 5, y + 10.4);
  y += 25;

  // =========================================================================
  // CAPÍTULO 04 - MAPA RÁPIDO DAS 13 ABAS E ROTINA
  // =========================================================================
  registerChapter(
    MANUAL_CHAPTERS[3].id,
    MANUAL_CHAPTERS[3].title,
    MANUAL_CHAPTERS[3].subtitle,
    80
  );

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['#', 'Aba do Menu', 'Grupo', 'Finalidade Principal']],
    body: MANUAL_TABS_OVERVIEW.map((r) => [r.num, safeText(r.name), safeText(r.group), safeText(r.purpose)]),
    theme: 'striped',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.8, cellPadding: 2.5 },
    bodyStyles: { fontSize: 7.4, textColor: COLORS.slateDark, cellPadding: 2.2 },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center', fontStyle: 'bold', textColor: COLORS.indigo },
      1: { cellWidth: 42, fontStyle: 'bold', textColor: COLORS.navy },
      2: { cellWidth: 22, halign: 'center', textColor: COLORS.slateMuted },
      3: { cellWidth: CONTENT_W - 73 },
    },
  });
  y = getLastTableY(doc, y + 76) + 6;

  // Legenda de grupos
  const catLegend: { label: string; desc: string; color: RGB; bg: RGB }[] = [
    { label: 'Dia a Dia (1-3)', desc: 'Registro semanal', color: COLORS.indigo, bg: COLORS.bgIndigo },
    { label: 'Louvores (4-8)', desc: 'Repertório e rodízio', color: COLORS.emerald, bg: COLORS.emeraldBg },
    { label: 'Equipe (9-11)', desc: 'Escala e cargos', color: COLORS.amber, bg: COLORS.amberBg },
    { label: 'Relat. & Sist. (12-13)', desc: 'Análises e segurança', color: COLORS.violet, bg: COLORS.violetBg },
  ];
  const clGap = 3;
  const clW = (CONTENT_W - clGap * 3) / 4;
  catLegend.forEach((c, idx) => {
    const cx = MARGIN_X + idx * (clW + clGap);
    doc.setFillColor(...c.bg);
    doc.roundedRect(cx, y, clW, 13.5, 2, 2, 'F');
    doc.setFillColor(...c.color);
    doc.roundedRect(cx, y, clW, 2, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...c.color);
    doc.text(c.label, cx + clW / 2, y + 6.8, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.4);
    doc.setTextColor(...COLORS.slate);
    doc.text(c.desc, cx + clW / 2, y + 10.8, { align: 'center' });
  });
  y += 19;

  // Rotina semanal e mensal
  ensureSpace(46);
  doc.setFillColor(...COLORS.bgSoft);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 42, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...COLORS.navy);
  doc.text('ROTINA SUGERIDA DE USO SEMANAL E MENSAL', MARGIN_X + 5, y + 6.8);

  const routine = MANUAL_ROUTINE.map((rt) => ({
    when: rt.when,
    action: rt.action,
    color: ACCENT_MAP[rt.accent].color,
  }));
  let ry = y + 12.8;
  routine.forEach((rt) => {
    doc.setFillColor(...rt.color);
    doc.circle(MARGIN_X + 7.5, ry - 0.9, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...rt.color);
    doc.text(`${rt.when}:`, MARGIN_X + 11.5, ry);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(safeText(rt.action), MARGIN_X + 41, ry, { maxWidth: CONTENT_W - 46 });
    ry += 5.7;
  });
  y += 48;

  // =========================================================================
  // CAPÍTULO 05 - GUIA DETALHADO DE CADA ABA (1 A 13)
  // =========================================================================
  doc.addPage();
  y = TOP_Y;

  registerChapter(
    MANUAL_CHAPTERS[4].id,
    MANUAL_CHAPTERS[4].title,
    MANUAL_CHAPTERS[4].subtitle
  );

  const tabGuides: TabGuideData[] = MANUAL_TAB_GUIDES.map((t) => ({
    ...t,
    accent: ACCENT_MAP[t.accent].color,
    accentBg: ACCENT_MAP[t.accent].bg,
  }));

  const drawInlineDiagram = (
    kind: NonNullable<TabGuideData['diagram']>,
    dx: number,
    dy: number,
    dw: number
  ): number => {
    if (kind === 'novoCulto') {
      const h = 11.5;
      const steps = ['1. Data/Tipo', '2. Hinos (+alerta)', '3. Escala/Alpendre', '4. Frequência', '5. Salvar'];
      const gap = 3;
      const bw = (dw - gap * (steps.length - 1)) / steps.length;
      steps.forEach((label, idx) => {
        const bx = dx + idx * (bw + gap);
        doc.setFillColor(...COLORS.white);
        doc.setDrawColor(...COLORS.indigoMid);
        doc.setLineWidth(0.35);
        doc.roundedRect(bx, dy, bw, h - 2.5, 1.6, 1.6, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.2);
        doc.setTextColor(...COLORS.indigo);
        doc.text(label, bx + bw / 2, dy + 5.7, { align: 'center' });
        if (idx < steps.length - 1) {
          drawArrowRight(bx + bw + 0.4, bx + bw + gap - 0.4, dy + (h - 2.5) / 2, COLORS.indigoMid);
        }
      });
      return h + 1;
    }

    if (kind === 'aprendizado') {
      const h = 12;
      const stages: { label: string; color: RGB; bg: RGB }[] = [
        { label: 'FILA', color: COLORS.rose, bg: COLORS.roseBg },
        { label: 'PRATICA', color: COLORS.amber, bg: COLORS.amberBg },
        { label: 'CORRIGIR', color: COLORS.violet, bg: COLORS.violetBg },
        { label: 'SABEMOS', color: COLORS.emerald, bg: COLORS.emeraldBg },
      ];
      const gap = 4.5;
      const bw = (dw - gap * 3) / 4;
      stages.forEach((st, idx) => {
        const bx = dx + idx * (bw + gap);
        doc.setFillColor(...st.bg);
        doc.setDrawColor(...st.color);
        doc.setLineWidth(0.4);
        doc.roundedRect(bx, dy, bw, h - 3, 1.8, 1.8, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(...st.color);
        doc.text(st.label, bx + bw / 2, dy + 5.7, { align: 'center' });
        if (idx < stages.length - 1) {
          drawArrowRight(bx + bw + 0.7, bx + bw + gap - 0.7, dy + (h - 3) / 2, COLORS.slateLight);
        }
      });
      return h + 1;
    }

    if (kind === 'repeticao') {
      const h = 15;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(...COLORS.slate);
      doc.text('FAIXAS DE REPETIÇÃO NO RELATÓRIO PASTORAL (SEM CLAMOR):', dx, dy + 2.8);
      const bands: { label: string; sub: string; pct: number; color: RGB }[] = [
        { label: '1x', sub: 'Único', pct: 0.34, color: COLORS.emeraldBright },
        { label: '2 a 4x', sub: 'Saudável', pct: 0.42, color: COLORS.indigoMid },
        { label: '5 a 7x', sub: 'Moderado', pct: 0.14, color: COLORS.amberBright },
        { label: '8 a 11x', sub: 'Atenção', pct: 0.06, color: [249, 115, 22] },
        { label: '12+x', sub: 'Alta', pct: 0.04, color: COLORS.rose },
      ];
      let bx = dx;
      bands.forEach((b) => {
        const bw = Math.max(8, dw * b.pct);
        doc.setFillColor(...b.color);
        doc.rect(bx, dy + 4.4, bw, 4.5, 'F');
        bx += bw;
      });
      const lgW = dw / bands.length;
      bands.forEach((b, idx) => {
        const lx = dx + idx * lgW;
        doc.setFillColor(...b.color);
        doc.rect(lx, dy + 10.6, 2.2, 2.2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.2);
        doc.setTextColor(...COLORS.navy);
        doc.text(`${b.label} (${b.sub})`, lx + 3.1, dy + 12.6);
      });
      return h + 1;
    }

    // cargos
    const h = 11.5;
    const roles: { label: string; color: RGB; bg: RGB }[] = [
      { label: 'PASTOR', color: COLORS.violet, bg: COLORS.violetBg },
      { label: 'UNGIDO', color: COLORS.indigo, bg: COLORS.bgIndigo },
      { label: 'DIÁCONO', color: COLORS.emerald, bg: COLORS.emeraldBg },
      { label: 'OBREIRO', color: COLORS.slateDark, bg: COLORS.bgSoft },
    ];
    const gap = 3.5;
    const bw = (dw - gap * 3) / 4;
    roles.forEach((rl, idx) => {
      const bx = dx + idx * (bw + gap);
      doc.setFillColor(...rl.bg);
      doc.setDrawColor(...rl.color);
      doc.setLineWidth(0.35);
      doc.roundedRect(bx, dy, bw, h - 2.5, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(...rl.color);
      doc.text(rl.label, bx + bw / 2, dy + 5.7, { align: 'center' });
    });
    return h + 1;
  };

  for (const tab of tabGuides) {
    const innerW = CONTENT_W - 10;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const purposeLines = doc.splitTextToSize(safeText(tab.purpose), innerW - 18);

    doc.setFontSize(7.4);
    const bulletLineGroups = tab.bullets.map((b) =>
      doc.splitTextToSize(safeText(b), innerW - 5)
    );
    const bulletsHeight = bulletLineGroups.reduce(
      (sum, lines) => sum + lines.length * 3.35 + 1.1,
      0
    );

    const diagramHeight = tab.diagram ? (tab.diagram === 'repeticao' ? 16 : 12.5) : 0;

    doc.setFontSize(7.1);
    const tipLines = doc.splitTextToSize(`Dica prática: ${safeText(tab.tip)}`, innerW - 6);
    const tipHeight = Math.max(7.5, tipLines.length * 3.2 + 3.2);

    const headerHeight = 11.5 + Math.max(0, (purposeLines.length - 1) * 3.2);
    const cardHeight = headerHeight + 3 + bulletsHeight + (diagramHeight ? diagramHeight + 2 : 0) + tipHeight + 4.5;

    ensureSpace(cardHeight + 3.5);

    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, cardHeight, 2.5, 2.5, 'FD');

    doc.setFillColor(...tab.accentBg);
    doc.roundedRect(MARGIN_X + 0.3, y + 0.3, CONTENT_W - 0.6, headerHeight, 2.2, 2.2, 'F');
    doc.setFillColor(...tab.accent);
    doc.rect(MARGIN_X, y, 2.4, cardHeight, 'F');

    doc.setFillColor(...tab.accent);
    doc.circle(MARGIN_X + 8.5, y + 6.0, 3.6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.white);
    doc.text(tab.num, MARGIN_X + 8.5, y + 7.2, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(safeText(tab.name), MARGIN_X + 14.5, y + 5.7);

    const badgeW = 24;
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...tab.accent);
    doc.setLineWidth(0.25);
    doc.roundedRect(MARGIN_X + CONTENT_W - badgeW - 4, y + 2.4, badgeW, 5.2, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.9);
    doc.setTextColor(...tab.accent);
    doc.text(tab.group, MARGIN_X + CONTENT_W - badgeW / 2 - 4, y + 5.9, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.slate);
    doc.text(purposeLines, MARGIN_X + 14.5, y + 9.8);

    let cy = y + headerHeight + 4;
    bulletLineGroups.forEach((lines) => {
      doc.setFillColor(...tab.accent);
      doc.circle(MARGIN_X + 7.5, cy - 0.9, 1.0, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...COLORS.slateDark);
      doc.text(lines, MARGIN_X + 10.5, cy);
      cy += lines.length * 3.35 + 1.1;
    });

    if (tab.diagram) {
      cy += 1;
      cy += drawInlineDiagram(tab.diagram, MARGIN_X + 5.5, cy, innerW - 1);
    }

    const ty = y + cardHeight - tipHeight - 2.6;
    doc.setFillColor(...COLORS.bgSoft);
    doc.roundedRect(MARGIN_X + 5, ty, innerW, tipHeight, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(...tab.accent);
    doc.text(tipLines, MARGIN_X + 7.5, ty + 4.4);

    y += cardHeight + 4;
  }

  // =========================================================================
  // CAPÍTULO 06 - REGRAS PADRÃO DA IGREJA NO SISTEMA
  // =========================================================================
  ensureSpace(78);
  y += 2;
  registerChapter(
    MANUAL_CHAPTERS[5].id,
    MANUAL_CHAPTERS[5].title,
    MANUAL_CHAPTERS[5].subtitle
  );

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['Regra / Situação', 'Como é contabilizado', 'Nas sugestões e relatórios']],
    body: MANUAL_RULES.map((r) => [safeText(r.rule), safeText(r.accounting), safeText(r.reports)]),
    theme: 'grid',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.7, cellPadding: 2.5 },
    bodyStyles: { fontSize: 7.35, textColor: COLORS.slateDark, cellPadding: 2.2 },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold', textColor: COLORS.navy },
      1: { cellWidth: 68 },
      2: { cellWidth: CONTENT_W - 110 },
    },
  });
  y = getLastTableY(doc, y + 62) + 8;

  // =========================================================================
  // CAPÍTULO 07 - DÚVIDAS FREQUENTES E SUPORTE
  // =========================================================================
  registerChapter(
    MANUAL_CHAPTERS[6].id,
    MANUAL_CHAPTERS[6].title,
    MANUAL_CHAPTERS[6].subtitle,
    75
  );

  for (const fq of MANUAL_FAQS) {
    const qLines = doc.splitTextToSize(safeText(fq.q), CONTENT_W - 14);
    const aLines = doc.splitTextToSize(safeText(fq.a), CONTENT_W - 14);
    const fh = qLines.length * 3.8 + aLines.length * 3.45 + 7.2;
    ensureSpace(fh + 3);

    doc.setFillColor(...COLORS.bgSoft);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, fh, 2.2, 2.2, 'FD');

    doc.setFillColor(...COLORS.indigo);
    doc.circle(MARGIN_X + 6, y + 6, 2.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLORS.white);
    doc.text('?', MARGIN_X + 6, y + 7.1, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.0);
    doc.setTextColor(...COLORS.navy);
    doc.text(qLines, MARGIN_X + 11, y + 5.7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.35);
    doc.setTextColor(...COLORS.slate);
    doc.text(aLines, MARGIN_X + 11, y + 5.7 + qLines.length * 3.8 + 1.1);

    y += fh + 3.0;
  }

  // Cartão final institucional de encerramento
  ensureSpace(26);
  y += 4;
  doc.setFillColor(...COLORS.navy);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 22, 3, 3, 'F');
  doc.setFillColor(...COLORS.crimson);
  doc.rect(MARGIN_X, y, 2.8, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.white);
  doc.text(`Manual completo - Gestão de Culto (v${APP_VERSION})`, MARGIN_X + 7, y + 7.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(203, 213, 225);
  doc.text(
    safeText(
      `Emitido em ${dateLabel}. Compartilhe este documento com obreiros, regentes e secretários.`
    ),
    MARGIN_X + 7,
    y + 12.6
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  doc.setTextColor(...COLORS.amberBright);
  doc.text(
    safeText(
      `Desenvolvido por ${DEVELOPER_INFO.name}  |  ${DEVELOPER_INFO.email}  |  ${DEVELOPER_INFO.phoneDisplay}`
    ),
    MARGIN_X + 7,
    y + 17.6
  );

  // =========================================================================
  // PREENCHE O SUMÁRIO DINÂMICO NA PÁGINA 1 COM NÚMEROS DE PÁGINA REAIS
  // =========================================================================
  doc.setPage(1);
  let ty = tocStartY + 14.5;
  tocEntries.forEach((entry) => {
    doc.setFillColor(...COLORS.bgIndigo);
    doc.roundedRect(MARGIN_X, ty - 4.2, 9.5, 6.6, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.indigo);
    doc.text(entry.num, MARGIN_X + 4.75, ty + 0.1, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.4);
    doc.setTextColor(...COLORS.navy);
    doc.text(safeText(entry.title), MARGIN_X + 12.5, ty - 0.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(safeText(entry.subtitle), MARGIN_X + 12.5, ty + 3.1, {
      maxWidth: CONTENT_W - 32,
    });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.0);
    doc.setTextColor(...COLORS.indigo);
    doc.text(`Pág. ${entry.page}`, MARGIN_X + CONTENT_W, ty, { align: 'right' });

    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, ty + 5.7, MARGIN_X + CONTENT_W, ty + 5.7);

    ty += 12.9;
  });

  // =========================================================================
  // CABEÇALHO E RODAPÉ EM TODAS AS PÁGINAS INTERNAS (Pág. 2+)
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);

    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X, 13.5, MARGIN_X + CONTENT_W, 13.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLORS.indigo);
    doc.text('MANUAL DO USUÁRIO - GESTÃO DE CULTO', MARGIN_X, 11.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.0);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(`EDIÇÃO v${APP_VERSION}`, MARGIN_X + CONTENT_W, 11.2, { align: 'right' });

    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X, PAGE_H - 12.5, MARGIN_X + CONTENT_W, PAGE_H - 12.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(
      safeText(`v${APP_VERSION} - Desenvolvido por ${DEVELOPER_INFO.name}  |  Emitido em ${dateLabel}`),
      MARGIN_X,
      PAGE_H - 8.2
    );
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.navy);
    doc.text(`Página ${p} de ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 8.2, {
      align: 'right',
    });
  }

  return {
    doc,
    fileName: `manual_usuario_gestao_culto_${now.toISOString().slice(0, 10)}.pdf`,
  };
};
