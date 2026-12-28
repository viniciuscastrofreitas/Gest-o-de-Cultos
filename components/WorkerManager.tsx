import React, { useMemo, useState } from 'react';
import { ServiceRecord, WorkerRole, WorkerRolesMap } from '../types';
import {
  ROLE_SORT_PRIORITY,
  WORKER_ROLE_OPTIONS,
  countWorkerOccurrencesInHistory,
  getWorkerRole,
  getWorkerRoleMeta,
} from '../utils/workerRoles';

interface Props {
  workers: string[];
  setWorkers: React.Dispatch<React.SetStateAction<string[]>>;
  workerRoles: WorkerRolesMap;
  setWorkerRoles: React.Dispatch<React.SetStateAction<WorkerRolesMap>>;
  history: ServiceRecord[];
  onEditWorker: (
    oldName: string,
    newName: string,
    newRole: WorkerRole
  ) => { updatedRecords: number };
}

const RESERVED_NAMES = ['VISITANTE', 'TRANSMISSÃO'];

const WorkerManager: React.FC<Props> = ({
  workers,
  setWorkers,
  workerRoles,
  setWorkerRoles,
  history,
  onEditWorker,
}) => {
  const [newWorker, setNewWorker] = useState('');
  const [newRole, setNewRole] = useState<WorkerRole>('obreiro');
  const [roleFilter, setRoleFilter] = useState<WorkerRole | 'all'>('all');
  const [addError, setAddError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingWorker, setEditingWorker] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<WorkerRole>('obreiro');
  const [editError, setEditError] = useState<string | null>(null);

  const [removingWorker, setRemovingWorker] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleAddWorker = () => {
    const name = newWorker.trim().toUpperCase();
    if (!name) {
      setAddError('Digite o nome do irmão para adicionar.');
      return;
    }
    if (workers.some((w) => w.trim().toUpperCase() === name)) {
      setAddError('Este nome já está cadastrado!');
      return;
    }
    setAddError(null);
    setWorkers((prev) => [...prev, name].sort());
    setWorkerRoles((prev) => ({
      ...prev,
      [name]: newRole,
    }));
    const roleLabel = getWorkerRoleMeta(newRole).label;
    setNewWorker('');
    setNewRole('obreiro');
    showFeedback(`${name} cadastrado como ${roleLabel}.`);
  };

  const openEditModal = (worker: string) => {
    setEditingWorker(worker);
    setEditName(worker);
    setEditRole(getWorkerRole(worker, workerRoles));
    setEditError(null);
  };

  const closeEditModal = () => {
    setEditingWorker(null);
    setEditName('');
    setEditError(null);
  };

  const handleSaveEdit = () => {
    if (!editingWorker) return;
    const cleanNew = editName.trim().toUpperCase();
    if (!cleanNew) {
      setEditError('O nome não pode ficar vazio.');
      return;
    }
    if (RESERVED_NAMES.includes(cleanNew) && cleanNew !== editingWorker) {
      setEditError('Este nome é reservado do sistema.');
      return;
    }
    const isDuplicate = workers.some(
      (w) =>
        w.trim().toUpperCase() === cleanNew &&
        w.trim().toUpperCase() !== editingWorker.trim().toUpperCase()
    );
    if (isDuplicate) {
      setEditError('Já existe outro integrante com este nome.');
      return;
    }

    const oldName = editingWorker;
    const oldRole = getWorkerRole(oldName, workerRoles);
    const { updatedRecords } = onEditWorker(oldName, cleanNew, editRole);
    const newRoleLabel = getWorkerRoleMeta(editRole).label;
    closeEditModal();

    if (cleanNew !== oldName) {
      if (updatedRecords > 0) {
        showFeedback(
          `${oldName} atualizado para ${cleanNew} (${newRoleLabel}) — ${updatedRecords} ${
            updatedRecords === 1 ? 'culto atualizado' : 'cultos atualizados'
          }.`
        );
      } else {
        showFeedback(`${oldName} atualizado para ${cleanNew} (${newRoleLabel}).`);
      }
    } else if (editRole !== oldRole) {
      showFeedback(`Cargo de ${cleanNew} alterado para ${newRoleLabel}.`);
    } else {
      showFeedback(`Cadastro de ${cleanNew} confirmado.`);
    }
  };

  const confirmRemoveWorker = () => {
    if (!removingWorker) return;
    const name = removingWorker;
    setRemovingWorker(null);
    setWorkers((prev) => prev.filter((w) => w.trim().toUpperCase() !== name.trim().toUpperCase()));
    setWorkerRoles((prev) => {
      const next = { ...prev };
      const targetNorm = name.trim().toUpperCase();
      Object.keys(next).forEach((k) => {
        if (k.trim().toUpperCase() === targetNorm) {
          delete next[k];
        }
      });
      return next;
    });
    showFeedback(`${name} removido da lista (o histórico anterior foi preservado).`);
  };

  const editingOccurrences = useMemo(() => {
    if (!editingWorker) return 0;
    return countWorkerOccurrencesInHistory(history, editingWorker);
  }, [editingWorker, history]);

  const roleCounts = useMemo(() => {
    const counts: Record<WorkerRole, number> = {
      pastor: 0,
      ungido: 0,
      diacono: 0,
      obreiro: 0,
    };
    workers.forEach((w) => {
      if (RESERVED_NAMES.includes(w)) return;
      counts[getWorkerRole(w, workerRoles)]++;
    });
    return counts;
  }, [workers, workerRoles]);

  const sortedWorkers = useMemo(() => {
    const filtered = workers.filter((w) => {
      if (roleFilter === 'all') return true;
      if (RESERVED_NAMES.includes(w)) return false;
      return getWorkerRole(w, workerRoles) === roleFilter;
    });

    return filtered.slice().sort((a, b) => {
      const aReserved = RESERVED_NAMES.includes(a);
      const bReserved = RESERVED_NAMES.includes(b);
      if (aReserved !== bReserved) return aReserved ? 1 : -1;
      if (aReserved && bReserved) return a.localeCompare(b);
      const roleDiff =
        ROLE_SORT_PRIORITY[getWorkerRole(a, workerRoles)] -
        ROLE_SORT_PRIORITY[getWorkerRole(b, workerRoles)];
      if (roleDiff !== 0) return roleDiff;
      return a.localeCompare(b);
    });
  }, [workers, workerRoles, roleFilter]);

  return (
    <div className="space-y-8 animate-fadeIn">
      {feedback && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9000] max-w-[92vw] px-4 py-3 rounded-2xl bg-[#213d44] text-white border border-white/15 shadow-2xl flex items-center gap-2 text-xs font-bold animate-fadeIn">
          <span className="material-icons text-base text-emerald-300 shrink-0">check_circle</span>
          <span>{feedback}</span>
        </div>
      )}

      <div className="section-header">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
            <span className="material-icons text-xl">person_add</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter">
            Gerenciar Obreiros
          </h2>
        </div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          Cadastre os irmãos e defina ou edite nome e cargo (Pastor, Ungido, Diácono ou Obreiro)
        </p>
      </div>

      <div className="card-main p-6 sm:p-8 md:p-12">
        <div className="space-y-6">
          {/* Adicionar novo */}
          <div className="flex flex-col gap-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">
              Adicionar Integrante
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newWorker}
                onChange={(e) => {
                  setNewWorker(e.target.value);
                  if (addError) setAddError(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleAddWorker()}
                placeholder="NOME DO IRMÃO"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 font-black text-sm text-slate-900 outline-none focus:bg-white focus:border-indigo-500 transition-all uppercase"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as WorkerRole)}
                aria-label="Cargo do novo integrante"
                className="sm:w-44 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-4 font-black text-xs text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all uppercase cursor-pointer"
              >
                {WORKER_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddWorker}
                className="bg-indigo-600 hover:bg-indigo-500 text-white h-14 px-5 sm:w-14 sm:px-0 rounded-2xl flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all shrink-0 font-black text-xs uppercase"
              >
                <span className="material-icons">add</span>
                <span className="sm:hidden">Adicionar</span>
              </button>
            </div>
            {addError && (
              <p className="text-xs font-bold text-rose-600 ml-2 flex items-center gap-1">
                <span className="material-icons text-sm">error_outline</span>
                {addError}
              </p>
            )}
          </div>

          {/* Resumo e Filtro por Cargo */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                Lista Atual ({workers.filter((w) => !RESERVED_NAMES.includes(w)).length} irmãos)
              </span>
              <span className="text-[10px] font-bold text-slate-500">
                {roleCounts.pastor} Pastor(es) • {roleCounts.ungido} Ungido(s) •{' '}
                {roleCounts.diacono} Diácono(s) • {roleCounts.obreiro} Obreiro(s)
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                  roleFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Todos
              </button>
              {WORKER_ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRoleFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                    roleFilter === opt.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : `${opt.badgeClass} opacity-80 hover:opacity-100`
                  }`}
                >
                  {opt.plural} ({roleCounts[opt.id]})
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2.5 max-h-[520px] overflow-y-auto pr-1 custom-scrollbar">
              {sortedWorkers.map((worker) => {
                const isReserved = RESERVED_NAMES.includes(worker);
                const currentRole = getWorkerRole(worker, workerRoles);
                const roleMeta = getWorkerRoleMeta(currentRole);

                return (
                  <div
                    key={worker}
                    className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                      <span className="font-black text-slate-800 text-xs sm:text-sm tracking-tight break-words">
                        {worker}
                      </span>
                      {!isReserved ? (
                        <span
                          className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border shrink-0 ${roleMeta.badgeClass}`}
                        >
                          {roleMeta.label}
                        </span>
                      ) : (
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-500 shrink-0">
                          Sistema
                        </span>
                      )}
                    </div>

                    {!isReserved && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(worker)}
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-[#213d44] hover:bg-white border border-transparent hover:border-slate-200 transition-colors shrink-0"
                          title={`Editar ${worker}`}
                        >
                          <span className="material-icons text-lg">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRemovingWorker(worker)}
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0"
                          title={`Remover ${worker}`}
                        >
                          <span className="material-icons text-lg">close</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {sortedWorkers.length === 0 && (
                <div className="py-8 text-center text-xs font-bold text-slate-400">
                  Nenhum integrante marcado neste cargo ainda.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-indigo-600/10 border border-indigo-500/20 p-6 sm:p-8 rounded-[2.5rem] flex items-start gap-4">
        <span className="material-icons text-indigo-400">info</span>
        <div>
          <h4 className="text-white font-black text-[10px] uppercase tracking-widest mb-1">
            Por que marcar o cargo?
          </h4>
          <p className="text-slate-400 text-[11px] font-medium leading-relaxed">
            O cargo definido (Pastor, Ungido, Diácono ou Obreiro) é salvo automaticamente e usado no Relatório Pastoral para que a análise respeite a função de cada um. Ao editar o nome de um irmão, todos os cultos, rankings e contagens dele são atualizados juntos.
          </p>
        </div>
      </div>

      {/* Modal de Edição (Nome + Cargo) */}
      {editingWorker && (
        <div className="fixed inset-0 z-[8500] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
            onClick={closeEditModal}
          />
          <div className="relative bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-slate-200 animate-scaleUp">
            <div className="bg-[#213d44] border-b-2 border-[#b41926] px-6 py-4 flex items-center justify-between text-white">
              <div className="min-w-0">
                <h3 className="text-base font-black tracking-tight">Editar Integrante</h3>
                <p className="text-[11px] font-semibold text-slate-200/85 truncate">
                  {editingWorker}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors shrink-0"
              >
                <span className="material-icons text-lg">close</span>
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                  Nome
                </label>
                <input
                  type="text"
                  value={editName}
                  autoFocus
                  onChange={(e) => {
                    setEditName(e.target.value);
                    if (editError) setEditError(null);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                  placeholder="NOME DO IRMÃO"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 font-black text-sm text-slate-900 outline-none focus:bg-white focus:border-[#2c525b] transition-all uppercase"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                  Cargo / Função
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as WorkerRole)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 font-black text-xs text-slate-800 outline-none focus:bg-white focus:border-[#2c525b] transition-all uppercase cursor-pointer"
                >
                  {WORKER_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {editError && (
                <p className="text-xs font-bold text-rose-600 flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  <span className="material-icons text-sm shrink-0">error_outline</span>
                  <span>{editError}</span>
                </p>
              )}

              {editName.trim().toUpperCase() !== editingWorker &&
                editName.trim().length > 0 && (
                  <div className="bg-[#f8f7f3] border border-[#e6e3db] rounded-2xl px-3.5 py-2.5 flex items-start gap-2">
                    <span className="material-icons text-base text-[#213d44] shrink-0 mt-0.5">
                      sync
                    </span>
                    <p className="text-[11px] font-semibold text-slate-700 leading-snug">
                      {editingOccurrences > 0
                        ? `Este irmão aparece em ${editingOccurrences} ${
                            editingOccurrences === 1 ? 'culto' : 'cultos'
                          }. Todos os registros, rankings e relatórios serão atualizados para o novo nome.`
                        : 'Nenhum culto registrado com este nome ainda.'}
                    </p>
                  </div>
                )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-xs uppercase tracking-wider transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="flex-1 py-3 rounded-2xl bg-[#213d44] hover:bg-[#2c525b] text-white font-black text-xs uppercase tracking-wider shadow-md active:scale-[0.99] transition-all"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Remoção */}
      {removingWorker && (
        <div className="fixed inset-0 z-[8500] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
            onClick={() => setRemovingWorker(null)}
          />
          <div className="relative bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-4 animate-scaleUp">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
              <span className="material-icons text-2xl">person_remove</span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-900">
                Remover {removingWorker}?
              </h3>
              <p className="text-xs font-medium text-slate-500 leading-relaxed">
                Ele sairá da lista de cadastro, mas os cultos já registrados no histórico serão preservados.
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRemovingWorker(null)}
                className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-xs uppercase tracking-wider"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmRemoveWorker}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-wider shadow-md"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerManager;
