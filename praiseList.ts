import { buildInitialPraiseList } from './utils/praiseCatalog';

/**
 * Coletânea Unificada (2018 / 2027) + CIAS (01 a 241).
 * Preserva 100% da Coletânea 2018 (00 a 794), acrescenta os 65 exclusivos de 2027
 * e mantém integralmente as 241 músicas das CIAS.
 */
export const MASSIVE_PRAISE_LIST: string[] = buildInitialPraiseList();
