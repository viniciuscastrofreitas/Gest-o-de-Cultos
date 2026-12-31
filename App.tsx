
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { INITIAL_PRAISE_LIST, DEFAULT_WORKERS_LIST } from './constants';
import { AppData, ServiceRecord, SongStats, ServiceDraft, PraiseLearningItem, WorkerRole, WorkerRolesMap } from './types';
import { renameWorkerInServiceRoles } from './utils/workerRoles';
import ServiceForm from './components/ServiceForm';
import HistoryList from './components/HistoryList';
import RankingList from './components/RankingList';
import { RepetitionChart } from './components/RepetitionChart';
import BackupRestore from './components/BackupRestore';
import UnplayedList from './components/UnplayedList';
import WorkerStats from './components/WorkerStats';
import WorkerRanking from './components/WorkerRanking';
import PraiseLearningList from './components/PraiseLearningList';
import WorkerManager from './components/WorkerManager';
import CollectionsManager from './components/CollectionsManager';
import AttendanceAnalytics from './components/AttendanceAnalytics';
import PastoralReport from './components/PastoralReport';
import AuthForm, { AuthMode } from './components/AuthForm';
import { initDB, saveData, loadData, getImmediateCachedData } from './db';
import { supabase, clearStoredSupabaseSession, isInvalidRefreshTokenError } from './supabase';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { isGroupHeaderOrMarker } from './utils/praiseCategories';
import {
  buildInitial2027List,
  compareSongsByNumber,
  formatDualPipeDisplay,
  formatEditionSongDisplay,
  getCanonicalSongKey,
  hasDualCatalogFormat,
  resolveSongEntryFromText,
  sanitizeCollection2018,
  sanitizeCollection2027,
} from './utils/praiseCatalog';
import { parseLocalDate, toLocalDateString, normalizeServiceDescription } from './utils/dateUtils';
import { mergeAppData, normalizeHistoryRecords } from './utils/syncMerge';
import WhatsNewModal from './components/WhatsNewModal';
import {
  APP_LAST_SEEN_KEY,
  APP_VERSION,
  CHANGELOG_RELEASES,
  ChangelogRelease,
  DEVELOPER_INFO,
  getReleasesSince,
} from './utils/appInfo';
import { ICM_LOGO_URL, ICM_MAP_TEXTURE_URL } from './utils/pdfBrandAssets';

const computePersistentSignature = (data: {
  history: ServiceRecord[];
  churchName?: string;
  customSongs?: string[];
  customWorkers?: string[];
  workerRoles?: WorkerRolesMap;
  learningList?: PraiseLearningItem[];
  praiseCollection?: string[];
  praiseCollection2027?: string[];
  ignoredGaps?: string[];
  deletedIds?: string[];
}) =>
  JSON.stringify({
    history: data.history,
    churchName: data.churchName || '',
    customSongs: data.customSongs || [],
    customWorkers: data.customWorkers || [],
    workerRoles: data.workerRoles || {},
    learningList: data.learningList || [],
    praiseCollection: data.praiseCollection || [],
    praiseCollection2027: data.praiseCollection2027 || [],
    ignoredGaps: data.ignoredGaps || [],
    deletedIds: data.deletedIds || [],
  });

const getTodayDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getSpecialServiceInfo = (dateString: string) => {
  const d = parseLocalDate(dateString);
  if (!d) return null;
  const day = d.getDay();
  if (day === 1) return { name: 'Glorificação', color: 'text-indigo-400' };
  if (day === 3) return { name: 'Senhoras', color: 'text-rose-400' };
  if (day === 4) return { name: 'Oração', color: 'text-amber-400' };
  return null;
};

