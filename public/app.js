let project=null,design=null;const $=id=>document.getElementById(id);const formatTokens=n=>Number(n||0).toLocaleString("id-ID");document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{document.querySelectorAll("main section").forEach(s=>s.classList.add("hidden"));$(b.dataset.tab).classList.remove("hidden");if(b.dataset.tab==="pekerjaan")loadJobs();if(b.dataset.tab==="pustaka")loadAssets();});$("logout").onclick=()=>fetch("/api/logout",{method:"POST"}).then(()=>location.href="/login.html");$("start").onclick=async()=>{if(!$("idea").value.trim())return $("msg").textContent="Tulis ide dulu.";let r=await fetch("/api/projects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idea:$("idea").value,duration:+$("dur").value,format:$("fmt").value,mood:$("mood").value})});let x=await r.json();if(!r.ok)return $("msg").textContent=x.error;project=x.id;$("msg").textContent="Proyek dibuat. Agent bekerja berurutan…";$("agents").innerHTML="";
let usageTotals={input:0,output:0,total:0,assets:0,exact:true,agents:0};
for(let a of ["penulis","sutradara","kameramen","suara","pemeriksa"]){
 let box=document.createElement("div");box.className="job";box.textContent=a+" — bekerja (maks. 60 aset)";$("agents").append(box);
 try{
  let q=await fetch("/api/projects/"+project+"/agent/"+a,{method:"POST"});let data=await q.json();
  if(data.usage){
   const u=data.usage;
   usageTotals.input+=Number(u.input_tokens)||0;usageTotals.output+=Number(u.output_tokens)||0;usageTotals.total+=Number(u.total_tokens)||0;usageTotals.assets+=Number(u.assets_sent)||0;usageTotals.agents++;
   if(u.source!=="workers_ai_usage")usageTotals.exact=false;
   const label=u.source==="workers_ai_usage"?"tercatat oleh Workers AI":"perkiraan dari panjang teks";
   box.textContent=a+" — "+(q.ok?"selesai":"gagal")+
    " | aset "+u.assets_sent+"/"+u.catalog_total+" (maks. 60)"+
    " | token masuk "+formatTokens(u.input_tokens)+
    " | keluar "+formatTokens(u.output_tokens)+
    " | total "+formatTokens(u.total_tokens)+" ("+label+")";
  }else{
   box.textContent=a+" — "+(q.ok?"selesai":"gagal: "+(data.error||"error"))+
    " | pemakaian token tidak tersedia";
  }
  if(!q.ok){$("msg").textContent="Agent gagal. "+(data.error||"Periksa rincian agent "+a);break;}
  design=data.result;renderDesign();
 }catch(e){box.textContent=a+" — gagal menghubungi server";$("msg").textContent="Koneksi terputus saat agent "+a;break;}
}
if(usageTotals.agents){
 const summary=document.createElement("div");summary.className="job";
 summary.textContent="TOTAL "+usageTotals.agents+" AGENT | aset dikirim "+usageTotals.assets+
  " | token masuk "+formatTokens(usageTotals.input)+" | keluar "+formatTokens(usageTotals.output)+
  " | gabungan "+formatTokens(usageTotals.total)+" ("+(usageTotals.exact?"data Workers AI":"termasuk perkiraan")+")";
 $("agents").append(summary);
}
$("msg").textContent=design?"Rancangan siap diperiksa. Persetujuan Anda diperlukan untuk antrean PC.":"Belum ada rancangan yang lolos. Periksa pesan agent di atas.";
if(design)document.querySelectorAll("nav button")[1].click();};function renderDesign(){if(!design)return;$("design").textContent="";let h=document.createElement("h2");h.textContent=design.judul;$("design").append(h);let p=document.createElement("p");p.textContent=design.ringkasan;$("design").append(p);design.bidikan.forEach(s=>{let d=document.createElement("article");d.className="shot";let t=document.createElement("h3");t.textContent="Bidikan "+s.nomor+" · "+s.durasi+" detik";let a=document.createElement("p");a.textContent=s.aksi;d.append(t,a);$("design").append(d);});}$("approve").onclick=async()=>{if(!project||!design)return $("msg").textContent="Belum ada rancangan.";let r=await fetch("/api/jobs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({project_id:project})});let x=await r.json();$("msg").textContent=r.ok?"Disetujui. Pekerjaan masuk antrean: "+x.id:x.error;};$("download").onclick=()=>{if(!design)return;let a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(design,null,2)],{type:"application/json"}));a.download="rancangan.json";a.click();URL.revokeObjectURL(a.href);};async function loadJobs(){let r=await fetch("/api/jobs"),x=await r.json();$("jobs").textContent="";(x.results||[]).forEach(j=>{let d=document.createElement("div");d.className="job";d.textContent=j.idea+" · "+j.status+" · "+j.percent+"% · "+j.message;$("jobs").append(d);});if(!x.results?.length)$("jobs").textContent="Belum ada pekerjaan.";}async function loadAssets(){let r=await fetch("/api/assets"),x=await r.json();$("assetlist").textContent="";let kinds=[...new Set((x.results||[]).map(a=>a.kind))];$("filter").innerHTML='<option value="">Semua jenis</option>'+kinds.map(k=>'<option>'+k+'</option>').join("");function draw(){ $("assetlist").textContent="";(x.results||[]).filter(a=>(!$("filter").value||a.kind===$("filter").value)&&(! $("search").value||a.name.toLowerCase().includes($("search").value.toLowerCase()))).forEach(a=>{let d=document.createElement("div");d.className="asset";d.textContent=a.kind+" · "+a.name+" · "+a.file;$("assetlist").append(d);});}$("filter").onchange=$("search").oninput=draw;draw();}$("saveAssets").onclick=async()=>{let r=await fetch("/api/assets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:$("catalog").value})}),x=await r.json();$("asseterrors").textContent="Import: "+x.assets?.length+" aset; baris bermasalah: "+x.errors?.map(e=>e.line+": "+e.reason).join("; ");loadAssets();};fetch("/api/pc/status").then(r=>r.json()).then(x=>$("pc").textContent=x&&Date.now()/1000-x.last_seen<60?"PC: online":"PC: offline").catch(()=>$("pc").textContent="PC: offline");