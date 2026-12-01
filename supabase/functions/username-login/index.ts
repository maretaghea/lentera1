import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Metode permintaan tidak didukung." });
  }

  let input: { identity?: unknown; password?: unknown };
  try {
    input = await request.json();
  } catch {
    return jsonResponse(400, { error: "Permintaan tidak valid." });
  }

  const identity = typeof input.identity === "string"
    ? input.identity.trim().toLocaleLowerCase()
    : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!identity || !password || identity.includes("@")) {
    return jsonResponse(400, { error: "Nama pengguna dan kata sandi wajib diisi." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("Supabase Edge Function environment is incomplete.");
    return jsonResponse(500, { error: "Layanan login belum dikonfigurasi." });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: profile, error: lookupError } = await adminClient
    .from("profiles")
    .select("email")
    .eq("username_normalized", identity)
    .maybeSingle();

  if (lookupError) {
    console.error("Username profile lookup failed:", lookupError.message);
    return jsonResponse(500, { error: "Layanan login gagal mencari akun." });
  }
  if (!profile) {
    return jsonResponse(401, { error: "Nama pengguna atau kata sandi salah." });
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error: loginError } = await authClient.auth.signInWithPassword({
    email: profile.email,
    password,
  });
  if (loginError || !data.session) {
    return jsonResponse(401, { error: "Nama pengguna atau kata sandi salah." });
  }

  return jsonResponse(200, { session: data.session });
});