const App: React.FC = () => {
  // 1. CARREGAMENTO INSTANTÂNEO DIRETO DO DISCO DO CELULAR (0ms de espera)
  const cachedInitial = getImmediateCachedData();

  const [activeTab, setActiveTab] = useState<'new' | 'history' | 'attendance' | 'pastoral-report' | 'unplayed' | 'learning' | 'praise-ranking' | 'repetition' | 'workers' | 'suggestions' | 'manage-workers' | 'collections' | 'settings'>('new');
  const [history, setHistory] = useState<ServiceRecord[]>(() => normalizeHistoryRecords(cachedInitial?.history || []));
  const [churchName, setChurchName] = useState<string>(() => {
    const cached = cachedInitial?.churchName;
    if (!cached || cached === 'Clique aqui para nomear sua igreja') {
      return 'Clique aqui';
    }
    return cached;
  });
  const [isEditingChurchName, setIsEditingChurchName] = useState(false);
  const [customSongs, setCustomSongs] = useState<string[]>(() => cachedInitial?.customSongs || []);
  const [praiseCollection, setPraiseCollection] = useState<string[]>(() => {
    if (cachedInitial?.praiseCollection && cachedInitial.praiseCollection.length > 0) {
      return hasDualCatalogFormat(cachedInitial.praiseCollection)
        ? sanitizeCollection2018(cachedInitial.praiseCollection, cachedInitial?.customSongs)
        : sanitizeCollection2018(cachedInitial.praiseCollection, cachedInitial?.customSongs);
    }
    return sanitizeCollection2018(INITIAL_PRAISE_LIST, cachedInitial?.customSongs);
  });
  const [praiseCollection2027, setPraiseCollection2027] = useState<string[]>(() =>
    cachedInitial?.praiseCollection2027 && cachedInitial.praiseCollection2027.length > 0
      ? sanitizeCollection2027(cachedInitial.praiseCollection2027)
      : buildInitial2027List()
  );
  const [customWorkers, setCustomWorkers] = useState<string[]>(() => cachedInitial?.customWorkers || DEFAULT_WORKERS_LIST);
  const [workerRoles, setWorkerRoles] = useState<WorkerRolesMap>(() => cachedInitial?.workerRoles || {});
  const [learningList, setLearningList] = useState<PraiseLearningItem[]>(() => cachedInitial?.learningList || []);
  const [ignoredGaps, setIgnoredGaps] = useState<string[]>(() => {
    if (Array.isArray(cachedInitial?.ignoredGaps)) return cachedInitial.ignoredGaps;
    try {
      const legacy = localStorage.getItem('ignored_gaps_v1');
      const parsed = legacy ? JSON.parse(legacy) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [deletedIds, setDeletedIds] = useState<string[]>(() => cachedInitial?.deletedIds || []);
  const [pendingCloudSync, setPendingCloudSync] = useState<boolean>(() => Boolean(cachedInitial?.pendingCloudSync));

  // Se já temos registros salvos na memória do celular, o app abre IMEDIATAMENTE!
  const [isLoading, setIsLoading] = useState(() => !cachedInitial || !Array.isArray(cachedInitial.history));
  const [loadingStatus] = useState('Abrindo aplicativo...');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [whatsNewReleases, setWhatsNewReleases] = useState<ChangelogRelease[]>(CHANGELOG_RELEASES);
  const [user, setUser] = useState<any>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'local' | 'error'>('local');
  const currentCalendarYear = new Date().getFullYear();
  const [yearScope, setYearScope] = useState<number | 'all'>(() => new Date().getFullYear());

  const [hasCheckedCloud, setHasCheckedCloud] = useState(false);
  const lastCloudUpdateRef = useRef<string | null>(cachedInitial?.lastSyncedCloudAt ?? null);
  const syncTimeoutRef = useRef<number | null>(null);
  const userRef = useRef<any>(null);
  const isOfflineRef = useRef<boolean>(!navigator.onLine);
  const isSyncingRef = useRef<boolean>(false);
  const queuedSyncRef = useRef<boolean>(false);
  const hasCheckedCloudRef = useRef<boolean>(false);
  const applyingExternalUpdateRef = useRef<boolean>(false);

  const todaySpecial = useMemo(() => getSpecialServiceInfo(getTodayDate()), []);

  const emptyRoles = { gate: '', praise: '', word: '', scripture: '', propheticMeeting: '' };

  const [draft, setDraft] = useState<ServiceDraft>(() => {
    const today = getTodayDate();
    if (cachedInitial?.draft) {
      return {
        ...cachedInitial.draft,
        date: today,
        description: normalizeServiceDescription(today, cachedInitial.draft.description),
        collectionEdition: cachedInitial.draft.collectionEdition || 'integrated',
      };
    }
    return {
      date: today,
      description: normalizeServiceDescription(today, ''),
      songs: [],
      collectionEdition: 'integrated',
      songEntries: [],
      roles: { ...emptyRoles },
      attendance: {}
    };
  });

  const latestDataRef = useRef<AppData>({
    history: normalizeHistoryRecords(cachedInitial?.history || []),
    churchName:
      !cachedInitial?.churchName || cachedInitial.churchName === 'Clique aqui para nomear sua igreja'
        ? 'Clique aqui'
        : cachedInitial.churchName,
    customSongs: cachedInitial?.customSongs || [],
    customWorkers: cachedInitial?.customWorkers || DEFAULT_WORKERS_LIST,
    workerRoles: cachedInitial?.workerRoles || {},
    draft,
    learningList: cachedInitial?.learningList || [],
    praiseCollection:
      cachedInitial?.praiseCollection && cachedInitial.praiseCollection.length > 0
        ? sanitizeCollection2018(cachedInitial.praiseCollection, cachedInitial?.customSongs)
        : sanitizeCollection2018(INITIAL_PRAISE_LIST, cachedInitial?.customSongs),
    praiseCollection2027:
      cachedInitial?.praiseCollection2027 && cachedInitial.praiseCollection2027.length > 0
        ? sanitizeCollection2027(cachedInitial.praiseCollection2027)
        : buildInitial2027List(),
    ignoredGaps: ignoredGaps,
    deletedIds: cachedInitial?.deletedIds || [],
    metaUpdatedAt: cachedInitial?.metaUpdatedAt || {},
    localUpdatedAt: cachedInitial?.localUpdatedAt || Date.now(),
    lastSyncedCloudAt: cachedInitial?.lastSyncedCloudAt ?? null,
    pendingCloudSync: Boolean(cachedInitial?.pendingCloudSync),
  });

  const lastLocalCloudSignatureRef = useRef<string>(computePersistentSignature(latestDataRef.current));
  const lastWakeSyncAtRef = useRef<number>(0);

  const syncWithCloud = useCallback(async (): Promise<boolean> => {
    const currentUser = userRef.current;
    if (!currentUser || isOfflineRef.current) {
      setSyncStatus('local');
      return false;
    }

    if (isSyncingRef.current) {
      queuedSyncRef.current = true;
      return false;
    }

    isSyncingRef.current = true;
    setSyncStatus('syncing');

    try {
      const MAX_CONCURRENCY_RETRIES = 3;

      for (let attempt = 0; attempt < MAX_CONCURRENCY_RETRIES; attempt++) {
        const pullTimeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Timeout ao consultar nuvem')), 8000)
        );

        const queryPromise = supabase
          .from('user_data')
          .select('json_data, updated_at')
          .eq('user_id', currentUser.id)
          .maybeSingle();

        const { data, error }: any = await Promise.race([queryPromise, pullTimeoutPromise]);
        if (error) throw error;

        // Lê sempre o snapshot local mais recente (inclusive edições feitas durante a consulta)
        const freshLocal: AppData = { ...latestDataRef.current };
        const remoteJson = data?.json_data || null;
        const remoteUpdatedAt: string | null = data?.updated_at || null;

        const mergeResult = mergeAppData(freshLocal, remoteJson, remoteUpdatedAt);

        if (mergeResult.changedFromLocal) {
          applyingExternalUpdateRef.current = true;
          latestDataRef.current = mergeResult.merged;
          lastLocalCloudSignatureRef.current = computePersistentSignature(mergeResult.merged);

          setHistory(mergeResult.merged.history);
          if (mergeResult.merged.churchName) setChurchName(mergeResult.merged.churchName);
          setCustomSongs(mergeResult.merged.customSongs || []);
          setCustomWorkers(mergeResult.merged.customWorkers || DEFAULT_WORKERS_LIST);
          setWorkerRoles(mergeResult.merged.workerRoles || {});
          setLearningList(mergeResult.merged.learningList || []);
          setPraiseCollection(mergeResult.merged.praiseCollection || []);
          if (mergeResult.merged.praiseCollection2027) {
            setPraiseCollection2027(mergeResult.merged.praiseCollection2027);
          }
          setIgnoredGaps(mergeResult.merged.ignoredGaps || []);
          try {
            localStorage.setItem('ignored_gaps_v1', JSON.stringify(mergeResult.merged.ignoredGaps || []));
          } catch {
            // ignore storage errors
          }
          setDeletedIds(mergeResult.merged.deletedIds || []);

          await saveData(mergeResult.merged);
        }

        if (!mergeResult.shouldPushToCloud) {
          if (remoteUpdatedAt) {
            lastCloudUpdateRef.current = remoteUpdatedAt;
          }
          if (latestDataRef.current.pendingCloudSync) {
            latestDataRef.current = {
              ...latestDataRef.current,
              lastSyncedCloudAt: remoteUpdatedAt ?? latestDataRef.current.lastSyncedCloudAt ?? null,
              pendingCloudSync: false,
            };
            setPendingCloudSync(false);
            await saveData(latestDataRef.current);
          }
          setSyncStatus('synced');
          break;
        }

        const pushTimestamp = new Date().toISOString();
        const pushMutationTs = mergeResult.merged.localUpdatedAt;
        const pushPayload = {
          history: mergeResult.merged.history,
          churchName: mergeResult.merged.churchName,
          customSongs: mergeResult.merged.customSongs,
          customWorkers: mergeResult.merged.customWorkers,
          workerRoles: mergeResult.merged.workerRoles || {},
          learningList: mergeResult.merged.learningList,
          praiseCollection: mergeResult.merged.praiseCollection,
          praiseCollection2027: mergeResult.merged.praiseCollection2027 || buildInitial2027List(),
          ignoredGaps: mergeResult.merged.ignoredGaps || [],
          deletedIds: mergeResult.merged.deletedIds || [],
          metaUpdatedAt: mergeResult.merged.metaUpdatedAt || {},
        };

        const pushTimeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Timeout ao enviar para nuvem')), 12000)
        );

        let writeSucceeded = false;

        if (remoteUpdatedAt) {
          // Controle de concorrência otimista: só atualiza se nenhum outro aparelho alterou a nuvem no meio tempo
          const updatePromise = supabase
            .from('user_data')
            .update({ json_data: pushPayload, updated_at: pushTimestamp })
            .eq('user_id', currentUser.id)
            .eq('updated_at', remoteUpdatedAt)
            .select('updated_at');

          const { data: updatedRows, error: pushError }: any = await Promise.race([updatePromise, pushTimeoutPromise]);
          if (pushError) throw pushError;

          if (Array.isArray(updatedRows) && updatedRows.length > 0) {
            writeSucceeded = true;
            lastCloudUpdateRef.current = updatedRows[0]?.updated_at || pushTimestamp;
          } else if (attempt === MAX_CONCURRENCY_RETRIES - 1) {
            // Fallback seguro na última tentativa após re-mesclagem
            const upsertPromise = supabase
              .from('user_data')
              .upsert(
                { user_id: currentUser.id, json_data: pushPayload, updated_at: pushTimestamp },
                { onConflict: 'user_id' }
              );
            const { error: upsertErr }: any = await Promise.race([upsertPromise, pushTimeoutPromise]);
            if (upsertErr) throw upsertErr;
            writeSucceeded = true;
            lastCloudUpdateRef.current = pushTimestamp;
          }
        } else {
          // Primeira gravação da conta na nuvem
          const insertPromise = supabase
            .from('user_data')
            .insert({ user_id: currentUser.id, json_data: pushPayload, updated_at: pushTimestamp });

          const { error: insertError }: any = await Promise.race([insertPromise, pushTimeoutPromise]);
          if (!insertError) {
            writeSucceeded = true;
            lastCloudUpdateRef.current = pushTimestamp;
          } else if (insertError.code === '23505') {
            // Outro aparelho criou a linha exatamente no mesmo instante -> re-buscar e mesclar
            writeSucceeded = false;
          } else {
            throw insertError;
          }
        }

        if (writeSucceeded) {
          if (latestDataRef.current.localUpdatedAt === pushMutationTs) {
            latestDataRef.current = {
              ...latestDataRef.current,
              lastSyncedCloudAt: lastCloudUpdateRef.current,
              pendingCloudSync: false,
            };
            setPendingCloudSync(false);
            await saveData(latestDataRef.current);
            setSyncStatus('synced');
          } else {
            queuedSyncRef.current = true;
          }
          break;
        }

        // Outro aparelho atualizou a nuvem durante o envio: aguarda brevemente e refaz pull + merge
        await new Promise((r) => setTimeout(r, 250));
      }

      hasCheckedCloudRef.current = true;
      lastWakeSyncAtRef.current = Date.now();
      setHasCheckedCloud(true);
      return true;
    } catch (e) {
      console.warn('Sem conexão estável com a nuvem no momento. Dados preservados localmente.', e);
      setSyncStatus(latestDataRef.current.pendingCloudSync ? 'error' : 'local');
      return false;
    } finally {
      isSyncingRef.current = false;
      if (queuedSyncRef.current && userRef.current && !isOfflineRef.current) {
        queuedSyncRef.current = false;
        void syncWithCloud();
      }
    }
  }, []);

  const commitPersistentMutation = useCallback(
    (nextPartial: Partial<AppData>, immediateSync = true) => {
      const prevSnapshot = latestDataRef.current;
      const nowMs = Date.now();
      const prevMeta = prevSnapshot.metaUpdatedAt || {};
      const explicitMeta = nextPartial.metaUpdatedAt;
      const nextMetaUpdatedAt = { ...prevMeta, ...(explicitMeta || {}) };
      const bumpMeta = (key: keyof NonNullable<AppData['metaUpdatedAt']>) => {
        if (explicitMeta && Object.prototype.hasOwnProperty.call(explicitMeta, key)) {
          return;
        }
        nextMetaUpdatedAt[key] = Math.max(nowMs, (prevMeta[key] || 0) + 1);
      };

      if (nextPartial.churchName !== undefined && nextPartial.churchName !== prevSnapshot.churchName) {
        bumpMeta('churchName');
      }
      if (
        nextPartial.customSongs !== undefined &&
        JSON.stringify(prevSnapshot.customSongs || []) !== JSON.stringify(nextPartial.customSongs || [])
      ) {
        bumpMeta('customSongs');
      }
      if (
        nextPartial.customWorkers !== undefined &&
        JSON.stringify(prevSnapshot.customWorkers || []) !== JSON.stringify(nextPartial.customWorkers || [])
      ) {
        bumpMeta('customWorkers');
      }
      if (
        nextPartial.workerRoles !== undefined &&
        JSON.stringify(prevSnapshot.workerRoles || {}) !== JSON.stringify(nextPartial.workerRoles || {})
      ) {
        bumpMeta('workerRoles');
      }
      if (
        nextPartial.praiseCollection !== undefined &&
        JSON.stringify(prevSnapshot.praiseCollection || []) !== JSON.stringify(nextPartial.praiseCollection || [])
      ) {
        bumpMeta('praiseCollection');
      }
      if (
        nextPartial.praiseCollection2027 !== undefined &&
        JSON.stringify(prevSnapshot.praiseCollection2027 || []) !== JSON.stringify(nextPartial.praiseCollection2027 || [])
      ) {
        bumpMeta('praiseCollection2027');
      }
      if (
        nextPartial.ignoredGaps !== undefined &&
        JSON.stringify(prevSnapshot.ignoredGaps || []) !== JSON.stringify(nextPartial.ignoredGaps || [])
      ) {
        bumpMeta('ignoredGaps');
      }

      const nextSnapshot: AppData = {
        ...prevSnapshot,
        ...nextPartial,
        metaUpdatedAt: nextMetaUpdatedAt,
        localUpdatedAt: nowMs,
        pendingCloudSync: true,
      };
      latestDataRef.current = nextSnapshot;
      lastLocalCloudSignatureRef.current = computePersistentSignature(nextSnapshot);
      setPendingCloudSync(true);

      // Grava imediatamente no localStorage (síncrono) e no IndexedDB
      void saveData(nextSnapshot);

      if (syncTimeoutRef.current) {
        window.clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
      }

      if (immediateSync && userRef.current && !isOfflineRef.current) {
        void syncWithCloud();
      } else if (!userRef.current || isOfflineRef.current) {
        setSyncStatus('local');
      }
    },
    [syncWithCloud]
  );

  useEffect(() => {
    const handleOnline = () => {
      isOfflineRef.current = false;
      setIsOffline(false);
      if (userRef.current) {
        void supabase.auth.startAutoRefresh().catch(() => {});
        if (latestDataRef.current.pendingCloudSync || !hasCheckedCloudRef.current) {
          void syncWithCloud();
        }
      }
    };
    const handleOffline = () => {
      isOfflineRef.current = true;
      setIsOffline(true);
      setSyncStatus('local');
      void supabase.auth.stopAutoRefresh().catch(() => {});
    };
    const handleFlushBeforeHide = () => {
      // Garante persistência local síncrona ao minimizar/fechar o app no celular
      latestDataRef.current = {
        ...latestDataRef.current,
        localUpdatedAt: Date.now(),
      };
      void saveData(latestDataRef.current);

      if (syncTimeoutRef.current) {
        window.clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
        if (userRef.current && !isOfflineRef.current) {
          void syncWithCloud();
        }
      } else if (latestDataRef.current.pendingCloudSync && userRef.current && !isOfflineRef.current) {
        void syncWithCloud();
      }
    };
    const handleWakeSync = () => {
      if (!userRef.current || isOfflineRef.current) return;
      const now = Date.now();
      if (now - lastWakeSyncAtRef.current < 4000) return;
      lastWakeSyncAtRef.current = now;
      void syncWithCloud();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void supabase.auth.stopAutoRefresh().catch(() => {});
        handleFlushBeforeHide();
      } else if (document.visibilityState === 'visible') {
        if (!isOfflineRef.current && userRef.current) {
          void supabase.auth.startAutoRefresh().catch(() => {});
        }
        handleWakeSync();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('pagehide', handleFlushBeforeHide);
    window.addEventListener('focus', handleWakeSync);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      void supabase.auth.stopAutoRefresh().catch(() => {});
    }

    // Recupera sessão com segurança sem quebrar nem poluir o console se o token estiver expirado/revogado
    supabase.auth
      .getSession()
      .then((res) => {
        if (res.error) {
          if (isInvalidRefreshTokenError(res.error)) {
            clearStoredSupabaseSession();
            void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
          }
          void supabase.auth.stopAutoRefresh().catch(() => {});
          userRef.current = null;
          setUser(null);
          return;
        }
        const sessionUser = res.data?.session?.user ?? null;
        userRef.current = sessionUser;
        setUser(sessionUser);
        if (
          sessionUser &&
          !isOfflineRef.current &&
          (typeof document === 'undefined' || document.visibilityState === 'visible')
        ) {
          void supabase.auth.startAutoRefresh().catch(() => {});
        } else {
          void supabase.auth.stopAutoRefresh().catch(() => {});
        }
      })
      .catch((err) => {
        if (isInvalidRefreshTokenError(err)) {
          clearStoredSupabaseSession();
          void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        }
        void supabase.auth.stopAutoRefresh().catch(() => {});
        userRef.current = null;
        setUser(null);
      });

    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const newUser = session?.user ?? null;
      userRef.current = newUser;
      setUser(newUser);
      if (event === 'PASSWORD_RECOVERY' && newUser) {
        setAuthModalMode('update-password');
        setShowAuthModal(true);
        return;
      }
      if (!newUser) {
        void supabase.auth.stopAutoRefresh().catch(() => {});
        hasCheckedCloudRef.current = false;
        setHasCheckedCloud(false);
        setSyncStatus('local');
        lastCloudUpdateRef.current = null;
      } else {
        setShowAuthModal(false);
        if (
          !isOfflineRef.current &&
          (typeof document === 'undefined' || document.visibilityState === 'visible')
        ) {
          void supabase.auth.startAutoRefresh().catch(() => {});
        }
      }
    });

    const setup = async () => {
      try {
        await initDB();
        const data = await loadData();

        if (data) {
          const loadedTs = data.localUpdatedAt || 0;
          const currentTs = latestDataRef.current.localUpdatedAt || 0;

          // Só aplica dados do IndexedDB se não forem mais antigos que edições já feitas nesta sessão
          if (!cachedInitial || loadedTs >= currentTs) {
            applyingExternalUpdateRef.current = true;
            const normalizedHistory = Array.isArray(data.history)
              ? normalizeHistoryRecords(data.history)
              : latestDataRef.current.history;
            const normalizedChurch =
              !data.churchName || data.churchName === 'Clique aqui para nomear sua igreja'
                ? 'Clique aqui'
                : data.churchName;
            const loadedCustomSongs = data.customSongs ?? latestDataRef.current.customSongs;
            const loadedWorkers = data.customWorkers ?? latestDataRef.current.customWorkers;
            const loadedWorkerRoles = data.workerRoles ?? latestDataRef.current.workerRoles ?? {};
            const loadedLearning = data.learningList ?? latestDataRef.current.learningList;
            const rawLoadedCollection =
              data.praiseCollection && data.praiseCollection.length > 0
                ? data.praiseCollection
                : latestDataRef.current.praiseCollection;
            const loadedCollection = sanitizeCollection2018(rawLoadedCollection, loadedCustomSongs);
            const loadedCollection2027 =
              data.praiseCollection2027 && data.praiseCollection2027.length > 0
                ? sanitizeCollection2027(data.praiseCollection2027)
                : latestDataRef.current.praiseCollection2027 || buildInitial2027List();
            const loadedIgnoredGaps = Array.isArray(data.ignoredGaps)
              ? data.ignoredGaps
              : latestDataRef.current.ignoredGaps || [];
            const loadedDeletedIds = data.deletedIds ?? latestDataRef.current.deletedIds ?? [];
            const loadedPending = Boolean(data.pendingCloudSync);
            const loadedLastSynced = data.lastSyncedCloudAt ?? lastCloudUpdateRef.current;

            const today = getTodayDate();
            const normalizedDraft = data.draft
              ? {
                  ...data.draft,
                  date: today,
                  description: normalizeServiceDescription(today, data.draft.description),
                  collectionEdition: data.draft.collectionEdition || 'integrated',
                }
              : latestDataRef.current.draft;

            latestDataRef.current = {
              history: normalizedHistory,
              churchName: normalizedChurch,
              customSongs: loadedCustomSongs,
              customWorkers: loadedWorkers,
              workerRoles: loadedWorkerRoles,
              draft: normalizedDraft,
              learningList: loadedLearning,
              praiseCollection: loadedCollection,
              praiseCollection2027: loadedCollection2027,
              ignoredGaps: loadedIgnoredGaps,
              deletedIds: loadedDeletedIds,
              metaUpdatedAt: data.metaUpdatedAt ?? latestDataRef.current.metaUpdatedAt ?? {},
              localUpdatedAt: data.localUpdatedAt || currentTs || Date.now(),
              lastSyncedCloudAt: loadedLastSynced,
              pendingCloudSync: loadedPending,
            };
            lastLocalCloudSignatureRef.current = computePersistentSignature(latestDataRef.current);
            if (loadedLastSynced) lastCloudUpdateRef.current = loadedLastSynced;

            setHistory(normalizedHistory);
            setChurchName(normalizedChurch);
            if (loadedCustomSongs) setCustomSongs(loadedCustomSongs);
            if (loadedWorkers) setCustomWorkers(loadedWorkers);
            setWorkerRoles(loadedWorkerRoles);
            if (loadedLearning) setLearningList(loadedLearning);
            if (loadedCollection) setPraiseCollection(loadedCollection);
            if (loadedCollection2027) setPraiseCollection2027(loadedCollection2027);
            setIgnoredGaps(loadedIgnoredGaps);
            setDeletedIds(loadedDeletedIds);
            setPendingCloudSync(loadedPending);
            if (normalizedDraft) setDraft(normalizedDraft);
          }
        }
      } catch (e) {
        console.warn('Aviso ao carregar DB local:', e);
      } finally {
        setIsLoading(false);
      }
    };
    setup();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('pagehide', handleFlushBeforeHide);
      window.removeEventListener('focus', handleWakeSync);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      authSub.unsubscribe();
    };
  }, [syncWithCloud]);

  useEffect(() => {
    if (!user || isOffline) return;
    const channel = supabase
      .channel(`db-sync-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_data', filter: `user_id=eq.${user.id}` },
        (payload: any) => {
          if (payload.new && payload.new.updated_at !== lastCloudUpdateRef.current) {
            void syncWithCloud();
          }
        }
      )
      .subscribe();

    // Sincronização periódica silenciosa (45s) enquanto aberto para garantir atualização entre múltiplos celulares
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !isOfflineRef.current) {
        void syncWithCloud();
      }
    }, 45000);

    return () => {
      window.clearInterval(intervalId);
      supabase.removeChannel(channel);
    };
  }, [user, isOffline, syncWithCloud]);

  useEffect(() => {
    if (user && !isLoading && !hasCheckedCloud && !isOffline) {
      void syncWithCloud();
    }
  }, [user, isLoading, hasCheckedCloud, isOffline, syncWithCloud]);

  // Exibe resumo de novidades com todas as atualizações desde a última abertura do usuário
  useEffect(() => {
    if (isLoading) return;
    try {
      const lastSeen = localStorage.getItem(APP_LAST_SEEN_KEY);
      if (lastSeen !== APP_VERSION) {
        setWhatsNewReleases(getReleasesSince(lastSeen));
        setShowWhatsNew(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [isLoading]);

  const handleCloseWhatsNew = () => {
    setShowWhatsNew(false);
    try {
      localStorage.setItem(APP_LAST_SEEN_KEY, APP_VERSION);
    } catch {
      // ignore storage errors
    }
  };

  // Efeito dedicado APENAS ao rascunho em preenchimento (não dispara upload na nuvem a cada tecla)
  useEffect(() => {
    if (isLoading) return;
    latestDataRef.current = {
      ...latestDataRef.current,
      draft,
      localUpdatedAt: Date.now(),
    };
    void saveData(latestDataRef.current);
  }, [draft, isLoading]);

  // Efeito secundário para mudanças vindas de setters diretos (ex.: nome da igreja, aprendizado, obreiros, coletânea)
  useEffect(() => {
    if (isLoading) return;

    const prevSnapshot = latestDataRef.current;
    const nowMs = Date.now();
    const nextMetaUpdatedAt = { ...(prevSnapshot.metaUpdatedAt || {}) };

    if (!applyingExternalUpdateRef.current) {
      const bump = (key: keyof NonNullable<AppData['metaUpdatedAt']>) => {
        nextMetaUpdatedAt[key] = Math.max(nowMs, (nextMetaUpdatedAt[key] || 0) + 1);
      };
      if (prevSnapshot.churchName !== churchName) bump('churchName');
      if (JSON.stringify(prevSnapshot.customSongs || []) !== JSON.stringify(customSongs)) {
        bump('customSongs');
      }
      if (JSON.stringify(prevSnapshot.customWorkers || []) !== JSON.stringify(customWorkers)) {
        bump('customWorkers');
      }
      if (JSON.stringify(prevSnapshot.workerRoles || {}) !== JSON.stringify(workerRoles)) {
        bump('workerRoles');
      }
      if (JSON.stringify(prevSnapshot.praiseCollection || []) !== JSON.stringify(praiseCollection)) {
        bump('praiseCollection');
      }
      if (JSON.stringify(prevSnapshot.praiseCollection2027 || []) !== JSON.stringify(praiseCollection2027)) {
        bump('praiseCollection2027');
      }
      if (JSON.stringify(prevSnapshot.ignoredGaps || []) !== JSON.stringify(ignoredGaps)) {
        bump('ignoredGaps');
      }
    }

    const currentSnapshot: AppData = {
      ...prevSnapshot,
      history,
      churchName,
      customSongs,
      customWorkers,
      workerRoles,
      learningList,
      praiseCollection,
      praiseCollection2027,
      ignoredGaps,
      deletedIds,
      metaUpdatedAt: nextMetaUpdatedAt,
    };

    const sig = computePersistentSignature(currentSnapshot);
    latestDataRef.current = currentSnapshot;

    if (sig === lastLocalCloudSignatureRef.current) {
      applyingExternalUpdateRef.current = false;
      return;
    }

    lastLocalCloudSignatureRef.current = sig;

    if (applyingExternalUpdateRef.current) {
      applyingExternalUpdateRef.current = false;
      return;
    }

    const updatedSnapshot: AppData = {
      ...currentSnapshot,
      localUpdatedAt: nowMs,
      pendingCloudSync: true,
    };
    latestDataRef.current = updatedSnapshot;
    setPendingCloudSync(true);
    void saveData(updatedSnapshot);

    if (userRef.current && !isOfflineRef.current) {
      if (syncTimeoutRef.current) window.clearTimeout(syncTimeoutRef.current);
      setSyncStatus('syncing');
      syncTimeoutRef.current = window.setTimeout(() => {
        syncTimeoutRef.current = null;
        void syncWithCloud();
      }, 1000);
    } else {
      setSyncStatus('local');
    }
  }, [history, churchName, customSongs, customWorkers, workerRoles, learningList, praiseCollection, praiseCollection2027, ignoredGaps, deletedIds, isLoading, syncWithCloud]);

  const fullSongList = useMemo(() => {
    if (praiseCollection && praiseCollection.length > 0) {
      return sanitizeCollection2018(praiseCollection, customSongs);
    }
    return sanitizeCollection2018(INITIAL_PRAISE_LIST, customSongs);
  }, [customSongs, praiseCollection]);

  const onRenameSongInHistory = (oldName: string, newName: string) => {
    const nowIso = new Date().toISOString();
    const nextHistory = latestDataRef.current.history.map((record) => {
      if (!record.songs.includes(oldName)) return record;
      return {
        ...record,
        songs: record.songs.map((s) => (s === oldName ? newName : s)),
        songEntries: record.songEntries?.map((e) => (e.label === oldName ? { ...e, label: newName, title: newName } : e)),
        updatedAt: nowIso,
      };
    });
    setHistory(nextHistory);
    commitPersistentMutation({ history: nextHistory }, true);
  };

  const onEditWorker = (
    oldName: string,
    newNameRaw: string,
    newRole: WorkerRole
  ): { updatedRecords: number } => {
    const cleanOld = oldName.trim();
    const cleanNew = newNameRaw.trim().toUpperCase();
    if (!cleanOld || !cleanNew) return { updatedRecords: 0 };

    const isRenamed = cleanNew !== cleanOld;
    const oldNorm = cleanOld.toUpperCase();

    const prevWorkers = latestDataRef.current.customWorkers || customWorkers;
    const nextWorkersSet = new Set<string>();
    let replaced = false;
    prevWorkers.forEach((w) => {
      if (w.trim().toUpperCase() === oldNorm) {
        if (!replaced) {
          nextWorkersSet.add(cleanNew);
          replaced = true;
        }
      } else {
        nextWorkersSet.add(w);
      }
    });
    if (!replaced) nextWorkersSet.add(cleanNew);
    const nextWorkers = Array.from(nextWorkersSet).sort();

    const prevRolesMap: WorkerRolesMap = latestDataRef.current.workerRoles || workerRoles || {};
    const nextRolesMap: WorkerRolesMap = {};
    (Object.entries(prevRolesMap) as [string, WorkerRole][]).forEach(([k, v]) => {
      if (k.trim().toUpperCase() !== oldNorm) {
        nextRolesMap[k] = v;
      }
    });
    nextRolesMap[cleanNew] = newRole;

    let updatedRecords = 0;
    const patchPayload: Partial<AppData> = {
      customWorkers: nextWorkers,
      workerRoles: nextRolesMap,
    };

    if (isRenamed) {
      const nowIso = new Date().toISOString();
      const nextHistory = latestDataRef.current.history.map((record) => {
        const res = renameWorkerInServiceRoles(record.roles, cleanOld, cleanNew);
        if (!res.changed) return record;
        updatedRecords += 1;
        return {
          ...record,
          roles: res.roles,
          updatedAt: nowIso,
        };
      });

      patchPayload.history = nextHistory;
      setHistory(nextHistory);

      setDraft((prev) => {
        const res = renameWorkerInServiceRoles(prev.roles, cleanOld, cleanNew);
        return res.changed ? { ...prev, roles: res.roles } : prev;
      });

      // Migra observação pastoral individual salva localmente (se houver)
      try {
        const notesKey = 'individual_worker_report_notes_v1';
        const rawNotes = localStorage.getItem(notesKey);
        if (rawNotes) {
          const parsed = JSON.parse(rawNotes) as Record<string, string>;
          const matchingKey = Object.keys(parsed).find(
            (k) => k.trim().toUpperCase() === oldNorm
          );
          if (matchingKey && matchingKey !== cleanNew) {
            const migratedNote = parsed[matchingKey];
            delete parsed[matchingKey];
            if (!parsed[cleanNew]) {
              parsed[cleanNew] = migratedNote;
            }
            localStorage.setItem(notesKey, JSON.stringify(parsed));
          }
        }
      } catch {
        // ignore
      }
    }

    setCustomWorkers(nextWorkers);
    setWorkerRoles(nextRolesMap);
    commitPersistentMutation(patchPayload, true);
    return { updatedRecords };
  };

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentCalendarYear]);
    history.forEach((r) => {
      if (r.date && /^\d{4}/.test(r.date)) {
        const y = parseInt(r.date.slice(0, 4), 10);
        if (!isNaN(y)) years.add(y);
      }
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [history, currentCalendarYear]);

  const scopedHistory = useMemo(() => {
    if (yearScope === 'all') return history;
    const prefix = `${yearScope}-`;
    return history.filter((r) => r.date && r.date.startsWith(prefix));
  }, [history, yearScope]);

  const songStats = useMemo(() => {
    const stats: Record<string, SongStats> = {};
    history.forEach(record => {
      const edition = record.collectionEdition || '2018';
      record.songs.forEach((rawSong, idx) => {
        if (isGroupHeaderOrMarker(rawSong)) return;
        const storedEntry = record.songEntries?.[idx];
        const song =
          storedEntry?.label ||
          (edition === 'integrated'
            ? formatDualPipeDisplay(rawSong)
            : formatEditionSongDisplay(rawSong, edition));
        if (!stats[song]) stats[song] = { song, count: 0, lastDate: null, history: [] };
        stats[song].count++;
        stats[song].history.push(record.date);
      });
    });
    Object.keys(stats).forEach(s => {
      stats[s].history.sort((a, b) => b.localeCompare(a));
      stats[s].lastDate = stats[s].history[0];
    });
    return stats;
  }, [history]);

  const saveRecord = (data: Omit<ServiceRecord, 'id'>) => {
    const cleanDate = toLocalDateString(data.date);
    const nowIso = new Date().toISOString();
    const recordEdition = data.collectionEdition || 'integrated';
    const songEntries =
      data.songEntries && data.songEntries.length === data.songs.length
        ? data.songEntries
        : data.songs.map((s) => resolveSongEntryFromText(s, recordEdition));

    const normalizedRecord: Omit<ServiceRecord, 'id'> = {
      ...data,
      collectionEdition: recordEdition,
      songEntries,
      date: cleanDate,
      description: normalizeServiceDescription(cleanDate, data.description),
      updatedAt: nowIso,
    };

    let nextHistory: ServiceRecord[];
    let nextDeletedIds = latestDataRef.current.deletedIds || [];

    if (editingId) {
      nextHistory = latestDataRef.current.history.map((r) =>
        r.id === editingId ? { ...normalizedRecord, id: editingId } : r
      );
      setEditingId(null);
    } else {
      const newId = crypto.randomUUID();
      nextHistory = [{ ...normalizedRecord, id: newId }, ...latestDataRef.current.history];
      if (nextDeletedIds.includes(newId)) {
        nextDeletedIds = nextDeletedIds.filter((d) => d !== newId);
      }
    }

    const today = getTodayDate();
    const freshDraft: ServiceDraft = {
      date: today,
      description: normalizeServiceDescription(today, ''),
      songs: [],
      collectionEdition: 'integrated',
      songEntries: [],
      roles: { ...emptyRoles },
      attendance: {},
    };

    setHistory(nextHistory);
    setDeletedIds(nextDeletedIds);
    setDraft(freshDraft);

    // Salva imediatamente no aparelho e inicia envio imediato para a nuvem (sem esperar debounce de 2s)
    commitPersistentMutation(
      {
        history: nextHistory,
        deletedIds: nextDeletedIds,
        draft: freshDraft,
      },
      true
    );
  };

  const handleDeleteRecord = (id: string) => {
    const nextHistory = latestDataRef.current.history.filter((r) => r.id !== id);
    const nextDeletedIds = [id, ...(latestDataRef.current.deletedIds || []).filter((d) => d !== id)].slice(0, 300);
    setHistory(nextHistory);
    setDeletedIds(nextDeletedIds);
    commitPersistentMutation(
      {
        history: nextHistory,
        deletedIds: nextDeletedIds,
      },
      true
    );
  };

  const handleUpdateHistory = (newHistory: ServiceRecord[]) => {
    const nowIso = new Date().toISOString();
    const prevMap = new Map<string, ServiceRecord>(
      latestDataRef.current.history.map((r): [string, ServiceRecord] => [r.id, r])
    );
    const normalized = normalizeHistoryRecords(newHistory).map((r) => {
      const prev = prevMap.get(r.id);
      const changed =
        !prev ||
        prev.date !== r.date ||
        prev.description !== r.description ||
        JSON.stringify(prev.attendance || {}) !== JSON.stringify(r.attendance || {}) ||
        JSON.stringify(prev.spiritualGifts || {}) !== JSON.stringify(r.spiritualGifts || {}) ||
        JSON.stringify(prev.songs) !== JSON.stringify(r.songs) ||
        JSON.stringify(prev.roles) !== JSON.stringify(r.roles);
      return changed ? { ...r, updatedAt: nowIso } : r;
    });
    setHistory(normalized);
    commitPersistentMutation({ history: normalized }, true);
  };

  const handleRestoreBackup = (
    restoredHistory: ServiceRecord[],
    restoredCustomSongs: string[],
    restoredLearningList: PraiseLearningItem[],
    restoredPraiseCollection: string[],
    restoredPraiseCollection2027?: string[],
    restoredWorkerRoles?: WorkerRolesMap,
    restoredChurchName?: string,
    restoredCustomWorkers?: string[],
    restoredIgnoredGaps?: string[]
  ) => {
    const nowIso = new Date().toISOString();
    const normalized = normalizeHistoryRecords(restoredHistory).map((r) => ({
      ...r,
      updatedAt: nowIso,
    }));
    const restoredIds = new Set(normalized.map((r) => r.id));
    const removedIds = latestDataRef.current.history.filter((r) => !restoredIds.has(r.id)).map((r) => r.id);
    const nextDeletedIds = Array.from(
      new Set([
        ...removedIds,
        ...(latestDataRef.current.deletedIds || []).filter((d) => !restoredIds.has(d)),
      ])
    ).slice(0, 300);

    const upgradedCollection = sanitizeCollection2018(restoredPraiseCollection, restoredCustomSongs);
    const upgradedCollection2027 = restoredPraiseCollection2027 && restoredPraiseCollection2027.length > 0
      ? sanitizeCollection2027(restoredPraiseCollection2027)
      : buildInitial2027List();
    const nextWorkerRoles = restoredWorkerRoles && typeof restoredWorkerRoles === 'object'
      ? restoredWorkerRoles
      : latestDataRef.current.workerRoles || {};
    const nextChurchName =
      typeof restoredChurchName === 'string' && restoredChurchName.trim()
        ? restoredChurchName.trim()
        : latestDataRef.current.churchName || 'Clique aqui';
    const nextCustomWorkers =
      Array.isArray(restoredCustomWorkers) && restoredCustomWorkers.length > 0
        ? restoredCustomWorkers
        : latestDataRef.current.customWorkers || DEFAULT_WORKERS_LIST;
    const nextIgnoredGaps = Array.isArray(restoredIgnoredGaps)
      ? Array.from(new Set(restoredIgnoredGaps))
      : latestDataRef.current.ignoredGaps || [];

    setHistory(normalized);
    setChurchName(nextChurchName);
    setCustomSongs(restoredCustomSongs);
    setCustomWorkers(nextCustomWorkers);
    setLearningList(restoredLearningList || []);
    setPraiseCollection(upgradedCollection);
    setPraiseCollection2027(upgradedCollection2027);
    setWorkerRoles(nextWorkerRoles);
    setIgnoredGaps(nextIgnoredGaps);
    setDeletedIds(nextDeletedIds);
    try {
      localStorage.setItem('ignored_gaps_v1', JSON.stringify(nextIgnoredGaps));
    } catch {
      // ignore storage errors
    }

    const nowMs = Date.now();
    commitPersistentMutation(
      {
        history: normalized,
        churchName: nextChurchName,
        customSongs: restoredCustomSongs,
        customWorkers: nextCustomWorkers,
        learningList: restoredLearningList || [],
        praiseCollection: upgradedCollection,
        praiseCollection2027: upgradedCollection2027,
        workerRoles: nextWorkerRoles,
        ignoredGaps: nextIgnoredGaps,
        deletedIds: nextDeletedIds,
        metaUpdatedAt: {
          ...(latestDataRef.current.metaUpdatedAt || {}),
          churchName: restoredChurchName ? nowMs : (latestDataRef.current.metaUpdatedAt?.churchName || 0),
          customSongs: nowMs,
          customWorkers: Array.isArray(restoredCustomWorkers) ? nowMs : (latestDataRef.current.metaUpdatedAt?.customWorkers || 0),
          workerRoles: restoredWorkerRoles ? nowMs : (latestDataRef.current.metaUpdatedAt?.workerRoles || 0),
          praiseCollection: nowMs,
          praiseCollection2027: nowMs,
          ignoredGaps: Array.isArray(restoredIgnoredGaps) ? nowMs : (latestDataRef.current.metaUpdatedAt?.ignoredGaps || 0),
        },
      },
      true
    );
  };

  const handleGuaranteeLocalSave = async (): Promise<boolean> => {
    try {
      const snapshot: AppData = {
        ...latestDataRef.current,
        localUpdatedAt: Date.now(),
      };
      latestDataRef.current = snapshot;
      await saveData(snapshot);
      return true;
    } catch {
      return false;
    }
  };

  const handleRegisterGap = (date: string, type: 'missing_service' | 'missing_ebd' | 'missing_dom') => {
    setEditingId(null);
    const cleanDate = toLocalDateString(date);
    let initialDescription = '';
    if (type === 'missing_ebd') initialDescription = 'EBD';
    else if (type === 'missing_dom') initialDescription = 'DOM';
    else initialDescription = normalizeServiceDescription(cleanDate, '');
    
    setDraft({
      date: cleanDate,
      description: initialDescription,
      songs: [],
      collectionEdition: 'integrated',
      songEntries: [],
      roles: { ...emptyRoles },
      attendance: {}
    });
    setActiveTab('new');
  };

  const menuItems = [
    { id: 'new', icon: 'add_circle', label: 'Novo Culto' },
    { id: 'history', icon: 'history', label: 'Histórico' },
    { id: 'attendance', icon: 'groups', label: 'Frequência e Dons' },
    { id: 'unplayed', icon: 'assignment_late', label: 'Hinos Restantes' },
    { id: 'learning', icon: 'school', label: 'Aprendizado' },
    { id: 'praise-ranking', icon: 'trending_up', label: 'Ranking Hinos' },
    { id: 'repetition', icon: 'insights', label: 'Taxa de Repetição' },
    { id: 'collections', icon: 'library_books', label: 'Coletâneas' },
    { id: 'workers', icon: 'emoji_events', label: 'Ranking Obreiros' },
    { id: 'suggestions', icon: 'assignment_ind', label: 'Sugestão Escala' },
    { id: 'manage-workers', icon: 'person_add', label: 'Gerenciar Obreiros' },
    { id: 'pastoral-report', icon: 'summarize', label: 'Relatório Pastoral' },
    { id: 'settings', icon: 'settings', label: 'Backup / Nuvem / Manual' },
  ] as const;

  const handleTabChange = (id: typeof activeTab) => {
    setActiveTab(id);
    setIsMobileMenuOpen(false);
    window.scrollTo(0,0);
  };

  const AppBrand = () => {
    const isLocalSafe = syncStatus === 'local' || isOffline;
    const hasPendingUpload = Boolean(user && pendingCloudSync && syncStatus !== 'syncing');
    const statusIcon =
      syncStatus === 'syncing'
        ? 'sync'
        : hasPendingUpload
        ? 'cloud_upload'
        : syncStatus === 'synced'
        ? 'cloud_done'
        : isLocalSafe
        ? 'verified'
        : 'cloud_off';
    const statusColor =
      syncStatus === 'syncing'
        ? 'text-amber-400 animate-spin'
        : hasPendingUpload
        ? 'text-amber-400'
        : syncStatus === 'synced'
        ? 'text-emerald-400'
        : isLocalSafe
        ? 'text-emerald-400'
        : 'text-rose-500';
    const statusText =
      syncStatus === 'syncing'
        ? 'Sincronizando...'
        : hasPendingUpload
        ? 'Salvo Local • Envio Pendente'
        : syncStatus === 'synced'
        ? 'Nuvem Conectada'
        : isLocalSafe
        ? '100% Salvo no Aparelho'
        : 'Erro Conexão';

    return (
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="h-9 sm:h-10 px-2.5 py-1.5 bg-[#f8f7f3] rounded-xl shadow-lg shadow-black/20 flex items-center justify-center border border-white/30 border-b-2 border-b-[#b41926] shrink-0">
          <img
            src={ICM_LOGO_URL}
            alt="Logo Igreja Cristã Maranata"
            className="h-full w-auto max-w-[78px] sm:max-w-[96px] object-contain select-none pointer-events-none"
          />
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          {isEditingChurchName ? (
            <input 
              autoFocus
              className="bg-white/10 border-b border-white/30 text-white font-black text-base sm:text-lg outline-none w-full uppercase"
              value={churchName}
              placeholder="Nome da Igreja"
              onChange={(e) => setChurchName(e.target.value)}
              onBlur={() => setIsEditingChurchName(false)}
              onKeyDown={(e) => e.key === 'Enter' && setIsEditingChurchName(false)}
            />
          ) : (
            <div className="flex items-center gap-1.5 group cursor-pointer min-w-0" onClick={() => setIsEditingChurchName(true)} title="Clique para nomear sua igreja">
              <h1 className="text-white font-black text-base sm:text-lg tracking-tight leading-tight uppercase truncate">
                {churchName}
              </h1>
              <span className="material-icons text-white/30 text-xs group-hover:text-white/70 transition-colors shrink-0">edit</span>
            </div>
          )}
          <div className="flex items-center gap-2 mt-0.5 min-w-0">
             <div className="flex items-center gap-1 shrink-0">
               <span className={`material-icons text-[12px] ${statusColor}`}>{statusIcon}</span>
               <span className="text-slate-400 font-black text-[9px] uppercase tracking-widest">{statusText}</span>
             </div>
             <div className="h-3 w-px bg-white/10 mx-0.5 shrink-0"></div>
             <div className="flex items-center gap-1 shrink-0">
               <span className="material-icons text-[12px] text-amber-400">description</span>
               <span className="text-amber-400 font-black text-[9px] uppercase tracking-widest">{history.length} Cultos</span>
             </div>
          </div>
        </div>
      </div>
    );
  };

  const UserHeader = () => (
    <div className="p-8 border-b border-white/5 bg-white/5">
      {user ? (
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
            <span className="material-icons text-white">person</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Conta Ativa</span>
            <span className="text-white font-black text-xs uppercase truncate leading-none">{user.email}</span>
            <button onClick={() => supabase.auth.signOut()} className="mt-2 self-start text-[8px] font-black text-rose-400 uppercase tracking-widest hover:text-rose-300">Sair da Conta</button>
          </div>
        </div>
      ) : (
        <button 
          onClick={() => setShowAuthModal(true)}
          className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 shadow-xl transition-all active:scale-95"
        >
          <span className="material-icons text-sm">login</span>
          Entrar p/ Sincronizar
        </button>
      )}
    </div>
  );

  if (isLoading) return (
    <div className="min-h-screen bg-[#213d44] flex flex-col items-center justify-center text-white p-10 animate-fadeIn relative overflow-hidden">
      <img
        src={ICM_MAP_TEXTURE_URL}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#213d44]/55 via-[#213d44]/35 to-[#172c31]/75 pointer-events-none" />
      <div className="relative mb-10 flex flex-col items-center z-10">
        <div className="w-64 h-24 bg-[#f8f7f3] rounded-3xl shadow-2xl flex items-center justify-center px-6 py-4 border border-white/35 border-b-4 border-b-[#b41926] animate-pulse">
          <img
            src={ICM_LOGO_URL}
            alt="Logo Igreja Cristã Maranata"
            className="w-full h-full object-contain select-none"
          />
        </div>
      </div>
      <div className="flex flex-col items-center gap-5 max-w-xs w-full relative z-10">
        <div className="text-center">
          <h2 className="font-black tracking-[0.3em] text-[10px] uppercase text-[#f8f7f3]/80 mb-1">{churchName}</h2>
          <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.4em]">Gestão Eclesiástica</p>
        </div>
        <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden relative">
          <div className="h-full bg-gradient-to-r from-[#2c525b] via-[#b41926] to-[#2c525b] w-1/2 rounded-full animate-loading-bar"></div>
        </div>
        <p className="font-black tracking-[0.15em] text-[9px] uppercase text-[#8ec0c9] animate-pulse h-4">{loadingStatus}</p>
      </div>
      <style>{`
        @keyframes loading-bar {
          0% { transform: translateX(-100%) scaleX(0.5); }
          50% { transform: translateX(50%) scaleX(1); }
          100% { transform: translateX(200%) scaleX(0.5); }
        }
        .animate-loading-bar { animation: loading-bar 1.8s cubic-bezier(0.65, 0, 0.35, 1) infinite; }
      `}</style>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#213d44] flex flex-col md:flex-row">
      <aside className="hidden md:flex w-80 bg-[#213d44] flex-col sticky top-0 h-screen shadow-2xl z-[150] border-r border-white/10 relative overflow-hidden">
        <img
          src={ICM_MAP_TEXTURE_URL}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#213d44]/50 via-[#213d44]/35 to-[#172c31]/75 pointer-events-none" />
        <div className="relative z-10 flex flex-col h-full">
          <div className="p-8 border-b border-white/10">
            <AppBrand />
          </div>
          <UserHeader />
          <div className="px-10 py-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-[9px] font-black text-slate-300/80 uppercase tracking-widest">Aplicativo PWA</span>
            <PWAInstallButton variant="header" />
          </div>
          <nav className="flex-1 py-4 overflow-y-auto custom-scrollbar">
            {menuItems.map(item => (
              <button 
                key={item.id} 
                onClick={() => handleTabChange(item.id)} 
                className={`w-full flex items-center justify-between gap-5 px-9 py-4 transition-all duration-300 border-l-4 ${activeTab === item.id ? 'bg-[#2c525b]/80 border-[#b41926] text-white font-black shadow-inner' : 'border-transparent text-slate-300/70 hover:text-white hover:bg-white/5'}`}
              >
                <div className="flex items-center gap-4">
                  <span className={`material-icons text-xl ${activeTab === item.id ? 'text-[#f8f7f3]' : ''}`}>{item.icon}</span>
                  <span className="text-[11px] uppercase font-black tracking-widest text-left">{item.label}</span>
                </div>
                {item.id === 'new' && todaySpecial && (
                  <div className={`flex items-center gap-1.5 ${todaySpecial.color} animate-pulse shrink-0`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                    <span className="text-[8px] font-black uppercase tracking-tighter">{todaySpecial.name}</span>
                  </div>
                )}
              </button>
            ))}
          </nav>
          <div className="px-8 py-4 border-t border-white/10 bg-[#172c31]/70">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
              Versão v{APP_VERSION}
            </p>
            <p className="text-[10px] font-bold text-[#f8f7f3]/90 truncate mt-0.5">
              {DEVELOPER_INFO.name}
            </p>
          </div>
        </div>
      </aside>

      <header className="md:hidden bg-[#213d44] text-white px-4 py-3 sm:px-6 sm:py-4 sticky top-0 z-[200] flex justify-between items-center gap-2 shadow-2xl border-b border-[#b41926]/50 relative overflow-hidden">
        <img
          src={ICM_MAP_TEXTURE_URL}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none select-none"
        />
        <div className="min-w-0 flex-1 relative z-10">
          <AppBrand />
        </div>
        <div className="flex items-center gap-2 shrink-0 relative z-10">
          <PWAInstallButton variant="header" />
          <button 
            onClick={() => setIsMobileMenuOpen(true)} 
            className="w-10 h-10 sm:w-12 sm:h-12 bg-white/10 hover:bg-white/15 rounded-2xl active:scale-90 transition-transform flex items-center justify-center text-white shrink-0 border border-white/10"
            title="Menu de Opções"
            aria-label="Menu de Opções"
          >
            <span className="material-icons text-2xl">more_vert</span>
          </button>
        </div>
      </header>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[300] md:hidden">
          <div className="absolute inset-0 bg-[#172c31]/90 backdrop-blur-xl" onClick={() => setIsMobileMenuOpen(false)}></div>
          <div className="absolute top-0 right-0 bottom-0 w-[85%] bg-[#213d44] shadow-2xl flex flex-col animate-fadeIn border-l border-white/10 overflow-hidden">
            <img
              src={ICM_MAP_TEXTURE_URL}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#213d44]/50 via-[#213d44]/35 to-[#172c31]/75 pointer-events-none" />
            <div className="relative z-10 flex flex-col h-full">
              <div className="p-6 sm:p-8 flex justify-between items-center border-b border-white/10 gap-2">
                <div className="min-w-0 flex-1">
                  <AppBrand />
                </div>
                <button onClick={() => setIsMobileMenuOpen(false)} className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white/60 hover:text-white shrink-0"><span className="material-icons">close</span></button>
              </div>
              <UserHeader />
              <nav className="flex-1 py-4 overflow-y-auto">
                {menuItems.map(item => (
                  <button 
                    key={item.id} 
                    onClick={() => handleTabChange(item.id)} 
                    className={`w-full flex items-center justify-between px-9 py-5 border-b border-white/5 border-l-4 transition-colors ${activeTab === item.id ? 'bg-[#2c525b]/80 border-l-[#b41926] text-white font-black' : 'border-l-transparent text-slate-300/80'}`}
                  >
                    <div className="flex items-center gap-5">
                      <span className="material-icons text-2xl">{item.icon}</span>
                      <span className="text-[12px] font-black uppercase tracking-widest text-left">{item.label}</span>
                    </div>
                    {item.id === 'new' && todaySpecial && (
                      <span className={`px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[9px] font-black uppercase tracking-widest ${todaySpecial.color}`}>
                        {todaySpecial.name}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
              <div className="px-8 py-4 border-t border-white/10 bg-[#172c31]/70">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                  Versão v{APP_VERSION}
                </p>
                <p className="text-[10px] font-bold text-[#f8f7f3]/90 truncate mt-0.5">
                  {DEVELOPER_INFO.name}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAuthModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
          <div
            className="absolute inset-0 bg-[#172c31]/90 backdrop-blur-md"
            onClick={() => {
              setShowAuthModal(false);
              setAuthModalMode('login');
            }}
          />
          <div className="relative w-full max-w-sm bg-[#294e56] rounded-[2.5rem] p-7 sm:p-8 shadow-2xl border border-white/15 border-t-4 border-t-[#b41926] animate-scaleUp max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-white font-black text-lg uppercase tracking-tighter">
                {authModalMode === 'signup'
                  ? 'Criar Conta'
                  : authModalMode === 'forgot'
                  ? 'Recuperar Senha'
                  : authModalMode === 'update-password'
                  ? 'Nova Senha'
                  : 'Login Nuvem'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAuthModal(false);
                  setAuthModalMode('login');
                }}
                aria-label="Fechar janela de login"
                className="text-white/50 hover:text-white transition-colors"
              >
                <span className="material-icons">close</span>
              </button>
            </div>
            <AuthForm
              initialMode={authModalMode}
              onModeChange={setAuthModalMode}
              onSuccess={() => {
                setShowAuthModal(false);
                setAuthModalMode('login');
              }}
            />
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0">
        <PWAInstallButton variant="banner" />
        <OfflineBanner />
        <div className="px-4 py-10 md:p-16 animate-fadeIn max-w-4xl mx-auto">
          {(activeTab === 'history' ||
            activeTab === 'attendance' ||
            activeTab === 'pastoral-report' ||
            activeTab === 'unplayed' ||
            activeTab === 'praise-ranking' ||
            activeTab === 'repetition' ||
            activeTab === 'workers' ||
            activeTab === 'suggestions') && (
            <div className="mb-6 bg-[#294e56] border border-white/10 rounded-3xl p-4 sm:px-5 sm:py-3.5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white/10 text-[#8ec0c9] flex items-center justify-center shrink-0">
                  <span className="material-icons text-base">calendar_today</span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-black text-white uppercase tracking-widest block">
                    Ciclo / Ano dos Dados
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 block truncate">
                    {yearScope === 'all'
                      ? `Exibindo todo o histórico (${history.length} cultos)`
                      : `Exibindo ${scopedHistory.length} culto(s) de ${yearScope}${
                          yearScope === currentCalendarYear ? ' (Ano Vigente)' : ''
                        }`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 no-scrollbar">
                {availableYears.map((y) => {
                  const isActive = yearScope === y;
                  const isCurrent = y === currentCalendarYear;
                  return (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setYearScope(y)}
                      className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shrink-0 flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
                      }`}
                    >
                      <span>{y}</span>
                      {isCurrent && (
                        <span
                          className={`text-[8px] px-1.5 py-0.5 rounded-md ${
                            isActive ? 'bg-white/20 text-white' : 'bg-indigo-500/20 text-indigo-300'
                          }`}
                        >
                          Atual
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setYearScope('all')}
                  className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shrink-0 ${
                    yearScope === 'all'
                      ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
                  }`}
                >
                  Geral (Todos)
                </button>
              </div>
            </div>
          )}

          {activeTab === 'new' && (
            <ServiceForm
              onSave={saveRecord}
              history={history}
              songStats={songStats}
              fullSongList={fullSongList}
              praiseCollection2027={praiseCollection2027}
              customSongs={customSongs}
              workers={customWorkers}
              onRegisterNewSong={s => {
                if (isGroupHeaderOrMarker(s)) return;
                const clean = s.trim();
                const key = getCanonicalSongKey(clean);
                setCustomSongs(prev => prev.some(x => getCanonicalSongKey(x) === key) ? prev : [...prev, clean]);
                setPraiseCollection(prev => prev.some(x => getCanonicalSongKey(x) === key) ? prev : [...prev, clean].sort(compareSongsByNumber));
              }}
              draft={draft}
              setDraft={setDraft}
              editingId={editingId}
              onCancelEdit={() => setEditingId(null)}
            />
          )}
          {activeTab === 'history' && (
            <HistoryList
              history={scopedHistory}
              fullHistory={history}
              yearScope={yearScope}
              workers={customWorkers}
              fullSongList={fullSongList}
              onDelete={handleDeleteRecord}
              onEdit={r => { setEditingId(r.id); setDraft({ ...r, collectionEdition: r.collectionEdition || '2018' }); setActiveTab('new'); }}
              onClearAll={() => {}}
              onRegisterGap={handleRegisterGap}
              ignoredGaps={ignoredGaps}
              onChangeIgnoredGaps={(next) => {
                const unique = Array.from(new Set(next));
                setIgnoredGaps(unique);
                try {
                  localStorage.setItem('ignored_gaps_v1', JSON.stringify(unique));
                } catch {
                  // ignore storage errors
                }
                commitPersistentMutation({ ignoredGaps: unique }, true);
              }}
            />
          )}
          {activeTab === 'attendance' && (
            <AttendanceAnalytics
              history={history}
              yearScope={yearScope}
              onUpdateHistory={handleUpdateHistory}
              onSelectRecordForEdit={r => {
                setEditingId(r.id);
                setDraft({ ...r, collectionEdition: r.collectionEdition || '2018' });
                setActiveTab('new');
              }}
            />
          )}
          {activeTab === 'pastoral-report' && (
            <PastoralReport
              history={history}
              workers={customWorkers}
              workerRoles={workerRoles}
              learningList={learningList}
              churchName={churchName}
              yearScope={yearScope}
              ignoredGaps={ignoredGaps}
            />
          )}
          {activeTab === 'learning' && <PraiseLearningList fullSongList={fullSongList} praiseCollection2027={praiseCollection2027} learningList={learningList} setLearningList={setLearningList} />}
          {activeTab === 'workers' && <WorkerRanking history={scopedHistory} workers={customWorkers} workerRoles={workerRoles} yearScope={yearScope} />}
          {activeTab === 'suggestions' && <WorkerStats history={history} workers={customWorkers} workerRoles={workerRoles} yearScope={yearScope} />}
          {activeTab === 'manage-workers' && (
            <WorkerManager
              workers={customWorkers}
              setWorkers={setCustomWorkers}
              workerRoles={workerRoles}
              setWorkerRoles={setWorkerRoles}
              history={history}
              onEditWorker={onEditWorker}
            />
          )}
          {activeTab === 'collections' && (
            <CollectionsManager
              praiseCollection={praiseCollection}
              setPraiseCollection={setPraiseCollection}
              praiseCollection2027={praiseCollection2027}
              setPraiseCollection2027={setPraiseCollection2027}
              onRenameSongInHistory={onRenameSongInHistory}
              onAddSong={newSong => {
                if (isGroupHeaderOrMarker(newSong)) return;
                const clean = newSong.trim();
                const key = getCanonicalSongKey(clean);
                setCustomSongs(prev => prev.some(x => getCanonicalSongKey(x) === key) ? prev : [...prev, clean]);
                setPraiseCollection(prev => prev.some(x => getCanonicalSongKey(x) === key) ? prev : [...prev, clean].sort(compareSongsByNumber));
              }}
              onDeleteSongFromCollection={songToDelete => {
                setCustomSongs(prev => prev.filter(s => s !== songToDelete));
                setPraiseCollection(prev => prev.filter(s => s !== songToDelete));
              }}
            />
          )}
          {activeTab === 'praise-ranking' && <RankingList history={scopedHistory} songStats={songStats} fullSongList={fullSongList} yearScope={yearScope} />}
          {activeTab === 'repetition' && <RepetitionChart history={history} songStats={songStats} fullSongList={fullSongList} churchName={churchName} yearScope={yearScope} onYearScopeChange={setYearScope} />}
          {activeTab === 'unplayed' && <UnplayedList fullSongList={fullSongList} history={scopedHistory} yearScope={yearScope} />}
          {activeTab === 'settings' && (
            <BackupRestore
              history={history}
              churchName={churchName}
              customSongs={customSongs}
              learningList={learningList}
              praiseCollection={praiseCollection}
              praiseCollection2027={praiseCollection2027}
              customWorkers={customWorkers}
              workerRoles={workerRoles}
              ignoredGaps={ignoredGaps}
              pendingCloudSync={pendingCloudSync}
              syncStatus={syncStatus}
              onRestore={handleRestoreBackup}
              onForceSync={() => syncWithCloud()}
              onGuaranteeLocalSave={handleGuaranteeLocalSave}
              onOpenWhatsNew={() => {
                setWhatsNewReleases(CHANGELOG_RELEASES);
                setShowWhatsNew(true);
              }}
            />
          )}
        </div>
      </main>

      {showWhatsNew && (
        <WhatsNewModal releases={whatsNewReleases} onClose={handleCloseWhatsNew} />
      )}
    </div>
  );
};

export default App;
