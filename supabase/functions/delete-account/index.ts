import { createClient } from 'npm:@supabase/supabase-js@2';

import { corsHeaders, handleCorsOptions } from '@shared/cors.ts';

const DELETE_ACCOUNT_CONFIRMATION = 'ELIMINA';

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
    status,
  });
}

function requireEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) {
    throw new Error(`Missing env: ${name}`);
  }
  return value;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return handleCorsOptions();
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = requireEnv('SUPABASE_URL');
    const supabaseAnonKey = requireEnv('SUPABASE_ANON_KEY');
    const supabaseServiceRoleKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY');
    const authHeader = request.headers.get('Authorization');

    if (!authHeader) {
      return jsonResponse({ error: 'Missing authorization header' }, 401);
    }

    const body = (await request.json().catch(() => ({}))) as { confirmation?: string };

    if (body.confirmation !== DELETE_ACCOUNT_CONFIRMATION) {
      return jsonResponse(
        { error: 'Scrivi ELIMINA per confermare la cancellazione definitiva.' },
        400,
      );
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
    });

    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey);

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Sessione non valida' }, 401);
    }

    const userScopedDeletes: Array<{ table: 'profiles'; column: 'id' }> = [
      { table: 'profiles', column: 'id' },
    ];

    for (const target of userScopedDeletes) {
      const { error } = await adminClient.from(target.table).delete().eq(target.column, user.id);
      if (error) {
        console.error('delete-account user data deletion failed', {
          table: target.table,
          code: error.code,
          message: error.message,
          userId: user.id,
        });
        return jsonResponse({ error: 'Impossibile eliminare i dati account' }, 500);
      }
    }

    const { error: deleteUserError } = await adminClient.auth.admin.deleteUser(user.id, false);

    if (deleteUserError) {
      console.error('delete-account auth deletion failed', {
        code: deleteUserError.code,
        message: deleteUserError.message,
        userId: user.id,
      });
      return jsonResponse({ error: 'Impossibile eliminare l’account' }, 500);
    }

    return jsonResponse({
      deletedUserId: user.id,
      confirmationEmailSent: false,
      confirmationEmailBlocked: 'mail_provider_missing',
    });
  } catch (error) {
    console.error('delete-account unexpected failure', error);
    return jsonResponse({ error: 'Impossibile eliminare l’account' }, 500);
  }
});
