
import React, { useState, useMemo } from 'react';
import { ServiceRecord, WorkerRolesMap } from '../types';
import { getWorkerRole, getWorkerRoleMeta } from '../utils/workerRoles';
import { allowsPropheticMeeting } from '../utils/dateUtils';

interface Props { history: ServiceRecord[]; workers: string[]; workerRoles?: WorkerRolesMap; yearScope?: number | 'all'; }

const CULTOS = [
  { id: 'GERAL', label: 'GERAL', fullName: 'GERAL', roles: ['gate', 'praise', 'word', 'propheticMeeting'] },
  { id: 'SEG', label: 'SEGUNDA', fullName: 'SEGUNDA-FEIRA', roles: ['gate', 'praise', 'propheticMeeting'] },
  { id: 'TER', label: 'TERÇA', fullName: 'TERÇA-FEIRA', roles: ['gate', 'praise', 'word', 'propheticMeeting'] },
  { id: 'QUA', label: 'QUARTA', fullName: 'QUARTA-FEIRA', roles: ['gate'] },
  { id: 'QUI', label: 'QUINTA', fullName: 'QUINTA-FEIRA', roles: ['gate', 'praise', 'propheticMeeting'] },
  { id: 'SÁB', label: 'SÁBADO', fullName: 'SÁBADO', roles: ['gate', 'praise', 'word', 'propheticMeeting'] },
  { id: 'EBD', label: 'EBD', fullName: 'EBD', roles: ['gate', 'praise', 'word'] },
  { id: 'DOM', label: 'DOM', fullName: 'DOM', roles: ['gate', 'praise', 'word', 'propheticMeeting'] }
];

const WorkerStats: React.FC<Props> = ({ history, workers, workerRoles, yearScope = 'all' }) => {
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [expandedRoles, setExpandedRoles] = useState<Record<string, boolean>>({});

  const officialWorkers = useMemo(() => workers.filter(name => !['VISITANTE', 'TRANSMISSÃO'].includes(name)), [workers]);

  const getStats = (dayFullName: string | null, role: 'gate' | 'praise' | 'word' | 'propheticMeeting') => {
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const scopePrefix = yearScope === 'all' ? null : `${yearScope}-`;
    return officialWorkers.map(name => {
      const filtered = history.filter(r => {
        if (dayFullName && r.description !== dayFullName) return false;
        if (role === 'propheticMeeting' && !allowsPropheticMeeting(r.date, r.description)) return false;
        
        const value = r.roles[role];
        if (!value) return false;

        if (role === 'gate') {
          // No portão, verificamos se o nome (sem o sufixo Alpendre) está na lista
          const gateWorkers = value.split(', ').map(n => n.replace(' (Alpendre)', '').trim());
          return gateWorkers.includes(name);
        }
        
        return value === name;
      }).sort((a, b) => b.date.localeCompare(a.date));
      
      const yearCount = scopePrefix
        ? filtered.filter(r => r.date && r.date.startsWith(scopePrefix)).length
        : filtered.length;
      const lastDate = filtered[0]?.date || null;
      let daysSince = Infinity;
      if (lastDate) daysSince = Math.ceil((today.getTime() - new Date(lastDate + 'T12:00:00').getTime()) / (1000 * 60 * 60 * 24));
      return { name, lastDate, daysSince, yearCount };
    }).sort((a, b) => b.daysSince - a.daysSince);
  };

  const toggleRole = (dayId: string, role: string) => {
    const key = `${dayId}-${role}`;
    setExpandedRoles(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="section-header">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
            <span className="material-icons text-xl">assignment_ind</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Sugestão de Escala</h2>
        </div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Obreiros que realizaram a função há mais tempo</p>
      </div>

      <div className="grid gap-5">
        {CULTOS.map(culto => (
          <div key={culto.id} className="card-main overflow-hidden">
            <button onClick={() => setExpandedDay(expandedDay === culto.id ? null : culto.id)} className={`w-full px-8 py-6 flex items-center justify-between transition-colors ${expandedDay === culto.id ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}>
              <div className="flex items-center gap-5">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-[11px] shadow-sm transition-all ${expandedDay === culto.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{culto.id}</div>
                <span className="font-black text-slate-900 text-sm tracking-widest uppercase">{culto.id === 'GERAL' ? 'GERAL (TODOS OS CULTOS)' : culto.fullName}</span>
              </div>
              <span className={`material-icons text-slate-300 transition-transform ${expandedDay === culto.id ? 'rotate-180 text-indigo-500' : ''}`}>expand_more</span>
            </button>

            {expandedDay === culto.id && (
              <div className="p-8 space-y-6 animate-fadeIn">
                {culto.roles.map(role => {
                  const isRoleExpanded = expandedRoles[`${culto.id}-${role}`];
                  const stats = getStats(culto.id === 'GERAL' ? null : culto.fullName, role as any);
                  return (
                    <div key={role} className="border border-slate-100 rounded-3xl overflow-hidden bg-slate-50">
                      <button onClick={() => toggleRole(culto.id, role)} className="w-full px-6 py-5 flex items-center justify-between hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-3">
                          <span className="material-icons text-indigo-500 text-lg">
                            {role === 'gate'
                              ? 'door_front'
                              : role === 'praise'
                              ? culto.id === 'QUI'
                                ? 'record_voice_over'
                                : 'music_note'
                              : role === 'propheticMeeting'
                              ? 'forum'
                              : 'record_voice_over'}
                          </span>
                          <span className="font-black text-[10px] text-slate-500 uppercase tracking-widest">
                            {role === 'gate'
                              ? 'Portão'
                              : role === 'praise'
                              ? culto.id === 'QUI'
                                ? 'Dirigente (Louvor / Palavra)'
                                : 'Louvor'
                              : role === 'propheticMeeting'
                              ? 'Reunião de Culto Profético'
                              : 'Palavra'}
                          </span>
                        </div>
                        <span className={`material-icons text-slate-300 text-sm transition-transform ${isRoleExpanded ? 'rotate-180' : ''}`}>keyboard_arrow_down</span>
                      </button>
                      {isRoleExpanded && (
                        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fadeIn">
                          {stats.map((worker, i) => {
                            const roleMeta = getWorkerRoleMeta(getWorkerRole(worker.name, workerRoles));
                            return (
                            <div key={worker.name} className={`flex items-center justify-between gap-2 p-4 rounded-2xl border transition-all ${i === 0 ? 'bg-emerald-50 border-emerald-100' : 'bg-white border-slate-100'}`}>
                              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                <span className={`text-xs font-black uppercase tracking-tight truncate ${i === 0 ? 'text-emerald-700' : 'text-slate-700'}`}>{worker.name}</span>
                                <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${roleMeta.badgeClass}`}>{roleMeta.label}</span>
                              </div>
                              <div className="text-right flex flex-col items-end shrink-0">
                                <span className={`text-[9px] font-black uppercase tracking-widest ${worker.daysSince === Infinity ? 'text-indigo-600' : 'text-slate-400'}`}>
                                  {worker.daysSince === Infinity ? 'NUNCA' : `${worker.daysSince}d`}
                                </span>
                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">
                                  {yearScope === 'all' ? `${worker.yearCount}x geral` : `${worker.yearCount}x em ${yearScope}`}
                                </span>
                              </div>
                            </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkerStats;
