import { AppData, PraiseLearningItem, ServiceRecord, WorkerRolesMap } from '../types';
import { DEFAULT_WORKERS_LIST } from '../constants';
import { normalizeServiceDescription, parseLocalDate, toLocalDateString } from './dateUtils';
import {
  buildInitial2027List,
  formatDualPipeDisplay,
  getCanonicalSongKey,
  hasDualCatalogFormat,
  sanitizeCollection2018,
  sanitizeCollection2027,
} from './praiseCatalog';

export const normalizeHistoryRecords = (records: ServiceRecord[]): ServiceRecord[] => {
  return records.map((r) => {
    const cleanDate = toLocalDateString(r.date);
    return {
      ...r,
      date: cleanDate,
      description: normalizeServiceDescription(cleanDate, r.description),
    };
  });
};

const toMillis = (iso?: string | null): number => {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
};

const recordContentMatches = (a: ServiceRecord, b: ServiceRecord): boolean => {
  return (
    a.date === b.date &&
    a.description === b.description &&
    (a.collectionEdition || '2018') === (b.collectionEdition || '2018') &&
    JSON.stringify(a.songs) === JSON.stringify(b.songs) &&
    JSON.stringify(a.songEntries || []) === JSON.stringify(b.songEntries || []) &&
    JSON.stringify(a.roles) === JSON.stringify(b.roles) &&
    JSON.stringify(a.attendance || {}) === JSON.stringify(b.attendance || {}) &&
    JSON.stringify(a.spiritualGifts || {}) === JSON.stringify(b.spiritualGifts || {})
  );
};

const arraysEqual = <T,>(a: T[], b: T[]): boolean => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
};

export interface MergeCloudResult {
  merged: AppData;
  changedFromLocal: boolean;
  shouldPushToCloud: boolean;
}

