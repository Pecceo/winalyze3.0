export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

export function handleCorsOptions() {
  return new Response("ok", {
    headers: corsHeaders,
    status: 200,
  });
}
