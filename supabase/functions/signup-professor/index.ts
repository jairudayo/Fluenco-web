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
    if (!SUPABASE_URL || !SERVICE_ROLE) {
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

    const autoApprove = Deno.env.get("SKIP_PROFESSOR_EMAIL_CONFIRMATION") === "true";

    // Auto-confirm e-mail to avoid the broken confirmation-link flow.
    // Status remains 'pending' (set by handle_new_user trigger) so admin
    // approval is still required, unless SKIP_PROFESSOR_EMAIL_CONFIRMATION
    // is explicitly set to "true".
    const { data: user, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      user_metadata: { nome, role: "professor" },
      email_confirm: true,
    });

    if (createErr) {
      return new Response(JSON.stringify({ error: createErr.message }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (autoApprove) {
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

    // Default: e-mail já confirmado, professor aguarda aprovação do admin.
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