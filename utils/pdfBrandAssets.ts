/**
 * Recursos oficiais da identidade visual (paleta petróleo da textura do mapa-múndi,
 * logotipo oficial transparente em alta resolução e textura de mapa).
 */

export const ICM_LOGO_URL = '/assets/icm-logo-clean.png';

export const ICM_MAP_TEXTURE_URL =
  '/assets/aistudio/Screenshot_2026-12-26-22-11-11-319_com.microsoft.office.powerpoint-edit_78482019.jpg';

export const ICM_PALETTE = {
  ivory: '#f8f7f3',
  soft: '#f5f5f5',
  darkred: '#8B0000',
  crimson: '#b41926',
  logoRed: '#ed1e23',
  navy: '#213d44',      // Tom petróleo profundo (base do mapa)
  surface: '#294e56',   // Tom exato do oceano do mapa
  blue: '#2c525b',      // Tom principal do mapa-múndi
  blueLight: '#305960', // Tom dos continentes do mapa
  deep: '#172c31',      // Sombra profunda
} as const;

export interface ProcessedLogoAsset {
  dataUrl: string;
  aspectRatio: number; // width / height
}

export interface PdfBrandAssets {
  logo: ProcessedLogoAsset | null;
  pastoralBanner: string | null; // 210x56 aspect ratio, slate-teal + subtle map
  manualBanner: string | null; // 210x134 aspect ratio, slate-teal + subtle map
}

let cachedAssetsPromise: Promise<PdfBrandAssets> | null = null;

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

/**
 * Carrega o PNG transparente oficial da logo "im" (já recortado em alta resolução)
 * preservando canal alfa e proporção exata para inserção nítida nos PDFs.
 */
const processLogo = (img: HTMLImageElement): ProcessedLogoAsset => {
  const outW = img.naturalWidth || img.width;
  const outH = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataUrl: '',
      aspectRatio: outW / Math.max(1, outH),
    };
  }

  ctx.clearRect(0, 0, outW, outH);
  ctx.drawImage(img, 0, 0, outW, outH);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    aspectRatio: outW / Math.max(1, outH),
  };
};

/**
 * Compõe a textura de mapa-múndi nas cores originais petróleo (#213d44 / #2c525b / #305960)
 * com recorte proporcional (cover) sem distorção para cabeçalhos e capas de PDF.
 */
const processMapBanner = (
  img: HTMLImageElement,
  outW: number,
  outH: number,
  mapOpacity: number
): string => {
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const baseGrad = ctx.createLinearGradient(0, 0, outW, outH);
  baseGrad.addColorStop(0, '#1e383e');
  baseGrad.addColorStop(0.55, '#294e56');
  baseGrad.addColorStop(1, '#2c525b');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, outW, outH);

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const targetRatio = outW / outH;
  const imgRatio = iw / Math.max(1, ih);

  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = Math.max(0, (ih - sh) * 0.42);
  }

  ctx.save();
  ctx.globalAlpha = mapOpacity;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  ctx.restore();

  // Véu suave escuro à esquerda para máxima legibilidade dos títulos brancos
  const vignette = ctx.createLinearGradient(0, 0, outW, 0);
  vignette.addColorStop(0, 'rgba(23, 44, 49, 0.48)');
  vignette.addColorStop(0.55, 'rgba(33, 61, 68, 0.22)');
  vignette.addColorStop(1, 'rgba(44, 82, 91, 0.08)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, outW, outH);

  return canvas.toDataURL('image/jpeg', 0.88);
};

export const loadPdfBrandAssets = (): Promise<PdfBrandAssets> => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve({
      logo: null,
      pastoralBanner: null,
      manualBanner: null,
    });
  }

  if (!cachedAssetsPromise) {
    cachedAssetsPromise = (async () => {
      let logo: ProcessedLogoAsset | null = null;
      let pastoralBanner: string | null = null;
      let manualBanner: string | null = null;

      try {
        const logoImg = await loadImage(ICM_LOGO_URL);
        const processed = processLogo(logoImg);
        if (processed.dataUrl) logo = processed;
      } catch {
        logo = null;
      }

      try {
        const mapImg = await loadImage(ICM_MAP_TEXTURE_URL);
        pastoralBanner = processMapBanner(mapImg, 1260, 336, 0.65) || null;
        manualBanner = processMapBanner(mapImg, 1260, 804, 0.68) || null;
      } catch {
        pastoralBanner = null;
        manualBanner = null;
      }

      return { logo, pastoralBanner, manualBanner };
    })();
  }

  return cachedAssetsPromise;
};
