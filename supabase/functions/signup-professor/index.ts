import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { Resend } from "https://esm.sh/resend@4.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    const RESEND_FROM = Deno.env.get("RESEND_FROM");

    if (!SUPABASE_URL || !SERVICE_ROLE || !RESEND_API_KEY || !RESEND_FROM) {
      return new Response(JSON.stringify({ error: "Missing required environment variables for signup-professor." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { nome, email, password } = body ?? {};
    if (!nome || !email || !password) {
      return new Response(JSON.stringify({ error: "Campos obrigatórios: nome, email, password" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    const skipConfirmation = Deno.env.get("SKIP_PROFESSOR_EMAIL_CONFIRMATION") === "true";

    // Create user. When `SKIP_PROFESSOR_EMAIL_CONFIRMATION=true` we mark the
    // auth user as confirmed and skip sending the confirmation e-mail so the
    // account can be used immediately in this early testing phase.
    const { data: user, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      user_metadata: { nome, role: "professor" },
      email_confirm: !!skipConfirmation,
    });

    if (createErr) {
      return new Response(JSON.stringify({ error: createErr.message }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // If skipping confirmation, mark the profile as active so the professor
    // can access the app immediately. We use upsert in case a profile row is
    // created by a DB trigger — this will update it to `active`.
    if (skipConfirmation) {
      try {
        const { error: upsertErr } = await admin
          .from("profiles")
          .upsert({ id: user.user?.id, nome, role: "professor", status: "active" }, { onConflict: "id" });
        if (upsertErr) {
          console.error("Error upserting profile:", upsertErr);
          return new Response(JSON.stringify({ error: "Erro ao criar/atualizar perfil do professor" }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      } catch (e) {
        console.error("Profile upsert error:", e);
        return new Response(JSON.stringify({ error: "Erro interno ao aprovar professor automaticamente" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ ok: true, user_id: user.user?.id, autoApproved: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Default behavior: generate confirmation link and send e-mail via Resend
    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: 'signup',
      email,
    });

    if (linkErr || !linkData.properties?.action_link) {
      return new Response(JSON.stringify({ error: "Erro ao gerar link de confirmação" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const confirmationLink = linkData.properties.action_link;

    // Send email via Resend
    const resend = new Resend(RESEND_API_KEY);
    const { error: emailErr } = await resend.emails.send({
      from: RESEND_FROM,
      to: email,
      subject: 'Confirme seu cadastro no Fluenco',
      html: `
        <p>Olá ${nome},</p>
        <p>Obrigado por se cadastrar como professor no Fluenco!</p>
        <p>Clique no link abaixo para confirmar seu e-mail e ativar sua conta:</p>
        <a href="${confirmationLink}">Confirmar conta</a>
        <p>Após a confirmação, sua conta entrará em análise pela equipe Fluenco.</p>
        <p>Atenciosamente,<br>Equipe Fluenco</p>
      `,
    });

    if (emailErr) {
      const message = emailErr.message || JSON.stringify(emailErr);
      console.error("Resend send error:", message);
      return new Response(JSON.stringify({ error: `Erro ao enviar e-mail: ${message}` }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, user_id: user.user?.id }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("signup-professor error:", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});