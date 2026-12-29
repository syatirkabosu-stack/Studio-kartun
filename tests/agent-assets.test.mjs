import { describe, it, expect } from "vitest";
import { selectAgentAssets } from "../src/agent-assets.js";

const assets = Array.from({length:100}, (_,i)=>({
  kind: i%5===0 ? "suara" : i%5===1 ? "tokoh" : i%5===2 ? "latar" : i%5===3 ? "gerakan" : "benda",
  name: "aset-"+i,
  file: "aset-"+i+".glb",
  description: i%5===0 ? "efek suara angin" : "aset animasi untuk cerita"
}));

describe("pemilihan aset agent",()=>{
  it("tidak pernah mengirim lebih dari 60 aset ke setiap agent",()=>{
    for (const agent of ["penulis","sutradara","kameramen","suara","pemeriksa"]) {
      expect(selectAgentAssets(assets,{agent,idea:"layangan di lapangan",limit:100}).length).toBeLessThanOrEqual(60);
    }
  });
  it("agent suara hanya menerima aset audio",()=>{
    const chosen=selectAgentAssets(assets,{agent:"suara"});
    expect(chosen.length).toBeGreaterThan(0);
    expect(chosen.every(a=>/suara|efek/i.test(a.kind+" "+a.description))).toBe(true);
  });
  it("aset dari rancangan sebelumnya diprioritaskan dengan pencocokan nama utuh",()=>{
    const chosen=selectAgentAssets(assets,{agent:"pemeriksa",previous:[{result_json:"aset-99"}]});
    expect(chosen[0].name).toBe("aset-99");
  });
  it("katalog kecil dikirim seluruhnya tanpa melebihi batas",()=>{
    expect(selectAgentAssets(assets.slice(0,12),{agent:"penulis"}).length).toBe(12);
  });
  it("baris judul dan duplikasi tidak memakai slot aset",()=>{
    const duplicate=[
      {kind:"# jenis",name:"nama",file:"file",description:"header"},
      {kind:"tokoh",name:"Syatir",file:"tokoh/syatir.glb",description:"karakter"},
      {kind:"tokoh",name:"Syatir",file:"tokoh/syatir.glb",description:"karakter"}
    ];
    const chosen=selectAgentAssets(duplicate,{agent:"penulis"});
    expect(chosen).toHaveLength(1);
    expect(chosen[0].name).toBe("Syatir");
  });
});
