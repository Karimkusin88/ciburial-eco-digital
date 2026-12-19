"use client";
import { useState, useEffect } from "react";
import { 
  Users, RefreshCcw, Plus, X, Home, User, Smartphone, CreditCard, 
  CheckCircle, Trash2, Edit2, Baby, Heart, Info, AlertCircle, Save, 
  Building, Swords, Store, ShoppingCart, Wheat, Hammer, Anchor, Book, 
  GraduationCap, FileText, PenTool, UserCheck, Smile, UserPlus, Coins
} from "@/components/ui/IkonTangan";
import "../admin-styles-heroic.css";
import { supabase, isSupabaseReady } from "@/lib/admin-supabase";
import { unduhCsv } from "@/lib/angka";

// UID NFC polos tidak ditampilkan; cukup tahu kartu terdaftar atau belum
// (nfc_id_hash, atau sisa nfc_id lama sebelum migrasi hash).
interface KK { id:string; no_kk:string; kepala_keluarga:string; alamat:string; rt:string; rw:string; no_wa:string; nfc_id?:string|null; nfc_id_hash?:string|null; status:string; golongan_zakat:string; kategori_mustahiq:string; pekerjaan_kepala:string; tgl_lahir_kepala:string; }
interface Anggota { id:string; kk_id:string; nama:string; nik:string; tgl_lahir:string; jenis_kelamin:string; hubungan:string; no_wa:string; pekerjaan:string; saldo_poin:number; nfc_id?:string|null; nfc_id_hash?:string|null; golongan_zakat:string; kategori_mustahiq:string; }

const PEKERJAAN = [
  {v:"pns",l:"🏛️ PNS / ASN"},{v:"tni_polri",l:"⚔️ TNI / Polri"},
  {v:"wiraswasta",l:"🏪 Wiraswasta"},{v:"pedagang",l:"🛒 Pedagang"},
  {v:"petani",l:"🌾 Petani"},{v:"buruh",l:"🔨 Buruh"},
  {v:"nelayan",l:"🎣 Nelayan"},{v:"guru_honorer",l:"📚 Guru Honorer"},
  {v:"ibu_rumah_tangga",l:"🏠 Ibu Rumah Tangga"},
  {v:"pelajar",l:"🎓 Pelajar"},{v:"tidak_bekerja",l:"— Tidak Bekerja"},{v:"lainnya",l:"📝 Lainnya"},
];
const HUBUNGAN = [
  {v:"kepala",l:"👨 Kepala Keluarga"},{v:"istri",l:"👩 Istri"},
  {v:"anak",l:"👦 Anak"},{v:"cucu",l:"👶 Cucu"},
  {v:"orang_tua",l:"👴 Orang Tua"},{v:"mertua",l:"👵 Mertua"},
  {v:"saudara",l:"🧑 Saudara"},{v:"lainnya",l:"👤 Lainnya"},
];
const GOLONGAN_ZAKAT = [
  {v:"muzakki",l:"✅ Muzakki (Wajib Bayar)",c:"#2d5a40"},
  {v:"mustahiq",l:"🤲 Mustahiq (Berhak Terima)",c:"#b8943f"},
  {v:"amil",l:"🕌 Amil (Pengurus)",c:"#1C3A2B"},
  {v:"netral",l:"— Netral / Belum Dikaji",c:"#9a8c85"},
];
const KATEGORI_MUSTAHIQ = [
  {v:"fakir",l:"Fakir — Tidak punya apa-apa"},
  {v:"miskin",l:"Miskin — Punya tapi kurang"},
  {v:"amil",l:"Amil — Pengurus zakat"},
  {v:"muallaf",l:"Muallaf — Baru masuk Islam"},
  {v:"gharimin",l:"Gharimin — Terlilit hutang"},
  {v:"fisabilillah",l:"Fisabilillah — Di jalan Allah"},
  {v:"ibnu_sabil",l:"Ibnu Sabil — Musafir terlantar"},
];

// nfc_id di form hanya isian kartu BARU. Ia tidak pernah ikut payload
// tabel keluarga/anggota_kk; kartu disimpan lewat /api/admin/nfc yang
// hanya menyimpan hash. nfc_lepas = admin minta kartu dilepas.
const emptyKK = {no_kk:"",kepala_keluarga:"",alamat:"",rt:"01",rw:"01",no_wa:"",nfc_id:"",nfc_lepas:false,status:"tetap",golongan_zakat:"netral",kategori_mustahiq:"",pekerjaan_kepala:"tidak_bekerja",tgl_lahir_kepala:""};
const emptyAnggota = {kk_id:"",nama:"",nik:"",tgl_lahir:"",jenis_kelamin:"L",hubungan:"anak",no_wa:"",pekerjaan:"tidak_bekerja",nfc_id:"",nfc_lepas:false,golongan_zakat:"netral",kategori_mustahiq:""};

function hitungUmur(tgl:string){if(!tgl)return"";const now=new Date(),lahir=new Date(tgl),bulan=(now.getFullYear()-lahir.getFullYear())*12+(now.getMonth()-lahir.getMonth());return bulan<24?`${bulan} bln`:`${Math.floor(bulan/12)} thn`;}
function isBalita(tgl:string){if(!tgl)return false;const bulan=(new Date().getFullYear()-new Date(tgl).getFullYear())*12+(new Date().getMonth()-new Date(tgl).getMonth());return bulan<=60;}

