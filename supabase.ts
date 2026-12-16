
import { createClient } from '@supabase/supabase-js';

// Configurações do Supabase
// Nota: A chave sb_publishable é válida em ambientes específicos de desenvolvimento rápido.
const supabaseUrl = 'https://suciiybkjxhbldwfwgnq.supabase.co';
const supabaseKey = 'sb_publishable_Qm1_2UMd2Y0lTKMR6jgpSA_Dd4taZOh';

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
    return await fetch(input, init);
  } catch (err: any) {
    return createNetworkUnavailableResponse(
      input,
      init,
      err?.message || 'Falha temporária de conexão com o servidor.'
    );
  }
};

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  global: {
    fetch: resilientSupabaseFetch,
  },
});

// Tratamento silencioso caso haja token expirado ou corrompido no storage local
if (typeof window !== 'undefined') {
  // Se o Supabase falhar na atualização de token, limpamos o storage local para não travar o app
  window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason?.message || '';
    const name = event.reason?.name || '';
    if (msg.includes('Refresh Token') || msg.includes('refresh_token_not_found')) {
      event.preventDefault();
      supabase.auth.signOut({ scope: 'local' }).catch(() => {});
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
