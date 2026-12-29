export interface Env { DB:D1Database; AI:Ai; ASSETS:Fetcher; KATA_SANDI:string; KUNCI_SESI:string; PC_TOKEN:string; MODEL_AI?:string; SESSION_DAYS?:string }
export type AgentKey="penulis"|"sutradara"|"kameramen"|"suara"|"pemeriksa";
export const AGENTS:AgentKey[]=["penulis","sutradara","kameramen","suara","pemeriksa"];
export interface Asset {kind:string;name:string;file:string;duration:string;description:string}
export interface Shot {nomor:number;durasi:number;latar:string;lokasi:string;aksi:string;tokoh:{nama:string;posisi:"kiri"|"tengah"|"kanan";jarak:"dekat"|"sedang"|"jauh";menghadap:string;gerakan:{nama:string;mulai:number;selesai:number}[];ekspresi:{nama:string;mulai:number;selesai:number}[]}[];benda:string[];kamera:{ukuran:string;sudut:string;lensa_mm:number;gerak:string;fokus:string};suara:{nama:string;mulai:number}[];sambungan:string}
export interface Design {versi:1;judul:string;ringkasan:string;format:"9:16"|"16:9";fps:24;durasi_total:15|30|45|60;suasana:"pagi"|"siang"|"sore"|"malam";bidikan:Shot[];aset_kurang:string[]}
