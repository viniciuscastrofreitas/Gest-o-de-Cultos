import React, { useState } from 'react';
import { CHANGELOG_RELEASES, ChangelogRelease, DEVELOPER_INFO } from '../utils/appInfo';
import { ICM_LOGO_URL, ICM_MAP_TEXTURE_URL } from '../utils/pdfBrandAssets';

interface Props {
  releases: ChangelogRelease[];
  onClose: () => void;
}

const WhatsNewModal: React.FC<Props> = ({ releases, onClose }) => {
  const [showFullHistory, setShowFullHistory] = useState(false);

  const activeReleases = showFullHistory
    ? CHANGELOG_RELEASES
    : releases.length > 0
    ? releases
    : CHANGELOG_RELEASES;

  const latest = activeReleases[0] || CHANGELOG_RELEASES[0];
  const hasMultiple = activeReleases.length > 1;
  const totalItems = activeReleases.reduce((sum, r) => sum + r.items.length, 0);
  const canExpandHistory =
    !showFullHistory && activeReleases.length < CHANGELOG_RELEASES.length;

  return (
    <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
      <div
        className="absolute inset-0 bg-[#172c31]/85 backdrop-blur-md"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-[#f8f7f3] rounded-[2.2rem] shadow-2xl border border-[#e6e3db] overflow-hidden animate-scaleUp max-h-[90vh] flex flex-col">
        {/* Cabeçalho */}
        <div className="bg-[#213d44] border-b-4 border-[#b41926] p-6 sm:p-7 text-white relative overflow-hidden shrink-0">
          <img
            src={ICM_MAP_TEXTURE_URL}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#213d44]/70 via-[#213d44]/40 to-[#2c525b]/45 pointer-events-none" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="h-8 px-2.5 py-1 rounded-xl bg-[#f8f7f3] flex items-center justify-center shadow-sm shrink-0">
                  <img
                    src={ICM_LOGO_URL}
                    alt="Logo ICM"
                    className="h-full w-auto object-contain"
                  />
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#b41926]/90 text-white text-[9px] font-black uppercase tracking-widest">
                  <span className="material-icons text-xs">new_releases</span>
                  {hasMultiple
                    ? `${activeReleases.length} atualizações · até v${latest.version}`
                    : `Atualização v${latest.version} · ${latest.date}`}
                </div>
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight leading-tight pt-1">
                {hasMultiple ? 'Tudo o que mudou no App' : 'Novidades no Aplicativo'}
              </h3>
              <p className="text-xs font-medium text-slate-200">
                {hasMultiple
                  ? `Resumo completo com ${totalItems} novidades e melhorias reunidas desde a última abertura.`
                  : latest.headline}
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

        {/* Lista de todas as versões e novidades */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1">
          {activeReleases.map((release, releaseIdx) => (
            <section key={release.version} className="space-y-3">
              {/* Separador de versão */}
              <div
                className={`flex items-start justify-between gap-2 pb-2 border-b ${
                  releaseIdx === 0 ? 'border-[#b41926]/35' : 'border-[#d8d5cc]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                        releaseIdx === 0
                          ? 'bg-[#2c525b] text-white'
                          : 'bg-[#e6e3db] text-[#213d44]'
                      }`}
                    >
                      v{release.version}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      {release.date}
                    </span>
                    {releaseIdx === 0 && (
                      <span className="text-[9px] font-black uppercase tracking-wider text-[#b41926]">
                        Mais recente
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-black text-[#213d44] mt-1 leading-snug">
                    {release.headline}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {release.items.map((item, idx) => (
                  <div
                    key={`${release.version}-${idx}`}
                    className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white border border-[#e6e3db]"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#2c525b]/10 text-[#2c525b] flex items-center justify-center shrink-0">
                      <span className="material-icons text-xl">{item.icon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-black text-xs sm:text-sm text-[#213d44]">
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
            </section>
          ))}

          {canExpandHistory && (
            <button
              type="button"
              onClick={() => setShowFullHistory(true)}
              className="w-full py-3 rounded-2xl border border-dashed border-[#2c525b]/35 bg-[#2c525b]/5 hover:bg-[#2c525b]/10 text-[#2c525b] text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-colors"
            >
              <span className="material-icons text-sm">history</span>
              Ver histórico completo ({CHANGELOG_RELEASES.length} versões)
            </button>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 border-t border-[#e6e3db] bg-[#f5f5f5] space-y-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-4 bg-[#2c525b] hover:bg-[#213d44] active:scale-[0.98] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-[#213d44]/25 transition-all"
          >
            Entendi, continuar
          </button>
          <p className="text-center text-[10px] font-bold text-slate-500">
            Desenvolvido por {DEVELOPER_INFO.name} · v{latest.version}
          </p>
        </div>
      </div>
    </div>
  );
};

export default WhatsNewModal;
