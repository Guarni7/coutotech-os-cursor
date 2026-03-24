import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version",
};

interface NotifPayload {
  ordemId: string;
  clienteEmail: string;
  clienteNome: string;
  osNumero: string;
  equipamento: string;
  statusLabel: string;
  valor: number;
  linkPublico: string;
  empresaNome: string;
  empresaEmail?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const payload: NotifPayload = await req.json();
    const {
      ordemId,
      clienteEmail,
      clienteNome,
      osNumero,
      equipamento,
      statusLabel,
      valor,
      linkPublico,
      empresaNome,
      empresaEmail,
    } = payload;

    // Validate
    if (!clienteEmail || !clienteEmail.includes("@")) {
      return new Response(
        JSON.stringify({ ok: false, error: "E-mail do cliente inválido ou não cadastrado." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const valorFmt = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(valor || 0);

    const htmlBody = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sua OS foi atualizada</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#16a34a,#059669);padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">${empresaNome}</h1>
              <p style="margin:8px 0 0;color:#dcfce7;font-size:14px;">Atualização da Ordem de Serviço</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 16px;font-size:16px;color:#111827;">Olá, <strong>${clienteNome}</strong>!</p>
              <p style="margin:0 0 24px;font-size:15px;color:#374151;line-height:1.6;">
                Sua <strong>Ordem de Serviço #${osNumero}</strong> foi atualizada para
                <span style="background:#dcfce7;color:#166534;padding:2px 8px;border-radius:4px;font-weight:600;">${statusLabel}</span>.
              </p>

              <!-- Details card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:6px 0;color:#6b7280;font-size:13px;width:140px;">Equipamento</td>
                        <td style="padding:6px 0;color:#111827;font-size:13px;font-weight:500;">${equipamento}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;color:#6b7280;font-size:13px;">Número da OS</td>
                        <td style="padding:6px 0;color:#111827;font-size:13px;font-weight:500;">#${osNumero}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;color:#6b7280;font-size:13px;">Valor final</td>
                        <td style="padding:6px 0;color:#16a34a;font-size:14px;font-weight:700;">${valorFmt}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;color:#6b7280;font-size:13px;">Status</td>
                        <td style="padding:6px 0;color:#111827;font-size:13px;font-weight:500;">${statusLabel}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA -->
              <div style="text-align:center;margin-bottom:32px;">
                <a href="${linkPublico}"
                  style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:600;letter-spacing:0.3px;">
                  Acompanhar minha OS
                </a>
              </div>

              <p style="margin:0;font-size:13px;color:#9ca3af;line-height:1.6;">
                Caso tenha dúvidas, entre em contato conosco.${empresaEmail ? `<br/>Responda este e-mail ou envie para <a href="mailto:${empresaEmail}" style="color:#16a34a;">${empresaEmail}</a>.` : ""}
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:20px 40px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#9ca3af;">${empresaNome} · Enviado automaticamente pelo sistema Coutotech OS</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    // Use Lovable AI gateway to send the email via Resend-compatible API
    // We use the built-in email capability via supabase auth admin
    // Since we don't have SMTP configured, we use the Lovable AI email endpoint
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    const emailRes = await fetch("https://api.lovable.app/v1/email/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        purpose: "transactional",
        to: [{ email: clienteEmail, name: clienteNome }],
        subject: `✅ Sua OS #${osNumero} - ${statusLabel} | ${empresaNome}`,
        html: htmlBody,
        text: `Olá, ${clienteNome}!\n\nSua OS #${osNumero} foi atualizada para: ${statusLabel}\n\nEquipamento: ${equipamento}\nValor final: ${valorFmt}\n\nAcompanhe aqui: ${linkPublico}\n\n${empresaNome}`,
      }),
    });

    if (!emailRes.ok) {
      const errBody = await emailRes.text();
      console.error("Email send failed:", errBody);
      return new Response(
        JSON.stringify({ ok: false, error: `Falha ao enviar e-mail: ${errBody}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("Edge function error:", err);
    return new Response(
      JSON.stringify({ ok: false, error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
