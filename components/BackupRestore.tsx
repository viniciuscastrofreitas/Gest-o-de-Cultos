
import React, { useRef, useState, useEffect } from 'react';
import { ServiceRecord, PraiseLearningItem, WorkerRolesMap } from '../types';
import { supabase, testSupabaseConnection, clearStoredSupabaseSession, isInvalidRefreshTokenError } from '../supabase';
import { generateUserManualPdf } from '../utils/userManualPdfGenerator';
import { APP_VERSION, DEVELOPER_INFO } from '../utils/appInfo';
import { MANUAL_CHAPTERS, ManualChapterId } from '../utils/userManualContent';
import { AppDialogModal } from './AppDialogModal';
import { UserManualViewer } from './UserManualViewer';

interface Props {
  history: ServiceRecord[];
  churchName?: string;
  customSongs: string[];
  customWorkers?: string[];
  learningList: PraiseLearningItem[];
  praiseCollection: string[];
  praiseCollection2027?: string[];
  workerRoles?: WorkerRolesMap;
  ignoredGaps?: string[];
  pendingCloudSync?: boolean;
  syncStatus?: 'synced' | 'syncing' | 'local' | 'error';
  onRestore: (
    history: ServiceRecord[],
    customSongs: string[],
    learningList: PraiseLearningItem[],
    praiseCollection: string[],
    praiseCollection2027?: string[],
    workerRoles?: WorkerRolesMap,
    churchName?: string,
    customWorkers?: string[],
    ignoredGaps?: string[]
  ) => void;
  onForceSync: () => Promise<boolean> | void;
  onGuaranteeLocalSave: () => Promise<boolean> | boolean;
  onOpenWhatsNew?: () => void;
}

