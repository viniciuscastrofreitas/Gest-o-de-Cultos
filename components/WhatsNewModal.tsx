import React from 'react';
import { ChangelogRelease, DEVELOPER_INFO } from '../utils/appInfo';

interface Props {
  release: ChangelogRelease;
  onClose: () => void;
}

const WhatsNewModal: React.FC<Props> = ({ release, onClose }) => {
  return (
    <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
      <div
        className="absolute inset-0 bg-[#0f172a]/85 backdrop-blur-md"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-white rounded-[2.2rem] shadow-2xl border border-slate-100 overflow-hidden animate-scaleUp max-h-[90vh] flex flex-col">
        {/* Cabeçalho */}
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 p-6 sm:p-7 text-white relative overflow-hidden shrink-0">
          <div className="absolute -top-10 -right-10 w-36 h-36 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-300 text-[9px] font-black uppercase tracking-widest">
                <span className="material-icons text-xs">new_releases</span>
                Atualização v{release.version} · {release.date}
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
                Novidades no Aplicativo
              </h3>
              <p className="text-xs font-medium text-indigo-100/90">
                {release.headline}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar novidades"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0"
            >
              <span className="material-icons text-lg">close</span>
            </button>
          </div>
        </div>

        {/* Lista de novidades */}
        <div className="p-5 sm:p-6 space-y-3 overflow-y-auto flex-1">
          {release.items.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-100"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <span className="material-icons text-xl">{item.icon}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-black text-xs sm:text-sm text-slate-900">
                    {item.title}
                  </h4>
                  {item.badge && (
                    <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Rodapé */}
        <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 border-t border-slate-100 bg-white space-y-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-600/25 transition-all"
          >
            Entendi, continuar
          </button>
          <p className="text-center text-[10px] font-bold text-slate-400">
            Desenvolvido por {DEVELOPER_INFO.name} · v{release.version}
          </p>
        </div>
      </div>
    </div>
  );
};

export default WhatsNewModal;
