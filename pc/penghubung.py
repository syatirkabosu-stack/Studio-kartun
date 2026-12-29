"""Penghubung Studio Kartun untuk Windows. Hanya memakai Python standard library.
Blender belum dipasang; program ini hanya mengirim status PC dan mengambil rancangan.
"""
import argparse
import getpass
import json
import os
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE = os.environ.get(
    "STUDIO_URL", "https://studio-kartun.syatirkabosu.workers.dev"
).strip().rstrip("/")
TOKEN = os.environ.get("PC_TOKEN", "").strip()
STUDIO_HOME = Path(os.environ.get("STUDIO_HOME", str(Path.home() / "StudioKartun"))).expanduser()
PROJECTS_DIR = STUDIO_HOME / "proyek"
CATALOG_FILE = STUDIO_HOME / "daftar_aset.txt"


def request(path, method="POST", data=None):
    raw = json.dumps(data, ensure_ascii=False).encode("utf-8") if data is not None else None
    headers = {
        "Authorization": "Bearer " + TOKEN,
        "Content-Type": "application/json",
    }
    req = urllib.request.Request(BASE + path, data=raw, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            payload = response.read().decode("utf-8")
            return json.loads(payload) if payload else {}
    except urllib.error.HTTPError as exc:
        if exc.code == 401:
            raise SystemExit(
                "Cloudflare menolak PC_TOKEN (HTTP 401). Pastikan token di komputer "
                "sama persis dengan secret PC_TOKEN di Cloudflare. Jangan kirim token lewat chat."
            ) from None
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise SystemExit(f"HTTP {exc.code} dari Cloudflare: {detail}") from None
    except urllib.error.URLError as exc:
        raise SystemExit(f"Tidak dapat menghubungi Cloudflare: {exc.reason}") from None


def ensure_token():
    global TOKEN
    if not TOKEN:
        TOKEN = getpass.getpass("Masukkan PC_TOKEN (karakter tidak akan ditampilkan): ").strip()
    if not TOKEN:
        raise SystemExit("PC_TOKEN kosong. Program dihentikan.")


def check_connection():
    request("/api/pc/hadir")
    print("BERHASIL: PC_TOKEN diterima Cloudflare.")
    print("PC sudah mengirim sinyal aktif ke Studio Kartun.")


def send_catalog():
    if not CATALOG_FILE.is_file():
        raise SystemExit(
            f"File katalog belum ditemukan: {CATALOG_FILE}\n"
            "Untuk tes token saja, jalankan dengan --cek-koneksi."
        )
    text = CATALOG_FILE.read_text(encoding="utf-8-sig")
    result = request("/api/pc/katalog", "PUT", {"text": text})
    print("Katalog dikirim:", result)


def run_test_job():
    print("Mode uji akan mengambil satu pekerjaan yang menunggu di antrean.")
    job = request("/api/pc/ambil", data={}).get("job")
    if not job:
        print("Tidak ada pekerjaan di antrean. Tes sinyal PC berhasil, tetapi belum ada pekerjaan untuk diuji.")
        return
    PROJECTS_DIR.mkdir(parents=True, exist_ok=True)
    folder = PROJECTS_DIR / job["id"]
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "rancangan.json").write_text(
        json.dumps(job["rancangan"], ensure_ascii=False, indent=2), encoding="utf-8"
    )
    stages = [
        ("taken", 5, "PC mengambil pekerjaan"),
        ("menyusun", 20, "Membaca rancangan"),
        ("gambar_uji", 50, "Gambar uji simulasi"),
        ("menunggu_persetujuan_render", 70, "Menunggu persetujuan"),
        ("merender", 90, "Render simulasi"),
        ("selesai", 100, "Uji selesai"),
    ]
    for status, percent, message in stages:
        request(
            f"/api/pc/pekerjaan/{job['id']}/status",
            data={"status": status, "persen": percent, "pesan": message},
        )
        print(status, percent, message)
    print("Rancangan uji tersimpan di:", folder)


def main():
    parser = argparse.ArgumentParser(description="Penghubung PC Studio Kartun")
    parser.add_argument(
        "--cek-koneksi", action="store_true",
        help="cek token dan kirim sinyal PC tanpa impor katalog atau mengambil pekerjaan",
    )
    parser.add_argument(
        "--uji", action="store_true",
        help="uji alur simulasi; mengambil satu pekerjaan jika ada di antrean",
    )
    args = parser.parse_args()

    ensure_token()
    print("Server:", BASE)
    print("Folder Studio Kartun:", STUDIO_HOME)

    if args.cek_koneksi:
        check_connection()
        return
    if args.uji:
        check_connection()
        run_test_job()
        return

    send_catalog()
    PROJECTS_DIR.mkdir(parents=True, exist_ok=True)
    print("Penghubung aktif. Tekan Ctrl+C untuk berhenti.")
    while True:
        try:
            request("/api/pc/hadir")
            job = request("/api/pc/ambil", data={}).get("job")
            if job:
                folder = PROJECTS_DIR / job["id"]
                folder.mkdir(parents=True, exist_ok=True)
                (folder / "rancangan.json").write_text(
                    json.dumps(job["rancangan"], ensure_ascii=False, indent=2), encoding="utf-8"
                )
                request(
                    f"/api/pc/pekerjaan/{job['id']}/status",
                    data={"status": "menyusun", "persen": 10, "pesan": "Rancangan tersimpan di PC"},
                )
                print("Pekerjaan", job["id"], "tersimpan. Blender belum dipasang.")
            time.sleep(20)
        except KeyboardInterrupt:
            print("Penghubung dihentikan oleh pengguna.")
            return
        except (urllib.error.URLError, TimeoutError) as exc:
            print("Koneksi gagal:", exc)
            time.sleep(20)


if __name__ == "__main__":
    main()
