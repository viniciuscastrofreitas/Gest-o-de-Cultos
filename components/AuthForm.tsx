import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'update-password';

interface AuthFormProps {
  initialMode?: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  onSuccess: () => void;
}

const translateAuthError = (err: any): string => {
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('dispositivo offline')) {
    return 'Dispositivo offline. Conecte-se à internet para continuar.';
  }
  if (msg.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Este e-mail já possui uma conta. Toque em "Entrar" ou use "Esqueci minha senha".';
  }
  if (msg.includes('email not confirmed')) {
    return 'Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada e o spam.';
  }
  if (msg.includes('signups not allowed')) {
    return 'O cadastro automático está desativado no painel do Supabase. Peça ao administrador para liberar.';
  }
  if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
    return 'O login com Google ainda precisa ser concluído no painel do Supabase (Client ID e Client Secret).';
  }
  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid email')) {
    return 'Digite um endereço de e-mail válido.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('security purposes')) {
    return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.';
  }
  if (
    err?.name === 'AuthRetryableFetchError' ||
    msg.includes('failed to fetch') ||
    msg.includes('network_unavailable')
  ) {
    return 'Sem conexão com o servidor no momento. Verifique sua internet e tente novamente.';
  }
  return err?.message || 'Não foi possível concluir agora. Tente novamente.';
};

