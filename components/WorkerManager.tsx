import React, { useMemo, useState } from 'react';
import { WorkerRole, WorkerRolesMap } from '../types';
import {
  ROLE_SORT_PRIORITY,
  WORKER_ROLE_OPTIONS,
  getWorkerRole,
  getWorkerRoleMeta,
} from '../utils/workerRoles';

interface Props {
  workers: string[];
  setWorkers: React.Dispatch<React.SetStateAction<string[]>>;
  workerRoles: WorkerRolesMap;
  setWorkerRoles: React.Dispatch<React.SetStateAction<WorkerRolesMap>>;
}

const RESERVED_NAMES = ['VISITANTE', 'TRANSMISSÃO'];

const WorkerManager: React.FC<Props> = ({
  workers,
  setWorkers,
  workerRoles,
  setWorkerRoles,
}) => {
  const [newWorker, setNewWorker] = useState('');
  const [newRole, setNewRole] = useState<WorkerRole>('obreiro');
  const [roleFilter, setRoleFilter] = useState<WorkerRole | 'all'>('all');

  const handleAddWorker = () => {
    const name = newWorker.trim().toUpperCase();
    if (!name) return;
    if (workers.includes(name)) {
      alert('Este nome já está cadastrado!');
      return;
    }
    setWorkers((prev) => [...prev, name].sort());
    setWorkerRoles((prev) => ({
      ...prev,
      [name]: newRole,
    }));
    setNewWorker('');
    setNewRole('obreiro');
  };

  const handleChangeRole = (name: string, role: WorkerRole) => {
    setWorkerRoles((prev) => ({
      ...prev,
      [name]: role,
    }));
  };

  const handleRemoveWorker = (name: string) => {
    if (RESERVED_NAMES.includes(name)) {
      alert('Este item é reservado do sistema e não pode ser removido.');
      return;
    }
    if (
      window.confirm(
        `Remover ${name} da lista? Isso não apagará os registros de histórico dele.`
      )
    ) {
      setWorkers((prev) => prev.filter((w) => w !== name));
      setWorkerRoles((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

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
          Cadastre os irmãos e defina o cargo de cada um (Pastor, Ungido, Diácono ou Obreiro)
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
                onChange={(e) => setNewWorker(e.target.value)}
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

            <div className="grid grid-cols-1 gap-3 max-h-[520px] overflow-y-auto pr-1 custom-scrollbar">
              {sortedWorkers.map((worker) => {
                const isReserved = RESERVED_NAMES.includes(worker);
                const currentRole = getWorkerRole(worker, workerRoles);
                const roleMeta = getWorkerRoleMeta(currentRole);

                return (
                  <div
                    key={worker}
                    className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-black text-slate-800 text-xs sm:text-sm tracking-tight truncate">
                        {worker}
                      </span>
                      {!isReserved ? (
                        <span
                          className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border shrink-0 ${roleMeta.badgeClass}`}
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
                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                        <div className="flex flex-wrap gap-1 bg-white border border-slate-200 p-1 rounded-xl">
                          {WORKER_ROLE_OPTIONS.map((opt) => {
                            const active = currentRole === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleChangeRole(worker, opt.id)}
                                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wide transition-all ${
                                  active
                                    ? opt.id === 'pastor'
                                      ? 'bg-amber-500 text-white shadow-sm'
                                      : opt.id === 'ungido'
                                      ? 'bg-indigo-600 text-white shadow-sm'
                                      : opt.id === 'diacono'
                                      ? 'bg-emerald-600 text-white shadow-sm'
                                      : 'bg-slate-700 text-white shadow-sm'
                                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                                }`}
                                title={`Marcar ${worker} como ${opt.label}`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveWorker(worker)}
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0"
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
            O cargo definido (Pastor, Ungido, Diácono ou Obreiro) é salvo automaticamente e usado no Relatório Pastoral para que a análise respeite a função de cada um — por exemplo, o Pastor não recebe recomendações para ficar no Portão e a quarta-feira (Culto das Senhoras) é contabilizada apenas para o Portão.
          </p>
        </div>
      </div>
    </div>
  );
};

export default WorkerManager;