export const mergeAppData = (
  local: AppData,
  remote: Partial<AppData> | null | undefined,
  remoteUpdatedAt?: string | null
): MergeCloudResult => {
  const localDeleted = Array.isArray(local.deletedIds) ? local.deletedIds : [];
  const remoteDeleted = Array.isArray(remote?.deletedIds) ? remote.deletedIds : [];

  const mergedDeletedIds = Array.from(new Set([...localDeleted, ...remoteDeleted])).slice(0, 300);
  const deletedSet = new Set(mergedDeletedIds);

  const normalizedLocalHistory = normalizeHistoryRecords(local.history || []).filter(
    (r) => !deletedSet.has(r.id)
  );

  // Se ainda não há dados na nuvem, mantém exatamente o local e envia para a nuvem se houver dados
  if (!remote) {
    const hasMeaningfulLocalData =
      normalizedLocalHistory.length > 0 ||
      (local.customSongs?.length || 0) > 0 ||
      (local.learningList?.length || 0) > 0 ||
      mergedDeletedIds.length > 0 ||
      Boolean(local.pendingCloudSync);

    return {
      merged: {
        ...local,
        history: normalizedLocalHistory,
        deletedIds: mergedDeletedIds,
      },
      changedFromLocal: false,
      shouldPushToCloud: hasMeaningfulLocalData,
    };
  }

  const normalizedRemoteHistory = Array.isArray(remote.history)
    ? normalizeHistoryRecords(remote.history)
    : [];

  let shouldPushToCloud = Boolean(local.pendingCloudSync);

  // Se a nuvem ainda tem algum registro que foi excluído localmente, precisamos enviar a exclusão
  for (const r of normalizedRemoteHistory) {
    if (deletedSet.has(r.id)) {
      shouldPushToCloud = true;
      break;
    }
  }

  const localMap = new Map<string, ServiceRecord>();
  for (const item of normalizedLocalHistory) {
    localMap.set(item.id, item);
  }

  const remoteMap = new Map<string, ServiceRecord>();
  for (const item of normalizedRemoteHistory) {
    if (!deletedSet.has(item.id)) {
      remoteMap.set(item.id, item);
    }
  }

  const allIds = new Set<string>([...localMap.keys(), ...remoteMap.keys()]);
  const mergedHistoryList: ServiceRecord[] = [];
  let historyDiffersFromLocal = false;

  for (const id of allIds) {
    const lItem = localMap.get(id);
    const rItem = remoteMap.get(id);

    if (lItem && !rItem) {
      // Relatório salvo localmente que ainda não foi para a nuvem: NUNCA apagar!
      mergedHistoryList.push(lItem);
      shouldPushToCloud = true;
    } else if (!lItem && rItem) {
      // Relatório vindo da nuvem (ex.: salvo em outro aparelho)
      mergedHistoryList.push(rItem);
      historyDiffersFromLocal = true;
    } else if (lItem && rItem) {
      const lTime = toMillis(lItem.updatedAt);
      const rTime = toMillis(rItem.updatedAt);

      if (lTime > rTime) {
        mergedHistoryList.push(lItem);
        if (!recordContentMatches(lItem, rItem)) {
          shouldPushToCloud = true;
        }
      } else if (rTime > lTime) {
        mergedHistoryList.push(rItem);
        if (!recordContentMatches(lItem, rItem)) {
          historyDiffersFromLocal = true;
        }
      } else if (recordContentMatches(lItem, rItem)) {
        mergedHistoryList.push(lItem);
      } else if (local.pendingCloudSync) {
        mergedHistoryList.push(lItem);
        shouldPushToCloud = true;
      } else {
        mergedHistoryList.push(rItem);
        historyDiffersFromLocal = true;
      }
    }
  }

  // Preserva ordenação por data decrescente (mais recentes no topo)
  mergedHistoryList.sort((a, b) => {
    const timeA = parseLocalDate(a.date)?.getTime() || 0;
    const timeB = parseLocalDate(b.date)?.getTime() || 0;
    if (timeB !== timeA) return timeB - timeA;
    // Em datas iguais (ex.: DOM e EBD), mantém DOM antes ou ordem mais recentemente editada
    const updDiff = toMillis(b.updatedAt) - toMillis(a.updatedAt);
    if (updDiff !== 0) return updDiff;
    return (b.description || '').localeCompare(a.description || '');
  });

  // Merge learningList por identidade musical mantendo formato integrado "N18 / N27 — Título"
  const localLearning = local.learningList || [];
  const remoteLearning = Array.isArray(remote.learningList) ? remote.learningList : [];
  const learningMap = new Map<string, PraiseLearningItem>();
  for (const item of remoteLearning) {
    const key = getCanonicalSongKey(item.song);
    const existing = learningMap.get(key);
    if (!existing || toMillis(item.updatedAt) > toMillis(existing.updatedAt)) {
      learningMap.set(key, { ...item, song: formatDualPipeDisplay(item.song) });
    }
  }
  for (const item of localLearning) {
    const key = getCanonicalSongKey(item.song);
    const normalizedItem: PraiseLearningItem = { ...item, song: formatDualPipeDisplay(item.song) };
    const existing = learningMap.get(key);
    if (!existing) {
      learningMap.set(key, normalizedItem);
      shouldPushToCloud = true;
    } else if (toMillis(item.updatedAt) > toMillis(existing.updatedAt)) {
      learningMap.set(key, normalizedItem);
      shouldPushToCloud = true;
    }
  }
  const mergedLearningList = Array.from(learningMap.values());

  const localMeta = local.metaUpdatedAt || {};
  const remoteMeta = remote.metaUpdatedAt || {};

  // Merge customSongs com carimbo independente
  const localCustomSongs = local.customSongs || [];
  const remoteCustomSongs = Array.isArray(remote.customSongs) ? remote.customSongs : [];
  const localSongsTs = localMeta.customSongs || 0;
  const remoteSongsTs = remoteMeta.customSongs || 0;
  let mergedCustomSongs = localCustomSongs;

  if (localSongsTs > remoteSongsTs) {
    mergedCustomSongs = localCustomSongs;
    if (!arraysEqual(localCustomSongs, remoteCustomSongs)) {
      shouldPushToCloud = true;
    }
  } else if (remoteSongsTs > localSongsTs) {
    mergedCustomSongs = remoteCustomSongs;
  } else {
    mergedCustomSongs = Array.from(new Set([...remoteCustomSongs, ...localCustomSongs]));
    if (localCustomSongs.some((s) => !remoteCustomSongs.includes(s))) {
      shouldPushToCloud = true;
    }
  }

  // Merge customWorkers com carimbo independente (salvar culto não sobrescreve obreiros adicionados em outro aparelho)
  const localWorkers = local.customWorkers || DEFAULT_WORKERS_LIST;
  const remoteWorkers = Array.isArray(remote.customWorkers) ? remote.customWorkers : [];
  const localWorkersTs = localMeta.customWorkers || 0;
  const remoteWorkersTs = remoteMeta.customWorkers || 0;
  let mergedWorkers = localWorkers;

  if (localWorkersTs > remoteWorkersTs) {
    mergedWorkers = localWorkers;
    if (!arraysEqual(localWorkers, remoteWorkers)) {
      shouldPushToCloud = true;
    }
  } else if (remoteWorkersTs > localWorkersTs && remoteWorkers.length > 0) {
    mergedWorkers = remoteWorkers;
  } else if (remoteWorkers.length > 0) {
    mergedWorkers = Array.from(new Set([...remoteWorkers, ...localWorkers]));
    if (localWorkers.some((w) => !remoteWorkers.includes(w))) {
      shouldPushToCloud = true;
    }
  }

  // Merge workerRoles (Pastor / Ungido / Diácono / Obreiro) com carimbo independente
  const localWorkerRoles: WorkerRolesMap =
    local.workerRoles && typeof local.workerRoles === 'object' ? local.workerRoles : {};
  const remoteWorkerRoles: WorkerRolesMap =
    remote.workerRoles && typeof remote.workerRoles === 'object' ? remote.workerRoles : {};
  const localRolesTs = localMeta.workerRoles || 0;
  const remoteRolesTs = remoteMeta.workerRoles || 0;
  const workerRolesEqual = (a: WorkerRolesMap, b: WorkerRolesMap) => {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) => a[k] === b[k]);
  };
  let mergedWorkerRoles: WorkerRolesMap = localWorkerRoles;

  if (localRolesTs > remoteRolesTs) {
    mergedWorkerRoles = localWorkerRoles;
    if (!workerRolesEqual(localWorkerRoles, remoteWorkerRoles)) {
      shouldPushToCloud = true;
    }
  } else if (remoteRolesTs > localRolesTs) {
    mergedWorkerRoles = remoteWorkerRoles;
  } else {
    mergedWorkerRoles = { ...remoteWorkerRoles, ...localWorkerRoles };
    if (!workerRolesEqual(mergedWorkerRoles, remoteWorkerRoles)) {
      shouldPushToCloud = true;
    }
  }

  // Merge praiseCollection (Coletânea 2018 + CIAS + Avulsos) garantindo separação limpa sem formato "N18 / N27"
  const localCollection = local.praiseCollection || [];
  const remoteCollection = Array.isArray(remote.praiseCollection) ? remote.praiseCollection : [];
  const localCollectionTs = localMeta.praiseCollection || 0;
  const remoteCollectionTs = remoteMeta.praiseCollection || 0;
  const localHasDual = hasDualCatalogFormat(localCollection);
  const remoteHasDual = hasDualCatalogFormat(remoteCollection);
  let mergedCollection = localCollection;

  if (localHasDual || remoteHasDual) {
    mergedCollection = sanitizeCollection2018([...localCollection, ...remoteCollection], mergedCustomSongs);
    if (remoteHasDual || !arraysEqual(mergedCollection, remoteCollection)) {
      shouldPushToCloud = true;
    }
  } else if (localCollectionTs > remoteCollectionTs) {
    mergedCollection = sanitizeCollection2018(localCollection, mergedCustomSongs);
    if (!arraysEqual(mergedCollection, remoteCollection)) {
      shouldPushToCloud = true;
    }
  } else if (remoteCollectionTs > localCollectionTs && remoteCollection.length > 0) {
    mergedCollection = sanitizeCollection2018(remoteCollection, mergedCustomSongs);
  } else if (remoteCollection.length > 0) {
    const cleanRemote = sanitizeCollection2018(remoteCollection, mergedCustomSongs);
    const cleanLocal = sanitizeCollection2018(localCollection, mergedCustomSongs);
    const extraLocalSongs = cleanLocal.filter((s) => !cleanRemote.includes(s));
    if (extraLocalSongs.length > 0) {
      mergedCollection = sanitizeCollection2018([...cleanRemote, ...extraLocalSongs], mergedCustomSongs);
      shouldPushToCloud = true;
    } else {
      mergedCollection = cleanRemote;
    }
  } else {
    mergedCollection = sanitizeCollection2018(localCollection, mergedCustomSongs);
  }

  // Merge praiseCollection2027 (Coletânea 2027 independente)
  const local2027 = local.praiseCollection2027 || buildInitial2027List();
  const remote2027 = Array.isArray(remote.praiseCollection2027) ? remote.praiseCollection2027 : [];
  const local2027Ts = localMeta.praiseCollection2027 || 0;
  const remote2027Ts = remoteMeta.praiseCollection2027 || 0;
  let mergedCollection2027 = sanitizeCollection2027(local2027);

  if (remote2027.length === 0) {
    shouldPushToCloud = true;
  } else if (local2027Ts > remote2027Ts) {
    mergedCollection2027 = sanitizeCollection2027(local2027);
    if (!arraysEqual(mergedCollection2027, remote2027)) shouldPushToCloud = true;
  } else if (remote2027Ts > local2027Ts) {
    mergedCollection2027 = sanitizeCollection2027(remote2027);
  } else {
    mergedCollection2027 = sanitizeCollection2027([...remote2027, ...local2027]);
  }

  // Merge churchName com carimbo independente
  const normalizeChurchName = (name?: string) => {
    if (!name || name === 'Clique aqui para nomear sua igreja') return 'Clique aqui';
    return name;
  };
  const localChurch = normalizeChurchName(local.churchName);
  const remoteChurch = normalizeChurchName(remote.churchName);
  const localChurchTs = localMeta.churchName || 0;
  const remoteChurchTs = remoteMeta.churchName || 0;
  let mergedChurch = localChurch;

  if (localChurchTs > remoteChurchTs && localChurch !== 'Clique aqui') {
    mergedChurch = localChurch;
    if (localChurch !== remoteChurch) shouldPushToCloud = true;
  } else if (remoteChurchTs > localChurchTs && remote.churchName) {
    mergedChurch = remoteChurch;
  } else if (remote.churchName && remoteChurch !== 'Clique aqui' && localChurch === 'Clique aqui') {
    mergedChurch = remoteChurch;
  } else if (remote.churchName && !localChurchTs) {
    mergedChurch = remoteChurch;
  }

  // Merge ignoredGaps (lacunas ignoradas em Histórico) com carimbo independente
  const localIgnoredGaps = Array.isArray(local.ignoredGaps) ? local.ignoredGaps : [];
  const remoteIgnoredGaps = Array.isArray(remote.ignoredGaps) ? remote.ignoredGaps : [];
  const localIgnoredTs = localMeta.ignoredGaps || 0;
  const remoteIgnoredTs = remoteMeta.ignoredGaps || 0;
  let mergedIgnoredGaps = localIgnoredGaps;

  if (localIgnoredTs > remoteIgnoredTs) {
    mergedIgnoredGaps = Array.from(new Set(localIgnoredGaps));
    if (!arraysEqual(mergedIgnoredGaps, remoteIgnoredGaps)) shouldPushToCloud = true;
  } else if (remoteIgnoredTs > localIgnoredTs) {
    mergedIgnoredGaps = Array.from(new Set(remoteIgnoredGaps));
  } else {
    mergedIgnoredGaps = Array.from(new Set([...remoteIgnoredGaps, ...localIgnoredGaps]));
    if (localIgnoredGaps.some((g) => !remoteIgnoredGaps.includes(g))) {
      shouldPushToCloud = true;
    }
  }

  const mergedMetaUpdatedAt = {
    churchName: Math.max(localChurchTs, remoteChurchTs),
    customSongs: Math.max(localSongsTs, remoteSongsTs),
    customWorkers: Math.max(localWorkersTs, remoteWorkersTs),
    workerRoles: Math.max(localRolesTs, remoteRolesTs),
    praiseCollection: Math.max(localCollectionTs, remoteCollectionTs),
    praiseCollection2027: Math.max(local2027Ts, remote2027Ts),
    ignoredGaps: Math.max(localIgnoredTs, remoteIgnoredTs),
  };

  const changedFromLocal =
    historyDiffersFromLocal ||
    mergedHistoryList.length !== (local.history || []).length ||
    !arraysEqual(
      mergedLearningList.map((i) => `${i.song}:${i.status}:${i.updatedAt}`),
      localLearning.map((i) => `${i.song}:${i.status}:${i.updatedAt}`)
    ) ||
    !arraysEqual(mergedCustomSongs, localCustomSongs) ||
    !arraysEqual(mergedWorkers, localWorkers) ||
    !workerRolesEqual(mergedWorkerRoles, localWorkerRoles) ||
    !arraysEqual(mergedCollection, localCollection) ||
    !arraysEqual(mergedCollection2027, local2027) ||
    !arraysEqual(mergedIgnoredGaps, localIgnoredGaps) ||
    mergedChurch !== localChurch ||
    !arraysEqual(mergedDeletedIds, localDeleted);

  return {
    merged: {
      history: mergedHistoryList,
      churchName: mergedChurch,
      customSongs: mergedCustomSongs,
      customWorkers: mergedWorkers,
      workerRoles: mergedWorkerRoles,
      draft: local.draft, // Nunca sobrescrever o rascunho em preenchimento
      learningList: mergedLearningList,
      praiseCollection: mergedCollection,
      praiseCollection2027: mergedCollection2027,
      ignoredGaps: mergedIgnoredGaps,
      deletedIds: mergedDeletedIds,
      metaUpdatedAt: mergedMetaUpdatedAt,
      localUpdatedAt: changedFromLocal ? Date.now() : (local.localUpdatedAt || Date.now()),
      lastSyncedCloudAt: remoteUpdatedAt ?? local.lastSyncedCloudAt ?? null,
      pendingCloudSync: shouldPushToCloud,
    },
    changedFromLocal,
    shouldPushToCloud,
  };
};