const BackupRestore: React.FC<Props> = ({
  history,
  churchName,
  customSongs,
  customWorkers,
  learningList,
  praiseCollection,
  praiseCollection2027,
  workerRoles,
  ignoredGaps,
  pendingCloudSync = false,
  syncStatus = 'local',
  onRestore,
  onForceSync,
  onGuaranteeLocalSave,
  onOpenWhatsNew,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<any>(null);
  const [lastSyncDate, setLastSyncDate] = useState<string | null>(null);
  const [isForcingSync, setIsForcingSync] = useState(false);
  const [isGeneratingManual, setIsGeneratingManual] = useState(false);
  const [manualFeedback, setManualFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [manualViewerOpen, setManualViewerOpen] = useState(false);
  const [manualInitialChapter, setManualInitialChapter] = useState<ManualChapterId | null>(null);
  const [connStatus, setConnStatus] = useState<{ loading: boolean, status: 'ok' | 'error' | 'idle', message: string }>({
    loading: false,
    status: 'idle',
    message: ''
  });
  const [dialog, setDialog] = useState<{
    open: boolean;
    mode: 'alert' | 'confirm';
    title: string;
    message: string;
    confirmLabel?: string;
    tone?: 'default' | 'danger' | 'success' | 'warning';
    onConfirm: () => void;
  } | null>(null);

  const checkConnection = async () => {
    setConnStatus(prev => ({ ...prev, loading: true }));
    const result = await testSupabaseConnection();
    setConnStatus({
      loading: false,
      status: result.success ? 'ok' : 'error',
      message: result.message
    });
  };

  const fetchLastSync = async (userId: string) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      const { data } = await supabase.from('user_data').select('updated_at').eq('user_id', userId).maybeSingle();
      if (data) setLastSyncDate(data.updated_at);
    } catch (e) {}
  };

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session }, error }) => {
        if (error) {
          if (isInvalidRefreshTokenError(error)) {
            clearStoredSupabaseSession();
            void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
          }
          setUser(null);
          return;
        }
        const u = session?.user ?? null;
        setUser(u);
        if (u) {
          fetchLastSync(u.id);
          checkConnection();
        }
      })
      .catch(() => {});
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        fetchLastSync(u.id);
        checkConnection();
      } else {
        setLastSyncDate(null);
        setConnStatus({ loading: false, status: 'idle', message: '' });
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleBackup = () => {
    const payload = {
      history,
      churchName,
      customSongs,
      customWorkers,
      learningList,
      praiseCollection,
      praiseCollection2027,
      workerRoles,
      ignoredGaps,
    };
    const dataStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_igreja_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json && Array.isArray(json.history)) {
          setDialog({
            open: true,
            mode: 'confirm',
            title: 'Restaurar Backup?',
            message:
              'Isso substituirá seus cultos, configurações, obreiros, coletâneas e lacunas ignoradas atuais pelos dados do arquivo selecionado.',
            confirmLabel: 'Restaurar',
            tone: 'warning',
            onConfirm: () => {
              onRestore(
                json.history,
                json.customSongs || [],
                json.learningList || [],
                json.praiseCollection || [],
                json.praiseCollection2027,
                json.workerRoles,
                json.churchName,
                json.customWorkers,
                json.ignoredGaps
              );
              setDialog({
                open: true,
                mode: 'alert',
                title: 'Backup Restaurado',
                message: `Backup restaurado com sucesso com ${json.history.length} registro(s) de culto.`,
                confirmLabel: 'OK',
                tone: 'success',
                onConfirm: () => setDialog(null),
              });
            },
          });
        } else {
          setDialog({
            open: true,
            mode: 'alert',
            title: 'Arquivo Inválido',
            message: 'O arquivo selecionado não contém um backup válido do Gestão de Culto.',
            confirmLabel: 'Entendido',
            tone: 'danger',
            onConfirm: () => setDialog(null),
          });
        }
      } catch {
        setDialog({
          open: true,
          mode: 'alert',
          title: 'Arquivo Inválido',
          message: 'Não foi possível ler o arquivo JSON selecionado. Verifique se o arquivo não está corrompido.',
          confirmLabel: 'Entendido',
          tone: 'danger',
          onConfirm: () => setDialog(null),
        });
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadManual = async () => {
    setIsGeneratingManual(true);
    setManualFeedback(null);
    try {
      const { doc, fileName } = await generateUserManualPdf({
        totalServices: history.length,
        totalSongs2018: praiseCollection.length,
        totalSongs2027: praiseCollection2027?.length,
      });
      doc.save(fileName);
      setManualFeedback({
        type: 'success',
        text: 'Manual em PDF baixado com sucesso! Pronto para ler, imprimir ou compartilhar com a equipe.',
      });
    } catch {
      setManualFeedback({
        type: 'error',
        text: 'Não foi possível gerar o PDF do manual agora. Tente novamente.',
      });
    } finally {
      setIsGeneratingManual(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="section-header">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
            <span className="material-icons text-xl">cloud_sync</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Nuvem, Backup e Manual</h2>
        </div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gerencie a segurança dos seus dados e baixe o guia completo</p>
      </div>

      <div className="card-main p-8 md:p-12">
        <div className="relative z-10 flex flex-col space-y-10">
           {user ? (
             <div className="space-y-8">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                 <div className="flex items-center gap-6">
                   <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center border border-emerald-200">
                     <span className="material-icons text-3xl">cloud_done</span>
                   </div>
                   <div className="flex flex-col">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-1">Sincronização Multi-Aparelho (Mesclagem Segura)</span>
                     <span className="text-slate-900 font-black text-base uppercase leading-none">{user.email}</span>
                     {pendingCloudSync && (
                       <span className="text-[10px] font-black text-amber-600 uppercase tracking-wider mt-1.5">
                         Alterações locais aguardando envio para a nuvem
                       </span>
                     )}
                   </div>
                 </div>
                 <button
                   disabled={isForcingSync}
                   onClick={async () => {
                     setIsForcingSync(true);
                     try {
                       await onForceSync();
                       if (user?.id) await fetchLastSync(user.id);
                     } finally {
                       setIsForcingSync(false);
                     }
                   }}
                   className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 shadow-xl active:scale-95"
                 >
                   <span className={`material-icons text-sm ${isForcingSync ? 'animate-spin' : ''}`}>refresh</span>
                   {isForcingSync ? 'Sincronizando...' : 'Forçar Sincronia'}
                 </button>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                  <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Status da Conexão</span>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${pendingCloudSync ? 'bg-amber-500' : connStatus.status === 'ok' ? 'bg-emerald-500' : connStatus.status === 'error' ? 'bg-rose-500' : 'bg-slate-300'}`}></div>
                      <span className={`text-[11px] font-black uppercase ${pendingCloudSync ? 'text-amber-600' : connStatus.status === 'error' ? 'text-rose-500' : 'text-slate-700'}`}>
                        {isForcingSync || syncStatus === 'syncing'
                          ? 'Sincronizando...'
                          : pendingCloudSync
                          ? 'Envio Pendente'
                          : connStatus.loading
                          ? 'Verificando...'
                          : connStatus.status === 'ok'
                          ? 'Ativa'
                          : connStatus.status === 'error'
                          ? 'Falha'
                          : 'Desconectado'}
                      </span>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Última Sincronia</span>
                    <span className="text-slate-900 font-black text-xs uppercase tracking-tight">
                      {lastSyncDate ? new Date(lastSyncDate).toLocaleString('pt-BR') : 'Sem registros'}
                    </span>
                  </div>
               </div>
             </div>
           ) : (
             <div className="text-center py-10 space-y-6">
               <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
                 <span className="material-icons text-4xl">cloud_off</span>
               </div>
               <div className="max-w-xs mx-auto">
                 <h3 className="text-slate-900 font-black text-lg uppercase tracking-widest">Nuvem Desconectada</h3>
                 <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-2">Faça login para salvar seus dados na nuvem.</p>
               </div>
             </div>
           )}
        </div>
      </div>

      {/* SEÇÃO ESPECIAL: MODO IGREJA 100% OFFLINE */}
      <div className="card-main p-8 md:p-12 border-2 border-emerald-500/20 bg-gradient-to-br from-white via-white to-emerald-50/30 shadow-2xl">
        <div className="flex flex-col space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 bg-emerald-600 text-white rounded-3xl flex items-center justify-center shadow-lg shadow-emerald-600/30">
                <span className="material-icons text-3xl">offline_pin</span>
              </div>
              <div>
                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em] block mb-1">Tecnologia Offline-First</span>
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter">Modo Igreja (Sem Internet)</h3>
                <p className="text-slate-500 text-xs font-semibold">Funciona completamente sem sinal de chip e sem Wi-Fi no templo.</p>
              </div>
            </div>

            <button 
              onClick={async () => {
                try {
                  const ok = await onGuaranteeLocalSave();
                  if (ok) {
                    setDialog({
                      open: true,
                      mode: 'alert',
                      title: 'Confirmação de Segurança',
                      message: `Todos os seus ${history.length} cultos e ${praiseCollection.length} louvores estão gravados com segurança na memória interna do seu aparelho.\n\nVocê NÃO precisa deixar o aplicativo aberto antes de sair de casa. Pode abrir direto na igreja sem sinal de internet!`,
                      confirmLabel: 'OK',
                      tone: 'success',
                      onConfirm: () => setDialog(null),
                    });
                  } else {
                    setDialog({
                      open: true,
                      mode: 'alert',
                      title: 'Atenção ao Armazenamento',
                      message: 'Verifique o espaço de armazenamento disponível do seu navegador e tente novamente.',
                      confirmLabel: 'Entendido',
                      tone: 'warning',
                      onConfirm: () => setDialog(null),
                    });
                  }
                } catch {
                  setDialog({
                    open: true,
                    mode: 'alert',
                    title: 'Atenção ao Armazenamento',
                    message: 'Verifique o espaço de armazenamento disponível do seu navegador e tente novamente.',
                    confirmLabel: 'Entendido',
                    tone: 'warning',
                    onConfirm: () => setDialog(null),
                  });
                }
              }} 
              className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/20"
            >
              <span className="material-icons text-base">verified_user</span>
              Garantir Gravação no Celular
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <span className="material-icons text-indigo-500 text-2xl">church</span>
              <div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Cultos no Aparelho</span>
                <span className="text-slate-900 font-black text-sm uppercase">{history.length} Registros Prontos</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <span className="material-icons text-amber-500 text-2xl">music_note</span>
              <div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Coletânea de Louvores</span>
                <span className="text-slate-900 font-black text-sm uppercase">{praiseCollection.length} Hinos Disponíveis</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <span className="material-icons text-emerald-500 text-2xl">phonelink_ring</span>
              <div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Sem Sinal na Igreja</span>
                <span className="text-emerald-600 font-black text-sm uppercase">100% Funcional Offline</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 text-slate-600 text-xs space-y-2">
            <div className="flex items-start gap-2.5">
              <span className="material-icons text-emerald-600 text-sm mt-0.5">check_circle</span>
              <p><strong className="text-slate-800">Não precisa deixar o app aberto em casa:</strong> Seus cultos e hinos agora ficam permanentemente gravados no armazenamento do aparelho (LocalStorage e IndexedDB com persistência).</p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="material-icons text-emerald-600 text-sm mt-0.5">check_circle</span>
              <p><strong className="text-slate-800">Instale como Aplicativo (PWA):</strong> Ao adicionar o ícone na tela inicial do celular, o navegador salva todo o código do aplicativo. Ele abre como um app nativo mesmo com o celular em modo avião.</p>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="material-icons text-emerald-600 text-sm mt-0.5">check_circle</span>
              <p><strong className="text-slate-800">Sincronização em segundo plano:</strong> Registre o culto na igreja normalmente. Quando você voltar para casa ou conectar ao Wi-Fi, o app sincroniza tudo com a nuvem automaticamente.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-main p-10 flex flex-col items-center text-center group">
          <div className="w-16 h-16 bg-indigo-50 rounded-3xl flex items-center justify-center mb-8 text-indigo-600 group-hover:scale-110 transition-transform">
            <span className="material-icons text-3xl">download</span>
          </div>
          <h4 className="text-lg font-black text-slate-900 mb-2 uppercase tracking-tighter">Exportar Local</h4>
          <p className="text-slate-400 text-[10px] font-bold uppercase mb-10 tracking-widest">Salva backup completo em JSON (cultos, obreiros, igreja e lacunas).</p>
          <button onClick={handleBackup} className="w-full py-5 bg-indigo-600 text-white font-black rounded-3xl shadow-xl active:scale-95 transition-all text-[11px] tracking-widest uppercase">Baixar Arquivo</button>
        </div>

        <div className="card-main p-10 flex flex-col items-center text-center group">
          <div className="w-16 h-16 bg-emerald-50 rounded-3xl flex items-center justify-center mb-8 text-emerald-600 group-hover:scale-110 transition-transform">
            <span className="material-icons text-3xl">upload</span>
          </div>
          <h4 className="text-lg font-black text-slate-900 mb-2 uppercase tracking-tighter">Importar Local</h4>
          <p className="text-slate-400 text-[10px] font-bold uppercase mb-10 tracking-widest">Carrega dados de um backup anterior.</p>
          <button onClick={() => fileInputRef.current?.click()} className="w-full py-5 bg-emerald-600 text-white font-black rounded-3xl shadow-xl active:scale-95 transition-all text-[11px] tracking-widest uppercase">Carregar Arquivo</button>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json" className="hidden" />
        </div>
      </div>

      {/* SEÇÃO: MANUAL DO USUÁRIO (LEITURA NO APP + PDF COMPLETO) */}
      <div className="card-main p-8 md:p-10 border-2 border-[#2c525b]/20 bg-gradient-to-br from-white via-[#f8f7f3]/40 to-[#e8f0f2]/50 shadow-2xl">
        <div className="flex flex-col space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-5">
              <div className="w-16 h-16 bg-[#213d44] text-white rounded-3xl flex items-center justify-center shadow-lg shadow-[#213d44]/25 shrink-0 border-b-4 border-b-[#b41926]">
                <span className="material-icons text-3xl">menu_book</span>
              </div>
              <div>
                <span className="text-[10px] font-black text-[#2c525b] uppercase tracking-[0.3em] block mb-1">
                  Guia Interativo do Aplicativo
                </span>
                <h3 className="text-xl font-black text-[#213d44] uppercase tracking-tighter">
                  Manual do Usuário
                </h3>
                <p className="text-slate-600 text-xs font-semibold mt-1 leading-relaxed">
                  Toque em qualquer módulo abaixo para consultar diretamente no aplicativo (v{APP_VERSION}) ou baixe o manual completo em PDF para ler offline, imprimir ou compartilhar — focado exclusivamente no funcionamento do app.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setManualInitialChapter(null);
                  setManualViewerOpen(true);
                }}
                className="bg-[#213d44] hover:bg-[#2c525b] active:scale-95 text-white px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-xl shadow-[#213d44]/20"
              >
                <span className="material-icons text-base">auto_stories</span>
                Ler Manual no App
              </button>
              <button
                type="button"
                disabled={isGeneratingManual}
                onClick={handleDownloadManual}
                className="bg-white hover:bg-[#eff5f6] disabled:opacity-60 active:scale-95 text-[#213d44] px-5 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 border-2 border-[#213d44]/20 shadow-sm"
              >
                <span className={`material-icons text-base text-[#b41926] ${isGeneratingManual ? 'animate-spin' : ''}`}>
                  {isGeneratingManual ? 'sync' : 'picture_as_pdf'}
                </span>
                {isGeneratingManual ? 'Gerando PDF...' : 'Baixar Manual PDF'}
              </button>
            </div>
          </div>

          {manualFeedback && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center gap-2 border ${
                manualFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <span className="material-icons text-sm">
                {manualFeedback.type === 'success' ? 'check_circle' : 'error'}
              </span>
              <span>{manualFeedback.text}</span>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-slate-200/70">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
              <span className="text-[9px] font-black text-[#2c525b] uppercase tracking-widest block">Capítulos</span>
              <span className="text-[#213d44] font-black text-sm mt-0.5 block">7 Módulos Clicáveis</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
              <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest block">Cobertura</span>
              <span className="text-[#213d44] font-black text-sm mt-0.5 block">Todas as 13 Abas</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
              <span className="text-[9px] font-black text-amber-600 uppercase tracking-widest block">Leitura</span>
              <span className="text-[#213d44] font-black text-sm mt-0.5 block">No App ou em PDF</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Formato PDF</span>
              <span className="text-[#213d44] font-black text-sm mt-0.5 block">A4 p/ Imprimir/Zap</span>
            </div>
          </div>

          <div className="bg-[#f8f7f3] rounded-2xl border border-[#e2e4df] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[10px] font-black text-[#213d44] uppercase tracking-[0.2em]">
                Módulos do Manual — Toque para Abrir
              </h4>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">
                Leitura instantânea sem baixar
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
              {MANUAL_CHAPTERS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setManualInitialChapter(ch.id);
                    setManualViewerOpen(true);
                  }}
                  className="text-left bg-white hover:bg-[#eff5f6] border border-slate-200/90 hover:border-[#2c525b]/50 rounded-xl p-3.5 flex items-start gap-3 transition-all shadow-sm hover:shadow active:scale-[0.99] group"
                >
                  <span className="w-8 h-8 rounded-xl bg-[#e8f0f2] group-hover:bg-[#213d44] text-[#213d44] group-hover:text-white font-black text-[11px] flex items-center justify-center shrink-0 transition-colors">
                    {ch.id}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-black text-[#213d44] text-[11px] leading-snug">{ch.title}</p>
                      <span className="material-icons text-slate-300 group-hover:text-[#213d44] text-base shrink-0 transition-colors">
                        chevron_right
                      </span>
                    </div>
                    <p className="text-slate-500 text-[10px] mt-0.5 leading-snug">{ch.shortDesc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Forçar Atualização e Limpar Cache */}
      <div className="card-main p-8 bg-gradient-to-r from-[#213d44] to-[#2c525b] text-white border-0 border-t-4 border-t-[#b41926] shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-[#8ec0c9] shrink-0">
            <span className="material-icons text-2xl">refresh</span>
          </div>
          <div>
            <h4 className="font-black text-sm uppercase tracking-wider text-white">Atualização do Sistema & Limpeza de Cache</h4>
            <p className="text-slate-200/80 text-xs mt-0.5">Se o aplicativo estiver exibindo versão antiga ou travado em cache no seu dispositivo, recarregue agora.</p>
          </div>
        </div>
        <button
          onClick={async () => {
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map(k => caches.delete(k)));
            }
            if ('serviceWorker' in navigator) {
              const regs = await navigator.serviceWorker.getRegistrations();
              await Promise.all(regs.map(r => r.unregister()));
            }
            sessionStorage.clear();
            window.location.reload();
          }}
          className="w-full md:w-auto px-6 py-3.5 bg-[#f8f7f3] hover:bg-white active:scale-95 text-[#213d44] rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shrink-0 flex items-center justify-center gap-2"
        >
          <span className="material-icons text-sm text-[#b41926]">autorenew</span>
          Forçar Atualização
        </button>
      </div>

      {/* Créditos do Desenvolvedor, Versão e Contato */}
      <div className="card-main p-6 md:p-8 border border-[#e6e3db] bg-[#f8f7f3]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
              <span className="material-icons text-2xl">verified</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.25em]">Sobre o Aplicativo</span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[9px] font-black uppercase tracking-wider">
                  v{APP_VERSION}
                </span>
              </div>
              <h4 className="font-black text-slate-900 text-base uppercase tracking-tight">
                Desenvolvido por {DEVELOPER_INFO.name}
              </h4>
              <p className="text-slate-500 text-xs mt-1">
                Dúvidas, sugestões ou suporte técnico? Entre em contato pelos canais abaixo.
              </p>
              <div className="flex flex-wrap gap-3 mt-3">
                <a
                  href={`mailto:${DEVELOPER_INFO.email}`}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 rounded-xl px-3 py-1.5 transition-colors"
                >
                  <span className="material-icons text-sm text-indigo-500">mail</span>
                  {DEVELOPER_INFO.email}
                </a>
                <a
                  href={DEVELOPER_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 rounded-xl px-3 py-1.5 transition-colors"
                >
                  <span className="material-icons text-sm text-emerald-500">chat</span>
                  {DEVELOPER_INFO.phoneDisplay}
                </a>
              </div>
            </div>
          </div>

          {onOpenWhatsNew && (
            <button
              type="button"
              onClick={onOpenWhatsNew}
              className="w-full md:w-auto px-5 py-3.5 bg-slate-900 hover:bg-indigo-600 active:scale-95 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-md shrink-0 flex items-center justify-center gap-2"
            >
              <span className="material-icons text-sm text-amber-400">new_releases</span>
              Ver novidades
            </button>
          )}
        </div>
      </div>

      <AppDialogModal
        open={Boolean(dialog?.open)}
        mode={dialog?.mode || 'alert'}
        title={dialog?.title || ''}
        message={dialog?.message || ''}
        confirmLabel={dialog?.confirmLabel}
        tone={dialog?.tone}
        onConfirm={() => {
          const action = dialog?.onConfirm;
          setDialog(null);
          action?.();
        }}
        onCancel={() => setDialog(null)}
      />

      <UserManualViewer
        open={manualViewerOpen}
        initialChapter={manualInitialChapter}
        onClose={() => setManualViewerOpen(false)}
        onDownloadPdf={handleDownloadManual}
        isGeneratingPdf={isGeneratingManual}
      />
    </div>
  );
};

export default BackupRestore;
