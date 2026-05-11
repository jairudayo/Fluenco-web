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
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;

    const body = await req.json();
    const { nome, email, password } = body ?? {};
    if (!nome || !email || !password) {
      return new Response(JSON.stringify({ error: "Campos obrigatórios: nome, email, password" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Create user without sending email
    const { data: user, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      user_metadata: { nome, role: "professor" },
      email_confirm: false, // Don't send confirmation email
    });

    if (createErr) {
      return new Response(JSON.stringify({ error: createErr.message }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate confirmation link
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
      from: 'onboarding@resend.dev', // Replace with your verified domain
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
      return new Response(JSON.stringify({ error: "Erro ao enviar e-mail" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, user_id: user.user?.id }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});