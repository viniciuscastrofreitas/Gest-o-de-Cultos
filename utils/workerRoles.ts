import { ServiceRecord, WorkerRole, WorkerRolesMap } from '../types';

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
 * - Quarta-feira (Culto das Senhoras): realizado pelas irmãs, só tem obreiro no Portão (sem Louvor, Palavra nem Culto Profético).
 * - Segunda-feira (Glorificação): não tem Palavra de obreiro (apenas Portão, Louvor e Culto Profético).
 * - EBD (Domingo manhã): não tem Culto Profético.
 */
export const isServiceTypeEligibleForRole = (
  serviceTypeKey: string,
  role: 'gate' | 'praise' | 'word' | 'propheticMeeting'
): boolean => {
  if (role === 'propheticMeeting') return serviceTypeKey !== 'ebd' && serviceTypeKey !== 'quarta';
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

const ALPENDRE_SUFFIX_RE = /\s*\(Alpendre\)\s*$/i;

/**
 * Substitui um obreiro em todas as funções de um registro de culto
 * (Portão preservando sufixo "(Alpendre)", Louvor, Palavra e Culto Profético).
 */
export const renameWorkerInServiceRoles = (
  roles: ServiceRecord['roles'],
  oldName: string,
  newName: string
): { roles: ServiceRecord['roles']; changed: boolean } => {
  const oldNorm = oldName.trim().toUpperCase();
  const cleanNew = newName.trim();
  if (!oldNorm || !cleanNew) return { roles, changed: false };

  let changed = false;
  const nextRoles: ServiceRecord['roles'] = { ...roles };

  if (roles.gate) {
    const updatedParts = roles.gate
      .split(',')
      .map((rawPart) => {
        const trimmed = rawPart.trim();
        if (!trimmed) return '';
        const hasAlpendre = ALPENDRE_SUFFIX_RE.test(trimmed);
        const bareName = hasAlpendre
          ? trimmed.replace(ALPENDRE_SUFFIX_RE, '').trim()
          : trimmed;
        if (bareName.toUpperCase() === oldNorm) {
          changed = true;
          return hasAlpendre ? `${cleanNew} (Alpendre)` : cleanNew;
        }
        return trimmed;
      })
      .filter(Boolean);

    const nextGate = updatedParts.join(', ');
    if (nextGate !== roles.gate) {
      nextRoles.gate = nextGate;
    }
  }

  if (roles.praise && roles.praise.trim().toUpperCase() === oldNorm) {
    if (roles.praise !== cleanNew) changed = true;
    nextRoles.praise = cleanNew;
  }

  if (roles.word && roles.word.trim().toUpperCase() === oldNorm) {
    if (roles.word !== cleanNew) changed = true;
    nextRoles.word = cleanNew;
  }

  if (roles.propheticMeeting && roles.propheticMeeting.trim().toUpperCase() === oldNorm) {
    if (roles.propheticMeeting !== cleanNew) changed = true;
    nextRoles.propheticMeeting = cleanNew;
  }

  return { roles: changed ? nextRoles : roles, changed };
};

/**
 * Conta em quantos cultos do histórico o obreiro aparece (qualquer função).
 */
export const countWorkerOccurrencesInHistory = (
  history: ServiceRecord[],
  workerName: string
): number => {
  const targetNorm = workerName.trim().toUpperCase();
  if (!targetNorm) return 0;

  let count = 0;
  for (const record of history) {
    const roles = record.roles;
    if (!roles) continue;

    const inGate = (roles.gate || '').split(',').some((rawPart) => {
      const bare = rawPart.trim().replace(ALPENDRE_SUFFIX_RE, '').trim();
      return bare.toUpperCase() === targetNorm;
    });
    const inPraise = (roles.praise || '').trim().toUpperCase() === targetNorm;
    const inWord = (roles.word || '').trim().toUpperCase() === targetNorm;
    const inProphetic = (roles.propheticMeeting || '').trim().toUpperCase() === targetNorm;

    if (inGate || inPraise || inWord || inProphetic) {
      count += 1;
    }
  }
  return count;
};
