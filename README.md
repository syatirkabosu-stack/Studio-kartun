# STUDIO KARTUN
Aplikasi rancangan cerita animasi; rendering Blender hanya di PC lokal.

## Setup
1. Buat D1 studio-kartun dan isi database_id di wrangler.toml.
2. Jalankan npm install.
3. Jalankan npx wrangler d1 migrations apply studio-kartun --remote.
4. Masukkan secrets KATA_SANDI, KUNCI_SESI, PC_TOKEN melalui Wrangler. Jangan commit secret.
5. npm run deploy.
6. Atur Cron Trigger 5 menit untuk pemeriksaan PC terputus.

Lihat SERAH_TERIMA.md untuk fitur yang belum lengkap.