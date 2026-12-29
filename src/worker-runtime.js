import { selectAgentAssets } from "./agent-assets.js";
const MODEL_AI = "@cf/qwen/qwen3.8-27b";
const AGENTS = ["penulis","sutradara","kameramen","suara","pemeriksa"];
const json = (data,status=200)=>Response.json(data,{status});
const now = ()=>Math.floor(Date.now()/1000);
async function sha(s){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}
async function cookieAuth(req,env){if(!env.KUNCI_SESI)return false;const m=(req.headers.get("Cookie")||"").match(/studio_session=([^;]+)/);if(!m)return false;return !!await env.DB.prepare("SELECT id FROM users_session WHERE id=? AND expires_at>?").bind(await sha(m[1]+env.KUNCI_SESI),now()).first();}
async function pcAuth(req,env){return !!env.PC_TOKEN && req.headers.get("Authorization")==="Bearer "+env.PC_TOKEN;}
async function readJson(req){try{return await req.json()}catch{return null}}
function parseAssets(text){const assets=[],errors=[];text.split(/\r?\n/).forEach((line,i)=>{if(!line.trim())return;const a=line.split("|").map(v=>v.trim());if(a.length!==5||!a[0]||!a[1]||!a[2]||!a[4])errors.push({line:i+1,text:line,reason:"Format harus jenis | nama | file | durasi | keterangan"});else assets.push({kind:a[0],name:a[1],file:a[2],duration:a[3],description:a[4]});});return {assets,errors};}
function validate(x,assets){const e=[];if(!x||typeof x!=="object")return ["JSON harus berupa objek"];if(x.versi!==1)e.push("versi harus 1");if(!["9:16","16:9"].includes(x.format))e.push("format tidak valid");if(x.fps!==24)e.push("fps harus 24");if(![15,30,45,60].includes(x.durasi_total))e.push("durasi_total harus 15/30/45/60");if(!["pagi","siang","sore","malam"].includes(x.suasana))e.push("suasana tidak valid");if(!Array.isArray(x.bidikan)||!x.bidikan.length)e.push("bidikan kosong");else{let total=0;const known=new Set(assets.map(a=>a.name));x.bidikan.forEach((s,i)=>{if(s.nomor!==i+1)e.push("nomor bidikan harus urut");if(!Number.isFinite(s.durasi)||s.durasi<2||s.durasi>8)e.push("durasi bidikan "+(i+1)+" harus 2-8 detik");total+=Number(s.durasi)||0;if(typeof s.latar!=="string"||!known.has(s.latar))e.push("latar tidak tersedia di katalog: "+s.latar);for(const t of s.tokoh||[]){if(!known.has(t.nama))e.push("tokoh tidak tersedia: "+t.nama);for(const g of [...(t.gerakan||[]),...(t.ekspresi||[])])if(!known.has(g.nama))e.push("aset tidak tersedia: "+g.nama);}for(const b of s.benda||[])if(!known.has(b))e.push("benda tidak tersedia: "+b);for(const z of s.suara||[])if(!known.has(z.nama))e.push("suara tidak tersedia: "+z.nama);});if(total!==x.durasi_total)e.push("jumlah durasi bidikan "+total+" tidak sama dengan durasi total "+x.durasi_total);}if(!Array.isArray(x.aset_kurang))e.push("aset_kurang harus berupa array");return e;}
async function serveAsset(req,env,path){return env.ASSETS.fetch(new Request(new URL(path,req.url),req));}
async function authSession(req,env){const m=(req.headers.get("Cookie")||"").match(/studio_session=([^;]+)/);if(!m||!env.KUNCI_SESI)return null;const id=await sha(m[1]+env.KUNCI_SESI);const row=await env.DB.prepare("SELECT id FROM users_session WHERE id=? AND expires_at>?").bind(id,now()).first();return row?id:null;}
export default {
 async fetch(req,env,ctx){
  const u=new URL(req.url),p=u.pathname;
  if(p==="/health")return json({ok:true,app:"STUDIO KARTUN",database:!!env.DB,ai:!!env.AI,model:env.MODEL_AI||MODEL_AI});
  if(p==="/api/login"&&req.method==="POST"){
   if(!env.KATA_SANDI||!env.KUNCI_SESI)return json({error:"Login belum diaktifkan. Pemilik perlu mengisi secret KATA_SANDI dan KUNCI_SESI di Cloudflare."},503);
   const ip=await sha(req.headers.get("CF-Connecting-IP")||"unknown");const a=await env.DB.prepare("SELECT count,window_start FROM login_attempts WHERE ip_hash=?").bind(ip).first();
   if(a&&a.count>=8&&now()-a.window_start<900)return json({error:"Terlalu banyak percobaan. Coba lagi 15 menit."},429);
   const b=await readJson(req);
   if(!b||b.password!==env.KATA_SANDI){await env.DB.prepare("INSERT INTO login_attempts VALUES(?,?,?) ON CONFLICT(ip_hash) DO UPDATE SET count=CASE WHEN ? - window_start < 900 THEN count+1 ELSE 1 END,window_start=CASE WHEN ? - window_start < 900 THEN window_start ELSE excluded.window_start END").bind(ip,1,now(),now(),now()).run();return json({error:"Kata sandi salah"},401);}
   const token=crypto.randomUUID(),id=await sha(token+env.KUNCI_SESI);await env.DB.prepare("INSERT INTO users_session VALUES(?,?,?)").bind(id,now()+604800,now()).run();return new Response(JSON.stringify({ok:true}),{headers:{"Content-Type":"application/json","Set-Cookie":"studio_session="+token+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800"}});
  }
  if(p==="/api/logout"&&req.method==="POST"){const id=await authSession(req,env);if(id)await env.DB.prepare("DELETE FROM users_session WHERE id=?").bind(id).run();return new Response("{}",{headers:{"Content-Type":"application/json","Set-Cookie":"studio_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"}});}
  if(p.startsWith("/api/pc/")){
   if(!await pcAuth(req,env))return json({error:"PC_TOKEN tidak valid"},401);
   if(p==="/api/pc/hadir"&&req.method==="POST"){await env.DB.prepare("INSERT INTO pc_status VALUES('pc',?,'online') ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen,state='online'").bind(now()).run();return json({ok:true});}
   if(p==="/api/pc/katalog"&&req.method==="PUT"){const b=await readJson(req);const parsed=parseAssets(String(b?.text||""));await env.DB.prepare("DELETE FROM assets WHERE is_example=0").run();for(const a of parsed.assets)await env.DB.prepare("INSERT INTO assets(kind,name,file,duration,description,is_example,updated_at) VALUES(?,?,?,?,?,0,?)").bind(a.kind,a.name,a.file,a.duration,a.description,now()).run();return json({imported:parsed.assets.length,errors:parsed.errors});}
   if(p==="/api/pc/ambil"&&req.method==="POST"){const j=await env.DB.prepare("SELECT j.id,j.project_id,p.design_json FROM jobs j JOIN projects p ON p.id=j.project_id WHERE j.status='waiting' ORDER BY j.updated_at LIMIT 1").first();if(!j)return json({job:null});const claimed=await env.DB.prepare("UPDATE jobs SET status='taken',pc_id='pc',taken_at=?,updated_at=? WHERE id=? AND status='waiting'").bind(now(),now(),j.id).run();if(!claimed.meta.changes)return json({job:null});return json({job:{id:j.id,project_id:j.project_id,rancangan:JSON.parse(j.design_json)}});}
   const st=p.match(/^\/api\/pc\/pekerjaan\/([^/]+)\/status$/);if(st&&req.method==="POST"){const b=await readJson(req);const allowed=["taken","menyusun","gambar_uji","menunggu_persetujuan_render","merender","selesai","gagal","pc_terputus"];if(!allowed.includes(b?.status))return json({error:"Status tidak dikenal"},400);await env.DB.prepare("UPDATE jobs SET status=?,percent=?,message=?,updated_at=? WHERE id=?").bind(b.status,Math.max(0,Math.min(100,Number(b.persen)||0)),String(b.pesan||"").slice(0,500),now(),st[1]).run();return json({ok:true});}
   const im=p.match(/^\/api\/pc\/pekerjaan\/([^/]+)\/gambar$/);if(im&&req.method==="POST"){const b=await readJson(req);if(typeof b?.base64!=="string"||!b.base64.startsWith("data:image/jpeg;base64,"))return json({error:"Gambar harus JPG"},400);const raw=Uint8Array.from(atob(b.base64.split(",")[1]),c=>c.charCodeAt(0));if(raw.byteLength>300*1024)return json({error:"Gambar maksimal 300 KB"},400);const c=await env.DB.prepare("SELECT COUNT(*) n FROM test_images WHERE job_id=?").bind(im[1]).first();if(c.n>=4)return json({error:"Maksimal 4 gambar"},400);await env.DB.prepare("INSERT INTO test_images(job_id,mime,data,created_at) VALUES(?,?,?,?)").bind(im[1],"image/jpeg",raw,now()).run();return json({ok:true});}
   return json({error:"Endpoint PC tidak ditemukan"},404);
  }
  if(p==="/api/pc/status"){const s=await env.DB.prepare("SELECT last_seen,state FROM pc_status WHERE id='pc'").first();return json(s||{state:"offline"});}
  const session=await authSession(req,env);
  if(p==="/login"||p==="/login.html"){
   if(session)return Response.redirect(new URL("/",req.url),302);
   return serveAsset(req,env,"/login");
  }
  if(!session){
   if(p==="/"||p==="/index.html")return serveAsset(req,env,"/login");
   if(p.startsWith("/api/"))return json({error:"Silakan masuk"},401);
   return serveAsset(req,env,p);
  }
  if(p==="/api/assets"&&req.method==="GET")return json(await env.DB.prepare("SELECT * FROM assets ORDER BY kind,name").all());
  if(p==="/api/assets"&&req.method==="POST"){const b=await readJson(req),parsed=parseAssets(String(b?.text||""));for(const a of parsed.assets)await env.DB.prepare("INSERT INTO assets(kind,name,file,duration,description,is_example,updated_at) VALUES(?,?,?,?,?,0,?)").bind(a.kind,a.name,a.file,a.duration,a.description,now()).run();return json(parsed);}
  if(p==="/api/projects"&&req.method==="POST"){const b=await readJson(req);if(!b?.idea||![15,30,45,60].includes(b.duration)||!["9:16","16:9"].includes(b.format)||!["pagi","siang","sore","malam"].includes(b.mood))return json({error:"Ide, durasi, format, atau suasana tidak valid"},400);const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO projects(id,idea,duration,format,mood,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(id,String(b.idea).slice(0,4000),b.duration,b.format,b.mood,now(),now()).run();for(const a of AGENTS)await env.DB.prepare("INSERT INTO agent_runs(project_id,agent_key,status,updated_at) VALUES(?,?,'waiting',?)").bind(id,a,now()).run();return json({id},201);}
  const ag=p.match(/^\/api\/projects\/([^/]+)\/agent\/([^/]+)$/);
  if(ag&&req.method==="POST"){
   const key=ag[2];if(!AGENTS.includes(key))return json({error:"Agent tidak dikenal"},400);const project=await env.DB.prepare("SELECT * FROM projects WHERE id=?").bind(ag[1]).first();if(!project)return json({error:"Proyek tidak ditemukan"},404);
   const assets=await env.DB.prepare("SELECT kind,name,file,duration,description FROM assets WHERE is_example=0").all();
   const catalog=assets.results||[];
   const prev=await env.DB.prepare("SELECT agent_key,result_json FROM agent_runs WHERE project_id=? AND result_json IS NOT NULL ORDER BY updated_at").bind(ag[1]).all();
   const previous=prev.results||[];
   const pr=await serveAsset(req,env,"/agents/"+key+".md");
   if(!pr.ok)return json({error:"Prompt agent tidak ditemukan"},500);
   const prompt=await pr.text();
   const systemPrompt=prompt+" Balas JSON valid saja, tanpa markdown. Jangan membuat aset di luar katalog. Maksimum keluaran 1800 token.";
   const selectedAssets=selectAgentAssets(catalog,{agent:key,idea:project.idea,previous,limit:60});
   const input=JSON.stringify({ide:project.idea,durasi:project.duration,format:project.format,suasana:project.mood,katalog:selectedAssets,jumlah_aset_dipilih:selectedAssets.length,jumlah_aset_total_katalog:catalog.length,hasil_sebelumnya:previous});
   let out=null,err=null;
   for(let i=0;i<2;i++){try{out=await env.AI.run(env.MODEL_AI||MODEL_AI,{messages:[{role:"system",content:systemPrompt},{role:"user",content:input}],max_tokens:1800});break;}catch(e){err=String(e);}}
   if(!out)return json({error:"Workers AI gagal setelah 1 kali percobaan ulang. Data sebelumnya tetap disimpan.",detail:err},503);
   const value=String(out.response||out.result||"").trim().replace(/^\\u0060\\u0060\\u0060(?:json)?\\s*/,"").replace(/\\u0060\\u0060\\u0060\\s*$/,"");
   const modelUsage=out.usage||{};
   const estimateTokens=s=>Math.ceil(String(s||"").length/3.6);
   const actualInput=Number(modelUsage.prompt_tokens),actualOutput=Number(modelUsage.completion_tokens),actualTotal=Number(modelUsage.total_tokens);
   const hasActual=Number.isFinite(actualInput)&&actualInput>0&&Number.isFinite(actualOutput)&&actualOutput>=0;
   const inputTokens=hasActual?actualInput:estimateTokens(systemPrompt)+estimateTokens(input)+12;
   const outputTokens=hasActual?actualOutput:estimateTokens(value);
   const totalTokens=hasActual&&Number.isFinite(actualTotal)&&actualTotal>0?actualTotal:inputTokens+outputTokens;
   const usage={assets_sent:selectedAssets.length,catalog_total:catalog.length,input_tokens:inputTokens,output_tokens:outputTokens,total_tokens:totalTokens,source:hasActual?"workers_ai_usage":"estimate_chars_div_3_6"};
   let parsed;
   try{parsed=JSON.parse(value);}catch{
    await env.DB.prepare("UPDATE agent_runs SET status='error',error=?,input_tokens=?,output_tokens=?,total_tokens=?,assets_sent=?,token_source=?,updated_at=? WHERE project_id=? AND agent_key=?").bind("JSON dari agent rusak",inputTokens,outputTokens,totalTokens,selectedAssets.length,usage.source,now(),ag[1],key).run();
    return json({error:"JSON dari agent rusak. Hasil tidak disimpan; ulangi agent ini.",usage},502);
   }
   const errors=validate(parsed,catalog);
   if(errors.length){
    await env.DB.prepare("UPDATE agent_runs SET status='error',error=?,input_tokens=?,output_tokens=?,total_tokens=?,assets_sent=?,token_source=?,updated_at=? WHERE project_id=? AND agent_key=?").bind(JSON.stringify(errors),inputTokens,outputTokens,totalTokens,selectedAssets.length,usage.source,now(),ag[1],key).run();
    return json({error:"Rancangan tidak lolos validasi",details:errors,usage},422);
   }
   await env.DB.prepare("UPDATE agent_runs SET status='done',result_json=?,error=NULL,input_tokens=?,output_tokens=?,total_tokens=?,assets_sent=?,token_source=?,updated_at=? WHERE project_id=? AND agent_key=?").bind(JSON.stringify(parsed),inputTokens,outputTokens,totalTokens,selectedAssets.length,usage.source,now(),ag[1],key).run();
   await env.DB.prepare("UPDATE projects SET design_json=?,updated_at=? WHERE id=?").bind(JSON.stringify(parsed),now(),ag[1]).run();
   return json({result:parsed,usage});
  }
  if(p==="/api/jobs"&&req.method==="GET")return json(await env.DB.prepare("SELECT j.*,p.idea,p.design_json FROM jobs j JOIN projects p ON p.id=j.project_id ORDER BY j.updated_at DESC").all());
  if(p==="/api/jobs"&&req.method==="POST"){const b=await readJson(req),project=await env.DB.prepare("SELECT id,design_json FROM projects WHERE id=?").bind(b?.project_id).first();if(!project||!project.design_json)return json({error:"Rancangan belum tersedia"},400);const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO jobs(id,project_id,status,updated_at) VALUES(?,?,'waiting',?)").bind(id,b.project_id,now()).run();await env.DB.prepare("UPDATE projects SET status='queued',updated_at=? WHERE id=?").bind(now(),b.project_id).run();return json({id,status:"waiting"},201);}
  if(p==="/api/images"&&req.method==="GET"){const id=u.searchParams.get("job_id");if(!id)return json({error:"job_id dibutuhkan"},400);const rows=await env.DB.prepare("SELECT id,mime,created_at FROM test_images WHERE job_id=? ORDER BY id").bind(id).all();return json(rows);}
  if(p==="/api/image"&&req.method==="GET"){const id=u.searchParams.get("id");const row=await env.DB.prepare("SELECT mime,data FROM test_images WHERE id=?").bind(id).first();if(!row)return new Response("Tidak ditemukan",{status:404});return new Response(row.data,{headers:{"Content-Type":row.mime,"Cache-Control":"no-store"}});}
  if(p==="/api/pc/status")return json(await env.DB.prepare("SELECT last_seen,state FROM pc_status WHERE id='pc'").first());
  if(p==="/"||p==="/index.html")return serveAsset(req,env,"/");
  return serveAsset(req,env,p);
 },
 async scheduled(controller,env){await env.DB.prepare("UPDATE jobs SET status='pc_terputus',message='PC tidak memberi kabar lebih dari 30 menit',updated_at=? WHERE status='taken' AND taken_at<?").bind(now(),now()-1800).run();}
};