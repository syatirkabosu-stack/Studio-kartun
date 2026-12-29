# Serah Terima — Studio Kartun

## Status Cloudflare (29 Desember 2026)
- Worker `studio-kartun` aktif pada https://studio-kartun.syatirkabosu.workers.dev.
- Pemilik telah mencoba login melalui browser dan mengonfirmasi halaman studio berhasil terbuka.
- Secret `KATA_SANDI`, `KUNCI_SESI`, dan `PC_TOKEN` terpasang sebagai secret bindings. Nilai secret tidak dibaca atau dicatat ke GitHub.
- D1 database `studio-kartun` berada di region APAC; ID `cafcd56f-7e3a-4495-9164-81736d31c074`.
- Workers AI binding, Static Assets binding, D1 binding, dan Cron `*/5 * * * *` aktif.
- Model: `@cf/qwen/qwen3.8-27b`; agent meminta reasoning effort rendah dan batas output 1800 token.
- Latest runtime deployment: version `6cb0d615d32f49bb9a7ec660f2a04373` (100% traffic at time of verification).

## Fitur agent terbaru
- `src/agent-assets.js` memilih katalog relevan secara terpisah untuk tiap agent dan membatasi kiriman ke maksimum 60.
- Agent Suara hanya menerima kategori/keterangan aset audio. Nama aset/file yang terduplikasi hanya dikirim sekali; baris header katalog tidak dikirim. Data asli tabel `assets` tidak dihapus atau diubah.
- Web menampilkan aset terkirim, token input/output/total per agent, dan total keseluruhan.
- Pemakaian token memakai `out.usage` dari Workers AI bila diberikan; fallback menghitung perkiraan panjang teks (karakter dibagi 3,6) dan diberi label perkiraan.
- Kolom `input_tokens`, `output_tokens`, `total_tokens`, `assets_sent`, dan `token_source` ada di `agent_runs`.
- Migrasi awal `migrations/0001_initial.sql` sudah mencakup kolom tersebut, jadi database baru terbentuk dengan skema yang sesuai.

## Pengujian yang sudah dilakukan
- 5 uji unit selektor aset lulus di Node test harness: batas maksimum 60 tiap agent, hanya audio untuk agent Suara, prioritas nama aset yang disebut sebelumnya (pencocokan nama utuh), katalog kecil, dan deduplikasi/header.
- Simulasi pada 512 baris katalog D1: setelah deduplikasi tersisa 256 pasangan nama-file unik. Untuk contoh ide Syatir dan Umay di lapangan, jumlah yang terpilih: Penulis 60, Sutradara 60, Kameramen 60, Suara 5, Pemeriksa 60.
- Pemeriksaan sintaks Worker, modul selektor, dan JavaScript frontend lulus.
- Uji singkat model Qwen lewat Workers AI REST menghasilkan objek `usage` berisi prompt/completion/total tokens. Ini memverifikasi model menyediakan statistik; belum menggantikan uji end-to-end melalui UI.

## Belum diuji / batasan
- Belum ada proyek AI baru yang dijalankan di database. Alur lengkap kelima agent dengan katalog asli harus dites oleh pemilik setelah refresh web.
- Belum dapat mengonfirmasi browser menampilkan hasil token pada sesi pengguna; route `/app.js` kini disajikan langsung oleh Worker dan perlu dites dengan hard refresh.
- Kualitas hasil JSON agent dan validasi rancangan lengkap belum diuji end-to-end. Jika agent gagal, catat pesan kesalahannya.
- UI belum punya editor bidikan penuh atau tombol ulangi agent per-agent.
- Gambar uji tersimpan di D1, tetapi galeri UI belum selesai.
- PC masih perlu dihubungkan; `pc/penghubung.py` belum diuji pada Windows asli.
- Tahap Blender tetap belum dipasang. `jalankan_blender(rancangan)` masih NotImplemented dan tidak boleh dianggap sudah merender video.
- Jangan menghapus data katalog yang sudah diimpor. Ada baris ganda di D1; filter hanya melewatkan duplikat pada prompt.

## File penting
- Runtime aktif: `src/worker-runtime.js`
- Selektor: `src/agent-assets.js`
- Frontend: `public/app.js` (salinan yang disajikan dari route Worker `/app.js`)
- Prompt: `src/agents/*.md`
- Migration: `migrations/0001_initial.sql`
- PC connector: `pc/penghubung.py`

## Pengaturan PC
Gunakan `STUDIO_URL=https://studio-kartun.syatirkabosu.workers.dev` dan nilai `PC_TOKEN` yang sama dengan secret Cloudflare. Jangan mengirim atau menyimpan secret ke GitHub.
