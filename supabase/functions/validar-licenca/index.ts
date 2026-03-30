import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createSign } from "node:crypto";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { chave, hostname, machine_id } = await req.json();

    if (!chave) {
      return new Response(
        JSON.stringify({
          valid: false,
          code: "LICENSE_NOT_FOUND",
          error: "Informe a chave de licença.",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data, error } = await supabase.rpc("validar_licenca_publica", {
      p_chave: chave,
      p_hostname: hostname || "",
      p_machine_id: machine_id || "",
    });

    if (error) {
      console.error("[validar-licenca] RPC error:", error.message);
      return new Response(
        JSON.stringify({
          valid: false,
          code: "LICENSE_SERVER_ERROR",
          error:
            "Não foi possível validar a licença no servidor. Tente novamente em alguns instantes.",
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (data && typeof data === "object" && !Array.isArray(data)) {
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        valid: false,
        code: "LICENSE_SERVER_ERROR",
        error: "Resposta inválida do banco de dados. Contate o suporte.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[validar-licenca]", err);
    return new Response(
      JSON.stringify({
        valid: false,
        code: "LICENSE_SERVER_ERROR",
        error: "Ocorreu um erro inesperado. Tente novamente em instantes.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