const SC:Record<string,string>={tetap:"#2d5a40",pendatang:"#b8943f",perantau:"#1C3A2B"};
const GC:Record<string,string>={muzakki:"#2d5a40",mustahiq:"#b8943f",amil:"#1C3A2B",netral:"#9a8c85"};
const HI:Record<string,React.ReactNode>={
  kepala:<User size={20.5}/>,
  istri:<UserCheck size={20.5}/>,
  anak:<Smile size={20.5}/>,
  cucu:<Baby size={20.5}/>,
  orang_tua:<User size={20.5}/>,
  mertua:<UserCheck size={20.5}/>,
  saudara:<Users size={20.5}/>,
  lainnya:<UserPlus size={20.5}/>
};
const LS={fontSize:11.5,fontWeight:700 as const,color:"#4E5B52",letterSpacing:"0.06em",textTransform:"uppercase" as const,display:"block",marginBottom:4};
const IS={width:"100%",padding:"9px 12px",borderRadius:10,border:"1.5px solid rgba(45,90,64,0.2)",fontSize:13.5,background:"#fafaf8",outline:"none",boxSizing:"border-box" as const,fontFamily:"inherit"};


// Ekspor CSV dari data termuat: unduhCsv lib/angka (anti formula-injection).

export default function AdminWargaPage(){
  const[kkList,setKkList]=useState<KK[]>([]);
  const[anggotaMap,setAnggotaMap]=useState<Record<string,Anggota[]>>({});
  const[formKK,setFormKK]=useState(emptyKK);
  const[formAnggota,setFormAnggota]=useState(emptyAnggota);
  const[editKKId,setEditKKId]=useState<string|null>(null);
  const[editAnggotaId,setEditAnggotaId]=useState<string|null>(null);
  const[activeKK,setActiveKK]=useState<string|null>(null);
  const[showFormKK,setShowFormKK]=useState(false);
  const[showFormAnggota,setShowFormAnggota]=useState(false);
  const[loading,setLoading]=useState(false);
  const[search,setSearch]=useState("");
  const[toast,setToast]=useState({msg:"",ok:true});

  function showToast(msg:string,ok=true){setToast({msg,ok});setTimeout(()=>setToast({msg:"",ok:true}),5000);}

  /** Simpan/lepas kartu lewat endpoint NFC (hash saja). Galat
   *  kartu_sudah_dipakai / hash_belum_ada ditampilkan apa adanya. */
  async function prosesKartu(target:"keluarga"|"anggota",id:string,uidBaru:string,lepas:boolean):Promise<string|null>{
    const uid=uidBaru.trim();
    if(!uid&&!lepas)return null;
    try{
      const res=await fetch("/api/admin/nfc",{method:uid?"POST":"DELETE",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(uid?{target,id,nfc_id:uid}:{target,id})});
      const data=await res.json().catch(()=>null);
      if(res.ok&&data?.ok)return null;
      if(data?.kode==="kartu_sudah_dipakai")return "Kartu ini sudah terdaftar di baris lain. Pakai kartu lain, atau lepas dulu dari pemilik sebelumnya.";
      if(data?.kode==="hash_belum_ada")return "Penyimpanan kartu belum siap. Hubungi Admin Utama; kartu tidak disimpan dalam bentuk polos.";
      return data?.error||"Kartu gagal disimpan. Coba lagi.";
    }catch{return "Gagal menghubungi server untuk menyimpan kartu. Coba lagi.";}
  }

  /** Saldo KK turunan (saldo_poin.total_poin) = jumlah saldo anggota
   *  yang tersisa. Dipanggil setelah anggota/KK dihapus. */
  async function sinkronSaldoKk(kkId:string):Promise<boolean>{
    const {data:anggota,error}=await supabase.from("anggota_kk").select("saldo_poin").eq("kk_id",kkId);
    if(error)return false;
    const total=(anggota??[]).reduce((a:number,r:any)=>a+(Number(r.saldo_poin)||0),0);
    const {data:ada}=await supabase.from("saldo_poin").select("kk_id").eq("kk_id",kkId).maybeSingle();
    if(ada){
      const {error:err}=await supabase.from("saldo_poin").update({total_poin:total}).eq("kk_id",kkId);
      return !err;
    }
    const {error:err}=await supabase.from("saldo_poin").insert({kk_id:kkId,total_poin:total,total_setor_kg:0});
    return !err;
  }

  async function fetchAll(){
    if(!isSupabaseReady())return;
    const[kk,ang]=await Promise.all([
      supabase.from("keluarga").select("*").order("rt").order("kepala_keluarga"),
      supabase.from("anggota_kk").select("*").order("hubungan").order("nama"),
    ]);
    if(kk.data)setKkList(kk.data as KK[]);
    if(ang.data){
      const map:Record<string,Anggota[]>={};
      (ang.data as Anggota[]).forEach(a=>{if(!map[a.kk_id])map[a.kk_id]=[];map[a.kk_id].push(a);});
      setAnggotaMap(map);
    }
  }
  useEffect(()=>{fetchAll();},[]);

  async function simpanKK(){
    if(!formKK.no_kk||!formKK.kepala_keluarga)return showToast("No KK & nama kepala wajib diisi.",false);
    setLoading(true);
    const {nfc_id:kartuBaru,nfc_lepas:lepasKartu,...payloadKK}=formKK;
    let kkId=editKKId;

    if(editKKId){
      const{error}=await supabase.from("keluarga").update(payloadKK).eq("id",editKKId);
      if(error){showToast(`Gagal menyimpan KK: ${error.message}`,false);setLoading(false);return;}
      // Nama/WA/pekerjaan kepala ikut disinkronkan; kartu TIDAK ditulis
      // ke anggota kepala (satu kartu hanya boleh di satu baris).
      const {error:errKepala}=await supabase.from("anggota_kk").update({
        nama:formKK.kepala_keluarga,
        no_wa:formKK.no_wa||null,
        pekerjaan:formKK.pekerjaan_kepala||"tidak_bekerja",
        tgl_lahir:formKK.tgl_lahir_kepala||null,
      }).eq("kk_id",editKKId).eq("hubungan","kepala");
      if(errKepala){showToast(`KK tersimpan, tetapi data kepala gagal diubah: ${errKepala.message}`,false);setLoading(false);fetchAll();return;}
    } else {
      const{data:kkBaru,error}=await supabase.from("keluarga").insert(payloadKK).select().single();
      if(error){showToast(`Gagal menyimpan KK: ${error.message}`,false);setLoading(false);return;}
      kkId=kkBaru.id;
      const {error:errKepala}=await supabase.from("anggota_kk").insert({
        kk_id: kkBaru.id,
        nama: formKK.kepala_keluarga,
        hubungan: "kepala",
        jenis_kelamin: "L",
        no_wa: formKK.no_wa||null,
        pekerjaan: formKK.pekerjaan_kepala||"tidak_bekerja",
        tgl_lahir: formKK.tgl_lahir_kepala||null,
        saldo_poin: 0,
        golongan_zakat: formKK.golongan_zakat||"netral",
      });
      if(errKepala){showToast(`KK tersimpan, tetapi kepala KK gagal masuk daftar anggota: ${errKepala.message} — pakai tombol Sinkronisasi Kepala KK.`,false);setFormKK(emptyKK);setEditKKId(null);setShowFormKK(false);setLoading(false);fetchAll();return;}
    }

    const galatKartu=kkId?await prosesKartu("keluarga",kkId,kartuBaru,lepasKartu):null;
    setLoading(false);fetchAll();
    if(galatKartu){
      setEditKKId(kkId);
      showToast(`KK tersimpan, tetapi kartu belum: ${galatKartu}`,false);
      return;
    }
    showToast(editKKId?"KK diubah.":"KK ditambahkan. Kepala KK otomatis masuk daftar anggota.");
    setFormKK(emptyKK);setEditKKId(null);setShowFormKK(false);
  }

  async function hapusKK(id:string){
    const anggota=anggotaMap[id]||[];
    const totalPoin=anggota.reduce((a,x)=>a+(Number(x.saldo_poin)||0),0);
    if(!confirm(`Hapus KK ini beserta ${anggota.length} anggotanya? Saldo poin KK (${totalPoin} poin) ikut hilang dan tidak bisa dikembalikan.`))return;
    const {error:errAnggota}=await supabase.from("anggota_kk").delete().eq("kk_id",id);
    if(errAnggota)return showToast(`Gagal menghapus anggota: ${errAnggota.message}`,false);
    const {error:errSaldo}=await supabase.from("saldo_poin").delete().eq("kk_id",id);
    const {error:errKK}=await supabase.from("keluarga").delete().eq("id",id);
    if(errKK)return showToast(`Anggota terhapus, tetapi KK gagal dihapus: ${errKK.message}`,false);
    showToast(errSaldo?"KK dihapus, tetapi baris saldo KK gagal dihapus. Periksa tab Saldo bank sampah.":"KK dihapus.",!errSaldo);
    if(activeKK===id)setActiveKK(null);fetchAll();
  }

  function editKK(kk:KK){
    setFormKK({no_kk:kk.no_kk||"",kepala_keluarga:kk.kepala_keluarga||"",alamat:kk.alamat||"",rt:kk.rt||"01",rw:kk.rw||"01",no_wa:kk.no_wa||"",nfc_id:"",nfc_lepas:false,status:kk.status||"tetap",golongan_zakat:kk.golongan_zakat||"netral",kategori_mustahiq:kk.kategori_mustahiq||"",pekerjaan_kepala:kk.pekerjaan_kepala||"tidak_bekerja",tgl_lahir_kepala:kk.tgl_lahir_kepala||""});
    setEditKKId(kk.id);setShowFormKK(true);window.scrollTo({top:0,behavior:"smooth"});
  }

  async function simpanAnggota(){
    if(!formAnggota.nama)return showToast("Nama anggota wajib diisi.",false);
    if(formAnggota.tgl_lahir&&(Number.isNaN(Date.parse(formAnggota.tgl_lahir))||new Date(formAnggota.tgl_lahir)>new Date()))return showToast("Tanggal lahir tidak masuk akal (belum lahir?).",false);
    const kkId=formAnggota.kk_id||activeKK;
    if(!kkId)return showToast("Pilih KK dulu.",false);

    // Satu KK hanya boleh punya satu kepala keluarga.
    const anggotaKKIni=anggotaMap[kkId]||[];
    const kepalaLain=anggotaKKIni.find(a=>a.hubungan==="kepala"&&a.id!==editAnggotaId);
    const gantiKepala=formAnggota.hubungan==="kepala"&&Boolean(kepalaLain);
    if(gantiKepala&&!confirm(`${kepalaLain!.nama} sekarang kepala keluarga KK ini. Jadikan ${formAnggota.nama} kepala keluarga menggantikannya? ${kepalaLain!.nama} menjadi anggota biasa.`))return;
    const turunKepala=Boolean(editAnggotaId)&&anggotaKKIni.find(a=>a.id===editAnggotaId)?.hubungan==="kepala"&&formAnggota.hubungan!=="kepala";
    if(turunKepala)return showToast("Kepala keluarga tidak bisa langsung diturunkan. Jadikan anggota lain kepala keluarga dulu, baru ubah hubungan orang ini.",false);

    setLoading(true);
    const {nfc_id:kartuBaru,nfc_lepas:lepasKartu,...isiAnggota}=formAnggota;
    const payload={...isiAnggota,kk_id:kkId};
    let anggotaId=editAnggotaId;
    if(editAnggotaId){
      const {error}=await supabase.from("anggota_kk").update(payload).eq("id",editAnggotaId);
      if(error){showToast(`Gagal menyimpan anggota: ${error.message}`,false);setLoading(false);return;}
    }else{
      const {data,error}=await supabase.from("anggota_kk").insert(payload).select("id").single();
      if(error||!data?.id){showToast(`Gagal menyimpan anggota: ${error?.message||"anggota baru tidak terbaca"}`,false);setLoading(false);return;}
      anggotaId=data.id;
    }
    if(gantiKepala&&kepalaLain){
      const {error:errTurun}=await supabase.from("anggota_kk").update({hubungan:"lainnya"}).eq("id",kepalaLain.id);
      const {error:errKK}=await supabase.from("keluarga").update({kepala_keluarga:formAnggota.nama}).eq("id",kkId);
      if(errTurun||errKK)showToast(`Anggota tersimpan sebagai kepala, tetapi kepala lama/nama KK gagal disinkronkan: ${(errTurun||errKK)?.message}. Periksa daftar anggota KK ini.`,false);
    }
    const galatKartu=anggotaId?await prosesKartu("anggota",anggotaId,kartuBaru,lepasKartu):null;
    if(galatKartu){
      setEditAnggotaId(anggotaId);
      setLoading(false);fetchAll();
      showToast(`Anggota tersimpan, tetapi kartu belum: ${galatKartu}`,false);
      return;
    }
    if(!editAnggotaId&&isBalita(formAnggota.tgl_lahir)&&formAnggota.hubungan==="anak"){
      const ibu=anggotaKKIni.find(a=>a.hubungan==="istri");
      const {error:errPosyandu}=await supabase.from("anak_posyandu").insert({kk_id:kkId,nama:formAnggota.nama,tgl_lahir:formAnggota.tgl_lahir,jenis_kelamin:formAnggota.jenis_kelamin,nama_ibu:ibu?.nama||"-",no_wa_ibu:ibu?.no_wa||null});
      if(errPosyandu)showToast(`Anggota tersimpan, tetapi gagal didaftarkan ke Posyandu: ${errPosyandu.message} — daftarkan dari menu Posyandu.`,false);
      else showToast("Tersimpan dan otomatis terdaftar Posyandu.");
    }else showToast(editAnggotaId?"Anggota diubah.":"Anggota ditambahkan.");
    setFormAnggota(emptyAnggota);setEditAnggotaId(null);setShowFormAnggota(false);
    setLoading(false);fetchAll();
  }

  function editAnggota(a:Anggota){
    setFormAnggota({kk_id:a.kk_id,nama:a.nama||"",nik:a.nik||"",tgl_lahir:a.tgl_lahir||"",jenis_kelamin:a.jenis_kelamin||"L",hubungan:a.hubungan||"anak",no_wa:a.no_wa||"",pekerjaan:a.pekerjaan||"tidak_bekerja",nfc_id:"",nfc_lepas:false,golongan_zakat:a.golongan_zakat||"netral",kategori_mustahiq:a.kategori_mustahiq||""});
    setEditAnggotaId(a.id);setShowFormAnggota(true);
  }

  async function hapusAnggota(a:Anggota){
    if(a.hubungan==="kepala")return showToast("Kepala keluarga tidak bisa dihapus. Jadikan anggota lain kepala keluarga dulu (ubah hubungannya menjadi Kepala Keluarga), atau hapus KK sekalian.",false);
    const poin=Number(a.saldo_poin)||0;
    if(!confirm(`Hapus ${a.nama} dari KK ini?${poin?` Saldo ${poin} poin miliknya ikut hilang.`:""}`))return;
    const {error}=await supabase.from("anggota_kk").delete().eq("id",a.id);
    if(error)return showToast(`Gagal menghapus anggota: ${error.message}`,false);
    const sinkron=await sinkronSaldoKk(a.kk_id);
    showToast(sinkron?"Anggota dihapus, saldo KK disesuaikan.":"Anggota dihapus, tetapi saldo KK gagal disesuaikan. Periksa tab Saldo bank sampah.",sinkron);
    fetchAll();
  }

  // Sinkronisasi: cari KK yang belum punya kepala di anggota_kk, lalu insert
  async function sinkronisasiKepala(){
    if(!confirm(`Sinkronisasi kepala KK?\n\nFitur ini akan menambahkan entri kepala ke tabel anggota_kk untuk KK yang belum memilikinya (data lama).\n\nLanjutkan?`))return;
    setLoading(true);
    let ditambahkan=0;
    for(const kk of kkList){
      const sudahAda=(anggotaMap[kk.id]||[]).some(a=>a.hubungan==="kepala");
      if(!sudahAda){
        const {error}=await supabase.from("anggota_kk").insert({
          kk_id: kk.id,
          nama: kk.kepala_keluarga,
          hubungan: "kepala",
          jenis_kelamin: "L",
          no_wa: kk.no_wa||null,
          pekerjaan: kk.pekerjaan_kepala||"tidak_bekerja",
          tgl_lahir: kk.tgl_lahir_kepala||null,
          saldo_poin: 0,
          golongan_zakat: kk.golongan_zakat||"netral",
        });
        if(!error)ditambahkan++;
      }
    }
    setLoading(false);
    if(ditambahkan>0){
      showToast(`✅ ${ditambahkan} kepala KK berhasil disinkronisasi ke anggota!`);
      fetchAll();
    } else {
      showToast(`✔️ Semua KK sudah punya kepala. Tidak ada yang perlu disinkronisasi.`);
    }
  }

  const filtered=kkList.filter(k=>{
    const q=search.trim().toLowerCase();
    if(!q)return true;
    return (k.kepala_keluarga??"").toLowerCase().includes(q)||(k.no_kk??"").includes(q)||(k.rt??"").includes(q);
  });
  const activeKKData=kkList.find(k=>k.id===activeKK);
  const activeAnggota=activeKK?(anggotaMap[activeKK]||[]):[];

  return(
    <div className="admin-page heroic-bg" style={{ minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      {toast.msg&&<div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:toast.ok?"#2d5a40":"#B23A2A",color:"white",padding:"10px 20px",borderRadius:12,zIndex:999,fontSize:14.5,boxShadow:"0 4px 20px rgba(0,0,0,0.15)",maxWidth:"85vw",textAlign:"center"}}>{toast.msg}</div>}

      <header style={{background:"#f5f0e8",borderBottom:"1px solid rgba(45,90,64,0.12)",padding:"14px 20px",position:"sticky",top:0,zIndex:10,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div>
            <div style={{fontWeight:800,fontSize:15.5,color:"#1a2e1f",display:"flex",alignItems:"center",gap:6}}><Users size={18.5}/> Data Warga</div>
            <div style={{fontSize:10.5,color:"#7a9a7e",textTransform:"uppercase",letterSpacing:"0.08em"}}>{kkList.length} KK · {Object.values(anggotaMap).flat().length} Jiwa</div>
          </div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {/* Tombol sinkronisasi — tampil jika ada KK yang belum punya kepala di anggota_kk */}
          {kkList.some(k=>!(anggotaMap[k.id]||[]).some(a=>a.hubungan==="kepala"))&&(
            <button onClick={sinkronisasiKepala} disabled={loading}
              style={{background:"#b8943f",color:"white",border:"none",borderRadius:10,padding:"8px 14px",fontSize:12.5,fontWeight:700,cursor:loading?"not-allowed":"pointer",display:"flex",alignItems:"center",gap:6}}>
              <RefreshCcw size={14.5} className={loading?"animate-spin":""} /> Sinkronisasi Kepala KK
              <span style={{background:"rgba(255,255,255,0.25)",borderRadius:99,padding:"1px 7px",fontSize:11.5}}>
                {kkList.filter(k=>!(anggotaMap[k.id]||[]).some(a=>a.hubungan==="kepala")).length}
              </span>
            </button>
          )}
          <button onClick={()=>unduhCsv("warga-ciburial.csv",[["Nama Kepala Keluarga","RT","Jumlah Anggota","Saldo Poin KK"],...kkList.map(k=>[k.kepala_keluarga,k.rt,(anggotaMap[k.id]||[]).length,(anggotaMap[k.id]||[]).reduce((s,a)=>s+(a.saldo_poin||0),0)])])}
            style={{background:"white",color:"#2d5a40",border:"1.5px solid rgba(45,90,64,0.3)",borderRadius:10,padding:"0 14px",minHeight:44,fontSize:13.5,fontWeight:700,cursor:"pointer"}}>
            ⬇ Unduh CSV
          </button>
          <button onClick={()=>{setFormKK(emptyKK);setEditKKId(null);setShowFormKK(!showFormKK);setActiveKK(null);}} style={{background:"#2d5a40",color:"white",border:"none",borderRadius:10,padding:"8px 16px",fontSize:13.5,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
            {showFormKK ? <><X size={16.5}/> Tutup</> : <><Plus size={16.5}/> Tambah KK</>}
          </button>
        </div>
      </header>

      <div style={{maxWidth:1000,margin:"0 auto",padding:"20px 16px"}}>

        {/* Form KK */}
        {showFormKK&&(
          <div className="card-heroic">
            <h3 style={{margin:"0 0 16px",color:"#1a2e1f",fontSize:15.5,display:"flex",alignItems:"center",gap:8}}>{editKKId ? <><Edit2 size={16.5}/> Ubah KK</> : <><Plus size={16.5}/> Tambah KK Baru</>}</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {[{label:"No. KK *",key:"no_kk",ph:"3204xxxxxxxxxxxx"},{label:"Kepala Keluarga *",key:"kepala_keluarga",ph:"Nama lengkap"},{label:"No. WhatsApp",key:"no_wa",ph:"08xxxxxxxxxx"},{label:"Kartu NFC KK (baru)",key:"nfc_id",ph:editKKId?"Isi hanya bila mengganti kartu":"ID kartu, boleh kosong"}].map(f=>(
                <div key={f.key}><label style={LS}>{f.label}</label><input value={(formKK as any)[f.key]} onChange={e=>setFormKK({...formKK,[f.key]:e.target.value})} placeholder={f.ph} style={IS}/></div>
              ))}
              <div style={{gridColumn:"1/-1"}}><label style={LS}>Alamat</label><input value={formKK.alamat} onChange={e=>setFormKK({...formKK,alamat:e.target.value})} placeholder="Alamat lengkap" style={IS}/></div>
              <div><label style={LS}>RT</label><select value={formKK.rt} onChange={e=>setFormKK({...formKK,rt:e.target.value})} style={IS}>{["01","02","03","04","05"].map(v=><option key={v} value={v}>RT {v}</option>)}</select></div>
              <div><label style={LS}>Status</label><select value={formKK.status} onChange={e=>setFormKK({...formKK,status:e.target.value})} style={IS}><option value="tetap">Warga Tetap</option><option value="pendatang">Pendatang</option><option value="perantau">Perantau</option></select></div>
              <div><label style={LS}>Pekerjaan Kepala KK</label><select value={formKK.pekerjaan_kepala} onChange={e=>setFormKK({...formKK,pekerjaan_kepala:e.target.value})} style={IS}>{PEKERJAAN.map(p=><option key={p.v} value={p.v}>{p.l}</option>)}</select></div>
              <div><label style={LS}>Tgl Lahir Kepala KK</label><input type="date" value={formKK.tgl_lahir_kepala} onChange={e=>setFormKK({...formKK,tgl_lahir_kepala:e.target.value})} style={IS}/></div>
              <div><label style={LS}>Golongan Zakat</label><select value={formKK.golongan_zakat} onChange={e=>setFormKK({...formKK,golongan_zakat:e.target.value})} style={IS}>{GOLONGAN_ZAKAT.map(g=><option key={g.v} value={g.v}>{g.l}</option>)}</select></div>
              {/* Auto-suggest hint */}
              {formKK.pekerjaan_kepala&&["pns","tni_polri","wiraswasta"].includes(formKK.pekerjaan_kepala)&&formKK.golongan_zakat==="netral"&&(
                <div style={{gridColumn:"1/-1",padding:"8px 12px",background:"rgba(45,90,64,0.07)",borderRadius:10,fontSize:12.5,color:"#2d5a40",display:"flex",alignItems:"center",gap:8}}>
                  <Info size={16.5} /> <div><strong>Saran:</strong> Pekerjaan {PEKERJAAN.find(p=>p.v===formKK.pekerjaan_kepala)?.l} biasanya termasuk <strong>Muzakki</strong> (wajib bayar zakat).</div>
                </div>
              )}
              {formKK.pekerjaan_kepala&&["buruh","petani","tidak_bekerja","nelayan","guru_honorer"].includes(formKK.pekerjaan_kepala)&&formKK.golongan_zakat==="netral"&&(
                <div style={{gridColumn:"1/-1",padding:"8px 12px",background:"rgba(184,148,63,0.08)",borderRadius:10,fontSize:12.5,color:"#b8943f",display:"flex",alignItems:"center",gap:8}}>
                  <Info size={16.5} /> <div><strong>Saran:</strong> Pekerjaan {PEKERJAAN.find(p=>p.v===formKK.pekerjaan_kepala)?.l} perlu dikaji — kemungkinan termasuk <strong>Mustahiq</strong>.</div>
                </div>
              )}
              {formKK.golongan_zakat==="mustahiq"&&<div><label style={LS}>Kategori Mustahiq</label><select value={formKK.kategori_mustahiq} onChange={e=>setFormKK({...formKK,kategori_mustahiq:e.target.value})} style={IS}><option value="">-- Pilih --</option>{KATEGORI_MUSTAHIQ.map(k=><option key={k.v} value={k.v}>{k.l}</option>)}</select></div>}
            </div>
            <p style={{fontSize:12.5,color:"#4E5B52",margin:"12px 0 0",lineHeight:1.55}}>
              ID kartu tidak disimpan polos dan tidak ditampilkan lagi setelah tersimpan. Kosongkan bila kartu tidak diganti.
            </p>
            {editKKId&&(
              <label style={{display:"flex",alignItems:"center",gap:8,fontSize:13.5,color:"#9C3226",marginTop:6,minHeight:44}}>
                <input type="checkbox" checked={formKK.nfc_lepas}
                  onChange={e=>setFormKK({...formKK,nfc_lepas:e.target.checked,nfc_id:e.target.checked?"":formKK.nfc_id})}/>
                Lepas kartu dari KK ini
              </label>
            )}
            <div style={{display:"flex",gap:10,marginTop:16}}>
              <button onClick={simpanKK} disabled={loading} className="btn-heroic" style={{display:"flex",alignItems:"center",gap:8}}>
                <Save size={18.5}/> {loading ? "Menyimpan..." : editKKId ? "Simpan Perubahan" : "Simpan"}
              </button>
              <button onClick={()=>{setShowFormKK(false);setFormKK(emptyKK);setEditKKId(null);}} style={{padding:"10px 20px",background:"transparent",border:"1.5px solid rgba(45,90,64,0.2)",borderRadius:10,fontSize:14.5,color:"#4E5B52",cursor:"pointer"}}>Batal</button>
            </div>
          </div>
        )}

        {/* Stats */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
          {[
            {i:<Home size={20.5}/>,v:kkList.length,l:"Total KK",c:"#2d5a40"},
            {i:<Users size={20.5}/>,v:Object.values(anggotaMap).flat().length,l:"Total Jiwa",c:"#2d5a40"},
            {i:<CheckCircle size={20.5}/>,v:kkList.filter(k=>k.golongan_zakat==="muzakki").length,l:"Muzakki",c:"#2d5a40"},
            {i:<Heart size={20.5}/>,v:kkList.filter(k=>k.golongan_zakat==="mustahiq").length,l:"Mustahiq",c:"#b8943f"}
          ].map(s=>(
            <div key={s.l} style={{background:"white",borderRadius:14,padding:"14px 16px",border:"1px solid rgba(45,90,64,0.1)",boxShadow:"0 1px 6px rgba(0,0,0,0.04)"}}>
              <div style={{color: s.c, marginBottom:4}}>{s.i}</div>
              <div style={{fontSize:22.5,fontWeight:900,color:s.c}}>{s.v}</div>
              <div style={{fontSize:11.5,color:"#7a9a7e",textTransform:"uppercase",letterSpacing:"0.06em"}}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Cari nama, No.KK, atau RT..."
          style={{width:"100%",padding:"11px 16px",borderRadius:12,border:"1.5px solid rgba(45,90,64,0.2)",fontSize:14.5,background:"white",outline:"none",marginBottom:16,boxSizing:"border-box"}}/>

        <div style={{display:"grid",gridTemplateColumns:activeKK?"1fr 1.4fr":"1fr",gap:16}}>

          {/* List KK */}
          <div className="card-heroic">
            {filtered.length===0?(
              <div style={{padding:40,textAlign:"center",color:"#a8b5a9"}}>{search?"Tidak ada hasil":"Belum ada data warga"}</div>
            ):filtered.map((kk,i)=>{
              const jml=(anggotaMap[kk.id]||[]).length;
              const gc=GC[kk.golongan_zakat]||"#9a8c85";
              return(
                <div key={kk.id} onClick={()=>setActiveKK(kk.id===activeKK?null:kk.id)}
                  style={{padding:"14px 18px",borderBottom:i<filtered.length-1?"1px solid rgba(45,90,64,0.07)":"none",cursor:"pointer",background:activeKK===kk.id?"rgba(45,90,64,0.05)":"transparent",display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:40,height:40,borderRadius:12,background:"rgba(45,90,64,0.08)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18.5,flexShrink:0,color:"#2d5a40"}}><Home size={20.5}/></div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:14.5,color:"#1a2e1f"}}>{kk.kepala_keluarga}</div>
                    <div style={{fontSize:12.5,color:"#7a9a7e",marginTop:2,display:"flex",alignItems:"center",gap:4}}>
                      RT {kk.rt||"—"} · {jml} jiwa {kk.no_wa&&<Smartphone size={12.5}/>} {(kk.nfc_id_hash||kk.nfc_id)&&<span style={{display:"inline-flex",alignItems:"center",gap:3}}><CreditCard size={12.5}/> kartu terdaftar</span>}
                    </div>
                    {kk.pekerjaan_kepala&&kk.pekerjaan_kepala!=="tidak_bekerja"&&<div style={{fontSize:11.5,color:"#a8b5a9"}}>{PEKERJAAN.find(p=>p.v===kk.pekerjaan_kepala)?.l||kk.pekerjaan_kepala}</div>}
                  </div>
                  <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                    <div style={{background:SC[kk.status]+"15",color:SC[kk.status],border:`1px solid ${SC[kk.status]}30`,borderRadius:20,padding:"2px 8px",fontSize:10.5,fontWeight:600}}>{kk.status}</div>
                    {kk.golongan_zakat!=="netral"&&<div style={{background:gc+"15",color:gc,border:`1px solid ${gc}30`,borderRadius:20,padding:"2px 8px",fontSize:10.5,fontWeight:600}}>{kk.golongan_zakat}</div>}
                  </div>
                  <div style={{display:"flex",gap:4}}>
                    <button onClick={e=>{e.stopPropagation();editKK(kk);}} style={{background:"rgba(45,90,64,0.08)",border:"none",borderRadius:8,padding:"6px 8px",cursor:"pointer",fontSize:13.5,color:"#2d5a40"}}><Edit2 size={14.5}/></button>
                    <button onClick={e=>{e.stopPropagation();hapusKK(kk.id);}} style={{background:"rgba(220,53,69,0.08)",border:"none",borderRadius:8,padding:"6px 8px",cursor:"pointer",fontSize:13.5,color:"#B23A2A"}}><Trash2 size={14.5}/></button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detail KK + Anggota */}
          {activeKK&&activeKKData&&(
            <div>
              <div style={{background:"#2d5a40",borderRadius:16,padding:"16px 20px",marginBottom:12,color:"white"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div>
                    <div style={{fontSize:11.5,opacity:0.7,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:4}}>Kepala Keluarga</div>
                    <div style={{fontWeight:800,fontSize:18.5}}>{activeKKData.kepala_keluarga}</div>
                    <div style={{fontSize:12.5,opacity:0.75,marginTop:4}}>RT {activeKKData.rt} · {activeKKData.no_kk}</div>
                    {activeKKData.no_wa&&<div style={{fontSize:12.5,opacity:0.75,display:"flex",alignItems:"center",gap:6}}><Smartphone size={12.5}/> {activeKKData.no_wa}</div>}
                    {(activeKKData.nfc_id_hash||activeKKData.nfc_id)&&<div style={{fontSize:12.5,opacity:0.75,display:"flex",alignItems:"center",gap:6}}><CreditCard size={12.5}/> Kartu KK terdaftar</div>}
                    <div style={{fontSize:11.5,opacity:0.6,marginTop:4,display:"flex",alignItems:"center",gap:6}}><Heart size={12.5}/> {GOLONGAN_ZAKAT.find(g=>g.v===activeKKData.golongan_zakat)?.l||"—"}</div>
                  </div>
                  <button onClick={()=>{setFormAnggota({...emptyAnggota,kk_id:activeKK});setEditAnggotaId(null);setShowFormAnggota(!showFormAnggota);}}
                    style={{background:"rgba(255,255,255,0.2)",border:"1px solid rgba(255,255,255,0.3)",borderRadius:10,padding:"8px 14px",color:"white",cursor:"pointer",fontSize:13.5,fontWeight:600,display:"flex",alignItems:"center",gap:6}}>
                    {showFormAnggota ? <><X size={14.5}/> Batal</> : <><Plus size={14.5}/> Tambah Anggota</>}
                  </button>
                </div>
              </div>

              {/* Form Anggota */}
              {showFormAnggota&&(
                <div className="card-heroic">
                  <h4 style={{margin:"0 0 14px",color:"#1a2e1f",fontSize:14.5}}>{editAnggotaId?"✏️ Ubah Anggota":"➕ Tambah Anggota"}</h4>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                    <div style={{gridColumn:"1/-1"}}><label style={LS}>Nama Lengkap *</label><input value={formAnggota.nama} onChange={e=>setFormAnggota({...formAnggota,nama:e.target.value})} placeholder="Nama lengkap" style={IS}/></div>
                    <div><label style={LS}>NIK</label><input value={formAnggota.nik} onChange={e=>setFormAnggota({...formAnggota,nik:e.target.value})} placeholder="3204xxxxxxxxxxxxxxxx" style={IS}/></div>
                    <div><label style={LS}>No. WhatsApp</label><input value={formAnggota.no_wa} onChange={e=>setFormAnggota({...formAnggota,no_wa:e.target.value})} placeholder="08xxxxxxxxxx" style={IS}/></div>
                    <div><label style={LS}>Tanggal Lahir</label><input type="date" value={formAnggota.tgl_lahir} onChange={e=>setFormAnggota({...formAnggota,tgl_lahir:e.target.value})} style={IS}/></div>
                    <div><label style={LS}>Hubungan</label><select value={formAnggota.hubungan} onChange={e=>setFormAnggota({...formAnggota,hubungan:e.target.value})} style={IS}>{HUBUNGAN.map(h=><option key={h.v} value={h.v}>{h.l}</option>)}</select></div>
                    <div><label style={LS}>Jenis Kelamin</label><select value={formAnggota.jenis_kelamin} onChange={e=>setFormAnggota({...formAnggota,jenis_kelamin:e.target.value})} style={IS}><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></div>
                    <div><label style={LS}>Pekerjaan</label><select value={formAnggota.pekerjaan} onChange={e=>setFormAnggota({...formAnggota,pekerjaan:e.target.value})} style={IS}>{PEKERJAAN.map(p=><option key={p.v} value={p.v}>{p.l}</option>)}</select></div>
                    <div><label style={LS}>Kartu NFC anggota (baru)</label><input value={formAnggota.nfc_id} onChange={e=>setFormAnggota({...formAnggota,nfc_id:e.target.value,nfc_lepas:false})} placeholder={editAnggotaId?"Isi hanya bila mengganti kartu":"ID kartu, boleh kosong"} style={IS}/></div>
                  </div>
                  <p style={{fontSize:12.5,color:"#4E5B52",margin:"10px 0 0",lineHeight:1.55}}>
                    ID kartu tidak disimpan polos dan tidak ditampilkan lagi setelah tersimpan. Kosongkan bila kartu tidak diganti.
                  </p>
                  {editAnggotaId&&(
                    <label style={{display:"flex",alignItems:"center",gap:8,fontSize:13.5,color:"#9C3226",marginTop:6,minHeight:44}}>
                      <input type="checkbox" checked={formAnggota.nfc_lepas}
                        onChange={e=>setFormAnggota({...formAnggota,nfc_lepas:e.target.checked,nfc_id:e.target.checked?"":formAnggota.nfc_id})}/>
                      Lepas kartu dari anggota ini
                    </label>
                  )}
                  {formAnggota.tgl_lahir&&isBalita(formAnggota.tgl_lahir)&&formAnggota.hubungan==="anak"&&(
                    <div style={{marginTop:10,padding:"10px 14px",background:"rgba(45,90,64,0.08)",borderRadius:10,fontSize:13.5,color:"#2d5a40"}}>
                      👶 <strong>Balita terdeteksi!</strong> Otomatis didaftarkan ke Posyandu.
                    </div>
                  )}
                  <div style={{display:"flex",gap:10,marginTop:14}}>
                    <button onClick={simpanAnggota} disabled={loading} className="btn-heroic">{loading?"Menyimpan...":editAnggotaId?"💾 Simpan Perubahan":"💾 Simpan"}</button>
                    <button onClick={()=>{setShowFormAnggota(false);setFormAnggota(emptyAnggota);setEditAnggotaId(null);}} style={{padding:"10px 16px",background:"transparent",border:"1.5px solid rgba(45,90,64,0.2)",borderRadius:10,fontSize:14.5,color:"#4E5B52",cursor:"pointer"}}>Batal</button>
                  </div>
                </div>
              )}

              {/* List Anggota */}
              <div className="card-heroic">
                <div style={{padding:"12px 16px",borderBottom:"1px solid rgba(45,90,64,0.08)"}}>
                  <span style={{fontSize:12.5,fontWeight:700,color:"#4E5B52",textTransform:"uppercase",letterSpacing:"0.06em"}}>Anggota ({activeAnggota.length} jiwa)</span>
                </div>
                {activeAnggota.length===0?(
                  <div style={{padding:24,textAlign:"center",color:"#a8b5a9",fontSize:13.5}}>Belum ada anggota. Klik "+ Tambah Anggota"</div>
                ):activeAnggota.map((a,i)=>{
                  const balita=a.tgl_lahir&&isBalita(a.tgl_lahir);
                  return(
                    <div key={a.id} style={{padding:"12px 16px",borderBottom:i<activeAnggota.length-1?"1px solid rgba(45,90,64,0.07)":"none",display:"flex",alignItems:"center",gap:10}}>
                      <div style={{color:"#2d5a40", flexShrink:0}}>{HI[a.hubungan]||<User size={20.5}/>}</div>
                      <div style={{flex:1}}>
                        <div style={{fontWeight:700,fontSize:14.5,color:"#1a2e1f",display:"flex",alignItems:"center",gap:6}}>
                          {a.nama}
                          {balita&&<span style={{fontSize:10.5,background:"rgba(45,90,64,0.1)",color:"#2d5a40",borderRadius:10,padding:"1px 6px",fontWeight:600,display:"flex",alignItems:"center",gap:4}}><Baby size={10.5}/> BALITA</span>}
                        </div>
                        <div style={{fontSize:11.5,color:"#7a9a7e",marginTop:2,display:"flex",alignItems:"center",gap:4,flexWrap:"wrap"}}>
                          {a.hubungan} · {a.tgl_lahir?hitungUmur(a.tgl_lahir):"—"}
                          {a.pekerjaan&&a.pekerjaan!=="tidak_bekerja"&&` · ${PEKERJAAN.find(p=>p.v===a.pekerjaan)?.l||a.pekerjaan}`}
                          {(a.nfc_id_hash||a.nfc_id)&&<span style={{display:"inline-flex",alignItems:"center",gap:3}}><CreditCard size={12.5}/> kartu terdaftar</span>}
                        </div>
                        <div style={{fontSize:11.5,color:"#2d5a40",fontWeight:600,marginTop:2,display:"flex",alignItems:"center",gap:4}}><Coins size={12.5}/> {a.saldo_poin||0} poin</div>
                      </div>
                      <div style={{display:"flex",gap:4}}>
                        <button onClick={()=>editAnggota(a)} style={{background:"rgba(45,90,64,0.08)",border:"none",borderRadius:8,padding:"5px 8px",cursor:"pointer",fontSize:12.5,color:"#2d5a40"}}><Edit2 size={12.5}/></button>
                        <button onClick={()=>hapusAnggota(a)} style={{background:"rgba(220,53,69,0.08)",border:"none",borderRadius:8,padding:"5px 8px",cursor:"pointer",fontSize:12.5,color:"#B23A2A"}}><Trash2 size={12.5}/></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}