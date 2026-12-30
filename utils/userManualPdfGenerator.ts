import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { APP_VERSION, CHANGELOG_RELEASES, DEVELOPER_INFO } from './appInfo';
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
  darkred: [139, 0, 0] as RGB,         // #8B0000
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

  const newPageIfNeeded = (neededMm: number) => ensureSpace(neededMm);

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

  const drawArrowRight = (x1: number, x2: number, cy: number, color: RGB) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(0.5);
    doc.line(x1, cy, x2 - 1.3, cy);
    doc.setFillColor(...color);
    doc.triangle(x2, cy, x2 - 2.1, cy - 1.15, x2 - 2.1, cy + 1.15, 'F');
  };

  // =========================================================================
  // PÁGINA 1: CAPA EDITORIAL + ESPAÇO RESERVADO PARA SUMÁRIO DINÂMICO
  // =========================================================================
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, PAGE_W, 134, 'F');

  if (brandAssets.manualBanner) {
    try {
      doc.addImage(brandAssets.manualBanner, 'JPEG', 0, 0, PAGE_W, 134);
    } catch {
      // Fallback com formas geométricas sutis sobre tom petróleo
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

  // Barra vertical carmesim oficial da marca
  doc.setFillColor(...COLORS.crimson);
  doc.rect(MARGIN_X, 24, 3.2, 74, 'F');

  // Selo oficial com a logo transparente "im" em alta resolução no canto superior direito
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
  doc.text('GUIA OFICIAL - OFFLINE-FIRST & NUVEM', MARGIN_X + 46.5, 29.8, {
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
      'Guia didático, ilustrado e passo a passo para você e sua equipe aproveitarem todos os recursos: registro de cultos, louvores, frequência, escalas, relatórios e segurança dos dados.'
    ),
    CONTENT_W - 22
  );
  doc.text(coverSubLines, MARGIN_X + 8.5, 79);

  // Faixa inferior da capa com resumo rápido
  doc.setFillColor(23, 44, 49);
  doc.roundedRect(MARGIN_X + 8.5, 106, CONTENT_W - 16, 15, 2.5, 2.5, 'F');
  const coverStats: { label: string; value: string }[] = [
    { label: 'VERSÃO DO APP', value: `v${APP_VERSION}` },
    { label: 'ABAS DO SISTEMA', value: '13 módulos' },
    { label: 'MODO DE USO', value: 'Offline + Nuvem' },
    { label: 'EDIÇÃO DO MANUAL', value: dateLabel },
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

  // Faixa de destaque carmesim no rodapé da capa
  doc.setFillColor(...COLORS.crimson);
  doc.rect(0, 134, PAGE_W, 1.8, 'F');

  // Espaço do Sumário (será preenchido ao final com os números de página reais!)
  const tocStartY = 148;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.navy);
  doc.text('SUMÁRIO DO MANUAL', MARGIN_X, tocStartY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.slateMuted);
  doc.text('Consulte rapidamente cada assunto e sua página correspondente.', MARGIN_X, tocStartY + 5);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.4);
  doc.line(MARGIN_X, tocStartY + 8, MARGIN_X + CONTENT_W, tocStartY + 8);

  // Nota de boas-vindas no rodapé da capa
  const welcomeY = 258;
  doc.setFillColor(...COLORS.bgIndigo);
  doc.roundedRect(MARGIN_X, welcomeY, CONTENT_W, 22, 3, 3, 'F');
  doc.setFillColor(...COLORS.indigo);
  doc.rect(MARGIN_X, welcomeY, 2.5, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.indigo);
  doc.text('COMO USAR ESTE MANUAL', MARGIN_X + 6.5, welcomeY + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.slateDark);
  const welcomeText = doc.splitTextToSize(
    safeText(
      `Este guia (versão v${APP_VERSION}) pode ser lido no celular, no computador ou impresso para treinar novos obreiros e secretários. Desenvolvido por ${DEVELOPER_INFO.name} | Contato: ${DEVELOPER_INFO.email} | WhatsApp: ${DEVELOPER_INFO.phoneDisplay}.`
    ),
    CONTENT_W - 12
  );
  doc.text(welcomeText, MARGIN_X + 6.5, welcomeY + 11.8);

  // =========================================================================
  // PÁGINA 2: CAPÍTULO 01 - O QUE É O APP E COMO FUNCIONA
  // =========================================================================
  doc.addPage();
  y = TOP_Y;

  registerChapter(
    '01',
    'O que é o App e Como Funciona',
    'Entenda em poucos minutos a proposta do aplicativo, o funcionamento sem internet e os indicadores da tela.'
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(...COLORS.slateDark);
  const introLines = doc.splitTextToSize(
    safeText(
      'O aplicativo Gestão de Culto foi feito especialmente para organizar a rotina dos cultos da Igreja Cristã Maranata. Ele reúne em um só lugar o registro de louvores, obreiros escalados, textos bíblicos, presença (incluindo EBD), aprendizado de hinos, taxa de repetição e relatórios pastorais completos.'
    ),
    CONTENT_W
  );
  doc.text(introLines, MARGIN_X, y);
  y += introLines.length * 4.4 + 4;

  // 4 pilares em grade 2x2
  const pillars: { title: string; desc: string; color: RGB; bg: RGB }[] = [
    {
      title: '100% Funcional Sem Internet',
      desc: 'Tudo é salvo na memória do celular (LocalStorage e IndexedDB). Use dentro do templo mesmo sem sinal ou Wi-Fi.',
      color: COLORS.emerald,
      bg: COLORS.emeraldBg,
    },
    {
      title: 'Sincronização Opcional na Nuvem',
      desc: 'Entre com e-mail e senha para manter mais de um aparelho atualizado com mesclagem automática e segura.',
      color: COLORS.indigo,
      bg: COLORS.bgIndigo,
    },
    {
      title: 'Catálogos 2018, 2027 e CIAS',
      desc: 'Busca integrada com identidade musical cruzada: a mesma música é reconhecida entre as edições sem duplicar.',
      color: COLORS.amber,
      bg: COLORS.amberBg,
    },
    {
      title: 'Relatórios Prontos em 1 Clique',
      desc: 'Compartilhe no WhatsApp, baixe imagem do culto, exporte planilhas Excel ou gere o Relatório Pastoral em PDF.',
      color: COLORS.sky,
      bg: COLORS.skyBg,
    },
  ];
  const pGap = 4;
  const pW = (CONTENT_W - pGap) / 2;
  const pH = 22;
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
    doc.setFontSize(8.8);
    doc.setTextColor(...p.color);
    doc.text(safeText(p.title), px + 5.5, py + 6.8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.slateDark);
    const lines = doc.splitTextToSize(safeText(p.desc), pW - 9);
    doc.text(lines, px + 5.5, py + 11.8);
  });
  y += pH * 2 + 10;

  // Diagrama: Fluxo Offline-First + Nuvem
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('DIAGRAMA: COMO SEUS DADOS FICAM SEGUROS (OFFLINE + NUVEM)', MARGIN_X, y);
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
  y += boxH + 14;

  // Indicadores do topo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('INDICADORES DO CABEÇALHO E SELETOR DE ANO', MARGIN_X, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['Indicador na Tela', 'O que significa']],
    body: [
      ['Nome da igreja (topo)', 'Clique no nome ou no lápis para personalizar. Esse título sai nos PDFs e relatórios.'],
      ['100% Salvo no Aparelho', 'Modo local ativo (sem login ou sem internet). Tudo está gravado com segurança no celular.'],
      ['Nuvem Conectada', 'Conta logada e sincronizada com o servidor.'],
      ['Sincronizando...', 'Enviando ou recebendo atualizações entre aparelhos.'],
      ['Salvo Local - Envio Pendente', 'Alteração já salva no aparelho; será enviada assim que houver internet.'],
      ['Erro Conexão', 'Oscilação temporária de rede. Seus registros locais continuam preservados.'],
      ['Ciclo / Ano dos Dados', 'Barra no topo das abas de análise: permite ver um ano específico (ex.: 2026) ou Geral (Todos).'],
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
    'Adicione o ícone à tela inicial para abrir em tela cheia, com inicialização rápida e uso mesmo em modo avião.',
    80
  );

  const installCols: { title: string; browser: string; color: RGB; bg: RGB; steps: string[] }[] = [
    {
      title: 'Android',
      browser: 'Chrome / Edge',
      color: COLORS.emerald,
      bg: COLORS.emeraldBg,
      steps: [
        'Abra o link do aplicativo no navegador.',
        'Toque em "Instalar App" (topo/banner) ou nos três pontinhos (menu).',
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
        'Abra o link do aplicativo usando o Safari.',
        'Toque em "Compartilhar" (quadrado com seta para cima).',
        'Role e toque em "Adicionar à Tela de Início" (+).',
        'Toque em "Adicionar" no canto superior direito.',
      ],
    },
    {
      title: 'Computador',
      browser: 'Chrome / Edge',
      color: COLORS.sky,
      bg: COLORS.skyBg,
      steps: [
        'Acesse o link do aplicativo no navegador.',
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

  // Dica de instalação offline
  doc.setFillColor(...COLORS.amberBg);
  doc.setDrawColor(...COLORS.amberBright);
  doc.setLineWidth(0.4);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 13, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.amber);
  doc.text('IMPORTANTE:', MARGIN_X + 4, y + 5.4);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...COLORS.slateDark);
  doc.text(
    safeText(
      'Depois de instalado, o navegador armazena todo o aplicativo. Abra uma vez com internet antes do primeiro culto; depois ele funciona normalmente mesmo sem sinal ou em modo avião.'
    ),
    MARGIN_X + 4,
    y + 9.8,
    { maxWidth: CONTENT_W - 8 }
  );
  y += 18;

  // =========================================================================
  // CAPÍTULO 03 - MAPA RÁPIDO DAS 13 ABAS
  // =========================================================================
  doc.addPage();
  y = TOP_Y;

  registerChapter(
    '03',
    'Mapa Rápido das 13 Abas',
    'Visão geral de todo o menu para localizar rapidamente onde fazer cada tarefa.'
  );

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['#', 'Aba do Menu', 'Categoria', 'Para que serve']],
    body: [
      ['1', 'Novo Culto', 'Dia a Dia', 'Data, Culto Profético, louvores, escala, dons espirituais e frequência.'],
      ['2', 'Histórico', 'Dia a Dia', 'Consultar cultos por mês, filtrar, editar, compartilhar e ver Lacunas de Dados.'],
      ['3', 'Frequência e Dons', 'Dia a Dia', 'Presença, sub-aba de Dons Espirituais e planilhas Excel (.xlsx).'],
      ['4', 'Hinos Restantes', 'Louvores', 'Ver o que falta cantar por categoria com cruzamento 2018 e 2027.'],
      ['5', 'Aprendizado', 'Louvores', 'Controlar hinos novos em 4 etapas: Fila, Pratica, Corrigir e Sabemos.'],
      ['6', 'Ranking Hinos', 'Louvores', 'Ver mais e menos cantados por edição (Todos, Sem Clamor e Clamor).'],
      ['7', 'Taxa de Repetição', 'Louvores', 'Avaliar quantas vezes e em quantos dias os hinos se repetem.'],
      ['8', 'Coletâneas', 'Louvores', 'Pesquisar o acervo oficial (2018/2027/CIAS) e gerenciar Avulsos.'],
      ['9', 'Ranking Obreiros', 'Equipe', 'Atuações por irmão (Portão, Louvor, Palavra e Profético) com datas.'],
      ['10', 'Sugestão Escala', 'Equipe', 'Apoiar a montagem da escala por dia da semana e função.'],
      ['11', 'Gerenciar Obreiros', 'Equipe', 'Cadastrar, editar nome/cargo (atualiza histórico) e ver selo da função.'],
      ['12', 'Relatório Pastoral', 'Relatórios', 'Geral da Igreja e Individual por Obreiro em tela, WhatsApp, PDF e ZIP.'],
      ['13', 'Backup / Nuvem / Manual', 'Sistema', 'Sincronização, backup, novidades da versão, créditos e este manual.'],
    ],
    theme: 'striped',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.8, cellPadding: 2.6 },
    bodyStyles: { fontSize: 7.5, textColor: COLORS.slateDark, cellPadding: 2.3 },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center', fontStyle: 'bold', textColor: COLORS.indigo },
      1: { cellWidth: 42, fontStyle: 'bold', textColor: COLORS.navy },
      2: { cellWidth: 22, halign: 'center', textColor: COLORS.slateMuted },
      3: { cellWidth: CONTENT_W - 73 },
    },
  });
  y = getLastTableY(doc, y + 80) + 8;

  // Mini legenda visual de categorias
  const catLegend: { label: string; desc: string; color: RGB; bg: RGB }[] = [
    { label: 'Dia a Dia (1-3)', desc: 'Uso semanal nos cultos', color: COLORS.indigo, bg: COLORS.bgIndigo },
    { label: 'Louvores (4-8)', desc: 'Repertório e variedade', color: COLORS.emerald, bg: COLORS.emeraldBg },
    { label: 'Equipe (9-11)', desc: 'Escala e funções', color: COLORS.amber, bg: COLORS.amberBg },
    { label: 'Relat. & Sist. (12-13)', desc: 'Gestão e segurança', color: COLORS.violet, bg: COLORS.violetBg },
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
  y += 20;

  // Atalho de uso prático na página 3
  doc.setFillColor(...COLORS.bgSoft);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 44, 3, 3, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.navy);
  doc.text('EXEMPLO DE ROTINA SEMANAL E MENSAL', MARGIN_X + 5, y + 7);

  const routine: { when: string; action: string; color: RGB }[] = [
    { when: 'Antes do culto', action: 'Consulte Sugestão Escala e Taxa de Repetição se for montar escala ou repertório.', color: COLORS.indigo },
    { when: 'Durante / após', action: 'Lance louvores, escala e frequência na aba Novo Culto (funciona sem internet).', color: COLORS.emerald },
    { when: 'Logo em seguida', action: 'Abra o Histórico e envie o resumo formatado no grupo de WhatsApp.', color: COLORS.sky },
    { when: 'Todo fim de mês', action: 'Confira Lacunas de Dados no Histórico e baixe um backup JSON em Backup / Nuvem.', color: COLORS.amber },
    { when: 'Reunião pastoral', action: 'Gere o PDF completo na aba Relatório Pastoral com o período desejado.', color: COLORS.violet },
  ];
  let ry = y + 13;
  routine.forEach((rt) => {
    doc.setFillColor(...rt.color);
    doc.circle(MARGIN_X + 7.5, ry - 0.9, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...rt.color);
    doc.text(`${rt.when}:`, MARGIN_X + 11.5, ry);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slateDark);
    doc.text(safeText(rt.action), MARGIN_X + 41, ry, { maxWidth: CONTENT_W - 46 });
    ry += 6;
  });
  y += 50;

  // =========================================================================
  // CAPÍTULO 04 - GUIA DETALHADO DE CADA ABA (1 A 13)
  // =========================================================================
  doc.addPage();
  y = TOP_Y;

  registerChapter(
    '04',
    'Guia Detalhado de Cada Aba',
    'Explicação prática de cada tela, botão, filtro e dica para aproveitar 100% dos recursos do aplicativo.'
  );

  const tabGuides: TabGuideData[] = [
    {
      num: '1',
      name: 'Novo Culto',
      group: 'DIA A DIA',
      accent: COLORS.indigo,
      accentBg: COLORS.bgIndigo,
      purpose: 'Tela principal para lançar um culto novo (ou editar um registro vindo do Histórico).',
      bullets: [
        'Data e tipo automático: destaca Segunda (Glorificação), Quarta (Senhoras) e Quinta (Oração). No domingo, alterne entre EBD e DOM (noite).',
        'Reunião de Culto Profético: logo abaixo da data/período, indique o irmão responsável (exceto na EBD, onde fica oculto; não inclui Visitante nem Transmissão e não aparece no compartilhamento rápido dos hinos).',
        'Busca integrada de louvores: filtros sempre visíveis acima da busca (Todos, Coletânea 2018, Coletânea 2027, CIAS e Avulsos) e seletor de categoria. Buscar um número com uma coletânea marcada filtra apenas aquela edição.',
        'Contagem por ano e data do culto: o histórico de vezes cantadas e os dias desde a última vez consideram somente o ano da data marcada no formulário (começando zerado na virada do ano), calculados em relação à data do culto.',
        'Lista limpa e numerada: todos os itens aparecem por completo com numeração sequencial (#1, #2, #3...), inclusive os nomes completos dos grupos, e reorganização apenas arrastando (sem setas).',
        'Escala com Alpendre: no Portão adicione vários irmãos e marque "Alpendre" (que soma junto ao Portão nos relatórios).',
        'Texto Bíblico inteligente em 3 campos: digite a sigla ou nome no Livro (66 livros da Bíblia, pulando direto para o capítulo), informe o Cap. numérico e os Versículo(s) com "-" (ex.: 6-10) ou "," (ex.: 6, 10), com prévia pronta e atalho Texto livre.',
        'Dons Espirituais: logo acima de Frequência, informe se houve dons (Sim/Não) e, se Sim, a quantidade. Vale para todos os cultos (incluindo Quarta e EBD).',
        'Frequência inteligente: no culto normal informe Membros e Visitantes; na EBD, Adultos e CIAS separados com soma automática.',
      ],
      tip: 'O rascunho é salvo automaticamente no celular. Se sair do app no meio do culto, tudo continua lá ao voltar.',
      diagram: 'novoCulto',
    },
    {
      num: '2',
      name: 'Histórico & Lacunas de Dados',
      group: 'DIA A DIA',
      accent: COLORS.indigo,
      accentBg: COLORS.bgIndigo,
      purpose: 'Reúne todos os cultos salvos, agrupados por mês/ano, com filtros, relatórios e auditoria de preenchimento.',
      bullets: [
        'Busca livre e filtros avançados: localize por data, obreiro, hino, texto bíblico, tipo de culto ou edição da coletânea.',
        'Ações em cada registro: Editar (volta para Novo Culto preenchido), Excluir ou gerar Relatório.',
        'Exportação (individual ou em lote): WhatsApp, PDF/Imprimir ou Imagem, agora exibindo Culto Profético e Dons Espirituais quando preenchidos.',
        'Subaba Lacunas de Dados: verifica o ano vigente e lista dias sem culto lançado (exceto sexta-feira), além de cultos SEM hinos ou SEM registro de frequência.',
        'Ação rápida nas lacunas: clique para registrar o culto faltante já com data e tipo preenchidos, ou ignore feriados/exceções.',
      ],
      tip: 'Use "Lacunas de Dados" uma vez por mês para garantir que nenhum culto ficou sem presença ou louvores anotados.',
    },
    {
      num: '3',
      name: 'Frequência e Dons',
      group: 'DIA A DIA',
      accent: COLORS.indigo,
      accentBg: COLORS.bgIndigo,
      purpose: 'Painel de presença e Dons Espirituais com médias, evolução mensal e planilhas Excel.',
      bullets: [
        'Filtros combináveis: últimos 30, 90, 180 dias, Ano ou Tudo; além de Tipo de Culto e Busca.',
        'Visão Geral: Média de Público, Membros, Visitantes, Pico e Menor Presença, mais resumo rápido de Dons Espirituais.',
        'Sub-aba Dons Espirituais: totais, % de cultos com dons, média, gráfico de evolução mensal (Total ou %) junto à média de presença, divisão por tipo de culto e lista clicável.',
        'Lista Detalhada: inclui coluna Dons (Sim (X), Não ou —) e permite clicar para editar o registro.',
        'Excel completo: modelo, exportação e importação inteligente (.xlsx/.xls/.csv) com colunas opcionais de Dons Espirituais.',
      ],
      tip: 'Ao importar uma planilha Excel sem preencher as colunas de Dons, os registros já salvos no aplicativo são preservados.',
    },
    {
      num: '4',
      name: 'Hinos Restantes',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Mostra os hinos ainda não cantados e os já cantados, organizados por categoria e percentual de avanço.',
      bullets: [
        'Identidade musical cruzada: reconhece a mesma música entre Coletânea 2018 e 2027 para não sugerir como "nunca cantado".',
        'Filtros por Data inicial e Data final para conferir qualquer intervalo personalizado.',
        'Busca rápida por número ou título dentro das categorias.',
        'Botão "Compartilhar Relatório por Categorias" gera texto pronto para o WhatsApp (geral ou de uma categoria específica).',
      ],
      tip: 'Ótima aba para quem prepara o repertório e quer trazer hinos menos lembrados de uma categoria específica.',
    },
    {
      num: '5',
      name: 'Aprendizado',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Acompanha a evolução dos hinos novos ou em revisão da igreja em 4 etapas simples.',
      bullets: [
        'Adicione qualquer hino pela busca unificada (2018, 2027, CIAS ou Avulso).',
        'O painel de Progresso Geral mostra a contagem em cada etapa e permite filtrar rapidamente.',
        'Troque o status com apenas um toque conforme o grupo evolui nos ensaios.',
      ],
      tip: 'Combine com o Relatório Pastoral: o resumo do aprendizado aparece automaticamente na seção de louvores.',
      diagram: 'aprendizado',
    },
    {
      num: '6',
      name: 'Ranking Hinos',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Lista os hinos do mais cantado para o menos cantado em edições separadas ou consolidadas.',
      bullets: [
        '5 abas independentes: Coletânea 2018 (795), Coletânea 2027 (753), CIAS (241), Avulsos e Histórico Consolidado (2018 + 2027).',
        'Em 2018, 2027 e CIAS existem 3 filtros claros: Todos, Sem Clamor e Clamor (todos do mais cantado ao menos cantado).',
        'Seção expansível "Recorrência do Clamor" logo abaixo (em 2027 separa Clamor 1-56 e Corinhos de Clamor 823-827).',
        'No Histórico Consolidado filtre por: Presentes em 2018 e 2027, Exclusivos 2018, Exclusivos 2027 ou Todos do Acervo.',
      ],
      tip: 'Para enxergar a variedade real do repertório geral sem os hinos de abertura, clique no filtro "Sem Clamor".',
    },
    {
      num: '7',
      name: 'Taxa de Repetição',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Avalia a saúde do rodízio: quantas vezes cada hino se repetiu e em quantos dias voltou a ser cantado.',
      bullets: [
        'Escolha o escopo: Coletânea 2018, Coletânea 2027, CIAS ou Avulsos, e subfiltro Todos, Principais ou Clamor.',
        '3 visões: por vezes cantadas no ano, Intervalos de repetição (< 7, < 15 ou < 30 dias) e distribuição por Meses.',
        'Inclui busca rápida, ordenação e botão "Compartilhar no WhatsApp" com resumo formatado.',
      ],
      tip: 'Um hino cantado 2 a 4 vezes no ano e com intervalo de 30 dias ou mais representa um rodízio saudável.',
      diagram: 'repeticao',
    },
    {
      num: '8',
      name: 'Coletâneas',
      group: 'LOUVORES',
      accent: COLORS.emerald,
      accentBg: COLORS.emeraldBg,
      purpose: 'Consulta completa dos catálogos oficiais e gerenciamento dos louvores avulsos da igreja.',
      bullets: [
        'Visualize Todas as Edições, Coletânea 2018, Coletânea 2027, CIAS e Avulsos.',
        'Pesquise por número ou parte do título em qualquer edição.',
        'Cadastre, edite ou remova louvores avulsos. Ao renomear um avulso, o app atualiza automaticamente os cultos já salvos no histórico.',
      ],
      tip: 'Evite cadastrar avulsos com nomes parecidos (ex.: com e sem acento diferente) para manter as estatísticas exatas.',
    },
    {
      num: '9',
      name: 'Ranking Obreiros',
      group: 'EQUIPE',
      accent: COLORS.amber,
      accentBg: COLORS.amberBg,
      purpose: 'Mostra o total de atuações de cada irmão no período, separado por Portão, Louvor, Palavra e Culto Profético.',
      bullets: [
        'Ordenado do maior para o menor total de atos, com o selo do cargo ao lado de cada nome.',
        'As quatro caixas (Portão, Louvor, Palavra e Profético) são clicáveis: abrem uma gaveta lateral com todas as datas e cultos realizados.',
        'Atuações marcadas como Alpendre aparecem identificadas na lista detalhada e somam junto ao Portão.',
      ],
      tip: 'Use o seletor "Ciclo / Ano dos Dados" no topo para alternar entre o ano atual e o histórico geral.',
    },
    {
      num: '10',
      name: 'Sugestão Escala',
      group: 'EQUIPE',
      accent: COLORS.amber,
      accentBg: COLORS.amberBg,
      purpose: 'Auxilia a montar a escala semanal de forma equilibrada, olhando quem atuou menos em cada dia.',
      bullets: [
        'Filtre por: GERAL, SEGUNDA, TERÇA, QUARTA, QUINTA, SÁBADO, EBD e DOM.',
        'Respeita automaticamente as funções válidas de cada dia (ex.: Quarta: Portão e Culto Profético; EBD: sem Culto Profético).',
      ],
      tip: 'Ótimo ponto de partida para distribuir oportunidades sem sobrecarregar sempre os mesmos irmãos.',
    },
    {
      num: '11',
      name: 'Gerenciar Obreiros',
      group: 'EQUIPE',
      accent: COLORS.amber,
      accentBg: COLORS.amberBg,
      purpose: 'Cadastro oficial da equipe, com edição completa de nome e cargo e visualização limpa da função.',
      bullets: [
        'Adicione novos irmãos já escolhendo o cargo (Pastor, Ungido, Diácono ou Obreiro) no próprio formulário de cadastro.',
        'Lista mais limpa: cada linha exibe apenas o selo da função escolhida (sem caixas de seleção soltas). O cargo é alterado somente ao cadastrar ou editar.',
        'Editar nome e cargo (ícone de lápis): ao alterar o nome de um irmão, todos os cultos registrados (Portão com Alpendre, Louvor, Palavra e Culto Profético), rascunho, rankings, relatórios e observações individuais são atualizados automaticamente.',
        'Ao remover um irmão, o aplicativo pede confirmação e preserva o histórico anterior. A classificação define os selos no Ranking, "Origem da Palavra" e regras do Relatório Pastoral.',
      ],
      tip: 'Marcar corretamente quem é o Pastor garante que ele tenha destaque próprio e não distorça a média do rodízio do Portão.',
      diagram: 'cargos',
    },
    {
      num: '12',
      name: 'Relatório Pastoral',
      group: 'RELATÓRIOS',
      accent: COLORS.violet,
      accentBg: COLORS.violetBg,
      purpose: 'Reúne o Relatório Geral da Igreja e o novo Relatório Individual por Obreiro para reuniões e envio privado.',
      bullets: [
        'Dois modos no topo: Relatório Geral da Igreja (visão completa) e Individual por Obreiro (análise privada de um irmão por vez).',
        'Períodos prontos: Ano/Histórico, 1º Semestre, 2º Semestre, Mês específico, 30 dias, 90 dias ou Personalizado.',
        'Relatório Geral personalizável: escolha os blocos (Geral, Presença e Dons, Louvores, Equipe e Extras), com atalhos Relatório Completo, Resumo Essencial e Limpar, salvos automaticamente no aparelho.',
        'Cobertura Geral e por Categoria: nos Louvores, exibe o gráfico de porcentagem total da Coletânea Principal (Clamor e demais) e da Coletânea CIAS, com o detalhamento por categoria logo abaixo (a separação sem Clamor fica apenas na Taxa de Repetição).',
        'Relatório Individual privado: mostra apenas os dados daquele irmão (sem rankings, comparativos ou nomes dos demais), com números reais + porcentagens por função, dias da semana e livros bíblicos.',
        'Panorama da Igreja e reflexão no Individual: opção de incluir a frequência geral e Dons Espirituais (sem a parte de louvores), mensagem final respeitosa e observação opcional do pastor.',
        'Exportação completa: baixe o PDF do Geral, o PDF Individual, compartilhe no WhatsApp ou gere um pacote ZIP com um PDF separado para cada obreiro.',
      ],
      tip: 'Use "Resumo Essencial" para reuniões rápidas e o modo "Individual por Obreiro" (ou envio em lote .zip) para acompanhar cada irmão com respeito e privacidade.',
    },
    {
      num: '13',
      name: 'Backup / Nuvem / Manual',
      group: 'SISTEMA',
      accent: COLORS.sky,
      accentBg: COLORS.skyBg,
      purpose: 'Central de segurança dos dados, sincronização entre aparelhos, novidades da versão e acesso a este manual.',
      bullets: [
        'Nuvem: acompanhe status da conexão, última sincronia e acione "Forçar Sincronia" quando quiser.',
        'Modo Igreja (Sem Internet): botão "Garantir Gravação no Celular" confirma que os registros estão salvos localmente.',
        'Exportar / Importar Local: baixe um arquivo .json completo ou restaure um backup anterior.',
        'Manual do Usuário: consulte o resumo rápido na tela ou baixe este PDF diagramado sempre que precisar.',
        'Novidades e Contato: botão "Ver novidades" para rever a tela de atualização, versão atual e contato do desenvolvedor.',
        'Forçar Atualização: limpa cache visual antigo se o app ficar desatualizado, sem apagar seus cultos salvos.',
      ],
      tip: 'Guarde um backup .json por mês no Google Drive ou no computador como cópia extra de segurança.',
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
      doc.text('EXEMPLO DAS 5 FAIXAS DE REPETIÇÃO (RELATÓRIO PASTORAL - SEM CLAMOR):', dx, dy + 2.8);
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
    // Pré-calcula altura exata para nunca cortar um card ao meio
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

    newPageIfNeeded(cardHeight + 3.5);

    // Moldura do card
    doc.setFillColor(...COLORS.white);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, cardHeight, 2.5, 2.5, 'FD');

    // Cabeçalho colorido suave
    doc.setFillColor(...tab.accentBg);
    doc.roundedRect(MARGIN_X + 0.3, y + 0.3, CONTENT_W - 0.6, headerHeight, 2.2, 2.2, 'F');
    doc.setFillColor(...tab.accent);
    doc.rect(MARGIN_X, y, 2.4, cardHeight, 'F');

    // Bolinha numerada
    doc.setFillColor(...tab.accent);
    doc.circle(MARGIN_X + 8.5, y + 6.0, 3.6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.white);
    doc.text(tab.num, MARGIN_X + 8.5, y + 7.2, { align: 'center' });

    // Nome da aba + selo de grupo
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

    // Propósito
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.slate);
    doc.text(purposeLines, MARGIN_X + 14.5, y + 9.8);

    // Bullets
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

    // Diagrama embutido opcional
    if (tab.diagram) {
      cy += 1;
      cy += drawInlineDiagram(tab.diagram, MARGIN_X + 5.5, cy, innerW - 1);
    }

    // Faixa de Dica prática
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
  // CAPÍTULO 05 - REGRAS PADRÃO CONSIDERADAS PELO SISTEMA
  // =========================================================================
  ensureSpace(78);
  y += 2;
  registerChapter(
    '05',
    'Regras Padrão da Igreja no Sistema',
    'Para manter os números fiéis à realidade dos cultos, o app aplica automaticamente as regras abaixo.'
  );

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['Regra / Dia', 'Como é contabilizado', 'Nas sugestões automáticas']],
    body: [
      [
        'Alpendre',
        'Mantém a etiqueta "(Alpendre)" na lista detalhada, mas soma junto ao Portão.',
        'Conta normalmente como atuação de Portão.',
      ],
      [
        'Quarta-feira (Senhoras)',
        'Registra e contabiliza apenas a função Portão.',
        'Nunca sugere Louvor nem Palavra neste dia.',
      ],
      [
        'Segunda-feira (Glorificação)',
        'Registra e contabiliza Portão e Louvor.',
        'Nunca sugere Palavra neste dia.',
      ],
      [
        'Domingo à noite (Palavra)',
        'Se houver registro, contabiliza normalmente para quem ministrou.',
        'Não sugere para obreiros/diáconos/ungidos (normalmente Pastor).',
      ],
      [
        'EBD (Palavra)',
        'Se houver registro, contabiliza normalmente para quem ministrou.',
        'Não sugere para obreiros/diáconos/ungidos (Pastor ou satélite).',
      ],
      [
        'Hinos de Clamor',
        'Acompanhados à parte no Ranking e em Recorrência do Clamor.',
        'Ficam fora da Taxa de Repetição do repertório principal.',
      ],
      [
        'Visitantes no Relatório',
        'Calculados pela média por culto (e % da média de público).',
        'Evita inflar o total com visitantes que retornam várias vezes.',
      ],
      [
        'Reunião de Culto Profético',
        'Sempre 1 irmão cadastrado (sem Visitante/Transmissão). Oculta na EBD.',
        'Soma no Ranking e Sugestão Escala; não sai no envio rápido de hinos.',
      ],
      [
        'Dons Espirituais',
        'Registro Sim/Não e quantidade, válido para todos os cultos (inclui EBD).',
        'Entra no Histórico, nos Relatórios de Culto e no Relatório Pastoral.',
      ],
      [
        'Virada de Ano (Louvores)',
        'Na tela Novo Culto, conta apenas o ano da data marcada no formulário.',
        'Dias desde a última vez comparam com a data do culto (não com hoje).',
      ],
      [
        'Edição de Nome do Obreiro',
        'Renomear em Gerenciar Obreiros atualiza todos os cultos e rascunhos.',
        'Preserva "(Alpendre)" no Portão e mantém rankings e notas sincronizados.',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontSize: 7.7, cellPadding: 2.6 },
    bodyStyles: { fontSize: 7.4, textColor: COLORS.slateDark, cellPadding: 2.3 },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold', textColor: COLORS.navy },
      1: { cellWidth: 68 },
      2: { cellWidth: CONTENT_W - 110 },
    },
  });
  y = getLastTableY(doc, y + 60) + 9;

  // =========================================================================
  // CAPÍTULO 06 - DÚVIDAS FREQUENTES & SOLUÇÃO RÁPIDA
  // =========================================================================
  registerChapter(
    '06',
    'Dúvidas Frequentes e Solução Rápida',
    'Respostas diretas para as situações mais comuns no uso diário do aplicativo.',
    75
  );

  const faqs: { q: string; a: string }[] = [
    {
      q: 'Usei o app sem internet dentro da igreja. Posso perder os dados?',
      a: 'Não. Todo registro fica salvo na hora na memória do próprio aparelho (LocalStorage e IndexedDB). Assim que o celular voltar a ter internet e você estiver logado, a sincronização envia tudo para a nuvem automaticamente.',
    },
    {
      q: 'Mais de uma pessoa pode lançar cultos ao mesmo tempo?',
      a: 'Sim. Basta entrar com a mesma conta em cada aparelho e aguardar o status "Nuvem Conectada". O sistema usa mesclagem inteligente para juntar as edições feitas em celulares diferentes sem apagar o trabalho do outro.',
    },
    {
      q: 'Atualizei o app e abriu uma versão antiga ou tela azul. Como resolver?',
      a: 'Toque em "Atualizar e recarregar" (se aparecer o aviso) ou acesse Backup / Nuvem / Manual e clique em "Forçar Atualização". Isso limpa apenas o cache visual antigo e mantém todos os seus cultos intactos.',
    },
    {
      q: 'Por que o Relatório Pastoral mostra média de visitantes em vez da soma?',
      a: 'Porque o app não identifica visitantes individualmente pelo nome. Se o mesmo visitante voltar várias vezes no mês, a soma inflaria o número real. A média por culto dá uma leitura muito mais fiel.',
    },
    {
      q: 'Como guardar uma cópia extra fora do celular?',
      a: 'Acesse a aba Backup / Nuvem / Manual e clique em "Baixar Arquivo" para salvar um arquivo .json (ex.: uma vez por mês). Guarde no Google Drive, e-mail ou computador para poder restaurar em qualquer momento.',
    },
    {
      q: 'Mudei o ano da data em Novo Culto e os louvores apareceram zerados. Por quê?',
      a: 'Isso é proposital: ao montar um culto, o app mostra apenas o histórico e a última vez cantada dentro daquele mesmo ano da data marcada, exatamente como funciona com os rankings e obreiros. Os dados dos anos anteriores continuam salvos para consulta.',
    },
    {
      q: 'Se eu corrigir o nome de um obreiro, perco as contagens antigas dele?',
      a: 'Não! Ao editar o nome pelo botão de lápis em Gerenciar Obreiros, o aplicativo atualiza automaticamente todos os cultos registrados (Portão com Alpendre, Louvor, Palavra e Culto Profético), rankings, relatórios e observações individuais salvas.',
    },
    {
      q: 'O que é a janela de "Novidades da Atualização" que abriu ao entrar?',
      a: 'Sempre que o aplicativo recebe uma nova versão, essa tela mostra um resumo rápido do que mudou apenas na primeira abertura. Para consultá-la novamente depois, basta tocar em "Ver novidades" na aba Backup / Nuvem / Manual.',
    },
  ];

  for (const fq of faqs) {
    const qLines = doc.splitTextToSize(safeText(fq.q), CONTENT_W - 14);
    const aLines = doc.splitTextToSize(safeText(fq.a), CONTENT_W - 14);
    const fh = qLines.length * 3.8 + aLines.length * 3.5 + 7.5;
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
    doc.setFontSize(8.1);
    doc.setTextColor(...COLORS.navy);
    doc.text(qLines, MARGIN_X + 11, y + 5.7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(...COLORS.slate);
    doc.text(aLines, MARGIN_X + 11, y + 5.7 + qLines.length * 3.8 + 1.2);

    y += fh + 3.2;
  }

  // Novidades da última versão (alimentado automaticamente por CHANGELOG_RELEASES)
  const latestRelease = CHANGELOG_RELEASES[0];
  if (latestRelease && latestRelease.items.length > 0) {
    const relItemLines = latestRelease.items.map((item) => ({
      title: safeText(item.title),
      descLines: doc.splitTextToSize(safeText(item.description), CONTENT_W - 14),
    }));
    const relBoxH =
      14 +
      relItemLines.reduce((sum, it) => sum + 4.2 + it.descLines.length * 3.1 + 2.2, 0);
    ensureSpace(relBoxH + 6);
    y += 2;
    doc.setFillColor(...COLORS.bgIndigo);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, relBoxH, 2.5, 2.5, 'FD');
    doc.setFillColor(...COLORS.indigo);
    doc.rect(MARGIN_X, y, 2.4, relBoxH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.indigo);
    doc.text(
      safeText(`NOVIDADES DA VERSÃO v${latestRelease.version} (${latestRelease.date})`),
      MARGIN_X + 6.5,
      y + 6.2
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.1);
    doc.setTextColor(...COLORS.slate);
    doc.text(safeText(latestRelease.headline), MARGIN_X + 6.5, y + 10.2);

    let ry = y + 15;
    relItemLines.forEach((it) => {
      doc.setFillColor(...COLORS.crimson);
      doc.circle(MARGIN_X + 8.0, ry - 0.9, 1.0, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(...COLORS.navy);
      doc.text(it.title, MARGIN_X + 11, ry);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.9);
      doc.setTextColor(...COLORS.slateDark);
      doc.text(it.descLines, MARGIN_X + 11, ry + 3.4);
      ry += 4.2 + it.descLines.length * 3.1 + 2.2;
    });
    y += relBoxH + 3;
  }

  // Cartão final de encerramento
  ensureSpace(26);
  y += 4;
  doc.setFillColor(...COLORS.navy);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 22, 3, 3, 'F');
  doc.setFillColor(...COLORS.crimson);
  doc.rect(MARGIN_X, y, 2.8, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.white);
  doc.text(`Pronto para explorar todos os recursos! (v${APP_VERSION})`, MARGIN_X + 7, y + 7.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(203, 213, 225);
  doc.text(
    safeText(
      `Manual gerado em ${dateLabel} - ${churchLabel}. Compartilhe este PDF com obreiros, regentes e secretários.`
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
  let ty = tocStartY + 15;
  tocEntries.forEach((entry) => {
    doc.setFillColor(...COLORS.bgIndigo);
    doc.roundedRect(MARGIN_X, ty - 4.4, 9.5, 6.8, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.indigo);
    doc.text(entry.num, MARGIN_X + 4.75, ty + 0.1, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.6);
    doc.setTextColor(...COLORS.navy);
    doc.text(safeText(entry.title), MARGIN_X + 12.5, ty - 0.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.1);
    doc.setTextColor(...COLORS.slateMuted);
    doc.text(safeText(entry.subtitle), MARGIN_X + 12.5, ty + 3.4, {
      maxWidth: CONTENT_W - 32,
    });

    // Pontilhado + número da página
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...COLORS.indigo);
    doc.text(`Pág. ${entry.page}`, MARGIN_X + CONTENT_W, ty, { align: 'right' });

    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, ty + 6.4, MARGIN_X + CONTENT_W, ty + 6.4);

    ty += 14.5;
  });

  // =========================================================================
  // CABEÇALHO E RODAPÉ EM TODAS AS PÁGINAS INTERNAS (Pág. 2+)
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);

    // Cabeçalho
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

    // Rodapé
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
