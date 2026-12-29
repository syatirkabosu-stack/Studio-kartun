"""Penghubung Studio Kartun. Python bawaan saja; Blender belum dipasang.""" 
import argparse, base64, json, os, time, urllib.request, urllib.error
BASE=os.environ.get("STUDIO_URL","https://studio-kartun.syatirkabosu.workers.dev").strip().rstrip("/")
TOKEN=os.environ.get("PC_TOKEN","").strip()
ROOT=r"D:\StudioKartun\proyek"
def request(path,method="POST",data=None):
    raw=json.dumps(data).encode() if data is not None else None
    req=urllib.request.Request(BASE+path,data=raw,method=method,headers={"Authorization":"Bearer "+TOKEN,"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        if e.code == 401:
            raise SystemExit("Cloudflare menolak PC_TOKEN (HTTP 401). Periksa secret PC_TOKEN di Cloudflare dan nilai PC_TOKEN pada komputer; keduanya harus sama persis.")
        raise
def kirim_katalog():
    path=r"D:\StudioKartun\daftar_aset.txt"
    with open(path,"r",encoding="utf-8") as f:request("/api/pc/katalog","PUT",{"text":f.read()})
def jalankan_blender(rancangan):
    raise NotImplementedError("Blender belum dipasang. Bagian ini akan dikerjakan Claude yang memiliki akses ke PC.")
def uji():
    print("UJI koneksi PC…");request("/api/pc/hadir")
    stages=[("taken",5,"PC mengambil pekerjaan"),("menyusun",20,"Membaca rancangan"),("gambar_uji",50,"Gambar uji simulasi"),("menunggu_persetujuan_render",70,"Menunggu persetujuan"),("merender",90,"Render simulasi"),("selesai",100,"Uji selesai")]
    print("Mode uji membutuhkan satu pekerjaan di antrean.")
    job=request("/api/pc/ambil",data={}).get("job")
    if not job: print("Tidak ada antrean untuk diuji.");return
    os.makedirs(os.path.join(ROOT,job["id"]),exist_ok=True)
    with open(os.path.join(ROOT,job["id"],"rancangan.json"),"w",encoding="utf-8") as f:json.dump(job["rancangan"],f,ensure_ascii=False,indent=2)
    for status,pesan_pct,pesan in stages:request("/api/pc/pekerjaan/"+job["id"]+"/status",data={"status":status,"persen":pesan_pct,"pesan":pesan});print(status,pesan_pct,pesan)
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--uji",action="store_true")
    p.add_argument("--cek-koneksi",action="store_true",help="cek PC_TOKEN tanpa impor katalog atau mengambil pekerjaan")
    a=p.parse_args()
    global TOKEN
    if not TOKEN:
        import getpass
        TOKEN=getpass.getpass("Masukkan PC_TOKEN (input tidak ditampilkan): ").strip()
    if not TOKEN:raise SystemExit("PC_TOKEN kosong. Program dibatalkan.")
    print("Menghubungkan ke:",BASE)
    if a.cek_koneksi:
        request("/api/pc/hadir")
        print("BERHASIL: PC_TOKEN diterima Cloudflare. PC sudah mengirim sinyal aktif.")
        return
    if a.uji:uji();return
    kirim_katalog()
    while True:
        try:
            request("/api/pc/hadir")
            job=request("/api/pc/ambil",data={}).get("job")
            if job:
                folder=os.path.join(ROOT,job["id"]);os.makedirs(folder,exist_ok=True)
                with open(os.path.join(folder,"rancangan.json"),"w",encoding="utf-8") as f:json.dump(job["rancangan"],f,ensure_ascii=False,indent=2)
                request("/api/pc/pekerjaan/"+job["id"]+"/status",data={"status":"menyusun","persen":10,"pesan":"Rancangan tersimpan di PC"})
                print("Pekerjaan",job["id"],"tersimpan. Blender belum dipasang.")
            time.sleep(20)
        except (urllib.error.URLError,TimeoutError) as e:print("Koneksi gagal:",e);time.sleep(20)
if __name__=="__main__":main()
