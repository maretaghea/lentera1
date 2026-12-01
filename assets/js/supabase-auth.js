
// ==========================================
// SUPABASE AUTHENTICATION - LENTERA
// Desa Kleteran
// ==========================================

(function () {
    let client = null;

    // Membuat koneksi Supabase
    function getClient() {
        const config = window.SUPABASE_CONFIG || {};

        if (!config.url || !config.publishableKey) {
            throw new Error(
                "Konfigurasi Supabase belum diisi."
            );
        }

        if (
            !window.supabase ||
            typeof window.supabase.createClient !== "function"
        ) {
            throw new Error(
                "Pustaka Supabase gagal dimuat. Periksa koneksi internet."
            );
        }

        if (!client) {
            client = window.supabase.createClient(
                config.url,
                config.publishableKey
            );
        }

        return client;
    }

    // Mengubah pesan error agar lebih mudah dipahami
    function errorMessage(error) {
        const message = error?.message || "Autentikasi gagal.";

        if (/invalid login credentials/i.test(message)) {
            return "Email atau kata sandi salah.";
        }

        if (/email not confirmed/i.test(message)) {
            return "Email belum dikonfirmasi. Silakan periksa kotak masuk email.";
        }

        if (/user already registered/i.test(message)) {
            return "Email sudah terdaftar. Silakan masuk menggunakan akun tersebut.";
        }

        if (/password should be at least/i.test(message)) {
            return "Kata sandi terlalu pendek.";
        }

        if (/database error saving new user/i.test(message)) {
            return "Pendaftaran gagal karena profil pengguna tidak berhasil dibuat. Periksa konfigurasi database.";
        }

        if (/failed to fetch/i.test(message)) {
            return "Tidak dapat terhubung ke Supabase. Periksa koneksi internet dan URL proyek.";
        }

        return message;
    }

    // ==========================================
    // PENDAFTARAN DAN LOGIN
    // ==========================================

    async function authenticate(action, payload) {
        const supabaseClient = getClient();

        // --------------------------------------
        // PENDAFTARAN
        // --------------------------------------

        if (action === "register") {
            const name = String(payload.name || "").trim();
            const email = String(payload.email || "")
                .trim()
                .toLowerCase();
            const password = String(payload.password || "");

            if (!name || !email || !password) {
                throw new Error("Semua kolom wajib diisi.");
            }

            if (password.length < 8) {
                throw new Error(
                    "Kata sandi harus memiliki minimal 8 karakter."
                );
            }

            const { data, error } =
                await supabaseClient.auth.signUp({
                    email: email,
                    password: password,

                    options: {
                        data: {
                            name: name,
                            full_name: name,
                            username: name
                        }
                    }
                });

            if (error) {
                throw new Error(errorMessage(error));
            }

            return {
  session: data.session,
  message: 'Akun berhasil dibuat. Membuka peta...'
};
        }

        // --------------------------------------
        // LOGIN
        // --------------------------------------

        if (action === "login") {
            const email = String(payload.identity || "")
                .trim()
                .toLowerCase();

            const password = String(payload.password || "");

            if (!email || !password) {
                throw new Error(
                    "Email dan kata sandi wajib diisi."
                );
            }

            if (!email.includes("@")) {
                throw new Error(
                    "Untuk sementara, login menggunakan alamat email."
                );
            }

            const { data, error } =
                await supabaseClient.auth.signInWithPassword({
                    email: email,
                    password: password
                });

            if (error) {
                throw new Error(errorMessage(error));
            }

            return {
                session: data.session,
                user: data.user,
                message: "Berhasil masuk. Membuka halaman utama..."
            };
        }

        throw new Error("Jenis autentikasi tidak dikenal.");
    }

    // ==========================================
    // MEMERIKSA STATUS LOGIN
    // ==========================================

    async function requireSession() {
        const supabaseClient = getClient();

        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) {
            throw new Error(errorMessage(error));
        }

        if (!data.session) return false;
        const { data: role, error: roleError } = await supabaseClient
            .from("user_roles")
            .select("is_active")
            .eq("user_id", data.session.user.id)
            .maybeSingle();

        if (roleError) {
            if (roleError.code === "PGRST205" || roleError.code === "42P01") {
                console.warn(
                    "Tabel user_roles belum tersedia; sesi login diterima, tetapi fitur admin belum aktif."
                );
                return true;
            }
            throw new Error(errorMessage(roleError));
        }

        if (!role) {
            console.warn(
                "Akun belum memiliki role; sesi diterima sebagai user biasa sampai migrasi role selesai."
            );
            return true;
        }

        return role.is_active;
    }

    // ==========================================
    // MENGAMBIL DATA PENGGUNA
    // ==========================================

    async function getCurrentUser() {
        const supabaseClient = getClient();

        const { data, error } =
            await supabaseClient.auth.getUser();

        if (error) {
            throw new Error(errorMessage(error));
        }

        return data.user;
    }

    async function getRole() {
        const supabaseClient = getClient();
        const user = await getCurrentUser();
        const { data, error } = await supabaseClient
            .from("user_roles")
            .select("role, is_active")
            .eq("user_id", user.id)
            .maybeSingle();

        if (error) {
            throw new Error(errorMessage(error));
        }

        return data && data.is_active ? data.role : "user";
    }

    async function requireRole(role) {
        const currentRole = await getRole();
        if (currentRole !== role) {
            throw new Error("Anda tidak memiliki akses untuk halaman ini.");
        }
        return currentRole;
    }

    function validateLayerKey(layerKey) {
        if (!["pl", "znt", "persil", "toponim"].includes(layerKey)) {
            throw new Error("Layer spasial tidak dikenal.");
        }
    }

    function validateFeatureCollection(geojson) {
        if (
            !geojson ||
            geojson.type !== "FeatureCollection" ||
            !Array.isArray(geojson.features)
        ) {
            throw new Error("Data harus berupa GeoJSON FeatureCollection.");
        }
    }

    function sanitizePublicLayer(layerKey, geojson) {
        validateLayerKey(layerKey);
        validateFeatureCollection(geojson);
        if (layerKey !== "persil") return geojson;

        return {
            ...geojson,
            features: geojson.features.map(feature => {
                if (
                    !feature ||
                    !feature.properties ||
                    typeof feature.properties !== "object" ||
                    Array.isArray(feature.properties)
                ) {
                    return feature;
                }

                return {
                    ...feature,
                    properties: Object.fromEntries(
                        Object.entries(feature.properties).filter(([key]) =>
                            !["nop", "name"].includes(key.toLowerCase())
                        )
                    )
                };
            })
        };
    }

    async function loadSpatialLayer(layerKey) {
        validateLayerKey(layerKey);
        const { data, error } = await getClient()
            .from("spatial_layers")
            .select("geojson")
            .eq("layer_key", layerKey)
            .maybeSingle();

        if (error) {
            if (error.code === "PGRST205" || error.code === "42P01") {
                console.warn(
                    "Tabel spatial_layers belum tersedia; memakai GeoJSON GitHub sebagai fallback."
                );
                return null;
            }
            throw new Error(errorMessage(error));
        }

        return data ? sanitizePublicLayer(layerKey, data.geojson) : null;
    }

    async function saveSpatialLayer(layerKey, geojson) {
        validateLayerKey(layerKey);
        validateFeatureCollection(geojson);
        await requireRole("admin");
        const user = await getCurrentUser();
        const { error } = await getClient()
            .from("spatial_layers")
            .upsert({
                layer_key: layerKey,
                geojson: sanitizePublicLayer(layerKey, geojson),
                updated_by: user.id,
                updated_at: new Date().toISOString()
            });

        if (error) {
            throw new Error(errorMessage(error));
        }
    }

    async function seedSpatialLayer(layerKey, geojson) {
        validateLayerKey(layerKey);
        validateFeatureCollection(geojson);
        await requireRole("admin");
        const user = await getCurrentUser();
        const { error } = await getClient()
            .from("spatial_layers")
            .upsert({
                layer_key: layerKey,
                geojson: sanitizePublicLayer(layerKey, geojson),
                updated_by: user.id,
                updated_at: new Date().toISOString()
            }, {
                onConflict: "layer_key",
                ignoreDuplicates: true
            });

        if (error) {
            throw new Error(errorMessage(error));
        }
    }

    async function adminRequest(payload) {
        await requireRole("admin");
        const { data, error } = await getClient()
            .functions.invoke("admin-management", { body: payload });

        if (error) {
            if (error.context && typeof error.context.clone === "function") {
                try {
                    const responseData = await error.context.clone().json();
                    if (responseData && typeof responseData.error === "string") {
                        throw new Error(responseData.error);
                    }
                } catch (responseError) {
                    if (!(responseError instanceof SyntaxError)) {
                        throw responseError;
                    }
                }
            }
            throw new Error(errorMessage(error));
        }
        if (!data || data.error) {
            throw new Error(data && data.error
                ? data.error
                : "Permintaan admin gagal.");
        }

        return data;
    }

    // ==========================================
    // LOGOUT
    // ==========================================

    async function logout() {
        const supabaseClient = getClient();

        const { error } =
            await supabaseClient.auth.signOut();

        if (error) {
            throw new Error(errorMessage(error));
        }

        return true;
    }

    // ==========================================
    // MEMBUAT FUNGSI DAPAT DIAKSES FILE LAIN
    // ==========================================

    window.SIP_AUTH = {
        authenticate: authenticate,
        requireSession: requireSession,
        getCurrentUser: getCurrentUser,
        getRole: getRole,
        requireRole: requireRole,
        loadSpatialLayer: loadSpatialLayer,
        saveSpatialLayer: saveSpatialLayer,
        seedSpatialLayer: seedSpatialLayer,
        adminRequest: adminRequest,
        sanitizePublicLayer: sanitizePublicLayer,
        logout: logout
    };

})();
