import test from "node:test";
import assert from "node:assert/strict";
import { selectAgentAssets } from "../src/agent-assets.js";

const assets = Array.from({length:100}, (_,i)=>({
  kind: i%5===0 ? "suara" : i%5===1 ? "tokoh" : i%5===2 ? "latar" : i%5===3 ? "gerakan" : "benda",
  name: "aset-"+i,
  file: "aset-"+i+".glb",
  description: i%5===0 ? "efek suara angin" : "aset animasi untuk cerita"
}));

test("jumlah katalog yang dikirim tidak pernah lebih dari 60",()=>{
  for (const agent of ["penulis","sutradara","kameramen","suara","pemeriksa"]) {
    assert.ok(selectAgentAssets(assets,{agent,idea:"layangan di lapangan",limit:100}).length<=60);
  }
});
test("filter suara hanya memilih aset audio",()=>{
  const chosen=selectAgentAssets(assets,{agent:"suara"});
  assert.ok(chosen.length>0);
  assert.ok(chosen.every(a=>/suara|efek/i.test(a.kind+" "+a.description)));
});
test("aset yang sudah disebut rancangan sebelumnya diprioritaskan",()=>{
  const chosen=selectAgentAssets(assets,{agent:"pemeriksa",previous:[{result_json:"aset-99"}]});
  assert.equal(chosen[0].name,"aset-99");
});
test("katalog kecil dikirim seluruhnya tanpa melebihi batas",()=>{
  assert.equal(selectAgentAssets(assets.slice(0,12),{agent:"penulis"}).length,12);
});

test("baris judul dan duplikasi tidak memakai slot aset",()=>{
  const duplicate=[{kind:"# jenis",name:"nama",file:"file",description:"header"},
    {kind:"tokoh",name:"Syatir",file:"tokoh/syatir.glb",description:"karakter"},
    {kind:"tokoh",name:"Syatir",file:"tokoh/syatir.glb",description:"karakter"}];
  assert.equal(selectAgentAssets(duplicate,{agent:"penulis"}).length,1);
  assert.equal(selectAgentAssets(duplicate,{agent:"penulis"})[0].name,"Syatir");
});
