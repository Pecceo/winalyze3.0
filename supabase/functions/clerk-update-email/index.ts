import { corsHeaders, handleCorsOptions } from "@shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return handleCorsOptions();
  }

  try {
    const { emailAddressId, verified, primary } = await req.json();

    if (!emailAddressId) {
      return new Response(JSON.stringify({ error: "Missing emailAddressId" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }

    const requestBody: any = {};
    if (verified !== undefined) requestBody.verified = verified;
    if (primary !== undefined) requestBody.primary = primary;

    const response = await fetch(
      `https://api.picaos.com/v1/passthrough/v1/email_addresses/${emailAddressId}`,
      {
        method: "PATCH",
        headers: {
          "x-pica-secret": Deno.env.get("PICA_SECRET_KEY")!,
          "x-pica-connection-key": Deno.env.get("PICA_CLERK_CONNECTION_KEY")!,
          "x-pica-action-id":
            "conn_mod_def::GCT_1igmmXA::dr-FXyGZTl6YoniklaNDZQ",
          "content-type": "application/json",
        },
        body: JSON.stringify(requestBody),
      },
    );

    const data = await response.json();

    if (!response.ok) {
      return new Response(
        JSON.stringify({ error: data.message || "Email update failed" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: response.status,
        },
      );
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Error updating email:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
