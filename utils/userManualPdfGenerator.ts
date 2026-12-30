import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { APP_VERSION, DEVELOPER_INFO } from './appInfo';
import { loadPdfBrandAssets } from './pdfBrandAssets';

export interface UserManualPdfOptions {
  churchName?: string;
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

interface TabGuideData {
  num: string;
  name: string;
  group: string;
  accent: RGB;
  accentBg: RGB;
  purpose: string;
  bullets: string[];
  tip: string;
  diagram?: 'novoCulto' | 'aprendizado' | 'repeticao' | 'cargos';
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

  const churchLabel = safeText(
    options.churchName && options.churchName !== 'Clique aqui'
      ? options.churchName.toUpperCase()
      : 'IGREJA CRISTÃ MARANATA'
  );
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

  // Nome da igreja
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.amberBright);
  doc.text(churchLabel, MARGIN_X + 8.5, 42);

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
    '01',
    'Visão Geral e Como Funciona',
    'A proposta do aplicativo, o funcionamento offline-first e os indicadores exibidos no topo da tela.'
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.1);
  doc.setTextColor(...COLORS.slateDark);
  const introLines = doc.splitTextToSize(
    safeText(
      'O aplicativo Gestão de Culto apoia a organização completa dos cultos da Igreja Cristã Maranata. Em um único ambiente, reúne o registro de louvores, textos bíblicos, escalas de obreiros, culto profético, dons espirituais, presença (incluindo EBD), aprendizado de hinos, taxa de repetição e emissão de relatórios pastorais gerais e individuais.'
    ),
    CONTENT_W
  );
  doc.text(introLines, MARGIN_X, y);
  y += introLines.length * 4.3 + 4;

  // 4 pilares em grade 2x2
  const pillars: { title: string; desc: string; color: RGB; bg: RGB }[] = [
    {
      title: '100% Funcional Sem Internet',
      desc: 'Os registros ficam gravados na memória do celular (LocalStorage e IndexedDB), permitindo o uso completo dentro do templo mesmo sem sinal ou Wi-Fi.',
      color: COLORS.emerald,
      bg: COLORS.emeraldBg,
    },
    {
      title: 'Conta Própria e Nuvem Opcional',
      desc: 'Crie ou acesse uma conta com e-mail e senha ou Google para sincronizar os dados entre aparelhos com mesclagem automática e privada.',
      color: COLORS.indigo,
      bg: COLORS.bgIndigo,
    },
    {
      title: 'Catálogos 2018, 2027 e CIAS',
      desc: 'Acervo integrado com identidade musical cruzada: a mesma música é reconhecida entre as edições sem gerar duplicidade nas estatísticas.',
      color: COLORS.amber,
      bg: COLORS.amberBg,
    },
    {
      title: 'Relatórios em PDF, Excel e WhatsApp',
      desc: 'Gere resumos rápidos de culto, planilhas Excel de frequência e dons, imagem do registro e Relatório Pastoral completo em PDF ou ZIP.',
      color: COLORS.sky,
      bg: COLORS.skyBg,
    },
  ];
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

  const flowSteps: { step: string; title: string; sub: string; color: RGB }[] = [
    { step: '1', title: 'Na Igreja', sub: 'Registre o culto\nmesmo sem sinal', color: COLORS.indigoMid },
    { step: '2', title: 'No Aparelho', sub: 'Gravação imediata\nna memória interna', color: COLORS.emerald },
    { step: '3', title: 'Com Internet', sub: 'Envio automático\nse estiver logado', color: COLORS.amber },
    { step: '4', title: 'Outros Aparelhos', sub: 'Mesclagem segura\nsem perder dados', color: COLORS.sky },
  ];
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
    body: [
      ['Nome da igreja (topo)', 'Toque no nome ou no ícone de lápis para personalizar; esse título sai nos relatórios e PDFs.'],
      ['100% Salvo no Aparelho', 'Modo local ativo (sem login ou sem internet). Todos os registros permanecem salvos no celular.'],
      ['Nuvem Conectada', 'Conta conectada e sincronizada com o servidor.'],
      ['Sincronizando...', 'Enviando ou recebendo atualizações entre aparelhos da mesma conta.'],
      ['Salvo Local - Envio Pendente', 'Registro garantido no aparelho; será enviado automaticamente assim que houver internet.'],
      ['Erro Conexão', 'Oscilação temporária de rede. Os dados locais continuam intactos e seguros.'],
      ['Ciclo / Ano dos Dados', 'Seletor presente nas abas de análise para consultar um ano específico ou Geral (Todos).'],
    ],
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
    '02',
    'Instalação no Celular e no Computador',
    'Adicione o aplicativo à tela inicial para abrir em tela cheia, com abertura rápida e uso em modo avião.',
    80
  );

  const installCols: { title: string; browser: string; color: RGB; bg: RGB; steps: string[] }[] = [
    {
      title: 'Android',
      browser: 'Chrome / Edge',
      color: COLORS.emerald,
      bg: COLORS.emeraldBg,
      steps: [
        'Abra o endereço do aplicativo no navegador.',
        'Toque em "Instalar App" (topo/banner) ou nos três pontinhos do menu.',
        'Escolha "Instalar aplicativo" ou "Adicionar à tela inicial".',
        'Confirme e abra pelo ícone criado na tela inicial.',
      ],
    },
    {
      title: 'iPhone / iPad',
      browser: 'Safari (obrigatório)',
      color: COLORS.indigo,
      bg: COLORS.bgIndigo,
      steps: [
        'Abra o endereço do aplicativo usando o Safari.',
        'Toque em "Compartilhar" (quadrado com seta para cima).',
        'Role e toque em "Adicionar à Tela de Início" (+).',
        'Confirme em "Adicionar" no canto superior direito.',
      ],
    },
    {
      title: 'Computador',
      browser: 'Chrome / Edge',
      color: COLORS.sky,
      bg: COLORS.skyBg,
      steps: [
        'Acesse o endereço do aplicativo no navegador.',
        'Clique no ícone de instalação na barra de endereço.',
        'Ou clique no botão "Instalar App" no cabeçalho.',
        'Confirme para criar o atalho na Área de Trabalho.',
      ],
    },
  ];
  const iGap = 4;
  const iW = (CONTENT_W - iGap * 2) / 3;
  const iH = 54;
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
    doc.setFontSize(6.6);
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
      doc.setFontSize(7.1);
      doc.setTextColor(...COLORS.slateDark);
      const sl = doc.splitTextToSize(safeText(step), iW - 11.5);
      doc.text(sl, cx + 9.2, sy);
      sy += sl.length * 3.3 + 2.2;
    });
  });
  y += iH + 5;

  doc.setFillColor(...COLORS.amberBg);
  doc.setDrawColor(...COLORS.amberBright);
  doc.setLineWidth(0.4);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 13.5, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.amber);
  doc.text('IMPORTANTE:', MARGIN_X + 4, y + 5.3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...COLORS.slateDark);
  doc.text(
    safeText(
      'Depois de instalado, o navegador mantém todo o aplicativo gravado localmente. Abra ao menos uma vez com internet antes do primeiro culto; nas próximas vezes ele abre normalmente mesmo sem sinal ou em modo avião.'
    ),
    MARGIN_X + 4,
    y + 9.7,
    { maxWidth: CONTENT_W - 8 }
  );
  y += 18;

  // =========================================================================
  // CAPÍTULO 03 - CONTA NA NUVEM, ACESSO GOOGLE E GESTÃO COMPARTILHADA
  // =========================================================================
  doc.addPage();
  y = TOP_Y;

  registerChapter(
    '03',
    'Conta na Nuvem e Acesso Compartilhado',
    'Como criar seu próprio login, entrar com Google, recuperar a senha e organizar o acesso entre os gestores da igreja.'
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.0);
  doc.setTextColor(...COLORS.slateDark);
  const authIntro = doc.splitTextToSize(
    safeText(
      'A sincronização em nuvem é opcional e totalmente privada: cada conta acessa apenas os próprios cultos, listas de louvores, obreiros e configurações. Qualquer igreja ou gestor pode criar seu próprio acesso diretamente pela tela de login do aplicativo, sem depender de liberação manual.'
    ),
    CONTENT_W
  );
  doc.text(authIntro, MARGIN_X, y);
  y += authIntro.length * 4.2 + 4;

  // Recomendação destacada: E-mail próprio da igreja
  doc.setFillColor(...COLORS.bgIndigo);
  doc.setDrawColor(...COLORS.indigo);
  doc.setLineWidth(0.45);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 19, 2.5, 2.5, 'FD');
  doc.setFillColor(...COLORS.indigo);
  doc.rect(MARGIN_X, y, 2.6, 19, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...COLORS.indigo);
  doc.text('RECOMENDAÇÃO PARA IGREJAS: USE UM E-MAIL PRÓPRIO DA IGREJA', MARGIN_X + 6.5, y + 6.0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...COLORS.slateDark);
  const recText = doc.splitTextToSize(
    safeText(
      'Prefira criar ou entrar com um e-mail dedicado da igreja (em vez de uma conta pessoal). Assim, os gestores responsáveis pelo relatório podem compartilhar as mesmas credenciais, manter o histórico centralizado em um único lugar e garantir continuidade caso a equipe mude.'
    ),
    CONTENT_W - 11
  );
  doc.text(recText, MARGIN_X + 6.5, y + 10.7);
  y += 23.5;

  // Tabela dos métodos de acesso
  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['Opção na Tela de Login', 'Como Funciona']],
    body: [
      [
        'Criar conta (e-mail e senha)',
        'Na aba "Criar conta", informe o e-mail (preferencialmente da igreja) e uma senha com pelo menos 6 caracteres, confirmando a digitação. Caso a confirmação de e-mail esteja ativa, basta clicar no link recebido na caixa de entrada ou spam antes do primeiro acesso.',
      ],
      [
        'Entrar (e-mail e senha)',
        'Acesse uma conta já cadastrada digitando e-mail e senha. O ícone de olho ao lado do campo permite conferir a senha digitada antes de confirmar.',
      ],
      [
        'Entrar / Cadastrar com Google',
        'Acesso rápido em um toque utilizando uma conta Google (ideal se a igreja já possui um Gmail próprio). Nenhuma informação pessoal além do identificador básico de autenticação é acessada.',
      ],
      [
        'Esqueci minha senha',
        'Ao acionar essa opção e informar o e-mail cadastrado, um link seguro é enviado para definir uma nova senha diretamente dentro do aplicativo.',
      ],
      [
        'Sincronização entre aparelhos',
        'Com a mesma conta conectada em mais de um celular ou computador, os dados são mesclados automaticamente sempre que houver conexão com a internet.',
      ],
    ],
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
  const privLines = doc.splitTextToSize(
    safeText(
      'Os registros pertencem exclusivamente a cada conta: o aplicativo não exibe anúncios, não comercializa dados e não compartilha informações com terceiros. A Política de Privacidade (/privacidade.html) e os Termos de Serviço (/termos.html) ficam disponíveis publicamente no endereço do app.'
    ),
    CONTENT_W - 10
  );
  doc.text(privLines, MARGIN_X + 5, y + 10.4);
  y += 25;

  // =========================================================================
  // CAPÍTULO 04 - MAPA RÁPIDO DAS 13 ABAS E ROTINA
  // =========================================================================
  registerChapter(
    '04',
    'Mapa Rápido das 13 Abas',
    'Visão geral de todo o menu lateral para localizar rapidamente onde realizar cada tarefa.',
    80
  );

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['#', 'Aba do Menu', 'Grupo', 'Finalidade Principal']],
    body: [
      ['1', 'Novo Culto', 'Dia a Dia', 'Data, Culto Profético, louvores, texto bíblico, escala, dons e frequência.'],
      ['2', 'Histórico', 'Dia a Dia', 'Consulta por mês, filtros, edição, compartilhamento e Lacunas de Dados.'],
      ['3', 'Frequência e Dons', 'Dia a Dia', 'Painel de presença, sub-aba de Dons Espirituais e planilhas Excel (.xlsx).'],
      ['4', 'Hinos Restantes', 'Louvores', 'Hinos ainda não cantados por categoria com cruzamento entre 2018 e 2027.'],
      ['5', 'Aprendizado', 'Louvores', 'Acompanhamento de hinos em 4 etapas: Fila, Pratica, Corrigir e Sabemos.'],
      ['6', 'Ranking Hinos', 'Louvores', 'Mais e menos cantados por edição (Todos, Sem Clamor e Clamor).'],
      ['7', 'Taxa de Repetição', 'Louvores', 'Avaliação de recorrência e intervalo em dias entre repetições.'],
      ['8', 'Coletâneas', 'Louvores', 'Acervo oficial (2018, 2027 e CIAS) e gestão de louvores avulsos.'],
      ['9', 'Ranking Obreiros', 'Equipe', 'Atuações por irmão (Portão, Louvor, Palavra e Profético) com datas.'],
      ['10', 'Sugestão Escala', 'Equipe', 'Apoio equilibrado à escala por dia da semana e função permitida.'],
      ['11', 'Gerenciar Obreiros', 'Equipe', 'Cadastro, edição de nome e cargo (atualiza histórico) e selo de função.'],
      ['12', 'Relatório Pastoral', 'Relatórios', 'Relatório Geral da Igreja e Individual por Obreiro em tela, PDF, ZIP e Zap.'],
      ['13', 'Backup / Nuvem / Manual', 'Sistema', 'Sincronia, gravação offline, backup JSON, manual em PDF e suporte.'],
    ],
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

  const routine: { when: string; action: string; color: RGB }[] = [
    { when: 'Antes do culto', action: 'Consulte Sugestão Escala e Taxa de Repetição ao preparar a escala e o repertório.', color: COLORS.indigo },
    { when: 'Durante / após', action: 'Lance louvores, texto bíblico, escala, dons e frequência em Novo Culto (funciona offline).', color: COLORS.emerald },
    { when: 'Logo em seguida', action: 'Abra o Histórico e compartilhe o resumo formatado no grupo de WhatsApp.', color: COLORS.sky },
    { when: 'Todo fim de mês', action: 'Revise Lacunas de Dados no Histórico e baixe um arquivo .json em Backup / Nuvem.', color: COLORS.amber },
    { when: 'Reunião pastoral', action: 'Emita o PDF Geral da Igreja ou os PDFs Individuais por Obreiro no Relatório Pastoral.', color: COLORS.violet },
  ];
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
    '05',
    'Guia Detalhado de Cada Aba',
    'Explicação contínua e prática dos recursos, campos, filtros e boas práticas de cada tela do sistema.'
  );

  const tabGuides: TabGuideData[] = [
    {
      num: '1',
      name: 'Novo Culto',
      group: 'DIA A DIA',
      accent: COLORS.indigo,
      accentBg: COLORS.bgIndigo,
      purpose: 'Formulário principal para lançar um novo culto ou editar um registro vindo do Histórico.',
      bullets: [
        'Data e tipo automático: reconhece Segunda (Glorificação), Quarta (Senhoras) e Quinta (Oração). No domingo, permite alternar entre EBD e DOM (noite).',
        'Reunião de Culto Profético: posicionada logo abaixo da data, registra o irmão cadastrado responsável (exceto na EBD, onde fica oculta; não aceita Visitante nem Transmissão e não sai no compartilhamento rápido dos hinos).',
        'Seleção de louvores com filtros diretos: botões Todos, Coletânea 2018, Coletânea 2027, CIAS e Avulsos ficam acima da busca, com filtro de categoria logo abaixo. Digitar um número com uma edição selecionada filtra somente aquela coletânea.',
        'Contagem anual e alerta pela data do culto: o número de vezes cantadas e os dias desde a última vez consideram apenas o ano da data marcada no formulário (reiniciando na virada de ano), comparando com a data do culto e não com a data de hoje.',
        'Lista ordenada e completa: exibe todos os hinos adicionados com numeração sequencial (#1, #2, #3...), nomes completos dos grupos e reorganização por arrastar e soltar.',
        'Escala com Alpendre: no Portão é possível adicionar vários irmãos e marcar a etiqueta "Alpendre", que permanece identificada nos detalhes e soma junto ao Portão nos relatórios.',
        'Texto Bíblico em 3 campos: campo Livro com busca inteligente nos 66 livros (sigla ou nome, avançando o foco automaticamente para o capítulo), Cap. numérico com aviso suave se ultrapassar o total do livro, e Versículo(s) com "-" para intervalo (6-10) e "," para separados (6, 10), além de prévia pronta e atalho Texto livre.',
        'Dons Espirituais: logo acima de Frequência, registra se houve dons (Sim/Não) e, quando Sim, a quantidade. Aplica-se a todos os cultos, inclusive Quarta e EBD.',
        'Frequência inteligente: nos cultos normais pede Membros e Visitantes; na EBD separa Adultos e CIAS com soma automática.',
      ],
      tip: 'O rascunho é gravado automaticamente a cada alteração. Se fechar o aplicativo durante o culto, tudo continua preenchido ao retornar.',
      diagram: 'novoCulto',
    },
    {
      num: '2',
      name: 'Histórico & Lacunas de Dados',
      group: 'DIA A DIA',
      accent: COLORS.indigo,
      accentBg: COLORS.bgIndigo,
      purpose: 'Reúne todos os cultos registrados, organizados por mês e ano, com busca, relatórios e conferência de preenchimento.',
      bullets: [
        'Busca e filtros combináveis: localize registros por data, obreiro, hino, texto bíblico, tipo de culto ou edição da coletânea.',
        'Ações rápidas em cada culto: Editar (reabre preenchido em Novo Culto), Excluir ou emitir Relatório.',
        'Exportação individual ou em lote: WhatsApp, PDF/Imprimir ou Imagem, apresentando também Culto Profético e Dons Espirituais quando registrados.',
        'Subaba Lacunas de Dados: analisa o ano vigente e lista datas sem culto lançado (exceto sexta-feira), bem como cultos sem louvores ou sem frequência.',
        'Preenchimento assistido: toque em uma lacuna para abrir o formulário com data e tipo já definidos, ou ignore feriados e exceções.',
      ],
      tip: 'Faça uma revisão mensal em Lacunas de Dados para assegurar que nenhum culto ficou sem lista de hinos ou contagem de presença.',
    },
    {
      num: '3',
      name: 'Frequência e Dons',
      group: 'DIA A DIA',
      accent: COLORS.indigo,
      accentBg: COLORS.bgIndigo,
      purpose: 'Painel analítico de presença e Dons Espirituais, com médias, evolução mensal e integração com planilhas Excel.',
      bullets: [
        'Filtros flexíveis: últimos 30, 90, 180 dias, Ano ou Tudo, além de Tipo de Culto e campo de busca.',
        'Visão Geral: Média de Público, Membros, Visitantes, Pico e Menor Presença, acompanhados do resumo de Dons Espirituais.',
        'Sub-aba Dons Espirituais: exibe totais, percentual de cultos com dons, média, gráfico mensal (Total ou %) ao lado da média de presença, divisão por tipo de culto e lista clicável.',
        'Lista Detalhada: inclui a coluna Dons (Sim (X), Não ou "-") com acesso direto para editar o culto.',
        'Excel completo (.xlsx/.xls/.csv): oferece modelo pronto, exportação e importação inteligente com colunas opcionais de Dons Espirituais (quando vêm em branco, os valores já salvos no app são mantidos).',
      ],
      tip: 'A importação de planilhas Excel é segura para atualizar apenas frequência sem apagar dados de dons ou louvores já lançados.',
    },
    {
      num: '4',
      name: 'Hinos Restantes',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Identifica os hinos ainda não cantados e os já executados, organizados por categoria e percentual de avanço.',
      bullets: [
        'Identidade musical cruzada: reconhece a mesma música entre Coletânea 2018 e 2027 para não listar como pendente um hino já cantado na outra edição.',
        'Período livre: filtre por Data inicial e Data final para analisar qualquer intervalo desejado.',
        'Busca direta por número ou parte do título dentro de cada categoria.',
        'Compartilhamento no WhatsApp: gera relatório geral ou de uma categoria específica pronto para envio.',
      ],
      tip: 'Use esta aba ao planejar o repertório para dar vez a hinos pouco cantados dentro de cada categoria.',
    },
    {
      num: '5',
      name: 'Aprendizado',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Organiza os hinos novos ou em revisão da igreja em quatro etapas claras de evolução.',
      bullets: [
        'Inclusão unificada pela busca de Coletânea 2018, 2027, CIAS ou Avulsos.',
        'Painel de Progresso Geral com contagem por etapa e filtro rápido.',
        'Alteração de etapa com um toque conforme a igreja avança nos ensaios.',
      ],
      tip: 'O resumo da lista de aprendizado é integrado automaticamente na seção de louvores do Relatório Pastoral.',
      diagram: 'aprendizado',
    },
    {
      num: '6',
      name: 'Ranking Hinos',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Classifica os hinos do mais cantado ao menos cantado por edição ou de forma consolidada.',
      bullets: [
        'Cinco visões independentes: Coletânea 2018, Coletânea 2027, CIAS, Avulsos e Histórico Consolidado (2018 + 2027).',
        'Filtros Todos, Sem Clamor e Clamor dentro de 2018, 2027 e CIAS.',
        'Quadro expansível "Recorrência do Clamor" (em 2027 separa Clamor 1-56 e Corinhos de Clamor 823-827).',
        'No Consolidado, filtre por Presentes em 2018 e 2027, Exclusivos 2018, Exclusivos 2027 ou Todos do Acervo.',
      ],
      tip: 'O filtro "Sem Clamor" facilita observar a variedade real do repertório geral sem o peso dos hinos de abertura.',
    },
    {
      num: '7',
      name: 'Taxa de Repetição',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Mede a saúde do rodízio mostrando quantas vezes cada hino se repetiu e o intervalo entre execuções.',
      bullets: [
        'Escopo por Coletânea 2018, 2027, CIAS ou Avulsos, com subfiltro Todos, Principais ou Clamor.',
        'Três formas de leitura: vezes cantadas no período, intervalos (< 7, < 15 e < 30 dias) e distribuição mensal.',
        'Busca rápida, ordenação e botão de resumo formatado para WhatsApp.',
      ],
      tip: 'Um hino cantado de 2 a 4 vezes no ano e espaçado por 30 dias ou mais indica um rodízio equilibrado.',
      diagram: 'repeticao',
    },
    {
      num: '8',
      name: 'Coletâneas',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Consulta completa dos catálogos oficiais e manutenção dos louvores avulsos da igreja.',
      bullets: [
        'Navegue entre Todas as Edições, Coletânea 2018, Coletânea 2027, CIAS e Avulsos.',
        'Pesquise por número ou trecho do título em qualquer edição.',
        'Cadastre, edite ou exclua louvores avulsos; ao renomear um avulso, os registros anteriores do histórico são atualizados automaticamente.',
      ],
      tip: 'Mantenha nomes padronizados nos avulsos (evitando grafias duplicadas) para preservar a precisão dos rankings.',
    },
    {
      num: '9',
      name: 'Ranking Obreiros',
      group: 'EQUIPE',
      accent: COLORS.amber,
      accentBg: COLORS.amberBg,
      purpose: 'Apresenta as atuações de cada irmão no período, separadas por Portão, Louvor, Palavra e Culto Profético.',
      bullets: [
        'Ordenação do maior para o menor total de atuações, exibindo o selo do cargo ao lado do nome.',
        'Os quatro quadros de função são clicáveis e abrem uma gaveta lateral com todas as datas e cultos realizados.',
        'Atuações marcadas como Alpendre aparecem identificadas no detalhe e somam junto ao Portão.',
      ],
      tip: 'Alterne o seletor "Ciclo / Ano dos Dados" no topo para comparar o ano vigente com o acumulado histórico.',
    },
    {
      num: '10',
      name: 'Sugestão Escala',
      group: 'EQUIPE',
      accent: COLORS.amber,
      accentBg: COLORS.amberBg,
      purpose: 'Apoia a montagem equilibrada da escala semanal destacando quem atuou menos em cada dia.',
      bullets: [
        'Filtre por GERAL, SEGUNDA, TERÇA, QUARTA, QUINTA, SÁBADO, EBD e DOM.',
        'Respeita automaticamente as funções válidas de cada tipo de culto (por exemplo, Quarta apenas Portão e Culto Profético; EBD sem Culto Profético).',
      ],
      tip: 'Utilize as sugestões como ponto de partida para distribuir oportunidades sem sobrecarregar sempre os mesmos irmãos.',
    },
    {
      num: '11',
      name: 'Gerenciar Obreiros',
      group: 'EQUIPE',
      accent: COLORS.amber,
      accentBg: COLORS.amberBg,
      purpose: 'Cadastro oficial da equipe, com seleção de cargo e edição completa de nome e função.',
      bullets: [
        'Ao cadastrar um irmão, defina o cargo diretamente no formulário: Pastor, Ungido, Diácono ou Obreiro.',
        'A lista exibe apenas o selo da função escolhida ao lado de cada nome, mantendo a leitura limpa e organizada.',
        'Pelo ícone de lápis é possível editar nome e cargo: ao alterar o nome, todos os cultos (Portão com Alpendre, Louvor, Palavra e Culto Profético), rascunho, rankings, relatórios e notas individuais são atualizados automaticamente e sincronizados na nuvem.',
        'A exclusão exige confirmação e preserva o histórico já registrado dos cultos anteriores.',
      ],
      tip: 'Classificar corretamente cada cargo garante a identificação exata no Ranking, na Origem da Palavra e nas regras do Relatório Pastoral.',
      diagram: 'cargos',
    },
    {
      num: '12',
      name: 'Relatório Pastoral',
      group: 'RELATÓRIOS',
      accent: COLORS.violet,
      accentBg: COLORS.violetBg,
      purpose: 'Reúne o Relatório Geral da Igreja e o Relatório Individual por Obreiro para reuniões e acompanhamento privado.',
      bullets: [
        'Dois modos no topo: Relatório Geral da Igreja (panorama completo) e Individual por Obreiro (documento privado de um irmão por vez).',
        'Períodos prontos (Ano/Histórico, 1º ou 2º Semestre, Mês específico, 30 ou 90 dias) ou intervalo Personalizado.',
        'Blocos personalizáveis no Geral: escolha exatamente quais seções exibir (Geral, Presença e Dons, Louvores, Equipe e Extras), com atalhos Relatório Completo, Resumo Essencial e Limpar, salvos automaticamente.',
        'Cobertura Geral e por Categoria nos Louvores: exibe o percentual total da Coletânea Principal (incluindo Clamor) e da Coletânea CIAS, com o detalhamento por categoria logo abaixo. A visão sem Clamor fica dedicada à Taxa de Repetição. Em Mais Cantados são exibidos os Top 5 de Clamor e Top 5 de CIAS.',
        'Relatório Individual privado: apresenta apenas os registros daquele irmão (sem rankings, comparativos ou nomes dos demais), com quantidade real e percentual por função, dias da semana e livros bíblicos.',
        'Panorama da Igreja e reflexão no Individual: opção para incluir frequência geral e Dons Espirituais (sem a parte de louvores), mensagem final encorajadora e espaço para observação do pastor.',
        'Exportação completa: baixe PDF do Geral ou do Individual, compartilhe no WhatsApp ou gere um pacote ZIP com um PDF separado por obreiro.',
      ],
      tip: 'Use "Resumo Essencial" em reuniões rápidas e o pacote .zip individual para encaminhar cada acompanhamento com privacidade.',
    },
    {
      num: '13',
      name: 'Backup / Nuvem / Manual',
      group: 'SISTEMA',
      accent: COLORS.sky,
      accentBg: COLORS.skyBg,
      purpose: 'Central de sincronização, cópias de segurança, acesso a este manual e suporte técnico.',
      bullets: [
        'Nuvem e Conta: exibe o e-mail conectado (recomenda-se e-mail próprio da igreja para gestão compartilhada), status da conexão, última sincronia e botão "Forçar Sincronia".',
        'Modo Igreja (Sem Internet): o botão "Garantir Gravação no Celular" confirma a persistência dos cultos e hinos na memória interna.',
        'Exportar e Importar Local: baixe um arquivo .json completo ou restaure um backup anterior quando necessário.',
        'Manual do Usuário: visualize o sumário na tela ou gere este PDF atualizado para leitura, compartilhamento ou impressão.',
        'Forçar Atualização: limpa apenas o cache visual antigo do navegador sem apagar nenhum registro salvo.',
        'Sobre o App e Contato: traz a versão instalada, o atalho para rever o resumo de novidades da última atualização e os canais diretos de suporte.',
      ],
      tip: 'Mantenha um backup mensal em arquivo .json fora do celular (e-mail, computador ou nuvem) como camada extra de segurança.',
    },
  ];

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
    '06',
    'Regras Padrão da Igreja no Sistema',
    'Critérios aplicados automaticamente para manter estatísticas, escalas e relatórios fiéis à realidade dos cultos.'
  );

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['Regra / Situação', 'Como é contabilizado', 'Nas sugestões e relatórios']],
    body: [
      [
        'Alpendre',
        'Mantém a etiqueta "(Alpendre)" na lista detalhada, mas soma junto ao Portão.',
        'Conta normalmente como atuação de Portão.',
      ],
      [
        'Quarta-feira (Senhoras)',
        'Registra e contabiliza apenas Portão e Culto Profético.',
        'Não sugere Louvor nem Palavra neste dia.',
      ],
      [
        'Segunda-feira (Glorificação)',
        'Registra e contabiliza Portão, Louvor e Culto Profético.',
        'Não sugere Palavra neste dia.',
      ],
      [
        'Domingo à noite (Palavra)',
        'Quando preenchido, contabiliza normalmente para quem ministrou.',
        'Não sugere para obreiros/diáconos/ungidos (normalmente Pastor).',
      ],
      [
        'EBD (Palavra)',
        'Quando preenchido, contabiliza normalmente para quem ministrou.',
        'Não sugere para obreiros/diáconos/ungidos (Pastor ou satélite).',
      ],
      [
        'Reunião de Culto Profético',
        'Sempre 1 irmão cadastrado (sem Visitante/Transmissão). Oculta na EBD.',
        'Soma no Ranking e Sugestão Escala; fica fora do envio rápido de hinos.',
      ],
      [
        'Dons Espirituais',
        'Registro Sim/Não e quantidade, válido para todos os cultos (inclui EBD).',
        'Integra Histórico, Frequência e Dons e Relatório Pastoral.',
      ],
      [
        'Hinos de Clamor',
        'Incluídos na Cobertura Geral e acompanhados à parte em Recorrência do Clamor.',
        'Ficam fora da Taxa de Repetição do repertório principal.',
      ],
      [
        'Visitantes no Relatório',
        'Calculados pela média por culto (e % da média de público).',
        'Evita distorcer o total com visitantes que retornam várias vezes.',
      ],
      [
        'Virada de Ano (Louvores)',
        'Em Novo Culto, conta apenas o ano da data marcada no formulário.',
        'Dias desde a última vez comparam com a data do culto (não com hoje).',
      ],
      [
        'Edição de Nome do Obreiro',
        'Renomear em Gerenciar Obreiros atualiza todos os cultos e rascunhos.',
        'Preserva "(Alpendre)" no Portão e sincroniza rankings e notas.',
      ],
      [
        'Privacidade por Conta',
        'Cada login enxerga somente os próprios dados na nuvem.',
        'Igrejas devem usar um e-mail próprio para compartilhar o acesso.',
      ],
    ],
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
    '07',
    'Dúvidas Frequentes e Suporte',
    'Respostas objetivas para as situações mais comuns no dia a dia.',
    75
  );

  const faqs: { q: string; a: string }[] = [
    {
      q: 'Preciso pedir liberação ao desenvolvedor para criar uma conta?',
      a: 'Não. Na tela de login, basta escolher a aba "Criar conta" (com e-mail e senha) ou entrar diretamente com uma conta Google. Recomendamos utilizar um e-mail próprio da igreja para facilitar o compartilhamento entre os gestores do relatório.',
    },
    {
      q: 'Esqueci a senha da conta da igreja. Como recuperar?',
      a: 'Na aba "Entrar", toque em "Esqueci minha senha", informe o e-mail cadastrado e abra o link enviado para criar uma nova senha com segurança (verifique também a pasta de spam).',
    },
    {
      q: 'Mais de uma pessoa pode lançar cultos ao mesmo tempo?',
      a: 'Sim. Basta acessar com a mesma conta em cada aparelho e aguardar o indicador "Nuvem Conectada". A mesclagem automática une as alterações feitas em celulares diferentes sem sobrescrever o trabalho do outro.',
    },
    {
      q: 'Usei o app sem internet dentro da igreja. Posso perder os dados?',
      a: 'Não. Cada registro é salvo imediatamente na memória do próprio aparelho (LocalStorage e IndexedDB). Assim que houver conexão e login ativo, os dados são enviados à nuvem automaticamente.',
    },
    {
      q: 'O aplicativo abriu desatualizado no meu celular. Como resolver?',
      a: 'Acesse a aba Backup / Nuvem / Manual e clique em "Forçar Atualização". Esse procedimento limpa apenas o cache visual antigo do navegador, mantendo intactos todos os cultos e configurações.',
    },
    {
      q: 'Por que o Relatório Pastoral mostra média de visitantes em vez da soma?',
      a: 'Como visitantes não são identificados individualmente pelo nome, somar todas as presenças repetiria a mesma pessoa quando ela retorna em outros cultos. A média por culto oferece uma leitura muito mais fiel.',
    },
    {
      q: 'Mudei o ano da data em Novo Culto e os louvores apareceram zerados. É normal?',
      a: 'Sim. Ao lançar um culto, a contagem considera somente os louvores cantados no mesmo ano da data marcada, alinhada aos rankings e obreiros. Todos os anos anteriores continuam preservados para consulta.',
    },
    {
      q: 'Se eu corrigir o nome de um obreiro, perco as contagens antigas dele?',
      a: 'Não. Ao editar pelo ícone de lápis em Gerenciar Obreiros, o aplicativo atualiza automaticamente os cultos registrados (Portão com Alpendre, Louvor, Palavra e Culto Profético), rascunho, rankings, relatórios e observações individuais.',
    },
    {
      q: 'Como guardar uma cópia extra fora do celular?',
      a: 'Em Backup / Nuvem / Manual, toque em "Baixar Arquivo" para gerar um arquivo .json (sugestão: uma vez por mês) e armazene no Google Drive, e-mail ou computador.',
    },
  ];

  for (const fq of faqs) {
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
      `Emitido em ${dateLabel} - ${churchLabel}. Compartilhe este documento com obreiros, regentes e secretários.`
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
    doc.text(churchLabel, MARGIN_X + CONTENT_W, 11.2, { align: 'right' });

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
