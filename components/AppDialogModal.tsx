import React from 'react';

interface AppDialogModalProps {
  open: boolean;
  mode?: 'alert' | 'confirm';
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger' | 'success' | 'warning';
  onConfirm: () => void;
  onCancel?: () => void;
}

const TONE_STYLES = {
  default: {
    icon: 'help_outline',
    iconWrap: 'bg-[#e8f0f2] text-[#213d44] border-[#c8dce0]',
    confirmBtn: 'bg-[#213d44] hover:bg-[#2c525b] text-white',
  },
  danger: {
    icon: 'warning_amber',
    iconWrap: 'bg-rose-50 text-rose-600 border-rose-200',
    confirmBtn: 'bg-[#b41926] hover:bg-rose-700 text-white',
  },
  success: {
    icon: 'verified_user',
    iconWrap: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    confirmBtn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  },
  warning: {
    icon: 'info_outline',
    iconWrap: 'bg-amber-50 text-amber-600 border-amber-200',
    confirmBtn: 'bg-amber-600 hover:bg-amber-500 text-white',
  },
};

export const AppDialogModal: React.FC<AppDialogModalProps> = ({
  open,
  mode = 'confirm',
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  tone = 'default',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  const styles = TONE_STYLES[tone];

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-dialog-title"
    >
      <div
        className="absolute inset-0 bg-[#172c31]/80 backdrop-blur-sm animate-fadeIn"
        onClick={mode === 'confirm' ? onCancel : onConfirm}
      />
      <div className="relative w-full max-w-sm rounded-3xl bg-[#f8f7f3] border border-[#e2e4df] border-t-4 border-t-[#b41926] p-6 sm:p-7 shadow-2xl animate-scaleUp text-center">
        <div
          className={`w-14 h-14 rounded-2xl border mx-auto mb-4 flex items-center justify-center ${styles.iconWrap}`}
        >
          <span className="material-icons text-2xl">{styles.icon}</span>
        </div>
        <h3
          id="app-dialog-title"
          className="text-base font-black text-[#213d44] uppercase tracking-tight"
        >
          {title}
        </h3>
        <p className="text-xs font-medium text-slate-600 leading-relaxed whitespace-pre-line mt-2.5">
          {message}
        </p>
        <div className={`mt-6 flex gap-2.5 ${mode === 'alert' ? 'justify-center' : ''}`}>
          {mode === 'confirm' && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-black text-[10px] uppercase tracking-widest transition-all active:scale-95"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`${
              mode === 'alert' ? 'min-w-[140px] px-6' : 'flex-1 px-4'
            } py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-md transition-all active:scale-95 ${
              styles.confirmBtn
            }`}
          >
            {confirmLabel || (mode === 'alert' ? 'Entendido' : 'Confirmar')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AppDialogModal;
