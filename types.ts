
export interface ServiceRoles {
  gate: string;             // Portão
  praise: string;           // Louvor
  word: string;             // Palavra (Obreiro selecionado)
  scripture: string;        // Texto Bíblico (Livro e versículo digitados)
  propheticMeeting?: string; // Reunião de Culto Profético (exceto EBD e Quarta)
}

export interface ServiceSpiritualGifts {
  hasGifts?: boolean;
  count?: number;
}

export interface ServiceAttendance {
  members?: number;
  visitors?: number;
  ebdMembersAdult?: number;
  ebdMembersCias?: number;
  ebdVisitorsAdult?: number;
  ebdVisitorsCias?: number;
}

export type CatalogEdition = '2018' | '2027';
export type ServiceOriginEdition = CatalogEdition | 'integrated';
export type SongEdition = '2018' | '2027' | 'integrated' | 'cias' | 'avulso' | 'group';

export interface ServiceSongEntry {
  edition: SongEdition;
  catalogEntryId?: string;
  musicId?: string;
  number?: number | null;
  title: string;
  category?: string;
  label: string;
}

export interface ServiceRecord {
  id: string;
  date: string;
  description: string; // EBD, DOM, ou Dia da Semana
  songs: string[];
  collectionEdition?: ServiceOriginEdition;
  songEntries?: ServiceSongEntry[];
  roles: ServiceRoles;
  attendance?: ServiceAttendance;
  spiritualGifts?: ServiceSpiritualGifts;
  updatedAt?: string;
}

export interface ServiceDraft {
  date: string;
  description: string;
  songs: string[];
  collectionEdition?: ServiceOriginEdition;
  songEntries?: ServiceSongEntry[];
  roles: ServiceRoles;
  attendance?: ServiceAttendance;
  spiritualGifts?: ServiceSpiritualGifts;
}

export interface SongStats {
  song: string;
  count: number;
  lastDate: string | null;
  history: string[];
}

export type LearningStatus = 'not_started' | 'learning' | 'learned' | 'correcting';

export interface PraiseLearningItem {
  song: string;
  status: LearningStatus;
  updatedAt: string;
}

export type WorkerRole = 'pastor' | 'ungido' | 'diacono' | 'obreiro';
export type WorkerRolesMap = Record<string, WorkerRole>;

export interface AppMetaUpdatedAt {
  churchName?: number;
  customSongs?: number;
  customWorkers?: number;
  workerRoles?: number;
  praiseCollection?: number;
  praiseCollection2027?: number;
  ignoredGaps?: number;
}

export interface AppData {
  history: ServiceRecord[];
  churchName?: string;
  customSongs?: string[];
  customWorkers?: string[];
  workerRoles?: WorkerRolesMap;
  draft?: ServiceDraft;
  learningList?: PraiseLearningItem[];
  praiseCollection?: string[];
  praiseCollection2027?: string[];
  ignoredGaps?: string[];
  deletedIds?: string[];
  metaUpdatedAt?: AppMetaUpdatedAt;
  localUpdatedAt?: number;
  lastSyncedCloudAt?: string | null;
  pendingCloudSync?: boolean;
}
