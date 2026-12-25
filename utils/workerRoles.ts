import { WorkerRole, WorkerRolesMap } from '../types';

export interface WorkerRoleOption {
  id: WorkerRole;
  label: string;
  plural: string;
  short: string;
  badgeClass: string;
  pdfBg: [number, number, number];
  pdfText: [number, number, number];
}

export const WORKER_ROLE_OPTIONS: WorkerRoleOption[] = [
  {
    id: 'pastor',
    label: 'Pastor',
    plural: 'Pastores',
    short: 'Pr.',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    pdfBg: [254, 243, 199],
    pdfText: [146, 64, 14],
  },
  {
    id: 'ungido',
    label: 'Ungido',
    plural: 'Ungidos',
    short: 'Ung.',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    pdfBg: [224, 231, 255],
    pdfText: [55, 48, 163],
  },
  {
    id: 'diacono',
    label: 'Diácono',
    plural: 'Diáconos',
    short: 'Diác.',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    pdfBg: [209, 250, 229],
    pdfText: [6, 95, 70],
  },
  {
    id: 'obreiro',
    label: 'Obreiro',
    plural: 'Obreiros',
    short: 'Obr.',
    badgeClass: 'bg-slate-200/80 text-slate-700 border-slate-200',
    pdfBg: [241, 245, 249],
    pdfText: [71, 85, 105],
  },
];

export const WORKER_ROLE_MAP: Record<WorkerRole, WorkerRoleOption> = WORKER_ROLE_OPTIONS.reduce(
  (acc, opt) => {
    acc[opt.id] = opt;
    return acc;
  },
  {} as Record<WorkerRole, WorkerRoleOption>
);

export const getWorkerRole = (name: string, rolesMap?: WorkerRolesMap): WorkerRole => {
  if (!rolesMap || !name) return 'obreiro';
  const clean = name.trim();
  const found =
    rolesMap[clean] ||
    rolesMap[clean.toUpperCase()] ||
    Object.entries(rolesMap).find(([k]) => k.trim().toUpperCase() === clean.toUpperCase())?.[1];
  if (found === 'pastor' || found === 'ungido' || found === 'diacono' || found === 'obreiro') {
    return found;
  }
  return 'obreiro';
};

export const getWorkerRoleMeta = (role: WorkerRole): WorkerRoleOption => {
  return WORKER_ROLE_MAP[role] || WORKER_ROLE_MAP.obreiro;
};

/**
 * Regras da igreja local (ICM):
 * - Quarta-feira (Culto das Senhoras): realizado pelas irmãs, só tem obreiro no Portão.
 * - Segunda-feira (Glorificação): não tem Palavra de obreiro (apenas Portão e Louvor).
 */
export const isServiceTypeEligibleForRole = (
  serviceTypeKey: string,
  role: 'gate' | 'praise' | 'word' | 'propheticMeeting'
): boolean => {
  if (role === 'propheticMeeting') return serviceTypeKey !== 'ebd';
  if (role === 'gate') return true;
  if (serviceTypeKey === 'quarta') return false;
  if (serviceTypeKey === 'segunda' && role === 'word') return false;
  return true;
};

export const ROLE_SORT_PRIORITY: Record<WorkerRole, number> = {
  pastor: 0,
  ungido: 1,
  diacono: 2,
  obreiro: 3,
};
