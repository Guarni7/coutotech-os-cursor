import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createSign } from "node:crypto";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Edge function to generate a signed offline license.
 * Only callable by super_admin users.
 * 
 * POST body: {
 *   chave: string,
 *   machine_id: string,   // Client's HWID
 *   private_key: string   // Admin's private key (PEM)
 * }
 * 
 * Returns: { license_data: string (base64), license_json: object }
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Autenticação necessária" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Verify the user is super_admin
    const token = authHeader.replace("Bearer ", "");
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: { user }, error: authError } = await anonClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Token inválido" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: hasRole } = await supabase.rpc("has_role", {
      _user_id: user.id,
      _role: "super_admin",
    });
    if (!hasRole) {
      return new Response(
        JSON.stringify({ error: "Acesso restrito ao super admin" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { chave, machine_id, private_key } = await req.json();
    if (!chave || !machine_id || !private_key) {
      return new Response(
        JSON.stringify({ error: "Parâmetros obrigatórios: chave, machine_id, private_key" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch license from DB
    const { data: lic, error: dbError } = await supabase
      .from("licencas")
      .select("*")
      .eq("chave", chave)
      .single();

    if (dbError || !lic) {
      return new Response(
        JSON.stringify({ error: "Licença não encontrada" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (lic.revogada) {
      return new Response(
        JSON.stringify({ error: "Licença revogada" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build payload
    const payload: Record<string, unknown> = {
      version: 2,
      chave: lic.chave,
      cliente_nome: lic.cliente_nome,
      cliente_email: lic.cliente_email,
      tipo_licenca: lic.tipo_licenca,
      validade: lic.validade,
      max_usuarios: lic.max_usuarios,
      plano: "basico", // Could be extended
      machine_id,
      manutencao_valida_ate: lic.manutencao_valida_ate,
      emitida_em: new Date().toISOString(),
      revogada: false,
    };

    // Sign with RSA-SHA256
    const canonical = JSON.stringify(payload, Object.keys(payload).sort());
    const sign = createSign("SHA256");
    sign.update(canonical);
    sign.end();
    const signature = sign.sign(private_key, "base64");

    const signedLicense = { ...payload, signature };
    const base64Data = btoa(JSON.stringify(signedLicense));

    // Update license record with machine binding
    await supabase
      .from("licencas")
      .update({
        machine_id,
        ativada: true,
        ativada_em: new Date().toISOString(),
      })
      .eq("id", lic.id);

    return new Response(
      JSON.stringify({
        license_data: base64Data,
        license_json: signedLicense,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: `Erro interno: ${(err as Error).message}` }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
