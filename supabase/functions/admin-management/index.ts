import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2.120.0";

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUuid(value: unknown): value is string {
  return typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function listAllUsers(
  adminClient: SupabaseClient,
): Promise<{ users: User[]; error?: string }> {
  const users: User[] = [];
  let page = 1;
  const perPage = 500;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error) return { users, error: error.message };
    users.push(...data.users);
    if (data.users.length < perPage) break;
    page += 1;
  }

  return { users };
}

async function ensureAnotherActiveAdmin(
  adminClient: SupabaseClient,
  targetUserId: string,
): Promise<string | null> {
  const { data: roles, error: rolesError } = await adminClient
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin")
    .eq("is_active", true)
    .neq("user_id", targetUserId);
  if (rolesError) return "Tidak dapat memverifikasi admin lain: " + rolesError.message;

  for (const role of roles || []) {
    const { data, error } = await adminClient.auth.admin.getUserById(role.user_id);
    if (error) return "Tidak dapat memverifikasi status admin lain: " + error.message;
    const bannedUntil = data.user.banned_until;
    if (!bannedUntil || Date.parse(bannedUntil) <= Date.now()) return null;
  }

  return "Tindakan ini akan menonaktifkan admin terakhir. Tetapkan admin pengganti terlebih dahulu.";
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Metode permintaan tidak didukung." });
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return jsonResponse(401, { error: "Sesi login diperlukan." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error("Admin management function environment is incomplete.");
    return jsonResponse(500, { error: "Layanan admin belum dikonfigurasi." });
  }

  const token = authorization.slice("Bearer ".length);
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) {
    return jsonResponse(401, { error: "Sesi login tidak valid atau sudah berakhir." });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: callerRole, error: roleError } = await adminClient
    .from("user_roles")
    .select("role, is_active")
    .eq("user_id", authData.user.id)
    .maybeSingle();
  if (roleError) {
    console.error("Admin role lookup failed:", roleError.message);
    return jsonResponse(500, { error: "Role admin tidak dapat diverifikasi." });
  }
  if (callerRole?.role !== "admin" || !callerRole.is_active) {
    return jsonResponse(403, { error: "Akses khusus admin." });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return jsonResponse(400, { error: "Format permintaan tidak valid." });
  }
  if (!isRecord(input) || typeof input.action !== "string") {
    return jsonResponse(400, { error: "Aksi admin tidak valid." });
  }

  if (input.action === "list_users") {
    const userResult = await listAllUsers(adminClient);
    if (userResult.error) {
      console.error("Admin account listing failed:", userResult.error);
      return jsonResponse(500, { error: "Daftar akun gagal dimuat." });
    }
    const { data: roles, error } = await adminClient
      .from("user_roles")
      .select("user_id, role, is_active");
    if (error) {
      console.error("Admin user role listing failed:", error.message);
      return jsonResponse(500, { error: "Role akun tidak dapat dimuat." });
    }

    const roleByUserId = new Map(
      (roles || []).map((item) => [item.user_id, { role: item.role, isActive: item.is_active }]),
    );
    return jsonResponse(200, {
      users: userResult.users.map((user) => ({
        id: user.id,
        email: user.email || "",
        role: roleByUserId.get(user.id)?.role || "user",
        roleActive: roleByUserId.get(user.id)?.isActive ?? true,
        createdAt: user.created_at,
        lastSignInAt: user.last_sign_in_at,
        bannedUntil: user.banned_until,
        emailConfirmedAt: user.email_confirmed_at,
      })),
    });
  }

  if (!isUuid(input.userId) || input.userId === authData.user.id) {
    return jsonResponse(400, { error: "Akun target tidak valid; admin tidak dapat mengubah akunnya sendiri." });
  }
  const targetUserId = input.userId;
  const { data: targetData, error: targetError } = await adminClient.auth.admin.getUserById(targetUserId);
  if (targetError || !targetData.user) {
    return jsonResponse(404, { error: "Akun target tidak ditemukan." });
  }
  const targetEmail = targetData.user.email || "";

  if (input.action === "set_role") {
    if (input.role !== "user" && input.role !== "admin") {
      return jsonResponse(400, { error: "Role hanya dapat berupa user atau admin." });
    }
    if (input.role === "user") {
      const { data: currentRole, error } = await adminClient
        .from("user_roles")
        .select("role, is_active")
        .eq("user_id", targetUserId)
        .maybeSingle();
      if (error) {
        return jsonResponse(500, { error: "Role akun target tidak dapat diverifikasi." });
      }
      if (currentRole?.role === "admin" && currentRole.is_active) {
        const lastAdminError = await ensureAnotherActiveAdmin(adminClient, targetUserId);
        if (lastAdminError) return jsonResponse(409, { error: lastAdminError });
      }
    }
    const { error } = await adminClient
      .from("user_roles")
      .upsert({ user_id: targetUserId, role: input.role, updated_at: new Date().toISOString() });
    if (error) {
      console.error("Admin role update failed:", error.message);
      return jsonResponse(500, { error: "Role akun gagal diperbarui." });
    }
    return jsonResponse(200, { success: true });
  }

  if (input.action === "set_active") {
    if (typeof input.active !== "boolean") {
      return jsonResponse(400, { error: "Status aktif akun tidak valid." });
    }
    if (!input.active) {
      const { data: currentRole, error } = await adminClient
        .from("user_roles")
        .select("role, is_active")
        .eq("user_id", targetUserId)
        .maybeSingle();
      if (error) return jsonResponse(500, { error: "Role akun target tidak dapat diverifikasi." });
      if (currentRole?.role === "admin" && currentRole.is_active) {
        const lastAdminError = await ensureAnotherActiveAdmin(adminClient, targetUserId);
        if (lastAdminError) return jsonResponse(409, { error: lastAdminError });
      }
    }

    const { error: roleStatusError } = await adminClient
      .from("user_roles")
      .upsert({
        user_id: targetUserId,
        is_active: input.active,
        updated_at: new Date().toISOString(),
      });
    if (roleStatusError) {
      console.error("Admin account role status update failed:", roleStatusError.message);
      return jsonResponse(500, { error: "Status akun gagal diperbarui." });
    }

    const { error } = await adminClient.auth.admin.updateUserById(targetUserId, {
      ban_duration: input.active ? "none" : "876000h",
    });
    if (error) {
      console.error("Admin account status update failed:", error.message);
      const { error: rollbackError } = await adminClient
        .from("user_roles")
        .update({ is_active: !input.active, updated_at: new Date().toISOString() })
        .eq("user_id", targetUserId);
      if (rollbackError) {
        console.error("Account status rollback failed:", rollbackError.message);
      }
      return jsonResponse(500, { error: "Status akun gagal diperbarui." });
    }
    return jsonResponse(200, { success: true });
  }

  if (input.action === "delete_user") {
    if (
      typeof input.confirmationEmail !== "string"
      || input.confirmationEmail.trim().toLowerCase() !== targetEmail.toLowerCase()
    ) {
      return jsonResponse(400, { error: "Konfirmasi email tidak cocok; akun tidak dihapus." });
    }
    const { data: currentRole, error: roleLookupError } = await adminClient
      .from("user_roles")
      .select("role, is_active")
      .eq("user_id", targetUserId)
      .maybeSingle();
    if (roleLookupError) return jsonResponse(500, { error: "Role akun target tidak dapat diverifikasi." });
    if (currentRole?.role === "admin" && currentRole.is_active) {
      const lastAdminError = await ensureAnotherActiveAdmin(adminClient, targetUserId);
      if (lastAdminError) return jsonResponse(409, { error: lastAdminError });
    }
    const { error } = await adminClient.auth.admin.deleteUser(targetUserId);
    if (error) {
      console.error("Admin account deletion failed:", error.message);
      return jsonResponse(500, { error: "Akun gagal dihapus." });
    }
    return jsonResponse(200, { success: true });
  }

  return jsonResponse(400, { error: "Aksi admin tidak dikenal." });
});
