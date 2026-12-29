# STUDIO KARTUN
Studio rancangan cerita animasi; Blender dan render video tetap berjalan di PC lokal.

## Deploy
- URL Worker: https://studio-kartun.syatirkabosu.workers.dev
- Branch source: studio-kartun-build
- Cloudflare Workers + Static Assets, D1, Workers AI Qwen.
- D1 database bernama studio-kartun (region APAC).
- Model AI: @cf/qwen/qwen3.8-27b.

## Rahasia wajib
Tambahkan tiga secret pada Cloudflare Dashboard: Workers & Pages > studio-kartun > Settings > Variables and Secrets > Add > Secret:
- KATA_SANDI
- KUNCI_SESI
- PC_TOKEN

Isi nilai rahasia sendiri, lalu Deploy. Jangan simpan di GitHub atau kirim lewat chat.

## Setup PC
Set STUDIO_URL=https://studio-kartun.syatirkabosu.workers.dev dan PC_TOKEN dengan nilai sama seperti secret Cloudflare. Jalankan pc/penghubung.py. Gunakan --uji untuk alur simulasi setelah secret aktif dan ada pekerjaan di antrean.

## Development
npm install
npm test
npm run typecheck
npx wrangler d1 migrations apply studio-kartun --remote
npm run deploy

Catatan: runtime yang terpasang sekarang adalah src/worker-runtime.js. Tahap Blender sengaja belum dibuat. Lihat SERAH_TERIMA.md untuk batasan dan tes yang belum selesai.
