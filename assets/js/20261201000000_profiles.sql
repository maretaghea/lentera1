
-- ==========================================
-- LENTERA - SUPABASE DATABASE MIGRATION
-- Tabel profil pengguna Desa Kleteran
-- ==========================================

-- 1. MEMBUAT TABEL PROFILES

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    full_name TEXT NOT NULL DEFAULT '',

    username TEXT,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW()
);


-- 2. MENGAKTIFKAN ROW LEVEL SECURITY

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;


-- 3. MEMBUAT FUNGSI OTOMATIS
-- Fungsi ini membuat profil setiap kali akun baru dibuat.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    INSERT INTO public.profiles (
        id,
        full_name,
        username
    )

    VALUES (
        NEW.id,

        COALESCE(
            NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
            NULLIF(NEW.raw_user_meta_data ->> 'name', ''),
            ''
        ),

        NULLIF(
            NEW.raw_user_meta_data ->> 'username',
            ''
        )
    )

    ON CONFLICT (id) DO UPDATE
    SET
        full_name = EXCLUDED.full_name,
        username = EXCLUDED.username;

    RETURN NEW;

END;
$$;


-- 4. MEMBUAT TRIGGER OTOMATIS

DROP TRIGGER IF EXISTS on_auth_user_created
ON auth.users;

CREATE TRIGGER on_auth_user_created

AFTER INSERT ON auth.users

FOR EACH ROW

EXECUTE FUNCTION public.handle_new_user();


-- 5. MEMBUAT POLICY UNTUK MEMBACA PROFIL

DROP POLICY IF EXISTS "Users can view own profile"
ON public.profiles;

CREATE POLICY "Users can view own profile"

ON public.profiles

FOR SELECT

TO authenticated

USING (
    (SELECT auth.uid()) = id
);


-- 6. MEMBUAT POLICY UNTUK MEMPERBARUI PROFIL

DROP POLICY IF EXISTS "Users can update own profile"
ON public.profiles;

CREATE POLICY "Users can update own profile"

ON public.profiles

FOR UPDATE

TO authenticated

USING (
    (SELECT auth.uid()) = id
)

WITH CHECK (
    (SELECT auth.uid()) = id
);


-- 7. MEMBERIKAN HAK AKSES TABEL

GRANT SELECT, UPDATE
ON public.profiles
TO authenticated;


-- 8. MEMBUAT PROFIL UNTUK PENGGUNA LAMA
-- Jika sebelumnya sudah ada akun di Supabase,
-- profilnya akan dibuat jika belum tersedia.

INSERT INTO public.profiles (
    id,
    full_name,
    username
)

SELECT
    id,

    COALESCE(
        NULLIF(raw_user_meta_data ->> 'full_name', ''),
        NULLIF(raw_user_meta_data ->> 'name', ''),
        ''
    ),

    NULLIF(
        raw_user_meta_data ->> 'username',
        ''
    )

FROM auth.users

ON CONFLICT (id) DO NOTHING;
