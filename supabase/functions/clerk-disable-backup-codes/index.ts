import { corsHeaders, handleCorsOptions } from '@shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsOptions();
  }

  try {
    const { userId } = await req.json();

    if (!userId) {
      return new Response(JSON.stringify({ error: 'Missing userId' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const response = await fetch(
      `https://api.picaos.com/v1/passthrough/users/${userId}/backup_code`,
      {
        method: 'DELETE',
        headers: {
          'x-pica-secret': Deno.env.get('PICA_SECRET_KEY')!,
          'x-pica-connection-key': Deno.env.get('PICA_CLERK_CONNECTION_KEY')!,
          'x-pica-action-id': 'conn_mod_def::GCT_2xoWLXs::aHYm5d4hRZKdBmslUdQLJA',
        },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      return new Response(
        JSON.stringify({
          error: data.message || 'Failed to disable backup codes',
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: response.status,
        },
      );
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Error disabling backup codes:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
