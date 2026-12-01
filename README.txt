SIP KLETERAN - GITHUB PAGES

DEPLOYMENT
1. Buat proyek Supabase.
2. Pastikan tabel profiles dan trigger pembuatan profil sudah berjalan.
   Jangan jalankan dua versi SQL profiles yang berbeda pada database yang sama.
3. Isi URL proyek dan publishable/anon key di supabase-config.js.
4. Jalankan SQL admin:
   supabase/migrations/20261201010000_admin_roles_spatial_layers.sql
   Email admin awal: maretaghea6@gmail.com. Akun tersebut harus sudah ada
   di Supabase Auth sebelum SQL dijalankan.
   Setelah itu jalankan:
   supabase/migrations/20261201020000_redact_public_persil_attributes.sql
5. Deploy Supabase Edge Function admin-management menggunakan Supabase CLI.
   Fungsi menggunakan SUPABASE_URL, SUPABASE_ANON_KEY, dan
   SUPABASE_SERVICE_ROLE_KEY dari lingkungan Supabase. Jangan menaruh
   service-role key di file frontend.
   Fungsi username-login tidak digunakan oleh situs saat ini dan kini
   memerlukan JWT. Jika pernah dideploy, deploy ulang atau nonaktifkan.
6. Tambahkan URL GitHub Pages ke daftar redirect URL Supabase Auth.
7. Publikasikan berkas statis dengan GitHub Pages. PHP tidak diperlukan.

ADMIN DAN DATA PETA
- Akun baru otomatis memperoleh role user.
- Admin dapat mengatur role, menonaktifkan/mengaktifkan akun, atau menghapus
  akun secara permanen setelah konfirmasi email.
- Admin dapat mengedit geometri dan atribut fitur PL, ZNT, Persil, dan Toponim.
- Tombol "Salin layer awal dari GitHub" menyalin layer yang belum ada ke
  Supabase tanpa menimpa data yang sudah tersimpan.
- Data tersimpan dapat dibaca publik agar perubahan tetap tampil pada peta.
- Perubahan layer hanya tersimpan setelah tombol simpan digunakan.

Jangan unggah folder private/ atau konfigurasi database lokal ke GitHub.
Ganti juga persil.geojson di repositori GEOJSON dengan salinan lokal yang
sudah menghapus atribut nop dan name. Isi lama di riwayat commit publik
mungkin tetap dapat diakses.
GitHub Pages tidak dapat melindungi halaman HTML di sisi server; pemeriksaan
login pada halaman peta berjalan di browser. Aksi admin tetap diverifikasi
oleh Supabase Edge Function dan row-level security.

SUMBER DATA PETA
- Penggunaan Lahan: https://maretaghea.github.io/GEOJSON/pl.geojson
- Zona Nilai Tanah: https://maretaghea.github.io/GEOJSON/znt.geojson
- Bidang Persil: https://maretaghea.github.io/GEOJSON/persil.geojson
- Toponim: https://maretaghea.github.io/GEOJSON/toponim.geojson

Browser harus dapat mengakses GitHub Pages, Supabase, CDN Leaflet, dan
layanan basemap. GeoServer tidak diperlukan untuk menampilkan layer, popup,
atau pencarian.

FITUR PETA
- Basemap: OSM, topografi, satelit, dan terang.
- Penggunaan Lahan dibedakan per kategori PGT.
- ZNT dibedakan berdasarkan rentang harga.
- Persil transparan dengan garis hitam.
- Toponim berupa titik dengan warna per kegiatan objek.
- Pencarian atribut, popup GeoJSON, impor data, digitasi, dan pengukuran.

Impor file biasa dan digitasi non-admin tetap bersifat sementara di browser.
