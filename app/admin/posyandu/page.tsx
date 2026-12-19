"use client";
import { selCsvAman } from "@/lib/angka";
import { useState, useEffect, useRef } from "react";
import "../admin-styles-heroic.css";
import { supabase, isSupabaseReady } from "@/lib/admin-supabase";
import AnimasiTempelKartu from "@/components/nfc/AnimasiTempelKartu";
import { nilaiGiziWho, deteksiDuaT } from "@/lib/posyandu-gizi";
import { JADWAL_IMUNISASI, JENIS_LAYANAN_POSYANDU, jadwalYangKurang, labelLayananPosyandu } from "@/lib/posyandu";

interface Anak { id:string; nama:string; tgl_lahir:string; jenis_kelamin:string; nama_ibu:string; no_wa_ibu:string; kk_id:string; }
interface TK { id:string; anak_id:string; tanggal:string; bb_kg:number; tb_cm:number; lila_cm:number; lk_cm:number; status_gizi:string; catatan:string; anggota_id?:string|null; poin_diberi?:number|null; }
interface Imunisasi { id:string; anak_id:string; jenis:string; usia_bulan?:number; tanggal_jadwal:string; tanggal_realisasi:string; status:string; }

const POIN_POSYANDU = 15;


function hitungUmurBulan(tgl:string):number {
  return Math.floor((new Date().getTime()-new Date(tgl).getTime())/(1000*60*60*24*30));
}
function hitungUmurLabel(tgl:string):string {
  const b=hitungUmurBulan(tgl);
  return b<24?`${b} bulan`:`${Math.floor(b/12)} thn ${b%12} bln`;
}
function statusGiziWHO(bb:number,tgl_lahir:string,tb?:number|null,jk?:string,tanggal?:string):{status:string;color:string;label:string;ringkasan:string;stunting:boolean;perluRujukan:boolean}{
  const n=nilaiGiziWho({jenisKelamin:jk,tglLahir:tgl_lahir,tanggal:tanggal||undefined,bbKg:bb,tbCm:tb||null});
  return {status:n.status,color:n.warna,label:n.label,ringkasan:n.ringkasan,stunting:n.stunting,perluRujukan:n.perluRujukan};
}
function tglDariUsia(tgl_lahir:string,bulan:number):string {
  const d=new Date(tgl_lahir);d.setMonth(d.getMonth()+bulan);
  return d.toISOString().split("T")[0];
}
function fmtTgl(tgl:string):string {
  if(!tgl)return"-";
  return new Date(tgl).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});
}

