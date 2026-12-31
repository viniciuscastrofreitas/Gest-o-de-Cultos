import React, { useState } from 'react';
import { InstallPlatform, usePWAInstall } from '../usePWAInstall';

interface Props {
  variant?: 'header' | 'banner' | 'menu';
}

const IosShareIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 3v12" />
    <path d="m8 7 4-4 4 4" />
    <path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
  </svg>
);

const IosAddToHomeIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M12 8v8" />
    <path d="M8 12h8" />
  </svg>
);

export const PWAInstallButton: React.FC<Props> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isInAppBrowser, platform, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [selectedTab, setSelectedTab] = useState<InstallPlatform | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) {
    return null;
  }

  const activePlatform: InstallPlatform = selectedTab ?? platform;
  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://gest-o-de-cultos.vercel.app';
  const appHost =
    typeof window !== 'undefined' ? window.location.host : 'gest-o-de-cultos.vercel.app';

  const handleCopyLink = async () => {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(appUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = appUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'unavailable') {
        setSelectedTab(platform);
        setShowGuideModal(true);
      }
      // If user dismissed the native prompt, do not force the manual guide modal open.
    } else {
      setSelectedTab(platform);
      setShowGuideModal(true);
    }
  };

  const renderCopyLinkButton = (label = 'Copiar link do app', compact = false) => (
    <button
      type="button"
      onClick={handleCopyLink}
      className={`inline-flex items-center justify-center gap-1.5 font-black uppercase tracking-wider rounded-xl transition-all active:scale-95 ${
        copiedLink
          ? 'bg-emerald-600 text-white border border-emerald-600'
          : 'bg-white hover:bg-[#eff5f6] text-[#213d44] border border-[#c4d8dd]'
      } ${compact ? 'px-3 py-2 text-[10px] w-full' : 'px-4 py-2.5 text-[10px] w-full'}`}
    >
      <span className="material-icons text-sm">
        {copiedLink ? 'check_circle' : 'content_copy'}
      </span>
      {copiedLink ? 'Link copiado!' : label}
    </button>
  );

  const renderPlatformSteps = () => {
    if (activePlatform === 'ios') {
      return (
        <div className="space-y-3">
          {/* Endereço correto para evitar compartilhar a página errada */}
          <div className="rounded-2xl bg-[#e8f0f2] border border-[#c4d8dd] p-3 space-y-2">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-[#213d44]">
              <span className="material-icons text-sm text-[#2c525b]">verified_user</span>
              Confira o endereço antes de compartilhar
            </div>
            <div className="bg-white rounded-xl border border-[#d6e2e5] px-3 py-2 flex items-center gap-2 shadow-sm">
              <span className="material-icons text-emerald-600 text-sm shrink-0">lock</span>
              <span className="text-[11px] font-bold text-[#213d44] truncate">{appHost}</span>
            </div>
            <p className="text-[10px] text-slate-600 leading-snug">
              Abra este endereço no <strong>Safari</strong> (ou Chrome/Edge no iOS 16.4+). Se aparecer outro site no topo (como <strong>apps.apple.com</strong>), a opção de instalar não vai surgir.
            </p>
          </div>

          {/* Mini-guia visual passo a passo */}
          <div className="space-y-2.5 text-xs">
            {/* Passo 1 */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-sm space-y-2.5">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#213d44] text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">
                  1
                </span>
                <p className="text-slate-700 leading-snug">
                  Toque no botão <strong>Compartilhar</strong> na barra do navegador (ou dentro do menu <strong>···</strong>).
                </p>
              </div>
              <div className="bg-slate-100/90 rounded-xl p-2.5 flex items-center justify-center gap-5 border border-slate-200/80">
                <span className="material-icons text-slate-300 text-lg">chevron_left</span>
                <span className="material-icons text-slate-300 text-lg">chevron_right</span>
                <div className="relative flex flex-col items-center">
                  <div className="w-10 h-10 rounded-xl bg-[#213d44] text-white flex items-center justify-center shadow-md ring-4 ring-[#2c525b]/20">
                    <IosShareIcon className="w-5 h-5" />
                  </div>
                  <span className="text-[9px] font-black text-[#213d44] uppercase tracking-wider mt-1">
                    Aqui
                  </span>
                </div>
                <span className="material-icons text-slate-300 text-lg">menu_book</span>
                <span className="material-icons text-slate-300 text-lg">filter_none</span>
              </div>
            </div>

            {/* Passo 2 */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-sm space-y-2.5">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#213d44] text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">
                  2
                </span>
                <p className="text-slate-700 leading-snug">
                  Role o menu para baixo e toque na linha com o ícone <strong>+</strong>:
                </p>
              </div>
              <div className="rounded-xl bg-slate-100 border border-slate-200/90 p-1.5 space-y-1">
                <div className="px-3 py-1.5 rounded-lg text-[11px] text-slate-400 flex items-center gap-2.5">
                  <span className="material-icons text-sm">print</span>
                  <span>Imprimir</span>
                </div>
                <div className="px-3 py-2.5 rounded-lg bg-white border-2 border-[#213d44] shadow-sm text-[12px] font-black text-[#213d44] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2.5">
                    <IosAddToHomeIcon className="w-5 h-5 text-[#213d44] shrink-0" />
                    <span>Adicionar à Tela de Início</span>
                  </span>
                  <span className="text-[9px] font-black uppercase bg-[#213d44] text-white px-1.5 py-0.5 rounded">
                    Toque
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 leading-snug flex items-start gap-1.5">
                <span className="material-icons text-xs text-amber-600 shrink-0 mt-0.5">info</span>
                <span>
                  Não achou? Role até o final e toque em <strong>Editar Ações</strong> para ativar. Em iPhones antigos (iOS menor que 16.4), use o <strong>Safari</strong>.
                </span>
              </p>
            </div>

            {/* Passo 3 */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-sm space-y-2.5">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#213d44] text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">
                  3
                </span>
                <p className="text-slate-700 leading-snug">
                  Se aparecer <strong>Abrir como App da Web</strong>, deixe ligado e toque em <strong>Adicionar</strong>. O ícone ficará salvo como <strong>Gestão de Culto</strong>.
                </p>
              </div>
              <div className="rounded-xl bg-slate-100/90 border border-slate-200/80 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-slate-700">Abrir como App da Web</span>
                <span className="w-9 h-5 rounded-full bg-emerald-500 flex items-center justify-end p-0.5 shrink-0">
                  <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </span>
              </div>
            </div>
          </div>

          <div className="pt-1">
            {renderCopyLinkButton('Copiar link para abrir no Safari')}
          </div>
        </div>
      );
    }

    if (activePlatform === 'android') {
      return (
        <div className="space-y-3">
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Siga o caminho do navegador que você usa no <strong>Android</strong>:
          </p>
          <div className="bg-white rounded-2xl p-4 space-y-3 border border-slate-200/90 shadow-sm text-xs">
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">1</span>
              <p className="text-slate-700">
                <strong>Chrome:</strong> toque em <strong>⋮</strong> (canto superior direito) → <strong>&ldquo;Adicionar à tela inicial&rdquo;</strong> → escolha <strong>&ldquo;Instalar&rdquo;</strong> (não &ldquo;Criar atalho&rdquo;).
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">2</span>
              <p className="text-slate-700">
                <strong>Samsung Internet:</strong> toque em <strong>≡</strong> (embaixo à direita) → <strong>&ldquo;Adicionar página a&rdquo;</strong> → <strong>&ldquo;Tela inicial&rdquo;</strong>.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">3</span>
              <p className="text-slate-700">
                <strong>Edge:</strong> toque em <strong>≡</strong> → <strong>&ldquo;Adicionar ao telefone&rdquo;</strong>. Depois confirme para criar o ícone <strong>Gestão de Culto</strong>.
              </p>
            </div>
          </div>
          {renderCopyLinkButton('Copiar link do app', true)}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <p className="text-xs text-slate-600 leading-relaxed font-medium">
          No <strong>computador</strong>, o aplicativo abre em janela própria e continua funcionando offline:
        </p>
        <div className="bg-white rounded-2xl p-4 space-y-3 border border-slate-200/90 shadow-sm text-xs">
          <div className="flex items-start gap-3">
            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">1</span>
            <p className="text-slate-700">
              <strong>Chrome:</strong> clique no ícone de instalação na barra de endereço ou em <strong>⋮</strong> → <strong>&ldquo;Transmitir, salvar e compartilhar&rdquo;</strong> → <strong>&ldquo;Instalar página como app…&rdquo;</strong>.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">2</span>
            <p className="text-slate-700">
              <strong>Edge:</strong> clique no ícone na barra de endereço ou em <strong>⋯</strong> → <strong>&ldquo;Apps&rdquo;</strong> → <strong>&ldquo;Instalar este site como um app&rdquo;</strong>.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">3</span>
            <p className="text-slate-700">
              <strong>Safari (Mac):</strong> clique em <strong>Arquivo</strong> na barra superior → <strong>&ldquo;Adicionar ao Dock&rdquo;</strong>.
            </p>
          </div>
        </div>
        {renderCopyLinkButton('Copiar link do app', true)}
      </div>
    );
  };

  const modalTitle =
    activePlatform === 'desktop'
      ? 'Instalar no Computador'
      : activePlatform === 'ios'
      ? 'Instalar no iPhone / iPad'
      : 'Instalar no Android';

  const renderGuideModal = () => (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 animate-fadeIn">
      <div
        className="absolute inset-0 bg-[#172c31]/80 backdrop-blur-sm"
        onClick={() => setShowGuideModal(false)}
      />
      <div className="relative bg-[#f8f7f3] rounded-3xl p-5 md:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#e2e4df] border-t-4 border-t-[#b41926] text-slate-900 animate-scaleUp">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#213d44] text-white flex items-center justify-center font-black shrink-0">
              <span className="material-icons text-xl">install_mobile</span>
            </div>
            <div>
              <h3 className="font-black text-base uppercase tracking-tight text-[#213d44]">
                {modalTitle}
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Acesso rápido e uso offline
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuideModal(false)}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/70"
            aria-label="Fechar"
          >
            <span className="material-icons text-sm">close</span>
          </button>
        </div>

        {isInAppBrowser && (
          <div className="mb-4 rounded-2xl bg-amber-50 border border-amber-300 p-3.5 space-y-2.5 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <span className="material-icons text-amber-600 text-lg shrink-0 mt-0.5">warning_amber</span>
              <p className="leading-snug">
                <strong>Você abriu dentro de outro app</strong> (como WhatsApp ou Instagram). Toque no menu e escolha <strong>&ldquo;Abrir no Safari&rdquo;</strong> ou <strong>&ldquo;Abrir no Chrome&rdquo;</strong> — ou copie o link abaixo e cole no navegador.
              </p>
            </div>
            {renderCopyLinkButton('Copiar link do app', true)}
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-2xl border border-slate-200/80 mb-4">
          {(
            [
              { id: 'android', label: 'Android' },
              { id: 'ios', label: 'iPhone/iPad' },
              { id: 'desktop', label: 'Computador' },
            ] as { id: InstallPlatform; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTab(tab.id)}
              className={`py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                activePlatform === tab.id
                  ? 'bg-[#213d44] text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="my-2">{renderPlatformSteps()}</div>

        {isInstallable && activePlatform !== 'ios' && (
          <button
            type="button"
            onClick={async () => {
              const result = await install();
              if (result === 'accepted') {
                setShowGuideModal(false);
              }
            }}
            className="w-full mt-4 py-3.5 bg-[#213d44] hover:bg-[#2c525b] text-white rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all"
          >
            <span className="material-icons text-sm">download</span>
            Instalar Agora
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowGuideModal(false)}
          className="w-full mt-3 py-3 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl font-black text-[11px] uppercase tracking-wider transition-colors"
        >
          Entendido
        </button>
      </div>
    </div>
  );

  if (variant === 'banner') {
    if (bannerDismissed) return null;
    return (
      <>
        <div className="no-print mx-4 sm:mx-8 mb-6 p-4 md:p-5 bg-gradient-to-r from-[#213d44] via-[#294e56] to-[#213d44] border border-[#3f7680]/40 border-l-4 border-l-[#b41926] rounded-3xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-slideUp">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-[#8ec0c9] shrink-0">
              <span className="material-icons text-2xl">install_mobile</span>
            </div>
            <div>
              <h4 className="text-white font-black text-xs md:text-sm uppercase tracking-tight">
                Instale o App Gestão de Culto
              </h4>
              <p className="text-slate-200/90 text-[10px] md:text-[11px] font-medium mt-0.5">
                Abra instantaneamente da tela inicial e acesse mesmo sem internet.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleClick}
              className="px-4 py-2 bg-[#f8f7f3] hover:bg-white text-[#213d44] font-black text-[10px] uppercase tracking-wider rounded-xl shadow-lg active:scale-95 transition-all flex items-center gap-1.5"
            >
              <span className="material-icons text-xs text-[#b41926]">get_app</span>
              Instalar App
            </button>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="p-2 text-slate-300 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
              title="Dispensar"
            >
              <span className="material-icons text-sm">close</span>
            </button>
          </div>
        </div>
        {showGuideModal && renderGuideModal()}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="no-print px-3 py-1.5 bg-[#213d44]/10 hover:bg-[#213d44]/20 text-[#213d44] border border-[#213d44]/25 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all active:scale-95"
        title="Instalar Aplicativo no Aparelho"
      >
        <span className="material-icons text-xs text-[#b41926]">install_mobile</span>
        <span className="hidden sm:inline">Instalar App</span>
      </button>
      {showGuideModal && renderGuideModal()}
    </>
  );
};