const AuthForm: React.FC<AuthFormProps> = ({
  initialMode = 'login',
  onModeChange,
  onSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setSuccessMsg(null);
  }, [initialMode]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setSuccessMsg(null);
    setConfirmPassword('');
    onModeChange?.(next);
  };

  const ensureOnline = () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('Dispositivo offline. Conecte-se à internet para continuar.');
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSuccessMsg(null);
    setGoogleLoading(true);
    try {
      ensureOnline();
      const redirectUrl =
        typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (oauthError) throw oauthError;
    } catch (err: any) {
      setError(translateAuthError(err));
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (mode === 'signup') {
      if (cleanPassword.length < 6) {
        setError('A senha precisa ter pelo menos 6 caracteres.');
        return;
      }
      if (cleanPassword !== confirmPassword.trim()) {
        setError('As senhas não coincidem. Confira e tente novamente.');
        return;
      }
    }

    if (mode === 'update-password') {
      if (cleanPassword.length < 6) {
        setError('A nova senha precisa ter pelo menos 6 caracteres.');
        return;
      }
      if (cleanPassword !== confirmPassword.trim()) {
        setError('As senhas não coincidem. Confira e tente novamente.');
        return;
      }
    }

    setLoading(true);

    try {
      ensureOnline();
      const redirectUrl =
        typeof window !== 'undefined' ? window.location.origin : undefined;

      if (mode === 'login') {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        });
        if (loginError) throw loginError;
        onSuccess();
        return;
      }

      if (mode === 'signup') {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPassword,
          options: redirectUrl ? { emailRedirectTo: redirectUrl } : undefined,
        });
        if (signupError) throw signupError;

        // Se o Supabase já devolveu sessão, confirmação de e-mail está desligada -> entra direto!
        if (data?.session) {
          onSuccess();
          return;
        }

        // Caso contrário, o usuário precisa confirmar o e-mail antes do primeiro acesso
        setPassword('');
        setConfirmPassword('');
        setSuccessMsg(
          'Conta criada! Enviamos um link de confirmação para o seu e-mail. Abra sua caixa de entrada (ou spam) para ativar e depois toque em Entrar.'
        );
        return;
      }

      if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          cleanEmail,
          redirectUrl ? { redirectTo: redirectUrl } : undefined
        );
        if (resetError) throw resetError;
        setSuccessMsg(
          'Se este e-mail estiver cadastrado, você receberá um link para criar uma nova senha. Confira sua caixa de entrada e o spam.'
        );
        return;
      }

      if (mode === 'update-password') {
        const { error: updateError } = await supabase.auth.updateUser({
          password: cleanPassword,
        });
        if (updateError) throw updateError;
        setPassword('');
        setConfirmPassword('');
        setSuccessMsg('Senha atualizada com sucesso!');
        window.setTimeout(() => {
          onSuccess();
        }, 700);
      }
    } catch (err: any) {
      setError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto animate-fadeIn space-y-5">
      {/* Abas Entrar | Criar conta */}
      {(mode === 'login' || mode === 'signup') && (
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#172c31]/70 border border-white/10">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              mode === 'login'
                ? 'bg-[#f8f7f3] text-[#213d44] shadow-sm'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              mode === 'signup'
                ? 'bg-[#f8f7f3] text-[#213d44] shadow-sm'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Criar conta
          </button>
        </div>
      )}

      {(mode === 'login' || mode === 'signup') && (
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#172c31]/55 border border-[#8ec0c9]/30">
          <span className="material-icons text-[#b7dbe2] text-base shrink-0 mt-0.5">
            tips_and_updates
          </span>
          <p className="text-[11px] leading-relaxed text-[#dbe7ea] font-medium">
            <strong className="text-white font-bold">Dica para igrejas:</strong>{' '}
            recomendamos criar ou entrar com um{' '}
            <strong className="text-white font-bold">e-mail próprio da igreja</strong>{' '}
            (em vez do pessoal). Assim, os gestores do relatório podem compartilhar o mesmo login e manter os dados sempre no mesmo lugar, mesmo se a equipe mudar.
          </p>
        </div>
      )}

      {mode === 'forgot' && (
        <p className="text-[11px] leading-relaxed text-[#dbe7ea] text-center font-medium">
          Informe o e-mail da sua conta para receber um link e cadastrar uma nova senha.
        </p>
      )}

      {mode === 'update-password' && (
        <p className="text-[11px] leading-relaxed text-[#dbe7ea] text-center font-medium">
          Escolha uma nova senha com pelo menos 6 caracteres para acessar sua conta.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode !== 'update-password' && (
          <div className="space-y-1">
            <label className="text-[10px] font-black text-white/55 uppercase tracking-widest ml-3 block">
              E-mail
            </label>
            <div className="relative">
              <span className="material-icons absolute left-4 top-1/2 -translate-y-1/2 text-white/35 text-sm">
                mail_outline
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'signup' ? 'igreja@email.com' : 'seu@email.com'}
                className="w-full bg-[#172c31]/55 border border-white/15 rounded-2xl pl-11 pr-4 py-3.5 text-white font-bold text-sm outline-none focus:border-[#8ec0c9] transition-all placeholder:text-white/25"
              />
            </div>
          </div>
        )}

        {mode !== 'forgot' && (
          <div className="space-y-1">
            <label className="text-[10px] font-black text-white/55 uppercase tracking-widest ml-3 block">
              {mode === 'update-password' ? 'Nova senha' : 'Senha'}
            </label>
            <div className="relative">
              <span className="material-icons absolute left-4 top-1/2 -translate-y-1/2 text-white/35 text-sm">
                lock_outline
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'login' ? undefined : 6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? '••••••••' : 'Mínimo 6 caracteres'}
                className="w-full bg-[#172c31]/55 border border-white/15 rounded-2xl pl-11 pr-11 py-3.5 text-white font-bold text-sm outline-none focus:border-[#8ec0c9] transition-all placeholder:text-white/25"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white transition-colors"
              >
                <span className="material-icons text-base">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>
        )}

        {(mode === 'signup' || mode === 'update-password') && (
          <div className="space-y-1">
            <label className="text-[10px] font-black text-white/55 uppercase tracking-widest ml-3 block">
              Confirmar senha
            </label>
            <div className="relative">
              <span className="material-icons absolute left-4 top-1/2 -translate-y-1/2 text-white/35 text-sm">
                verified_user
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a senha"
                className="w-full bg-[#172c31]/55 border border-white/15 rounded-2xl pl-11 pr-4 py-3.5 text-white font-bold text-sm outline-none focus:border-[#8ec0c9] transition-all placeholder:text-white/25"
              />
            </div>
          </div>
        )}

        {mode === 'login' && (
          <div className="flex justify-end px-1">
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="text-[10px] font-black uppercase tracking-wider text-[#b7dbe2] hover:text-white transition-colors"
            >
              Esqueci minha senha
            </button>
          </div>
        )}

        {error && (
          <div className="bg-rose-500/15 border border-rose-400/30 p-3.5 rounded-xl text-rose-200 text-[11px] font-bold text-center leading-snug">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/15 border border-emerald-400/30 p-3.5 rounded-xl text-emerald-100 text-[11px] font-bold text-center leading-snug">
            {successMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="w-full py-4 bg-[#f8f7f3] hover:bg-white text-[#213d44] font-black rounded-2xl shadow-xl active:scale-95 transition-all uppercase text-xs tracking-widest flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? (
            <span className="material-icons animate-spin text-lg">sync</span>
          ) : (
            <>
              <span className="material-icons text-lg">
                {mode === 'login'
                  ? 'login'
                  : mode === 'signup'
                  ? 'person_add'
                  : mode === 'forgot'
                  ? 'send'
                  : 'check_circle'}
              </span>
              {mode === 'login'
                ? 'Entrar no Sistema'
                : mode === 'signup'
                ? 'Criar Minha Conta'
                : mode === 'forgot'
                ? 'Enviar Link'
                : 'Salvar Nova Senha'}
            </>
          )}
        </button>

        {(mode === 'login' || mode === 'signup') && (
          <div className="pt-1 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/15" />
              <span className="text-[9px] font-black uppercase tracking-widest text-white/45">
                ou
              </span>
              <div className="flex-1 h-px bg-white/15" />
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading || googleLoading}
              className="w-full py-3.5 bg-white hover:bg-slate-50 text-slate-800 font-black rounded-2xl shadow-lg border border-slate-200 active:scale-95 transition-all text-xs tracking-wide flex items-center justify-center gap-2.5 disabled:opacity-60"
            >
              {googleLoading ? (
                <span className="material-icons animate-spin text-lg text-[#213d44]">sync</span>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.82-.07-1.64-.22-2.43H12v4.6h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.56-5.17 3.56-8.79Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1c.95-2.85 3.6-4.96 6.73-4.96Z"
                    />
                  </svg>
                  <span>{mode === 'signup' ? 'Cadastrar com Google' : 'Entrar com Google'}</span>
                </>
              )}
            </button>
          </div>
        )}

        {mode === 'forgot' && (
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="w-full py-2.5 text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white transition-colors"
          >
            Voltar para Entrar
          </button>
        )}
      </form>
    </div>
  );
};

export default AuthForm;