function GrafikBB({data,tgl_lahir}:{data:TK[];tgl_lahir:string}){
  if(data.length<2)return<div style={{textAlign:"center",padding:"30px",color:"#6E7A70",fontSize:14.5,background:"#FAF7F1",borderRadius:16}}>Butuh minimal 2 data untuk menggambar grafik kurva pertumbuhan si kecil</div>;
  const sorted=[...data].sort((a,b)=>a.tanggal.localeCompare(b.tanggal));
  const maxBB=Math.max(...sorted.map(d=>d.bb_kg))*1.15;
  const minBB=Math.max(0,Math.min(...sorted.map(d=>d.bb_kg))*0.85);
  const W=320,H=140,P=32;
  const xS=(W-P*2)/(sorted.length-1);
  const yS=(v:number)=>H-P-((v-minBB)/(maxBB-minBB))*(H-P*2);
  const pts=sorted.map((d,i)=>({x:P+i*xS,y:yS(d.bb_kg),bb:d.bb_kg,tgl:d.tanggal}));
  const path=pts.map((p,i)=>`${i===0?"M":"L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area=`${path} L${pts[pts.length-1].x},${H-P} L${P},${H-P} Z`;
  return(
    <div style={{overflowX:"auto"}}>
      <svg width={W} height={H} style={{display:"block",margin:"0 auto"}}>
        <defs>
          <linearGradient id="gGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7FC79B" stopOpacity="0.4"/>
            <stop offset="100%" stopColor="#7FC79B" stopOpacity="0"/>
          </linearGradient>
        </defs>
        {[0,0.5,1].map(t=>{
          const y=P+(1-t)*(H-P*2);
          return<line key={t} x1={P} y1={y} x2={W-P} y2={y} stroke="#F1ECE1" strokeWidth={1}/>;
        })}
        <path d={area} fill="url(#gGrad)"/>
        <path d={path} fill="none" stroke="#178A4C" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
        {pts.map((p,i)=>{
          const gz=statusGiziWHO(p.bb,tgl_lahir);
          return(
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={6} fill={gz.color} stroke="white" strokeWidth={2}/>
              <text x={p.x} y={p.y-12} fontSize={10} textAnchor="middle" fill={gz.color} fontWeight="800">{p.bb}</text>
              <text x={p.x} y={H-P+14} fontSize={9} textAnchor="middle" fill="#6E7A70" fontWeight="600">{new Date(p.tgl).toLocaleDateString("id-ID",{month:"short"})}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const LS={fontSize:12.5,fontWeight:800 as const,color:"#6E7A70",letterSpacing:"0.08em",textTransform:"uppercase" as const,display:"block",marginBottom:6};
const IS={width:"100%",padding:"12px 16px",borderRadius:16,border:"2px solid #E3DCCF",fontSize:17.5,background:"var(--warna-permukaan)",outline:"none",boxSizing:"border-box" as const,fontFamily:"inherit",color:"#4E5B52",fontWeight:600};


// Ekspor CSV dari data yang sudah termuat di halaman (tanpa query baru).
function unduhCsv(namaBerkas: string, baris: (string | number)[][]) {
  const esc = (v: string | number) => selCsvAman(v);
  const isi = "\uFEFF" + baris.map((r) => r.map(esc).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([isi], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = namaBerkas; a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPosyanduPage(){
  const[anakList,setAnakList]=useState<Anak[]>([]);
  const[tkList,setTkList]=useState<TK[]>([]);
  const[imunList,setImunList]=useState<Imunisasi[]>([]);
  const[kkList,setKkList]=useState<any[]>([]);
  const[ibuList,setIbuList]=useState<any[]>([]);
  const[activeAnak,setActiveAnak]=useState<Anak|null>(null);
  const[tab,setTab]=useState<"daftar"|"scan"|"input"|"imunisasi"|"layanan"|"laporan">("daftar");
  const[scanning,setScanning]=useState(false);
  const[lastScan,setLastScan]=useState<{nama:string;namaAnak:string;poin:number;anak:{id:string;nama:string}[]}|null>(null);
  const[cariAnak,setCariAnak]=useState("");
  const[filterRt,setFilterRt]=useState("");
  const[filterStatus,setFilterStatus]=useState("semua");
  const[tanggalVaksin,setTanggalVaksin]=useState(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date()));
  const[formTK,setFormTK]=useState({anak_id:"",tanggal:new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date()),bb_kg:"",tb_cm:"",lila_cm:"",lk_cm:"",catatan:""});
  const[formAnak,setFormAnak]=useState({nama:"",tgl_lahir:"",jenis_kelamin:"L",nama_ibu:"",no_wa_ibu:"",kk_id:""});
  const[showFormAnak,setShowFormAnak]=useState(false);
  const[editAnakId,setEditAnakId]=useState<string|null>(null);
  const[editTKId,setEditTKId]=useState<string|null>(null);
  const[balitaWarga,setBalitaWarga]=useState<any[]>([]);
  const[layananList,setLayananList]=useState<any[]>([]);
  const[rujukanList,setRujukanList]=useState<any[]>([]);
  const[jadwalList,setJadwalList]=useState<any[]>([]);
  const[sqlPosyanduBelumAda,setSqlPosyanduBelumAda]=useState(false);
  const[formLayanan,setFormLayanan]=useState({tanggal:new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date()),jenis:"vitamin_a",anak_id:"",kk_id:"",catatan:""});
  const[formRujukan,setFormRujukan]=useState({anak_id:"",tanggal:new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date()),alasan:"",tujuan:"Bidan / Puskesmas",catatan:""});
  const[formJadwal,setFormJadwal]=useState({tanggal:"",jam_mulai:"08:00",jam_selesai:"11:00",lokasi:"Balai Warga"});
  const[bulanLaporan,setBulanLaporan]=useState(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date()).slice(0,7));
  const[loading,setLoading]=useState(false);
  const[toast,setToast]=useState({msg:"",ok:true});
  
  const nfcRef = useRef<any>(null);

  function showToast(msg:string,ok=true){setToast({msg,ok});setTimeout(()=>setToast({msg:"",ok:true}),5000);}
  const hariIniWib=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date());
  // Laporan WA pribadi sesudah layanan: isi + nomor disusun server,
  // dedupe per peristiwa. Mengembalikan catatan buat toast kader.
  async function kirimLaporanWa(payload:{anak_id?:string;kk_id?:string;kunci:string;tanggal:string}):Promise<string>{
    try{
      const res=await fetch("/api/posyandu/laporan-wa",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const data=await res.json().catch(()=>({}));
      if(data.terkirim)return" Laporan WA terkirim ke ibu.";
      if(data.tanpaNomor)return" Ibu belum punya nomor WA tercatat, laporan WA tidak terkirim.";
      if(data.sudahPernah)return" Laporan WA peristiwa ini sudah pernah terkirim.";
      return"";
    }catch{return"";}
  }

  async function fetchAll(){
    if(!isSupabaseReady())return;
    const[a,tk,im,kk,ibu,balita]=await Promise.all([
      supabase.from("anak_posyandu").select("*").order("nama"),
      supabase.from("tumbuh_kembang").select("*").order("tanggal",{ascending:false}),
      supabase.from("imunisasi").select("*").order("tanggal_jadwal"),
      supabase.from("keluarga").select("id,kepala_keluarga,rt").order("kepala_keluarga"),
      supabase.from("anggota_kk").select("id,kk_id,nama,saldo_poin,no_wa").eq("hubungan","istri"),
      supabase.from("anggota_kk").select("id,kk_id,nama,tgl_lahir,jenis_kelamin,hubungan").in("hubungan",["anak","cucu"]),
    ]);
    if(a.data)setAnakList(a.data as Anak[]);
    if(tk.data)setTkList(tk.data as TK[]);
    if(im.data)setImunList(im.data as Imunisasi[]);
    if(kk.data)setKkList(kk.data);
    if(ibu.data)setIbuList(ibu.data);
    if(balita.data)setBalitaWarga(balita.data.filter((b:any)=>b.tgl_lahir&&hitungUmurBulan(b.tgl_lahir)>=0&&hitungUmurBulan(b.tgl_lahir)<=60));
    const [lay,ruj,jad]=await Promise.all([
      supabase.from("layanan_posyandu").select("*").order("tanggal",{ascending:false}).limit(500),
      supabase.from("rujukan_posyandu").select("*").order("tanggal",{ascending:false}).limit(500),
      supabase.from("kegiatan").select("id,judul,tanggal,jam_mulai,jam_selesai,lokasi").gte("tanggal",new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date())).order("tanggal").limit(50),
    ]);
    setSqlPosyanduBelumAda(Boolean(lay.error||ruj.error));
    if(lay.data)setLayananList(lay.data);
    if(ruj.data)setRujukanList(ruj.data);
    if(jad.data)setJadwalList(jad.data.filter((k:any)=>/posyandu/i.test(String(k.judul||""))));
  }
  useEffect(()=>{fetchAll();},[]);

  async function generateJadwal(anakId:string,tgl_lahir:string){
    const rows=JADWAL_IMUNISASI.map(j=>({anak_id:anakId,jenis:j.jenis,tanggal_jadwal:tglDariUsia(tgl_lahir,j.usia_bulan),status:"belum"}));
    const {error}=await supabase.from("imunisasi").insert(rows);
    return error;
  }

  // Balita dari modul Warga yang belum punya data posyandu (cocokkan KK + nama).
  const balitaBelumTerdaftar=balitaWarga.filter(b=>!anakList.some(a=>a.kk_id===b.kk_id&&a.nama.trim().toLowerCase()===String(b.nama).trim().toLowerCase()));

  async function daftarkanBalitaWarga(b:any){
    const ibu=ibuList.find((i:any)=>i.kk_id===b.kk_id);
    setLoading(true);
    const {data,error}=await supabase.from("anak_posyandu").insert({kk_id:b.kk_id,nama:b.nama,tgl_lahir:b.tgl_lahir,jenis_kelamin:b.jenis_kelamin||"L",nama_ibu:ibu?.nama||"-",no_wa_ibu:ibu?.no_wa||null}).select().single();
    if(error){showToast(`Gagal mendaftarkan ${b.nama}: ${error.message}`,false);setLoading(false);return;}
    const errJadwal=await generateJadwal(data.id,b.tgl_lahir);
    if(errJadwal)showToast(`${b.nama} terdaftar, tetapi jadwal imunisasi gagal dibuat: ${errJadwal.message}`,false);
    else showToast(`${b.nama} terdaftar di Posyandu + jadwal imunisasi dibuat! 💉`);
    setLoading(false);fetchAll();
  }

  function mulaiUbahAnak(a:Anak){
    setEditAnakId(a.id);
    setFormAnak({nama:a.nama,tgl_lahir:a.tgl_lahir,jenis_kelamin:a.jenis_kelamin||"L",nama_ibu:a.nama_ibu||"",no_wa_ibu:a.no_wa_ibu||"",kk_id:a.kk_id});
    setShowFormAnak(true);
    window.scrollTo({top:0,behavior:"smooth"});
  }

  async function simpanAnak(){
    if(!formAnak.nama.trim()||!formAnak.tgl_lahir)return showToast("Nama & tgl lahir wajib!",false);
    if(Number.isNaN(Date.parse(formAnak.tgl_lahir))||new Date(formAnak.tgl_lahir)>new Date())return showToast("Tanggal lahir tidak masuk akal (belum lahir?).",false);
    if(!formAnak.kk_id)return showToast("Pilih KK dulu!",false);
    if(formAnak.no_wa_ibu&&formAnak.no_wa_ibu.replace(/\D/g,"").length<10)return showToast("Nomor WA Bunda sepertinya kurang digit.",false);
    if(!editAnakId&&anakList.some(a=>a.kk_id===formAnak.kk_id&&a.nama.trim().toLowerCase()===formAnak.nama.trim().toLowerCase()))return showToast("Anak dengan nama sama sudah terdaftar di KK ini. Periksa Buku Balita agar tidak dobel.",false);
    setLoading(true);
    const payload={...formAnak,nama:formAnak.nama.trim(),nama_ibu:formAnak.nama_ibu||"-"};
    if(editAnakId){
      const {error}=await supabase.from("anak_posyandu").update(payload).eq("id",editAnakId);
      if(error){showToast(`Gagal mengubah data anak: ${error.message}`,false);setLoading(false);return;}
      showToast("Data anak berhasil diubah!");
    }else{
      const{data,error}=await supabase.from("anak_posyandu").insert(payload).select().single();
      if(error){showToast(`${error.message}`,false);setLoading(false);return;}
      const errJadwal=await generateJadwal(data.id,formAnak.tgl_lahir);
      if(errJadwal)showToast(`Anak terdaftar, tetapi jadwal imunisasi gagal dibuat: ${errJadwal.message}`,false);
      else showToast("Anak terdaftar + jadwal imunisasi dibuat! 💉");
    }
    setFormAnak({nama:"",tgl_lahir:"",jenis_kelamin:"L",nama_ibu:"",no_wa_ibu:"",kk_id:""});
    setEditAnakId(null);
    setShowFormAnak(false);
    setLoading(false);fetchAll();
  }

  async function simpanTK(){
    if(!formTK.anak_id||!formTK.bb_kg)return showToast("Pilih anak & isi BB!",false);
    const bb=Number(formTK.bb_kg);
    if(!Number.isFinite(bb)||bb<=0||bb>50)return showToast("Berat badan harus lebih dari 0 kg (dan masuk akal untuk balita).",false);
    for(const [label,nilai] of [["Tinggi badan",formTK.tb_cm],["Lingkar lengan",formTK.lila_cm],["Lingkar kepala",formTK.lk_cm]] as const){
      if(nilai&&(!Number.isFinite(Number(nilai))||Number(nilai)<=0))return showToast(`${label} harus lebih dari 0.`,false);
    }
    const anak=anakList.find(a=>a.id===formTK.anak_id)!;
    if(!formTK.tanggal||Number.isNaN(Date.parse(formTK.tanggal))||new Date(formTK.tanggal)>new Date())return showToast("Tanggal timbang tidak masuk akal.",false);
    if(formTK.tanggal<anak.tgl_lahir)return showToast("Tanggal timbang sebelum anak lahir.",false);
    if(!editTKId&&tkList.some(t=>t.anak_id===formTK.anak_id&&String(t.tanggal).slice(0,10)===formTK.tanggal)&&!confirm(`${anak.nama} sudah ditimbang pada ${fmtTgl(formTK.tanggal)}. Tetap simpan timbangan kedua hari yang sama?`))return;
    setLoading(true);
    const gz=statusGiziWHO(bb,anak.tgl_lahir,formTK.tb_cm?Number(formTK.tb_cm):null,anak.jenis_kelamin,formTK.tanggal);
    const payloadTK={
      anak_id:formTK.anak_id,tanggal:formTK.tanggal,
      bb_kg:bb, tb_cm:formTK.tb_cm?Number(formTK.tb_cm):null,
      lila_cm:formTK.lila_cm?Number(formTK.lila_cm):null, lk_cm:formTK.lk_cm?Number(formTK.lk_cm):null,
      catatan:formTK.catatan||null,status_gizi:gz.status,
    };
    if(editTKId){
      // Ubah timbangan: tanpa poin baru.
      const {error}=await supabase.from("tumbuh_kembang").update(payloadTK).eq("id",editTKId);
      if(error){showToast(`Gagal mengubah timbangan: ${error.message}`,false);setLoading(false);return;}
      showToast(`Timbangan diubah! Status: ${gz.label}`);
      setEditTKId(null);
      setFormTK({...formTK,bb_kg:"",tb_cm:"",lila_cm:"",lk_cm:"",catatan:""});
      setLoading(false);fetchAll();
      return;
    }
    // Input manual lewat API admin: poin posyandu dedupe kanonis di
    // server (sekali per orang per hari WIB, sama dengan kiosk/scan).
    try {
      const res = await fetch("/api/posyandu/timbangan-admin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadTK),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) { showToast(`${data.error || "Gagal menyimpan timbangan."}`, false); setLoading(false); return; }
      showToast(`${data.msg}`);
      if (gz.status==="buruk"||gz.status==="kurang")
        setTimeout(()=>showToast(`${anak.nama} — ${gz.label}! Segera rujuk ke bidan!`,false),600);
    } catch { showToast("Gagal menghubungi server timbangan.", false); setLoading(false); return; }
    setFormTK({...formTK,bb_kg:"",tb_cm:"",lila_cm:"",lk_cm:"",catatan:""});
    setLoading(false);fetchAll();
  }


  async function lengkapiImunisasi(){
    setLoading(true);let ditambah=0;
    for(const a of anakList){
      const kurang=jadwalYangKurang(imunList.filter(i=>i.anak_id===a.id).map(i=>i.jenis));
      if(!kurang.length)continue;
      const rows=kurang.map(j=>({anak_id:a.id,jenis:j.jenis,tanggal_jadwal:tglDariUsia(a.tgl_lahir,j.usia_bulan),status:"belum"}));
      const {error}=await supabase.from("imunisasi").insert(rows);
      if(error){showToast(`Gagal melengkapi imunisasi ${a.nama}: ${error.message}`,false);setLoading(false);return;}
      ditambah+=rows.length;
    }
    showToast(ditambah?`Jadwal imunisasi dilengkapi: ${ditambah} baris PCV/Rotavirus/IPV/lainnya ditambahkan.`:"Semua jadwal imunisasi anak sudah lengkap.");
    setLoading(false);fetchAll();
  }
  async function simpanLayanan(){
    if(!formLayanan.tanggal)return showToast("Tanggal layanan wajib diisi.",false);
    if(formLayanan.tanggal>hariIniWib())return showToast("Tanggal layanan tidak boleh di masa depan.",false);
    const anak=anakList.find(a=>a.id===formLayanan.anak_id);
    if(!anak&&!formLayanan.kk_id)return showToast("Pilih anak atau ibunya dulu, agar layanan tidak yatim.",false);
    const payload={tanggal:formLayanan.tanggal,jenis:formLayanan.jenis,anak_id:formLayanan.anak_id||null,kk_id:anak?.kk_id||formLayanan.kk_id||null,catatan:formLayanan.catatan||null};
    const {data,error}=await supabase.from("layanan_posyandu").insert(payload).select("id").single();
    if(error)return showToast(`Gagal menyimpan layanan: ${error.message}. Hubungi Admin Utama bila ini berulang.`,false);
    const catatanWa=await kirimLaporanWa({anak_id:payload.anak_id||undefined,kk_id:payload.kk_id||undefined,kunci:`layanan:${data.id}`,tanggal:formLayanan.tanggal});
    showToast(`Layanan ${labelLayananPosyandu(formLayanan.jenis)} tercatat.${catatanWa}`);
    setFormLayanan({...formLayanan,catatan:""});fetchAll();
  }
  async function simpanRujukan(){
    if(!formRujukan.anak_id||!formRujukan.alasan.trim())return showToast("Pilih anak dan isi alasan rujukan.",false);
    if(formRujukan.tanggal>hariIniWib())return showToast("Tanggal rujukan tidak boleh di masa depan.",false);
    const {data,error}=await supabase.from("rujukan_posyandu").insert({...formRujukan,alasan:formRujukan.alasan.trim(),status:"dirujuk"}).select("id").single();
    if(error)return showToast(`Gagal menyimpan rujukan: ${error.message}. Hubungi Admin Utama bila ini berulang.`,false);
    const catatanWa=await kirimLaporanWa({anak_id:formRujukan.anak_id,kunci:`rujukan:${data.id}`,tanggal:formRujukan.tanggal});
    showToast(`Rujukan tercatat. Pantau tindak lanjutnya di tab Layanan.${catatanWa}`);
    setFormRujukan({...formRujukan,alasan:"",catatan:""});fetchAll();
  }
  async function ubahStatusRujukan(r:any,status:string){
    const tindak=status==="selesai"?(prompt("Tindak lanjut rujukan ini?")||""):"";
    const {error}=await supabase.from("rujukan_posyandu").update({status,tindak_lanjut:tindak||r.tindak_lanjut||null,updated_at:new Date().toISOString()}).eq("id",r.id);
    if(error)return showToast(`Gagal mengubah rujukan: ${error.message}`,false);
    showToast("Status rujukan diperbarui.");fetchAll();
  }
  async function hapusLayanan(l:any){
    if(!confirm(`Hapus catatan layanan ${labelLayananPosyandu(l.jenis)} ${fmtTgl(l.tanggal)}?`))return;
    const {error}=await supabase.from("layanan_posyandu").delete().eq("id",l.id);
    if(error)return showToast(`Gagal menghapus layanan: ${error.message}`,false);
    showToast("Catatan layanan dihapus.");fetchAll();
  }
  async function hapusRujukan(r:any){
    if(!confirm("Hapus catatan rujukan ini? Tindak lanjutnya ikut hilang."))return;
    const {error}=await supabase.from("rujukan_posyandu").delete().eq("id",r.id);
    if(error)return showToast(`Gagal menghapus rujukan: ${error.message}`,false);
    showToast("Catatan rujukan dihapus.");fetchAll();
  }
  async function hapusJadwal(j:any){
    if(!confirm(`Hapus jadwal Posyandu ${fmtTgl(j.tanggal)}? Pengingat WA jadwal ini tidak akan terkirim.`))return;
    const {error}=await supabase.from("kegiatan").delete().eq("id",j.id);
    if(error)return showToast(`Gagal menghapus jadwal: ${error.message}`,false);
    showToast("Jadwal Posyandu dihapus.");fetchAll();
  }
  async function simpanJadwalPosyandu(){
    if(!formJadwal.tanggal)return showToast("Tanggal jadwal Posyandu wajib diisi.",false);
    const {error}=await supabase.from("kegiatan").insert({judul:"Posyandu Ciburial",deskripsi:"Timbang, imunisasi, vitamin A, dan konseling tumbuh kembang.",tanggal:formJadwal.tanggal,jam_mulai:formJadwal.jam_mulai,jam_selesai:formJadwal.jam_selesai,lokasi:formJadwal.lokasi,kategori:"kesehatan"});
    if(error)return showToast(`Gagal menyimpan jadwal: ${error.message}`,false);
    showToast("Jadwal Posyandu tersimpan dan tampil di halaman ibu. Pengingat WA H-1 berjalan otomatis.");
    setFormJadwal({...formJadwal,tanggal:""});fetchAll();
  }
  async function kirimPengingatSekarang(){
    setLoading(true);
    try{
      const res=await fetch("/api/pengingat-wa",{method:"POST"});
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!data.ok)showToast(data.error||"Pengingat gagal dijalankan.",false);
      else{
        const total=(data.ringkasan||[]).reduce((a:number,r:any)=>a+(r.terkirim||0),0);
        const logBelum=(data.ringkasan||[]).some((r:any)=>r.logBelumAda);
        showToast(`Pengingat selesai: ${total} WA terkirim.${logBelum?" Catatan pengingat belum siap; hubungi Admin Utama.":""}`,!logBelum);
      }
    }catch{showToast("Koneksi ke server gagal.",false);}
    setLoading(false);
  }

  async function nfcAbsensi(nfcId:string){
    // Pencarian kartu + poin kehadiran di server (hash NFC), browser
    // admin tidak lagi memegang/mencocokkan UID polos.
    try {
      const res = await fetch("/api/posyandu/verifikasi", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: nfcId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return showToast(`${data.error || "Kartu tidak terdaftar!"}`, false);
      const namaAnak = (data.anak || []).map((a:any)=>a.nama).join(", ");
      setLastScan({nama:data.ibu.nama,namaAnak:namaAnak||"belum ada anak terdaftar",poin:data.poin||0,anak:(data.anak||[]).map((a:any)=>({id:a.id,nama:a.nama}))});
      if (!namaAnak) showToast(`Ibu ${data.ibu.nama} terverifikasi, tetapi belum mendaftarkan sekecilnya${data.poin?` (+${data.poin} poin kehadiran)`:""}`, false);
      else if (data.poin_dipause) showToast(`Selamat datang ibu ${data.ibu.nama}! Kehadiran tercatat.`);
      else if (data.poin > 0) showToast(`Selamat datang ibu ${data.ibu.nama}! +${data.poin} poin `);
      else showToast(`Selamat datang ibu ${data.ibu.nama}! Poin posyandu hari ini sudah diterima.`);
      fetchAll();
    } catch { showToast("Gagal menghubungi server verifikasi.", false); }
  }
  async function startNFC(){
    if(!("NDEFReader" in window))return showToast("Pakai Chrome Android + aktifkan NFC dulu ya bunda!",false);
    try{
      const ndef=new (window as any).NDEFReader();
      nfcRef.current=ndef;await ndef.scan();setScanning(true);
      showToast("NFC siap! Silakan ibu tempelkan kartu sehat...");
      ndef.addEventListener("reading",({serialNumber}:any)=>nfcAbsensi(serialNumber));
    }catch(e:any){showToast(`Gagal: ${e?.message||"Error"}`,false);setScanning(false);}
  }
  function stopNFC(){
    try{nfcRef.current?.stop?.();}catch{}
    setScanning(false);setLastScan(null);
    showToast("Pemindai NFC dimatikan");
  }

  async function updateImunisasi(im:Imunisasi){
    const tanggal=tanggalVaksin||hariIniWib();
    if(tanggal>hariIniWib())return showToast("Tanggal pemberian vaksin tidak boleh di masa depan.",false);
    const anak=anakList.find(a=>a.id===im.anak_id);
    if(anak&&tanggal<anak.tgl_lahir)return showToast("Tanggal pemberian vaksin sebelum anak lahir.",false);
    const {error}=await supabase.from("imunisasi").update({tanggal_realisasi:tanggal,status:"sudah"}).eq("id",im.id);
    if(error)return showToast(`Gagal mencatat vaksin: ${error.message}`,false);
    const catatanWa=await kirimLaporanWa({anak_id:im.anak_id,kunci:`imunisasi:${im.id}:${tanggal}`,tanggal});
    showToast(`Vaksin masuk, Si Kecil kuat!${catatanWa}`);fetchAll();
  }
  async function tandaiTerlewat(id:string){
    const {error}=await supabase.from("imunisasi").update({status:"terlewat"}).eq("id",id);
    if(error)return showToast(`Gagal menandai terlewat: ${error.message}`,false);
    showToast("Vaksin ditandai terlewat");fetchAll();
  }
  async function batalkanImunisasi(im:Imunisasi){
    if(!confirm(`Batalkan catatan vaksin ${im.jenis}? Statusnya kembali "belum" dan tanggal pemberian dihapus.`))return;
    const {error}=await supabase.from("imunisasi").update({status:"belum",tanggal_realisasi:null}).eq("id",im.id);
    if(error)return showToast(`Gagal membatalkan: ${error.message}`,false);
    showToast("Catatan vaksin dibatalkan, kembali terjadwal.");fetchAll();
  }
  async function hapusTK(tk:TK){
    if(!confirm(`Hapus catatan timbangan ${fmtTgl(tk.tanggal)} (${tk.bb_kg} kg)? Poin yang diberikan catatan ini ditarik dari penerima aslinya.`))return;
    try {
      const res = await fetch("/api/posyandu/timbangan-admin", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tk.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return showToast(`${data.error || "Gagal menghapus timbangan."}`, false);
      if(editTKId===tk.id)setEditTKId(null);
      showToast(`${data.msg}`);fetchAll();
    } catch { showToast("Gagal menghubungi server timbangan.", false); }
  }
  async function hapusSemuaTK(){
    if(!tkList.length)return showToast("Data timbangan sudah bersih.");
    if(!confirm(`Hapus SEMUA ${tkList.length} catatan timbangan anak? Data anak dan imunisasi tetap, yang hilang hanya timbangannya.`))return;
    if(prompt('Ketik HAPUS SEMUA TIMBANGAN untuk memastikan:')!=="HAPUS SEMUA TIMBANGAN")return showToast("Dibatalkan, konfirmasi tidak cocok.",false);
    try{
      const res=await fetch("/api/posyandu/timbangan-admin",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({semua:true,konfirmasi:"HAPUS SEMUA TIMBANGAN"})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!data.ok)return showToast(`${data.error||"Gagal menghapus semua timbangan."}`,false);
      setEditTKId(null);showToast(`${data.msg}`);fetchAll();
    }catch{showToast("Gagal menghubungi server timbangan.",false);}
  }
  function mulaiUbahTK(tk:TK){
    setEditTKId(tk.id);
    setFormTK({anak_id:tk.anak_id,tanggal:tk.tanggal,bb_kg:String(tk.bb_kg),tb_cm:tk.tb_cm?String(tk.tb_cm):"",lila_cm:tk.lila_cm?String(tk.lila_cm):"",lk_cm:tk.lk_cm?String(tk.lk_cm):"",catatan:tk.catatan||""});
    setTab("input");
    window.scrollTo({top:0,behavior:"smooth"});
  }

  const activeTK=tkList.filter(t=>t.anak_id===activeAnak?.id);
  const activeImun=imunList.filter(i=>i.anak_id===activeAnak?.id);
  const penilaianAnak=(a:Anak)=>{const last=tkList.filter(t=>t.anak_id===a.id)[0];return last?statusGiziWHO(last.bb_kg,a.tgl_lahir,last.tb_cm,a.jenis_kelamin,last.tanggal):null;};
  const duaTAnak=(a:Anak)=>deteksiDuaT(tkList.filter(t=>t.anak_id===a.id).map(t=>({tanggal:String(t.tanggal).slice(0,10),bb_kg:Number(t.bb_kg)})));
  const anakAlertIds=new Set(anakList.filter(a=>{const gz=penilaianAnak(a);return (gz&&(gz.perluRujukan||gz.stunting))||duaTAnak(a).duaT;}).map(a=>a.id));
  const bulanIni=hariIniWib().slice(0,7);
  const lulus=(a:Anak)=>hitungUmurBulan(a.tgl_lahir)>60;
  const anakTampil=anakList.filter(a=>{
    const q=cariAnak.trim().toLowerCase();
    if(q&&!`${a.nama} ${a.nama_ibu}`.toLowerCase().includes(q))return false;
    if(filterRt&&String(kkList.find(k=>k.id===a.kk_id)?.rt||"")!==filterRt)return false;
    if(filterStatus==="perhatian"&&!anakAlertIds.has(a.id))return false;
    if(filterStatus==="belum_timbang"&&(lulus(a)||tkList.some(t=>t.anak_id===a.id&&String(t.tanggal).slice(0,7)===bulanIni)))return false;
    if(filterStatus==="lulus"&&!lulus(a))return false;
    if(filterStatus==="aktif"&&lulus(a))return false;
    return true;
  });
  const ringkasHariIni={
    timbang:new Set(tkList.filter(t=>String(t.tanggal).slice(0,10)===hariIniWib()).map(t=>t.anak_id)).size,
    vaksin:imunList.filter(i=>i.status==="sudah"&&String(i.tanggal_realisasi||"").slice(0,10)===hariIniWib()).length,
    layanan:layananList.filter(l=>String(l.tanggal).slice(0,10)===hariIniWib()).length,
  };
  const anakAlert=anakList.filter(a=>{const gz=penilaianAnak(a);return (gz&&(gz.perluRujukan||gz.stunting))||duaTAnak(a).duaT;});
  // Termasuk yang SUDAH lewat jatuh tempo (diff negatif) — dulu terlewat
  // tidak pernah muncul karena syarat diff>=0.
  const imunJatuhTempo=imunList.filter(im=>{if(im.status!=="belum"||!im.tanggal_jadwal)return false;const diff=(new Date(im.tanggal_jadwal+"T00:00:00").getTime()-new Date(new Date().toISOString().split("T")[0]+"T00:00:00").getTime())/(1000*60*60*24);return diff<=30;}).sort((a,b)=>a.tanggal_jadwal.localeCompare(b.tanggal_jadwal));

  return(
    <div className="admin-page" style={{ minHeight: "100vh", background:"var(--warna-latar)", color:"var(--warna-teks)" }}>
      {toast.msg&&<div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:toast.ok?"var(--warna-utama-pekat)":"var(--warna-bahaya)",color:"white",padding:"12px 24px",borderRadius:99,zIndex:999,fontSize:15.5,fontWeight:700,boxShadow:"0 10px 25px rgba(23,61,41,0.3)",width:"max-content",maxWidth:"calc(100vw - 32px)",textAlign:"center",lineHeight:1.45}}>{toast.msg}</div>}

      <header style={{background:"var(--warna-utama-pekat)",color:"#FFFDF8",padding:"22px 20px 44px",borderBottomLeftRadius:24,borderBottomRightRadius:24,marginBottom:-28}}>
        <div style={{fontSize:12.5,fontWeight:800,letterSpacing:"0.14em",color:"var(--warna-aksi-terang)",marginBottom:6}}>ADMIN KADER · CIBURIAL ECO DIGITAL</div>
        <h1 style={{margin:"0 0 6px",fontSize:27.5,fontWeight:800,letterSpacing:"-0.01em"}}>Posyandu</h1>
        <p style={{margin:0,color:"rgba(255,253,248,0.85)",fontSize:15.5,maxWidth:480,lineHeight:1.55}}>Timbang, imunisasi, layanan, rujukan, dan laporan bulanan dalam satu tempat.</p>
      </header>

      <div style={{maxWidth:1000,margin:"0 auto",padding:"0 16px 40px",position:"relative",zIndex:10}}>
        
        <div style={{display:"flex",gap:8,overflowX:"auto",padding:"4px 2px 16px",scrollbarWidth:"none",position:"sticky",top:0,zIndex:20,background:"var(--warna-latar)"}}>
          {(["daftar","scan","input","imunisasi","layanan","laporan"] as const).map(t=>(
            <button key={t} onClick={()=>setTab(t)} className="btn-heroic" style={{}}>
              {{daftar:"Buku Balita",scan:"Pindai Kartu",input:"Timbangan",imunisasi:"Vaksin",layanan:"Layanan & Rujukan",laporan:"Laporan Bulanan"}[t]}
              {t==="scan"&&scanning&&<span style={{width:10,height:10,background:"var(--warna-aksi)",borderRadius:"50%",animation:"pulse 1s infinite"}}/>}
              {t==="imunisasi"&&imunJatuhTempo.length>0&&<span style={{background:"var(--warna-bahaya)",color:"white",borderRadius:"50%",width:20,height:20,fontSize:12.5,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800}}>{imunJatuhTempo.length}</span>}
            </button>
          ))}
        </div>

        {anakAlert.length>0&&(
          <div style={{background:"var(--warna-bahaya-latar)",border:"1px solid #EBC9BC",borderRadius:16,padding:"14px 16px",marginBottom:20,display:"flex",alignItems:"center",gap:16,boxShadow:"0 4px 12px rgba(254,202,202,0.5)"}}>
            <span style={{fontSize:29.5}}>🚨</span>
            <div>
              <div style={{fontSize:16.5,color:"#8B2020",fontWeight:800,marginBottom:4}}>Tindakan Medis Diperlukan!</div>
              <div style={{fontSize:15.5,color:"#0E4D2E",fontWeight:600}}>{anakAlert.map(a=>{const gz=penilaianAnak(a);return `${a.nama}${gz?.stunting?" (stunting)":""}${duaTAnak(a).duaT?" (2T)":""}`;}).join(", ")} — pertimbangkan rujukan ke bidan/Puskesmas.</div>
            </div>
          </div>
        )}

        {/* ── NFC SCAN ── */}
        {tab==="scan"&&(
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(320px,100%),1fr))",gap:24}}>
            <div className="card-heroic">
              <div style={{width:64,height:64,background:"#E4F2E6",borderRadius:20,display:"flex",alignItems:"center",justifyContent:"center",fontSize:33.5,margin:"0 auto 20px"}}></div>
              <h3 style={{margin:"0 0 8px",color:"#16211B",fontSize:23.5,fontWeight:900}}>Verifikasi Kehadiran Bunda</h3>
              <p style={{fontSize:15.5,color:"#4E5B52",margin:"0 0 32px",lineHeight:1.6}}>Sentuhkan e-KTP ke belakang layar untuk absensi kehadiran ibu.</p>
              
              <div style={{margin:"0 auto 18px"}}>
                <AnimasiTempelKartu scanning={scanning} berhasil={!!lastScan} label="Posyandu" />
              </div>
              <div style={{fontSize:14.5,fontWeight:600,color:scanning?"var(--warna-aksi)":"var(--warna-teks-samar)",marginBottom:20,textAlign:"center"}}>
                {scanning?"Tempelkan e-KTP ke belakang HP…":"Pemindai NFC belum aktif"}
              </div>
              
              {lastScan&&(
                <div style={{background:"#E7F1E9",border:"2px solid #BFE6CC",borderRadius:20,padding:"16px",marginBottom:20,textAlign:"left"}}>
                  <div style={{fontWeight:800,fontSize:17.5,color:"#1C3A2B",marginBottom:4}}>Halo, Ibu {lastScan.nama}!</div>
                  <div style={{fontSize:14.5,color:"#1E6B3C",fontWeight:600}}>Data Sekecil: {lastScan.namaAnak}</div>
                  <div style={{fontSize:16.5,color:"#2E7D4F",fontWeight:900,marginTop:8}}>{lastScan.poin>0?`+ ${lastScan.poin} Poin Sehat `:"Kehadiran tercatat"}</div>
                  {lastScan.anak.length>0&&<div style={{display:"flex",flexDirection:"column",gap:8,marginTop:14}}>
                    {lastScan.anak.map(a=>(
                      <div key={a.id} style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
                        <span style={{fontWeight:800,color:"#16211B",flex:1,minWidth:120}}>{a.nama}</span>
                        <button onClick={()=>{setFormTK({...formTK,anak_id:a.id,tanggal:hariIniWib()});setTab("input");}} style={{minHeight:44,padding:"0 16px",borderRadius:10,border:"none",background:"#178A4C",color:"white",fontWeight:800,cursor:"pointer"}}>Timbang</button>
                        <button onClick={()=>{setActiveAnak(anakList.find(x=>x.id===a.id)||null);setTab("imunisasi");}} style={{minHeight:44,padding:"0 16px",borderRadius:10,border:"2px solid #E3DCCF",background:"white",color:"#4E5B52",fontWeight:800,cursor:"pointer"}}>Vaksin</button>
                      </div>
                    ))}
                  </div>}
                </div>
              )}
              <button 
                onClick={scanning?stopNFC:startNFC} 
                style={{width:"100%",background:scanning?"var(--warna-sukses-latar)":"var(--warna-aksi)",color:scanning?"var(--warna-aksi)":"white",border:scanning?"1px solid var(--warna-garis)":"none",borderRadius:16,padding:"16px",fontSize:17.5,fontWeight:800,cursor:"pointer",boxShadow:"var(--bayangan-kartu)"}}
              >
                {scanning?"Berhenti Memindai":"Aktifkan Pemindai Kartu"}
              </button>
            </div>
          </div>
        )}

        {/* ── DAFTAR ANAK ── */}
        {tab==="daftar"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
              <h3 style={{margin:0,fontSize:21.5,fontWeight:900,color:"#16211B"}}>Buku KIA Balita <span style={{color:"#178A4C"}}>({anakList.length})</span></h3>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <button onClick={()=>unduhCsv("posyandu-ciburial.csv",[["Nama Anak","Tanggal Lahir","Umur","Nama Ibu","Kepala Keluarga","RT","Timbangan Terakhir (kg)","Tanggal Timbang Terakhir","Vaksin Selesai","Total Jadwal Vaksin"],...anakList.map(a=>{const last=tkList.filter(t=>t.anak_id===a.id)[0];const kk=kkList.find(k=>k.id===a.kk_id);return [a.nama,a.tgl_lahir,hitungUmurLabel(a.tgl_lahir),a.nama_ibu,kk?.kepala_keluarga||"",kk?.rt||"",last?last.bb_kg:"",last?last.tanggal:"",imunList.filter(i=>i.anak_id===a.id&&i.status==="sudah").length,imunList.filter(i=>i.anak_id===a.id).length];})])}
                  style={{background:"white",color:"#0E4D2E",border:"1.5px solid #7FC79B",borderRadius:16,padding:"0 16px",minHeight:44,fontSize:15.5,fontWeight:800,cursor:"pointer"}}>
                  Unduh CSV
                </button>
                <button onClick={()=>{setShowFormAnak(!showFormAnak);if(showFormAnak)setEditAnakId(null);}} style={{background:"white",color:"#178A4C",border:"none",borderRadius:16,padding:"12px 20px",minHeight:44,fontSize:15.5,fontWeight:800,cursor:"pointer",boxShadow:"0 4px 12px rgba(23,61,41,0.15)"}}>
                  {showFormAnak?"✕ Tutup Pendaftaran":"+ Daftarkan Biodata"}
                </button>
              </div>
            </div>
            
            {balitaBelumTerdaftar.length>0&&(
              <div style={{background:"#F7EEDD",border:"2px solid #F7EEDD",borderRadius:20,padding:"16px 20px",marginBottom:24}}>
                <div style={{fontSize:16.5,color:"#66543F",fontWeight:800,marginBottom:4}}>Balita dari Data Warga belum terdaftar Posyandu ({balitaBelumTerdaftar.length})</div>
                <div style={{fontSize:14.5,color:"#8A6219",fontWeight:600,marginBottom:12}}>Daftarkan supaya jadwal imunisasinya dibuat otomatis.</div>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {balitaBelumTerdaftar.map((b:any)=>(
                    <div key={b.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,background:"white",borderRadius:12,padding:"10px 14px",flexWrap:"wrap"}}>
                      <span style={{fontSize:15.5,fontWeight:700,color:"#16211B"}}>{b.nama} <span style={{color:"#6E7A70",fontWeight:600}}>· {hitungUmurLabel(b.tgl_lahir)} · KK {kkList.find(k=>k.id===b.kk_id)?.kepala_keluarga||"-"}</span></span>
                      <button onClick={()=>daftarkanBalitaWarga(b)} disabled={loading} style={{minHeight:44,padding:"0 16px",borderRadius:10,border:"none",background:"#178A4C",color:"white",fontWeight:800,cursor:loading?"not-allowed":"pointer"}}>+ Daftarkan + Jadwal Vaksin</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showFormAnak&&(
              <div style={{background:"white",borderRadius:16,padding:20,boxShadow:"0 4px 16px rgba(23,61,41,0.06)",marginBottom:24,border:"1px solid #E4F2E6"}}>
                <h4 style={{margin:"0 0 24px",fontSize:19.5,fontWeight:900,color:"#16211B",display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:25.5}}>🍼</span> {editAnakId?"Ubah Data Sang Buah Hati":"Daftarkan Sang Buah Hati"}</h4>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(240px,100%),1fr))",gap:16}}>
                  <div><label style={LS}>Kepala Keluarga *</label><select value={formAnak.kk_id} onChange={e=>setFormAnak({...formAnak,kk_id:e.target.value})} style={IS}><option value="">-- Pilih KK --</option>{kkList.map(k=><option key={k.id} value={k.id}>{k.kepala_keluarga} (RT {k.rt})</option>)}</select></div>
                  <div><label style={LS}>Nama Buah Hati *</label><input value={formAnak.nama} onChange={e=>setFormAnak({...formAnak,nama:e.target.value})} placeholder="Ketik nama lengkap..." style={IS}/></div>
                  <div><label style={LS}>Nama Ibu Panggilan</label><input value={formAnak.nama_ibu} onChange={e=>setFormAnak({...formAnak,nama_ibu:e.target.value})} placeholder="Cth: Ibu Anis" style={IS}/></div>
                  <div><label style={LS}>WhatsApp Bunda</label><input value={formAnak.no_wa_ibu} onChange={e=>setFormAnak({...formAnak,no_wa_ibu:e.target.value})} placeholder="08xxxxxxxxxx" style={IS}/></div>
                  <div><label style={LS}>Tanggal Lahir *</label><input type="date" value={formAnak.tgl_lahir} onChange={e=>setFormAnak({...formAnak,tgl_lahir:e.target.value})} style={IS}/></div>
                  <div><label style={LS}>Jenis Kelamin</label><div style={{display:"flex",gap:8}}>{[{v:"L",l:"Jagoan"},{v:"P",l:"Putri"}].map(({v,l})=><button key={v} onClick={()=>setFormAnak({...formAnak,jenis_kelamin:v})} style={{flex:1,padding:"10px",borderRadius:12,border:`2px solid ${formAnak.jenis_kelamin===v?"#178A4C":"#E3DCCF"}`,cursor:"pointer",background:formAnak.jenis_kelamin===v?"#E4F2E6":"#FAF7F1",color:formAnak.jenis_kelamin===v?"#178A4C":"#4E5B52",fontSize:14.5,fontWeight:800}}>{l}</button>)}</div></div>
                </div>
                <div style={{marginTop:16,padding:"12px 16px",background:"#E7F1E9",borderRadius:12,fontSize:14.5,color:"#1E6B3C",fontWeight:600,display:"flex",alignItems:"center",gap:10}}>
                  <span>📌</span> Jadwal imunisasi lengkap otomatis dibuat, termasuk PCV, Rotavirus, dan IPV.
                </div>
                <div style={{display:"flex",gap:12,marginTop:24}}>
                  <button onClick={simpanAnak} disabled={loading} style={{flex:1,background:"var(--warna-utama-pekat)",color:"white",border:"none",borderRadius:16,padding:"16px",minHeight:44,fontSize:16.5,fontWeight:800,cursor:loading?"not-allowed":"pointer",boxShadow:"none"}}>{loading?"Menyiapkan Berkas...":editAnakId?"Simpan Perubahan":"Simpan Data Anak"}</button>
                  <button onClick={()=>{setShowFormAnak(false);setEditAnakId(null);}} style={{padding:"16px 24px",minHeight:44,background:"white",border:"2px solid #E3DCCF",borderRadius:16,fontSize:16.5,fontWeight:800,color:"#4E5B52",cursor:"pointer"}}>Batalkan</button>
                </div>
              </div>
            )}
            
            <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16}}>
              {[`Ditimbang hari ini: ${ringkasHariIni.timbang} anak`,`Vaksin hari ini: ${ringkasHariIni.vaksin}`,`Layanan hari ini: ${ringkasHariIni.layanan}`].map(t=>(
                <span key={t} style={{background:"#E7F1E9",color:"#1E6B3C",borderRadius:99,padding:"8px 14px",fontSize:14.5,fontWeight:800}}>{t}</span>
              ))}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(200px,100%),1fr))",gap:12,marginBottom:20}}>
              <input value={cariAnak} onChange={e=>setCariAnak(e.target.value)} placeholder="Cari nama anak / ibu..." style={{...IS,background:"white"}}/>
              <select value={filterRt} onChange={e=>setFilterRt(e.target.value)} style={{...IS,background:"white"}}>
                <option value="">Semua RT</option>
                {[...new Set(kkList.map(k=>String(k.rt||"")).filter(Boolean))].sort().map(rt=><option key={rt} value={rt}>RT {rt}</option>)}
              </select>
              <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} style={{...IS,background:"white"}}>
                <option value="semua">Semua anak</option>
                <option value="aktif">Aktif (≤5 tahun)</option>
                <option value="perhatian">Perlu perhatian (gizi/2T)</option>
                <option value="belum_timbang">Belum ditimbang bulan ini</option>
                <option value="lulus">Lulus (&gt;5 tahun)</option>
              </select>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(330px,100%),1fr))",gap:24,alignItems:"start"}}>
              
              <div style={{display:"flex",flexDirection:"column",gap:16}}>
                {anakTampil.length===0?<div style={{background:"white",borderRadius:16,padding:40,textAlign:"center",color:"#6E7A70",border:"2px dashed #E3DCCF"}}><div style={{fontSize:49.5,marginBottom:12}}></div>{anakList.length===0?"Belum ada sekecil yang tercatat.":"Tidak ada anak yang cocok dengan pencarian/filter."}</div>
                :anakTampil.map((a)=>{
                  const last=tkList.filter(t=>t.anak_id===a.id)[0];
                  const gz=last?statusGiziWHO(last.bb_kg,a.tgl_lahir,last.tb_cm,a.jenis_kelamin,last.tanggal):null;
                  const sudah=imunList.filter(im=>im.anak_id===a.id&&im.status==="sudah").length;
                  const total=imunList.filter(im=>im.anak_id===a.id).length;
                  const isActive = activeAnak?.id===a.id;
                  
                  return(
                    <div key={a.id} onClick={()=>setActiveAnak(isActive?null:a)} style={{padding:"20px",borderRadius:20,border:`2px solid ${isActive?"#7FC79B":"white"}`,background:"white",cursor:"pointer",boxShadow:isActive?"0 12px 30px rgba(23,61,41,0.15)":"0 4px 12px rgba(0,0,0,0.03)",display:"flex",alignItems:"flex-start",gap:16,transition:"all 0.2s"}}>
                      <div style={{width:48,height:48,borderRadius:16,background:a.jenis_kelamin==="L"?"#E7EDF0":"#E4F2E6",display:"flex",alignItems:"center",justifyContent:"center",fontSize:25.5,flexShrink:0,boxShadow:a.jenis_kelamin==="L"?"0 4px 12px rgba(45,90,64,0.15)":"0 4px 12px rgba(236,72,153,0.15)"}}>
                        {a.jenis_kelamin==="L"?"":""}
                      </div>
                      <div style={{flex:1}}>
                        <div style={{fontWeight:900,fontSize:17.5,color:"#16211B",marginBottom:4}}>{a.nama}</div>
                        <div style={{fontSize:14.5,color:"#4E5B52",fontWeight:600}}>{hitungUmurLabel(a.tgl_lahir)} • Bunda {a.nama_ibu}</div>
                        <div style={{fontSize:13.5,color:"#6E7A70",fontWeight:700,marginTop:8}}>Vaksinasi {sudah}/{total} · RT {kkList.find(k=>k.id===a.kk_id)?.rt||"-"}{a.no_wa_ibu?" · WA ibu ✓":" · WA ibu belum ada"}{lulus(a)?" · Lulus":""}</div>
                      </div>
                      {gz&&<div style={{background:gz.color,color:"white",borderRadius:99,padding:"6px 12px",fontSize:12.5,fontWeight:800,boxShadow:`0 4px 10px ${gz.color}40`,whiteSpace:"nowrap"}}>{gz.status.toUpperCase()}</div>}
                    </div>
                  );
                })}
              </div>
              
              {activeAnak&&(
                <div style={{animation:"fadeIn 0.3s ease-out"}}>
                  <div style={{background:"white",borderRadius:18,padding:"18px 20px",marginBottom:24,boxShadow:"0 4px 16px rgba(23,61,41,0.06)",border:"1px solid #E4F2E6",position:"relative",overflow:"hidden"}}>
                    <div style={{position:"absolute",top:0,left:0,bottom:0,width:8,background:"#178A4C"}}/>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                      <div>
                        <div style={{fontWeight:900,fontSize:25.5,color:"#16211B",letterSpacing:"-0.02em",marginBottom:6}}>{activeAnak.nama}</div>
                        <div style={{fontSize:15.5,color:"#4E5B52",fontWeight:600,display:"flex",gap:12,alignItems:"center"}}>
                          <span style={{background:"#F1ECE1",padding:"4px 10px",borderRadius:8}}>{hitungUmurLabel(activeAnak.tgl_lahir)}</span>
                          <span>Bunda: <b>{activeAnak.nama_ibu}</b></span>
                        </div>
                      </div>
                      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                        <button onClick={()=>mulaiUbahAnak(activeAnak)} style={{background:"#E4F2E6",border:"none",borderRadius:12,padding:"10px 16px",minHeight:44,color:"#B23A2A",cursor:"pointer",fontSize:15.5,fontWeight:800}}>Ubah Data</button>
                        <button onClick={()=>{setTab("input");setFormTK({...formTK,anak_id:activeAnak.id});}} style={{background:"#E4F2E6",border:"none",borderRadius:12,padding:"10px 16px",color:"#B23A2A",cursor:"pointer",fontSize:15.5,fontWeight:800}}>Timbang</button>
                        <button onClick={()=>setTab("imunisasi")} style={{background:"#E4F2E6",border:"none",borderRadius:12,padding:"10px 16px",color:"#B23A2A",cursor:"pointer",fontSize:15.5,fontWeight:800}}>Vaksin</button>
                      </div>
                    </div>
                  </div>
                  
                  <div style={{background:"white",borderRadius:18,padding:"20px 24px",marginBottom:24,border:"1px solid #E3DCCF",fontSize:15.5,fontWeight:600,color:"#4E5B52",lineHeight:1.9}}>
                    {(()=>{const berikut=activeImun.filter(i=>i.status==="belum").sort((x,y)=>String(x.tanggal_jadwal).localeCompare(String(y.tanggal_jadwal)))[0];
                      const lay=layananList.filter(l=>l.anak_id===activeAnak.id).slice(0,3);
                      const ruj=rujukanList.filter(r=>r.anak_id===activeAnak.id&&r.status!=="selesai");
                      return(<>
                        <div>Imunisasi berikutnya: <b style={{color:"#16211B"}}>{berikut?`${JADWAL_IMUNISASI.find(j=>j.jenis===berikut.jenis)?.label||berikut.jenis} · ${fmtTgl(berikut.tanggal_jadwal)}`:"jadwal dasar tuntas"}</b></div>
                        <div>Layanan terakhir: <b style={{color:"#16211B"}}>{lay.length?lay.map(l=>`${labelLayananPosyandu(l.jenis)} (${fmtTgl(l.tanggal)})`).join(", "):"belum ada"}</b></div>
                        {ruj.length>0&&<div style={{color:"#B42318"}}>Rujukan aktif: <b>{ruj.map(r=>`${r.alasan} → ${r.tujuan}`).join("; ")}</b></div>}
                      </>);})()}
                  </div>
                  <div style={{background:"white",borderRadius:18,padding:20,boxShadow:"0 10px 25px rgba(0,0,0,0.03)",border:"1px solid #E3DCCF",marginBottom:24}}>
                    <h4 style={{margin:"0 0 20px",fontSize:16.5,fontWeight:900,color:"#16211B",textTransform:"uppercase",letterSpacing:"0.1em",display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:21.5}}>📈</span> Riwayat Tumbuh Kembang</h4>
                    <GrafikBB data={activeTK} tgl_lahir={activeAnak.tgl_lahir}/>
                  </div>
                  
                  <div style={{background:"white",borderRadius:18,border:"1px solid #E3DCCF",overflow:"hidden",boxShadow:"0 10px 25px rgba(0,0,0,0.03)"}}>
                    <div style={{padding:"20px 24px",borderBottom:"1px solid #F1ECE1",background:"#FAF7F1"}}>
                      <span style={{fontSize:15.5,fontWeight:800,color:"#4E5B52",textTransform:"uppercase",letterSpacing:"0.05em"}}>Log Pencatatan Buku Gizi</span>
                    </div>
                    {activeTK.length===0?<div style={{padding:40,textAlign:"center",color:"#6E7A70",fontSize:15.5,fontWeight:600}}>Buku log masih kosong buntik! 😊</div>
                    :activeTK.map((tk,i)=>{
                      const gz=statusGiziWHO(tk.bb_kg,activeAnak.tgl_lahir,tk.tb_cm,activeAnak.jenis_kelamin,tk.tanggal);
                      return(
                        <div key={tk.id} style={{padding:"16px 24px",borderBottom:i<activeTK.length-1?"1px solid #F1ECE1":"none",display:"flex",alignItems:"center",gap:16}}>
                          <div style={{flex:1}}>
                            <div style={{fontWeight:800,fontSize:16.5,color:"#16211B",marginBottom:4}}>{fmtTgl(tk.tanggal)}</div>
                            <div style={{fontSize:15.5,color:"#4E5B52",fontWeight:600}}>{tk.bb_kg} kg <span style={{color:"#E3DCCF",margin:"0 6px"}}>|</span> {tk.tb_cm||"-"} cm</div>
                          </div>
                          <div style={{background:gz.color,color:"white",borderRadius:99,padding:"6px 14px",fontSize:13.5,fontWeight:800}}>{gz.label}</div>
                          <div style={{display:"flex",gap:6}}>
                            <button onClick={()=>mulaiUbahTK(tk)} style={{minHeight:44,padding:"0 14px",borderRadius:10,border:"1.5px solid #7FC79B",background:"white",color:"#0E4D2E",fontWeight:800,cursor:"pointer"}}>Ubah</button>
                            <button onClick={()=>hapusTK(tk)} style={{minHeight:44,padding:"0 14px",borderRadius:10,border:"1.5px solid #E4F2E6",background:"white",color:"#B23A2A",fontWeight:800,cursor:"pointer"}}>Hapus</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── INPUT ── */}
        {tab==="input"&&(
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(240px,100%),1fr))",gap:24}}>
            <div style={{background:"white",borderRadius:18,padding:20,boxShadow:"0 4px 16px rgba(23,61,41,0.06)",border:"1px solid #E4F2E6"}}>
              <h3 style={{margin:"0 0 8px",fontSize:23.5,fontWeight:900,color:"#16211B",display:"flex",alignItems:"center",gap:12}}>{editTKId?"Ubah Timbangan Balita":"Timbangan Balita"}</h3>
              <p style={{margin:"0 0 28px",fontSize:15.5,color:"#4E5B52",lineHeight:1.6,fontWeight:600}}>Pencatatan angka berat badan akurat. Sesudah disimpan, laporan WA pribadi terkirim ke ibu. Poin Posyandu sedang dipause, saldo lama tetap aman.</p>
              {tkList.length>0&&<button onClick={hapusSemuaTK} style={{minHeight:44,padding:"0 16px",marginBottom:20,borderRadius:10,border:"1.5px solid #E4F2E6",background:"white",color:"#B23A2A",fontWeight:800,cursor:"pointer"}}>Hapus Semua Data Timbangan ({tkList.length})</button>}
              
              <div style={{marginBottom:20}}><label style={LS}>Nama Si Kecil *</label><select value={formTK.anak_id} onChange={e=>setFormTK({...formTK,anak_id:e.target.value})} style={IS}><option value="">-- Coba ketik & pilih anak --</option>{anakList.map(a=><option key={a.id} value={a.id}>{a.nama}</option>)}</select></div>
              
              {formTK.anak_id&&formTK.bb_kg&&(()=>{const anak=anakList.find(a=>a.id===formTK.anak_id);const gz=anak?statusGiziWHO(Number(formTK.bb_kg),anak.tgl_lahir,formTK.tb_cm?Number(formTK.tb_cm):null,anak.jenis_kelamin,formTK.tanggal):null;return gz?<div style={{padding:"12px 16px",background:gz.color+"1A",border:`2px solid ${gz.color}40`,borderRadius:16,marginBottom:20,fontSize:15.5,color:gz.color,fontWeight:800,display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:19.5}}>🔬</span> Analisa Instan: <span style={{marginLeft:"auto"}}>{gz.label}</span></div>:null;})()}
              
              <div style={{marginBottom:20}}><label style={LS}>Tanggal Kontrol</label><input type="date" value={formTK.tanggal} onChange={e=>setFormTK({...formTK,tanggal:e.target.value})} style={IS}/></div>
              
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(240px,100%),1fr))",gap:16,marginBottom:20}}>
                {[{label:"Berat (kg) *",key:"bb_kg",ph:"Contoh: 8.5"},{label:"Tinggi (cm)",key:"tb_cm",ph:"Contoh: 75"},{label:"Lingk. Lengan",key:"lila_cm",ph:"cm"},{label:"Lingk. Kepala",key:"lk_cm",ph:"cm"}].map(f=>(
                  <div key={f.key}><label style={LS}>{f.label}</label><input type="number" value={(formTK as any)[f.key]} onChange={e=>setFormTK({...formTK,[f.key]:e.target.value})} placeholder={f.ph} style={IS}/></div>
                ))}
              </div>
              <div style={{marginBottom:24}}><label style={LS}>Pesan / Keluhan Bunda</label><textarea value={formTK.catatan} onChange={e=>setFormTK({...formTK,catatan:e.target.value})} placeholder="Catatan asupan ASI, MPASI, alergi dsb..." rows={3} style={{...IS,resize:"none"}}/></div>
              <button onClick={simpanTK} disabled={loading} className="btn-heroic" style={{ width:"100%",minHeight:44 }}>{loading?"Menyimpan Riwayat...":editTKId?"Simpan Perubahan Timbangan":"Kunci Data Sekecil"}</button>
              {editTKId&&<button onClick={()=>{setEditTKId(null);setFormTK({...formTK,bb_kg:"",tb_cm:"",lila_cm:"",lk_cm:"",catatan:""});}} style={{width:"100%",marginTop:10,minHeight:44,background:"white",border:"2px solid #E3DCCF",borderRadius:16,fontSize:16.5,fontWeight:800,color:"#4E5B52",cursor:"pointer"}}>Batal Ubah</button>}
            </div>
            
            <div style={{display:"flex",flexDirection:"column",gap:20}}>
              <div style={{background:"#E7F1E9",borderRadius:16,padding:28,border:"2px solid #BFE6CC"}}>
                <h4 style={{margin:"0 0 16px",fontSize:16.5,fontWeight:900,color:"#1C3A2B",textTransform:"uppercase",letterSpacing:"0.05em",display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:21.5}}>📏</span> Indikator Standar WHO</h4>
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  {[{c:"#2E7D4F",l:"Gizi Baik",d:"BB/TB z-score WHO -2 sampai +1."},{c:"#178A4C",l:"Gizi Kurang / Stunting",d:"BB/TB atau TB/U z-score di bawah -2. Dampingi dan pantau."},{c:"#B42318",l:"Gizi Buruk / Stunting Berat",d:"Z-score di bawah -3. Rujuk ke bidan/Puskesmas."},{c:"#B8943F",l:"Gizi Lebih",d:"BB/TB z-score di atas +2. Konseling pola makan."}].map(g=>(
                    <div key={g.l} style={{display:"flex",gap:12,alignItems:"center",background:"white",padding:"12px 16px",borderRadius:16}}>
                      <div style={{width:14,height:14,borderRadius:"50%",background:g.c,flexShrink:0}}/>
                      <div>
                        <div style={{fontSize:15.5,fontWeight:800,color:g.c}}>{g.l}</div>
                        <div style={{fontSize:13.5,color:"#4E5B52",fontWeight:600}}>{g.d}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── IMUNISASI ── */}
        {tab==="imunisasi"&&(
          <div style={{maxWidth:700,margin:"0 auto"}}>
            {imunJatuhTempo.length>0&&(
              <div style={{background:"#E4F2E6",border:"2px solid #E4F2E6",borderRadius:16,padding:"24px",marginBottom:24,boxShadow:"0 8px 20px rgba(239,68,68,0.1)"}}>
                <div style={{fontWeight:900,fontSize:17.5,color:"#0E4D2E",marginBottom:16,display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:25.5}}>🚨</span> Imunisasi Terlambat / Segera Jatuh Tempo ({imunJatuhTempo.length})</div>
                <div style={{display:"flex",flexDirection:"column",gap:10}}>
                  {imunJatuhTempo.slice(0,10).map(im=>{
                    const anak=anakList.find(a=>a.id===im.anak_id);
                    const hari=Math.round((new Date(im.tanggal_jadwal+"T00:00:00").getTime()-new Date(new Date().toISOString().split("T")[0]+"T00:00:00").getTime())/(1000*60*60*24));
                    return(
                      <div key={im.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 16px",background:"white",borderRadius:12}}>
                        <span style={{fontSize:16.5,color:"#16211B",fontWeight:600}}><b>{anak?.nama}</b> <span style={{color:"#E3DCCF",margin:"0 8px"}}>|</span> {im.jenis}</span>
                        <span style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                          <span style={{fontSize:15.5,color:"white",background:hari<0?"#B23A2A":"#B8943F",padding:"4px 12px",borderRadius:99,fontWeight:800}}>{hari<0?`Terlambat ${-hari} hari!`:hari===0?"Hari ini!":hari===1?"Besok!":`${hari} hari lagi`}</span>
                          <button onClick={()=>updateImunisasi(im)} style={{background:"#E7F1E9",border:"none",borderRadius:10,padding:"0 14px",minHeight:44,cursor:"pointer",fontSize:14.5,color:"#1E6B3C",fontWeight:800}}>Beri Vaksin</button>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            <div style={{marginBottom:16,background:"white",borderRadius:20,padding:20,border:"1px solid #E3DCCF"}}>
              <div style={{fontWeight:900,color:"#16211B",marginBottom:6}}>Jadwal lengkap Kemenkes</div>
              <p style={{margin:"0 0 14px",fontSize:15.5,color:"#4E5B52",fontWeight:600,lineHeight:1.6}}>Anak lama yang jadwalnya belum punya PCV, Rotavirus, atau IPV bisa dilengkapi sekali klik. Baris yang sudah ada tidak diubah.</p>
              <button onClick={lengkapiImunisasi} disabled={loading} style={{minHeight:48,padding:"0 20px",borderRadius:14,border:"none",background:"#2E7D4F",color:"white",fontWeight:900,cursor:"pointer"}}>Lengkapi Jadwal Semua Anak</button>
            </div>
            <div style={{marginBottom:16}}>
              <label style={LS}>Tanggal pemberian vaksin (untuk catatan susulan, ubah tanggalnya)</label>
              <input type="date" value={tanggalVaksin} max={hariIniWib()} onChange={e=>setTanggalVaksin(e.target.value)} style={{...IS,background:"white"}}/>
            </div>
            <div style={{marginBottom:24}}>
              <label style={LS}>Pilih Lembar KIA Bayi</label>
              <select value={activeAnak?.id||""} onChange={e=>setActiveAnak(anakList.find(a=>a.id===e.target.value)||null)} style={{...IS,background:"white",border:"2px solid #178A4C",color:"#0E4D2E"}}>
                <option value="">-- Cari Nama Anak --</option>
                {anakList.map(a=><option key={a.id} value={a.id}>{a.nama}</option>)}
              </select>
            </div>
            
            {activeAnak&&(
              <div style={{background:"white",borderRadius:18,border:"1px solid #E3DCCF",overflow:"hidden",boxShadow:"0 10px 30px rgba(0,0,0,0.05)"}}>
                <div style={{padding:"18px 20px",borderBottom:"1px solid #F1ECE1",background:"#E4F2E6"}}>
                  <div style={{fontWeight:900,fontSize:21.5,color:"#0E4D2E",marginBottom:4}}>Kartu Vaksin: {activeAnak.nama}</div>
                  <div style={{fontSize:14.5,color:"#B23A2A",fontWeight:700,marginBottom:12}}>Siklus dasar: {activeImun.filter(i=>i.status==="sudah").length}/{activeImun.length} Tahap Selesai</div>
                  <div style={{height:10,background:"white",borderRadius:99,overflow:"hidden"}}>
                    <div style={{height:"100%",width:`${activeImun.length>0?(activeImun.filter(i=>i.status==="sudah").length/activeImun.length)*100:0}%`,background:"linear-gradient(90deg, #178A4C, #2E7D4F)",borderRadius:99,transition:"width 1s cubic-bezier(0.4, 0, 0.2, 1)"}}/>
                  </div>
                </div>
                
                {activeImun.length===0?<div style={{padding:40,textAlign:"center",color:"#6E7A70",fontSize:15.5,fontWeight:600}}>Data vaksin kosong. Harap sinkronisasi sistem pendaftaran.</div>
                :activeImun.map((im,i)=>{
                  const jadwal=JADWAL_IMUNISASI.find(j=>j.jenis===im.jenis);
                  const lewat=im.status==="belum"&&new Date(im.tanggal_jadwal)<new Date();
                  const SC={sudah:"#2E7D4F",terlewat:"#6E7A70",belum:lewat?"#178A4C":"#B8943F"};
                  const SL={sudah:"✅ Tuntas",terlewat:"Gugur",belum:lewat?"Terlewat!":"🕐 Terjadwal"};
                  const sc=SC[im.status as keyof typeof SC]||"#9A8C85";
                  
                  return(
                    <div key={im.id} style={{padding:"16px 20px",borderBottom:i<activeImun.length-1?"1px solid #F1ECE1":"none",display:"flex",alignItems:"center",gap:20,transition:"all 0.2s"}}>
                      <div style={{fontSize:29.5,filter:im.status==="sudah"?"none":"grayscale(1) opacity(0.5)"}}>💉</div>
                      <div style={{flex:1}}>
                        <div style={{fontWeight:900,fontSize:17.5,color:"#16211B",marginBottom:4}}>{jadwal?.label||im.jenis}</div>
                        <div style={{fontSize:14.5,color:"#4E5B52",fontWeight:600}}>Tenggat Fase: {fmtTgl(im.tanggal_jadwal)} {im.tanggal_realisasi&&<span style={{color:"#2E7D4F"}}> • Disuntik: {fmtTgl(im.tanggal_realisasi)}</span>}</div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <span style={{background:im.status==="sudah"?sc:sc+"15",color:im.status==="sudah"?"white":sc,borderRadius:8,padding:"6px 14px",fontSize:13.5,fontWeight:800}}>{SL[im.status as keyof typeof SL]}</span>
                        {im.status==="belum"&&(
                          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                            <button onClick={()=>updateImunisasi(im)} style={{background:"#E7F1E9",border:"none",borderRadius:10,padding:"0 14px",minHeight:44,cursor:"pointer",fontSize:14.5,color:"#1E6B3C",fontWeight:800,boxShadow:"0 4px 10px rgba(16,185,129,0.2)"}}>Beri Vaksin</button>
                            {lewat&&<button onClick={()=>tandaiTerlewat(im.id)} style={{background:"white",border:"2px solid #E3DCCF",borderRadius:10,padding:"0 14px",minHeight:44,cursor:"pointer",fontSize:14.5,color:"#6E7A70",fontWeight:800}}>Lewati</button>}
                          </div>
                        )}
                        {im.status!=="belum"&&(
                          <button onClick={()=>batalkanImunisasi(im)} style={{background:"white",border:"2px solid #E3DCCF",borderRadius:10,padding:"0 14px",minHeight:44,cursor:"pointer",fontSize:14.5,color:"#4E5B52",fontWeight:800}}>Batalkan</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {/* ── LAYANAN, RUJUKAN, JADWAL ── */}
        {tab==="layanan"&&(
          <div style={{display:"flex",flexDirection:"column",gap:24}}>
            {sqlPosyanduBelumAda&&(
              <div style={{background:"#F7EEDD",border:"2px solid #E8D9B0",borderRadius:20,padding:"16px 20px",color:"#66543F",fontWeight:700,fontSize:15.5,lineHeight:1.6}}>
                Penyimpanan layanan/rujukan/catatan WA belum siap. Hubungi Admin Utama, lalu muat ulang halaman ini.
              </div>
            )}
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(320px,100%),1fr))",gap:24,alignItems:"start"}}>
              <div style={{background:"white",borderRadius:18,padding:28,border:"1px solid #E3DCCF"}}>
                <h3 style={{margin:"0 0 6px",fontSize:21.5,fontWeight:900,color:"#16211B"}}>Catat Layanan</h3>
                <p style={{margin:"0 0 20px",fontSize:15.5,color:"#4E5B52",fontWeight:600,lineHeight:1.6}}>Vitamin A, obat cacing, PMT, ibu hamil/nifas, KB, perkembangan, konseling.</p>
                <div style={{display:"flex",flexDirection:"column",gap:14}}>
                  <div><label style={LS}>Tanggal</label><input type="date" value={formLayanan.tanggal} onChange={e=>setFormLayanan({...formLayanan,tanggal:e.target.value})} style={IS}/></div>
                  <div><label style={LS}>Jenis layanan</label>
                    <select value={formLayanan.jenis} onChange={e=>setFormLayanan({...formLayanan,jenis:e.target.value})} style={IS}>
                      {JENIS_LAYANAN_POSYANDU.map(j=><option key={j.nilai} value={j.nilai}>{j.label}</option>)}
                    </select></div>
                  <div><label style={LS}>Anak (bila layanan anak)</label>
                    <select value={formLayanan.anak_id} onChange={e=>setFormLayanan({...formLayanan,anak_id:e.target.value})} style={IS}>
                      <option value="">— Bukan layanan anak —</option>
                      {anakList.map(a=><option key={a.id} value={a.id}>{a.nama} · Bunda {a.nama_ibu}</option>)}
                    </select></div>
                  <div><label style={LS}>Ibu (bila ibu hamil/nifas/KB)</label>
                    <select value={formLayanan.kk_id} onChange={e=>setFormLayanan({...formLayanan,kk_id:e.target.value})} style={IS}>
                      <option value="">— Pilih ibu —</option>
                      {kkList.map(k=>{const ibu=ibuList.find((i:any)=>i.kk_id===k.id);return<option key={k.id} value={k.id}>{ibu?`Ibu ${ibu.nama}`:`KK ${k.kepala_keluarga} (data ibu belum ada)`} · RT {k.rt}</option>;})}
                    </select></div>
                  <div><label style={LS}>Catatan</label><textarea value={formLayanan.catatan} onChange={e=>setFormLayanan({...formLayanan,catatan:e.target.value})} rows={3} placeholder="Mis. Vitamin A kapsul biru, PMT telur, KB suntik 3 bulan..." style={{...IS,resize:"none"}}/></div>
                  <button onClick={simpanLayanan} disabled={loading} style={{minHeight:48,borderRadius:14,border:"none",background:"#178A4C",color:"white",fontWeight:900,fontSize:16.5,cursor:"pointer"}}>Simpan Layanan</button>
                </div>
              </div>

              <div style={{background:"white",borderRadius:18,padding:28,border:"1px solid #E3DCCF"}}>
                <h3 style={{margin:"0 0 6px",fontSize:21.5,fontWeight:900,color:"#16211B"}}>Catat Rujukan</h3>
                <p style={{margin:"0 0 20px",fontSize:15.5,color:"#4E5B52",fontWeight:600,lineHeight:1.6}}>Untuk gizi buruk/kurang, stunting, 2T, atau keluhan lain. Tindak lanjutnya dicatat sampai selesai.</p>
                <div style={{display:"flex",flexDirection:"column",gap:14}}>
                  <div><label style={LS}>Anak</label>
                    <select value={formRujukan.anak_id} onChange={e=>setFormRujukan({...formRujukan,anak_id:e.target.value})} style={IS}>
                      <option value="">— Pilih anak —</option>
                      {anakList.map(a=><option key={a.id} value={a.id}>{a.nama} · Bunda {a.nama_ibu}</option>)}
                    </select></div>
                  <div><label style={LS}>Tanggal</label><input type="date" value={formRujukan.tanggal} onChange={e=>setFormRujukan({...formRujukan,tanggal:e.target.value})} style={IS}/></div>
                  <div><label style={LS}>Alasan</label><input value={formRujukan.alasan} onChange={e=>setFormRujukan({...formRujukan,alasan:e.target.value})} placeholder="Mis. BB/TB z -3,2 gizi buruk / 2T" style={IS}/></div>
                  <div><label style={LS}>Tujuan</label><input value={formRujukan.tujuan} onChange={e=>setFormRujukan({...formRujukan,tujuan:e.target.value})} style={IS}/></div>
                  <div><label style={LS}>Catatan</label><textarea value={formRujukan.catatan} onChange={e=>setFormRujukan({...formRujukan,catatan:e.target.value})} rows={2} style={{...IS,resize:"none"}}/></div>
                  <button onClick={simpanRujukan} disabled={loading} style={{minHeight:48,borderRadius:14,border:"none",background:"#B42318",color:"white",fontWeight:900,fontSize:16.5,cursor:"pointer"}}>Simpan Rujukan</button>
                </div>
              </div>

              <div style={{background:"white",borderRadius:18,padding:28,border:"1px solid #E3DCCF"}}>
                <h3 style={{margin:"0 0 6px",fontSize:21.5,fontWeight:900,color:"#16211B"}}>Jadwal Posyandu</h3>
                <p style={{margin:"0 0 20px",fontSize:15.5,color:"#4E5B52",fontWeight:600,lineHeight:1.6}}>Tampil di halaman ibu dan kalender. Ibu balita diingatkan WA H-1 saja dari nomor data warga.</p>
                <div style={{display:"flex",flexDirection:"column",gap:14}}>
                  <div><label style={LS}>Tanggal</label><input type="date" value={formJadwal.tanggal} onChange={e=>setFormJadwal({...formJadwal,tanggal:e.target.value})} style={IS}/></div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(240px,100%),1fr))",gap:12}}>
                    <div><label style={LS}>Jam mulai</label><input type="time" value={formJadwal.jam_mulai} onChange={e=>setFormJadwal({...formJadwal,jam_mulai:e.target.value})} style={IS}/></div>
                    <div><label style={LS}>Jam selesai</label><input type="time" value={formJadwal.jam_selesai} onChange={e=>setFormJadwal({...formJadwal,jam_selesai:e.target.value})} style={IS}/></div>
                  </div>
                  <div><label style={LS}>Lokasi</label><input value={formJadwal.lokasi} onChange={e=>setFormJadwal({...formJadwal,lokasi:e.target.value})} style={IS}/></div>
                  <button onClick={simpanJadwalPosyandu} disabled={loading} style={{minHeight:48,borderRadius:14,border:"none",background:"#2E7D4F",color:"white",fontWeight:900,fontSize:16.5,cursor:"pointer"}}>Simpan Jadwal</button>
                  <button onClick={kirimPengingatSekarang} disabled={loading} style={{minHeight:48,borderRadius:14,border:"2px solid #2E7D4F",background:"white",color:"#1E6B3C",fontWeight:900,fontSize:16.5,cursor:"pointer"}}>Kirim Pengingat WA Hari Ini</button>
                </div>
                {jadwalList.length>0&&(
                  <div style={{marginTop:20}}>
                    <div style={{fontWeight:900,color:"#16211B",marginBottom:8}}>Jadwal terdekat</div>
                    {jadwalList.slice(0,5).map(j=>(
                      <div key={j.id} style={{fontSize:15.5,fontWeight:600,color:"#4E5B52",padding:"8px 0",borderBottom:"1px solid #F1ECE1",display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
                        <span>{fmtTgl(j.tanggal)}{j.jam_mulai?` · ${String(j.jam_mulai).slice(0,5)} WIB`:""}{j.lokasi?` · ${j.lokasi}`:""}</span>
                        <button onClick={()=>hapusJadwal(j)} style={{minHeight:44,padding:"0 12px",borderRadius:10,border:"1.5px solid #E4F2E6",background:"white",color:"#B23A2A",fontWeight:800,cursor:"pointer"}}>Hapus</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(320px,100%),1fr))",gap:24,alignItems:"start"}}>
              <div style={{background:"white",borderRadius:18,padding:28,border:"1px solid #E3DCCF"}}>
                <h3 style={{margin:"0 0 16px",fontSize:20.5,fontWeight:900,color:"#16211B"}}>Layanan Terakhir</h3>
                {layananList.length===0?<p style={{color:"#6E7A70",fontWeight:600}}>Belum ada layanan tercatat.</p>
                :layananList.slice(0,20).map(l=>{const anak=anakList.find(a=>a.id===l.anak_id);const kk=kkList.find(k=>k.id===l.kk_id);return(
                  <div key={l.id} style={{padding:"10px 0",borderBottom:"1px solid #F1ECE1",fontSize:15.5,fontWeight:600,color:"#4E5B52",display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
                    <span><b style={{color:"#16211B"}}>{labelLayananPosyandu(l.jenis)}</b> · {fmtTgl(l.tanggal)}{anak?` · ${anak.nama}`:kk?` · Ibu ${ibuList.find((i:any)=>i.kk_id===kk.id)?.nama||kk.kepala_keluarga}`:""}{l.catatan?` — ${l.catatan}`:""}</span>
                    <button onClick={()=>hapusLayanan(l)} style={{minHeight:44,padding:"0 12px",borderRadius:10,border:"1.5px solid #E4F2E6",background:"white",color:"#B23A2A",fontWeight:800,cursor:"pointer",flexShrink:0}}>Hapus</button>
                  </div>);})}
              </div>
              <div style={{background:"white",borderRadius:18,padding:28,border:"1px solid #E3DCCF"}}>
                <h3 style={{margin:"0 0 16px",fontSize:20.5,fontWeight:900,color:"#16211B"}}>Rujukan & Tindak Lanjut</h3>
                {rujukanList.length===0?<p style={{color:"#6E7A70",fontWeight:600}}>Belum ada rujukan tercatat.</p>
                :rujukanList.slice(0,20).map(r=>{const anak=anakList.find(a=>a.id===r.anak_id);return(
                  <div key={r.id} style={{padding:"12px 0",borderBottom:"1px solid #F1ECE1"}}>
                    <div style={{fontWeight:900,color:"#16211B"}}>{anak?.nama||"Anak"} — {r.alasan}</div>
                    <div style={{fontSize:14.5,fontWeight:600,color:"#6E7A70",margin:"4px 0 10px"}}>
                      {fmtTgl(r.tanggal)} · {r.tujuan} · status {r.status}{r.tindak_lanjut?` · ${r.tindak_lanjut}`:""}
                    </div>
                    <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                      {r.status!=="selesai"&&<>
                        <button onClick={()=>ubahStatusRujukan(r,"ditindaklanjuti")} style={{minHeight:44,padding:"0 14px",borderRadius:10,border:"2px solid #E8D9B0",background:"white",color:"#66543F",fontWeight:800,cursor:"pointer"}}>Ditindaklanjuti</button>
                        <button onClick={()=>ubahStatusRujukan(r,"selesai")} style={{minHeight:44,padding:"0 14px",borderRadius:10,border:"none",background:"#2E7D4F",color:"white",fontWeight:800,cursor:"pointer"}}>Selesai</button>
                      </>}
                      <button onClick={()=>hapusRujukan(r)} style={{minHeight:44,padding:"0 14px",borderRadius:10,border:"1.5px solid #E4F2E6",background:"white",color:"#B23A2A",fontWeight:800,cursor:"pointer"}}>Hapus</button>
                    </div>
                  </div>);})}
              </div>
            </div>
          </div>
        )}

        {/* ── LAPORAN BULANAN KADER ── */}
        {tab==="laporan"&&(()=>{
          const awal=bulanLaporan+"-01";
          const akhirDate=new Date(awal+"T00:00:00Z");akhirDate.setUTCMonth(akhirDate.getUTCMonth()+1);akhirDate.setUTCDate(0);
          const akhir=akhirDate.toISOString().slice(0,10);
          const sasaran=anakList.filter(a=>{
            const hari=(Date.parse(akhir)-Date.parse(String(a.tgl_lahir).slice(0,10)))/86400000;
            return hari>=0&&hari<=60*30.4375;
          });
          const tkBulan=tkList.filter(t=>String(t.tanggal).slice(0,7)===bulanLaporan);
          const ditimbang=new Set(tkBulan.map(t=>t.anak_id));
          let naik=0,bisaDinilaiNaik=0;
          for(const a of sasaran){
            const urut=tkList.filter(t=>t.anak_id===a.id).sort((x,y)=>String(x.tanggal).localeCompare(String(y.tanggal)));
            const bulanIni=[...urut].reverse().find(t=>String(t.tanggal).slice(0,7)===bulanLaporan);
            if(!bulanIni)continue;
            const sebelum=[...urut].reverse().find(t=>String(t.tanggal)<String(bulanIni.tanggal));
            if(sebelum){bisaDinilaiNaik++;if(Number(bulanIni.bb_kg)>Number(sebelum.bb_kg))naik++;}
          }
          const imunBulan=imunList.filter(i=>String(i.tanggal_jadwal||"").slice(0,7)===bulanLaporan);
          const imunSelesai=imunBulan.filter(i=>i.status==="sudah").length;
          const layananBulan=layananList.filter(l=>String(l.tanggal).slice(0,7)===bulanLaporan);
          const rujukanBulan=rujukanList.filter(r=>String(r.tanggal).slice(0,7)===bulanLaporan);
          const persen=(a:number,b:number)=>b?Math.round(a/b*1000)/10:0;
          const perRt=new Map<string,{s:number;d:number}>();
          for(const a of sasaran){
            const rt=String(kkList.find(k=>k.id===a.kk_id)?.rt||"-");
            const row=perRt.get(rt)||{s:0,d:0};row.s++;if(ditimbang.has(a.id))row.d++;perRt.set(rt,row);
          }
          const statusTerakhir=sasaran.map(a=>penilaianAnak(a)).filter(Boolean) as any[];
          const stunting=statusTerakhir.filter(g=>g.stunting).length;
          const kurangBuruk=statusTerakhir.filter(g=>g.status==="kurang"||g.status==="buruk").length;
          const duaT=sasaran.filter(a=>duaTAnak(a).duaT).length;
          const kartu=[
            {label:"Sasaran balita (S)",nilai:sasaran.length},
            {label:"Ditimbang bulan ini (D)",nilai:ditimbang.size},
            {label:"Cakupan timbang D/S",nilai:`${persen(ditimbang.size,sasaran.length)}%`},
            {label:"Naik berat (N)",nilai:naik},
            {label:"Naik berat N/D",nilai:`${persen(naik,bisaDinilaiNaik)}%`},
            {label:"Imunisasi jatuh tempo",nilai:imunBulan.length},
            {label:"Imunisasi selesai",nilai:imunSelesai},
            {label:"Layanan tercatat",nilai:layananBulan.length},
            {label:"Rujukan bulan ini",nilai:rujukanBulan.length},
            {label:"Stunting (terakhir)",nilai:stunting},
            {label:"Gizi kurang/buruk",nilai:kurangBuruk},
            {label:"Tidak naik 2T",nilai:duaT},
          ];
          return(
            <div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:20}}>
                <h3 style={{margin:0,fontSize:23.5,fontWeight:900,color:"#16211B"}}>Laporan Bulanan Kader</h3>
                <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                  <input type="month" value={bulanLaporan} onChange={e=>setBulanLaporan(e.target.value)} style={{...IS,width:"auto"}}/>
                  <button onClick={()=>unduhCsv(`laporan-posyandu-${bulanLaporan}.csv`,[
                    ["Laporan Posyandu Ciburial",bulanLaporan],
                    ...kartu.map(k=>[k.label,k.nilai]),
                    [],["RT","Sasaran","Ditimbang","D/S %"],
                    ...[...perRt.entries()].sort().map(([rt,r])=>[rt,r.s,r.d,persen(r.d,r.s)]),
                    [],["Nama Anak","RT","Umur","Ditimbang Bulan Ini","Status Terakhir","Stunting","2T"],
                    ...sasaran.map(a=>{const gz=penilaianAnak(a);return[a.nama,kkList.find(k=>k.id===a.kk_id)?.rt||"",hitungUmurLabel(a.tgl_lahir),ditimbang.has(a.id)?"ya":"tidak",gz?.label||"",gz?.stunting?"ya":"tidak",duaTAnak(a).duaT?"ya":"tidak"];})
                  ])} style={{minHeight:48,padding:"0 20px",borderRadius:14,border:"none",background:"#2E7D4F",color:"white",fontWeight:900,cursor:"pointer"}}>Unduh Laporan CSV</button>
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginBottom:24}}>
                {kartu.map(k=>(
                  <div key={k.label} style={{background:"white",borderRadius:20,padding:20,border:"1px solid #E3DCCF"}}>
                    <div style={{fontSize:29.5,fontWeight:900,color:"#1C3A2B"}}>{k.nilai}</div>
                    <div style={{fontSize:14.5,fontWeight:700,color:"#6E7A70",marginTop:4}}>{k.label}</div>
                  </div>
                ))}
              </div>
              <div style={{background:"white",borderRadius:16,padding:24,border:"1px solid #E3DCCF",marginBottom:24}}>
                <h4 style={{margin:"0 0 6px",fontSize:18.5,fontWeight:900,color:"#16211B"}}>Belum Ditimbang Bulan Ini ({sasaran.filter(a=>!ditimbang.has(a.id)).length})</h4>
                <p style={{margin:"0 0 14px",fontSize:14.5,fontWeight:600,color:"#6E7A70"}}>Daftar tindak lanjut kader: ingatkan ibunya datang Posyandu berikutnya.</p>
                {sasaran.filter(a=>!ditimbang.has(a.id)).map(a=>(
                  <div key={a.id} style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",padding:"10px 0",borderBottom:"1px solid #F1ECE1",fontWeight:700,color:"#4E5B52"}}>
                    <span>{a.nama} <span style={{color:"#6E7A70",fontWeight:600}}>· Bunda {a.nama_ibu} · RT {kkList.find(k=>k.id===a.kk_id)?.rt||"-"} · {hitungUmurLabel(a.tgl_lahir)}</span></span>
                    <span style={{color:a.no_wa_ibu?"#1E6B3C":"#B23A2A"}}>{a.no_wa_ibu?"WA ibu ✓":"WA ibu belum ada"}</span>
                  </div>
                ))}
                {sasaran.every(a=>ditimbang.has(a.id))&&<p style={{color:"#1E6B3C",fontWeight:700}}>Semua sasaran sudah ditimbang bulan ini. </p>}
              </div>
              <div style={{background:"white",borderRadius:16,padding:24,border:"1px solid #E3DCCF"}}>
                <h4 style={{margin:"0 0 14px",fontSize:18.5,fontWeight:900,color:"#16211B"}}>Kehadiran Timbang per RT</h4>
                {[...perRt.entries()].sort().map(([rt,r])=>(
                  <div key={rt} style={{display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:"1px solid #F1ECE1",fontWeight:700,color:"#4E5B52"}}>
                    <span>RT {rt}</span><span>{r.d}/{r.s} anak · {persen(r.d,r.s)}%</span>
                  </div>
                ))}
                {perRt.size===0&&<p style={{color:"#6E7A70",fontWeight:600}}>Belum ada sasaran balita bulan ini.</p>}
              </div>
            </div>
          );
        })()}

      </div>
      <style>{`
        @keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.6;transform:scale(1.2)}}
        @keyframes ping{0%{transform:scale(1);opacity:0.8}100%{transform:scale(1.6);opacity:0}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
      `}</style>
    </div>
  );
}
