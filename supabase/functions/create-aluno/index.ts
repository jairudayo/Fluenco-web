import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const TEMP_PASSWORD = "Fluenco@2026";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    if (!token) {
      return new Response(JSON.stringify({ error: "Não autenticado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate caller using anon client
    const userClient = createClient(SUPABASE_URL, ANON, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Sessão inválida" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Verify caller is an active professor
    const { data: callerProfile, error: profErr } = await admin
      .from("profiles")
      .select("role, status")
      .eq("id", userData.user.id)
      .single();
    if (profErr || !callerProfile || callerProfile.role !== "professor" || callerProfile.status !== "active") {
      return new Response(JSON.stringify({ error: "Apenas professores aprovados podem cadastrar alunos" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const nome = (body?.nome ?? "").trim();
    const email = (body?.email ?? "").trim().toLowerCase();
    const turma_id = body?.turma_id;
    if (!nome || !email || !turma_id) {
      return new Response(JSON.stringify({ error: "Campos obrigatórios: nome, email, turma_id" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify the turma belongs to this professor
    const { data: turma, error: turmaErr } = await admin
      .from("turmas")
      .select("id")
      .eq("id", turma_id)
      .eq("professor_id", userData.user.id)
      .maybeSingle();
    if (turmaErr || !turma) {
      return new Response(JSON.stringify({ error: "Turma inválida" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create the student account with a confirmed email and a shared temporary password.
    // handle_new_user trigger creates the profile (role aluno, status active,
    // current_level inherited from turma.base_level, must_change_password = true).
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: TEMP_PASSWORD,
      email_confirm: true,
      user_metadata: {
        nome,
        role: "aluno",
        turma_id,
        must_change_password: true,
      },
    });

    if (createErr) {
      const msg = /already been registered|already exists/i.test(createErr.message)
        ? "Já existe uma conta com este e-mail."
        : createErr.message;
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ ok: true, user_id: created.user?.id, temp_password: TEMP_PASSWORD }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});