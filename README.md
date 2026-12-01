# LIS Kleteran — Sistem Informasi Pertanahan

Static pages for the Kleteran village land information system. GitHub Pages serves the site; Supabase provides email/password authentication and role management.

## Pages

| File | Page | Contents |
|---|---|---|
| `index.html` | Beranda / Home | Hero, village summary, illustrated gallery, and a link to the protected interactive map |
| `peta.html` | Peta | Interactive land map; checks for a signed-in Supabase session |
| `admin.html` | Administrasi | Admin-only user role and account management |
| `profile.html` | Profil | Five demographic charts, KPI strip, source notes, CSV export |
| `login.html` | Login | Register a guest account or sign in with an existing account; success opens the map |
| `contact.html` | Kontak | Institutional contact cards, location, message form |

New account records are managed by Supabase Auth. The previous local account store is not migrated; existing users must register again. Keep `private/` out of the GitHub Pages deployment.

## Run it

There is no PHP runtime or build step. Configure `supabase-config.js`, apply the Supabase migrations, and deploy the required Edge Function before enabling GitHub Pages.

### Supabase setup

1. Create a Supabase project.
2. Ensure the `profiles` table and user-profile trigger are already installed. The project contains two historical profile SQL variants; do not run both against one database. The admin migration below does not depend on either profile column layout.
3. In the Supabase SQL Editor, run `supabase/migrations/20261201010000_admin_roles_spatial_layers.sql` once, then run `supabase/migrations/20261201020000_redact_public_persil_attributes.sql`. The first migration creates private role records, public-read spatial storage, assigns the existing account `maretaghea6@gmail.com` the initial admin role, and gives future signups the `user` role. That account must already exist in Supabase Auth. The second removes `nop` and `name` attributes from any existing public Persil layer.
4. Set `supabase-config.js` to the project URL and public publishable (or legacy anon) key. Never put a service-role key in frontend files.
5. Deploy `supabase/functions/admin-management` with the Supabase CLI. The function uses the project-provided `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` environment values; keep the service-role key server-side.
   The current site uses email/password login directly; `username-login` is not used and requires JWT verification in `supabase/config.toml`. If it was deployed earlier, redeploy with this configuration or disable it.
6. Add the GitHub Pages URL to Supabase Auth's allowed redirect URLs. Disable email confirmation if users should sign in immediately after registration.
7. Publish the static project with GitHub Pages. The Pages workflow checks that the login files exist, packages only the static site, and excludes `private/`, `supabase/`, `api/`, PHP, and SQL files. `.gitignore` excludes `private/` and local database configuration for new files, but it does not remove files already tracked by Git; check the repository history before publishing.
   Keep the auth module at `assets/js/supabase-auth.js` in the repository. The workflow verifies that exact path is present in the published site package.

Before publishing, replace `persil.geojson` in the separate `GEOJSON` repository with the redacted `geojson/persil.geojson` from this project. The map also strips `nop` and `name` when it loads or saves Persil data, but the original hosted GeoJSON can still be downloaded directly until it is replaced. If those attributes were previously committed publicly, removing them from the latest file does not erase old Git history.

### Admin and spatial data

The first admin is `maretaghea6@gmail.com`. New accounts are assigned `user` by a database trigger. The `admin-management` Edge Function checks the caller's role on every request and supports changing roles, suspending/reactivating accounts, and permanently deleting accounts after an email confirmation step. It prevents admins from changing their own account and from removing the last active admin.

The map reads saved layers from `public.spatial_layers` when present and falls back to the existing GitHub GeoJSON when a layer has not yet been seeded. An admin can use **Salin layer awal dari GitHub** on the map once to copy the four existing PL, ZNT, Persil, and Toponim collections. Existing database layers are never overwritten by this seed action. Admins can add, edit, and delete individual map features, upload a replacement GeoJSON collection, and save changes to Supabase. Saved layers remain publicly readable to preserve the current public map behavior. Persil `nop` and `name` properties are removed before public display or storage.

Admin controls are hidden for ordinary users, but authorization is enforced by database row-level security and the Edge Function rather than by hiding the interface alone.

CLI deployment:

```powershell
supabase login
supabase link --project-ref <PROJECT_REF>
supabase functions deploy admin-management
```

Find `<PROJECT_REF>` in the Supabase project URL or project settings. Run the new admin migration in SQL Editor before deploying the function.

The map uses a browser-side session check as requested. GitHub Pages cannot enforce server-side page protection, so static page and public GeoJSON contents can still be fetched directly.

## Interactive map layers

The map loads its Penggunaan Lahan, Zona Nilai Tanah, Persil, and Toponim
layers as GeoJSON from [GitHub Pages](https://maretaghea.github.io/GEOJSON/).
The browser also needs access to GitHub Pages, Supabase, the Leaflet CDN, and
the selected basemap provider. GeoServer is not required for map display,
feature popups, or attribute search.
The map legend uses the same configured colors as each thematic layer.
Toponim features are shown as colored point markers, with colors and legend
entries grouped by the GeoJSON `JENIS_UTAM` activity category.
ZNT polygons are colored by price range from light green (lowest) through
dark green and yellow to red (highest).
Penggunaan Lahan features are colored and listed in the legend by their `PGT`
category using a conventional thematic palette.

## Data

All demographic figures come from **`EXCEL SIP.xlsx`** supplied by the user. A copy is stored at `data/EXCEL SIP.xlsx` and is downloadable from the source panel on the Profile page. The figures are transcribed into the `DATA` object at the top of `app.js`:

| Excel sheet | Used for | Total |
|---|---|---|
| `SEX RATIO` | 2025 male 1.277 / female 1.262, ratio 101,19 | 2.539 |
| `Penduduk Menurut Agama` | Islam 2.550, Kristen 29, Khatolik 15, others 0 | 2.594 |
| `JP berdasarkan mata pencaharian` | 14 occupations | 2.505 |
| `Jumlah Penduduk Menurut Dusun` | 5 rows (Kleteran split into I and II) | 2.503 |

**Important:** the sheet totals do not match each other. The charts display each sheet exactly as supplied. The source panel on the Profile page flags this for verification with village officials.

The **dependency ratio** chart is explicitly labelled *Ilustrasi · belum di Excel* because the workbook has no age-group sheet. Edit `DATA.age` when real age counts arrive.

Area (130,03 ha), 5 RW and 21 RT come from the Kleteran village profile.

## Change the data

Edit `DATA` in `app.js`. Each chart reads directly from it; the source badges and CSV export draw from the `SHEET` labels next to it. Update the badges in `profile.html` if a figure's status changes.

## Change the artwork

The files in `assets/` are hand-drawn SVG stand-ins (the image-generation service was unavailable). Replace them with real photos/posters and update the `src` attributes in `index.html`; see `assets/README.md`.

## Next steps

- Replace the placeholder contact details in `contact.html` with official institution data.
- Replace the illustrative dependency-ratio figures with real age groups.
- Reconcile the four Excel sheet totals.
