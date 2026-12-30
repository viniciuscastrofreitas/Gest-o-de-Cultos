
import { createClient } from '@supabase/supabase-js';

// Configurações do Supabase
// Nota: A chave sb_publishable é válida em ambientes específicos de desenvolvimento rápido.
const supabaseUrl = 'https://suciiybkjxhbldwfwgnq.supabase.co';
const supabaseKey = 'sb_publishable_Qm1_2UMd2Y0lTKMR6jgpSA_Dd4taZOh';

const supabaseProjectRef = new URL(supabaseUrl).hostname.split('.')[0];
const supabaseAuthStoragePrefix = `sb-${supabaseProjectRef}-auth-token`;

export const isInvalidRefreshTokenError = (value: unknown): boolean => {
  const raw =
    typeof value === 'string'
      ? value
      : `${(value as any)?.code || ''} ${(value as any)?.error_code || ''} ${(value as any)?.message || ''}`;
  const lower = raw.toLowerCase();
  return (
    lower.includes('refresh token') ||
    lower.includes('refresh_token_not_found') ||
    lower.includes('invalid_grant')
  );
};

export const clearStoredSupabaseSession = (): void => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(supabaseAuthStoragePrefix)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore storage access errors in restricted webviews
  }
};

const pruneMalformedStoredSession = (): void => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(supabaseAuthStoragePrefix);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const hasAccess = typeof parsed?.access_token === 'string' && parsed.access_token.length > 0;
    const hasRefresh = typeof parsed?.refresh_token === 'string' && parsed.refresh_token.length > 0;
    if (!hasAccess || !hasRefresh) {
      clearStoredSupabaseSession();
    }
  } catch {
    clearStoredSupabaseSession();
  }
};

const getRequestUrl = (input: RequestInfo | URL): string => {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  if (typeof Request !== 'undefined' && input instanceof Request) return input.url;
  return '';
};

const createNetworkUnavailableResponse = (
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  message: string
): Response => {
  const method =
    init?.method?.toUpperCase() ||
    (typeof Request !== 'undefined' && input instanceof Request ? input.method.toUpperCase() : 'GET');

  if (method === 'HEAD') {
    return new Response(null, {
      status: 503,
      statusText: 'Service Unavailable',
    });
  }

  return new Response(
    JSON.stringify({
      message,
      error: 'network_unavailable',
      error_description: message,
    }),
    {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'application/json' },
    }
  );
};

const resilientSupabaseFetch: typeof fetch = async (input, init) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return createNetworkUnavailableResponse(input, init, 'Dispositivo offline no momento.');
  }

  try {
    const response = await fetch(input, init);
    const url = getRequestUrl(input);
    const isTokenRefresh =
      url.includes('/auth/v1/token') && url.includes('grant_type=refresh_token');

    if (isTokenRefresh && (response.status === 400 || response.status === 401)) {
      const bodyText = await response.clone().text().catch(() => '');
      if (isInvalidRefreshTokenError(bodyText)) {
        clearStoredSupabaseSession();
      }
    }

    return response;
  } catch (err: any) {
    return createNetworkUnavailableResponse(
      input,
      init,
      err?.message || 'Falha temporária de conexão com o servidor.'
    );
  }
};

pruneMalformedStoredSession();

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    // Mantemos false na inicialização para evitar que GoTrueClient._recoverAndRefresh()
    // dispare console.error em tokens expirados/revogados. O ciclo de refresh é controlado
    // explicitamente via App.tsx (startAutoRefresh / stopAutoRefresh) apenas com sessão válida.
    autoRefreshToken: false,
    detectSessionInUrl: true,
  },
  global: {
    fetch: resilientSupabaseFetch,
  },
});

// Tratamento silencioso caso haja token expirado ou corrompido no storage local
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason?.message || '';
    const name = event.reason?.name || '';
    if (isInvalidRefreshTokenError(event.reason)) {
      event.preventDefault();
      clearStoredSupabaseSession();
      void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    } else if (name === 'AuthRetryableFetchError' || msg.includes('Failed to fetch')) {
      event.preventDefault();
    }
  });
}

/**
 * Verifica se a conexão com o banco de dados está ativa e se a tabela user_data existe.
 */
export const testSupabaseConnection = async () => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      success: false,
      message: "Dispositivo offline. Os dados locais continuam salvos com segurança."
    };
  }
  try {
    const { error } = await supabase.from('user_data').select('count', { count: 'exact', head: true });
    if (error) throw error;
    return { success: true, message: "Conexão estabelecida com sucesso." };
  } catch (err: any) {
    const rawMsg = err?.message || '';
    const friendlyMsg =
      rawMsg.includes('Failed to fetch') || rawMsg.includes('network_unavailable') || rawMsg.includes('Dispositivo offline')
        ? 'Sem conexão estável com a nuvem no momento.'
        : rawMsg || 'Erro desconhecido ao conectar com Supabase.';
    return {
      success: false,
      message: friendlyMsg,
    };
  }
};
