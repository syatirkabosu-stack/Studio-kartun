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

## Penyaringan aset dan pemakaian token
- Setiap agent menerima maksimal 60 aset terpilih dari katalog, bukan seluruh katalog.
- Pemilihan mempertimbangkan peran agent, kata dalam ide cerita, serta aset yang sudah disebut hasil sebelumnya.
- Agent Suara dibatasi ke aset audio/suara. Baris judul dan entri ganda dengan pasangan nama-file sama dilewati saat menyusun prompt; data Pustaka asli tidak dihapus.
- Web menampilkan jumlah aset terkirim, token masuk, token keluar, dan total token tiap agent.
- Angka token menggunakan statistik Workers AI bila tersedia. Jika tidak, web memberi perkiraan berdasarkan panjang teks dan menandainya sebagai perkiraan.
- Hasil penggunaan token disimpan di tabel `agent_runs` untuk pemeriksaan.
- Uji selektor: `npm test` mencakup batas 60, pemilihan audio, prioritas aset sebelumnya, katalog kecil, dan deduplikasi.
