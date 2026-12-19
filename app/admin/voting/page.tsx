"use client";
import { selCsvAman } from "@/lib/angka";
import { useState, useEffect } from "react";
import "../admin-styles-heroic.css";
import Image from "next/image";
import { supabase, isSupabaseReady } from "@/lib/admin-supabase";
import { formatJadwalWib, isoKeWibInput, parseKandidatVoting } from "@/lib/voting-meta";

interface VotingItem {
  id: string; judul: string; deskripsi: string;
  status: "aktif"|"tutup"|"draft"; tgl_mulai: string; tgl_selesai: string; created_at: string;
  jadwal_mulai?: string | null; jadwal_selesai?: string | null;
  berita_acara?: { diterbitkanPada: string; catatan?: string } | null;
  audit?: { pada: string; aktor: string; aksi: string; detail?: string }[];
  partisipasi?: number;
  partisipasi_per_rt?: { rt: string; suara: number }[];
}
interface Pilihan { id: string; voting_id: string; teks: string; jumlah_vote: number; }
interface HasilVoting extends VotingItem { pilihan: Pilihan[]; total_vote: number; }
interface KesiapanRt { rt: string; dpt: number; belumTglLahir: number; diBawah18: number; belumKartu: number | null; totalTercatat: number; }

const emptyForm: { judul:string; deskripsi:string; status:"aktif"|"tutup"|"draft"; jadwal_mulai:string; jadwal_selesai:string } = { judul:"", deskripsi:"", status:"draft", jadwal_mulai:"", jadwal_selesai:"" };
const STS = { aktif:{label:"Sedang Berjalan",bg:"#E7F1E9",color:"#1E6B3C"}, tutup:{label:"Ditutup",bg:"#F9ECE8",color:"#B23A2A"}, draft:{label:"Draf",bg:"#F1ECE1",color:"#4E5B52"} };

const fRp = (n:number) => n.toLocaleString("id-ID");
const fTgl = (s:string) => new Date(s).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});


// Ekspor CSV dari data yang sudah termuat di halaman (tanpa query baru).
function unduhCsv(namaBerkas: string, baris: (string | number)[][]) {
  const esc = (v: string | number) => selCsvAman(v);
  const isi = "\uFEFF" + baris.map((r) => r.map(esc).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([isi], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = namaBerkas; a.click();
  URL.revokeObjectURL(url);
}

interface OpsiInput { id:number; teks:string; foto:string; visiMisi:string; nomor:number; pilihanId?:string; }

export default function AdminVotingPage() {
  const [list,       setList]       = useState<HasilVoting[]>([]);
  const [cari,       setCari]       = useState("");
  const [form,       setForm]       = useState(emptyForm);
  const [tipe,       setTipe]       = useState<"PEMILU"|"MUSYAWARAH">("PEMILU");
  const [opsi,       setOpsi]       = useState<OpsiInput[]>([{id:1,teks:"",foto:"",visiMisi:"",nomor:1},{id:2,teks:"",foto:"",visiMisi:"",nomor:2}]);
  const [inklusiGolput, setInklusiGolput] = useState(false);
  const [inklusiNetral, setInklusiNetral] = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [toast,      setToast]      = useState({msg:"", type:"info"});
  const [tab,        setTab]        = useState<"daftar"|"buat">("daftar");
  const [expandId,   setExpandId]   = useState<string|null>(null);
  const [uploadingId, setUploadingId] = useState<number|null>(null);
  const [editId, setEditId] = useState<string|null>(null);
  const [kesiapan, setKesiapan] = useState<KesiapanRt[]>([]);
  const [catatanBerita, setCatatanBerita] = useState<Record<string,string>>({});
  const agendaDiedit = editId ? list.find(v=>v.id===editId) : undefined;
  const kandidatTerkunci = !!agendaDiedit && ((agendaDiedit.partisipasi ?? 0) > 0 || agendaDiedit.total_vote > 0 || agendaDiedit.status === "tutup");

  async function uploadFoto(opsiId: number, file: File) {
    setUploadingId(opsiId);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `kandidat/${Date.now()}_${opsiId}.${ext}`;
      const { error } = await supabase.storage
        .from("foto-kandidat")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from("foto-kandidat").getPublicUrl(path);
      ubahOpsi(opsiId, "foto", urlData.publicUrl);
    } catch (e: any) {
      showToast("Unggah foto gagal: " + (e?.message || "Coba lagi"), "error");
    }
    setUploadingId(null);
  }

  const showToast = (msg:string, type:"success"|"error"|"info"="info") => { setToast({msg,type}); setTimeout(()=>setToast({msg:"",type:"info"}),4000); };

  async function fetchAll() {
    try {
      const res = await fetch("/api/voting/admin");
      if (res.status === 401) {
        const app = /^\/admin\/apps\/(utama|bendahara|layanan|marketplace|konten)\//.exec(window.location.pathname);
        window.location.href = app
          ? `/admin/apps/${app[1]}/login?next=/admin/apps/${app[1]}/voting`
          : "/admin/login?next=/admin/voting";
        return;
      }
      const j = await res.json().catch(() => null);
      if (!res.ok || !j?.ok) return showToast(j?.error || "Gagal memuat agenda.", "error");
      setList(j.agendas ?? []);
      setKesiapan(j.kesiapan_dpt ?? []);
    } catch { showToast("Gagal menghubungi server E-Voting.", "error"); }
  }
  async function aksiAdmin(body: Record<string, unknown>) {
    const res = await fetch("/api/voting/admin", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || "Permintaan gagal.");
    return j;
  }
  useEffect(()=>{ fetchAll(); },[]);

  function ubahOpsi(id:number, field:"teks"|"foto"|"visiMisi", val:string) {
    setOpsi(opsi.map(o => o.id === id ? {...o, [field]:val} : o));
  }
  function ubahNomor(id:number, val:number) {
    setOpsi(opsi.map(o => o.id === id ? {...o, nomor:val} : o));
  }
  function tambahOpsi() { setOpsi([...opsi, {id: Date.now(), teks:"", foto:"", visiMisi:"", nomor: Math.max(0, ...opsi.map(o=>o.nomor)) + 1}]); }
  function hapusOpsi(id:number) { if(opsi.length>2) setOpsi(opsi.filter(o=>o.id!==id)); }

  function mulaiUbah(v: HasilVoting) {
    const {tipe:t, text} = parseJudul(v.judul);
    setEditId(v.id);
    setTipe(t === "MUSYAWARAH" ? "MUSYAWARAH" : "PEMILU");
    setForm({ judul: text, deskripsi: v.deskripsi || "", status: v.status === "tutup" ? "draft" : v.status, jadwal_mulai: isoKeWibInput(v.jadwal_mulai), jadwal_selesai: isoKeWibInput(v.jadwal_selesai) });
    setOpsi(v.pilihan.map((p, i) => { const k = parseKandidatVoting(p.teks); return { id: i + 1, teks: k.nama, foto: k.foto || "", visiMisi: k.visiMisi, nomor: k.nomor ?? i + 1, pilihanId: p.id }; }));
    setInklusiGolput(false); setInklusiNetral(false);
    setTab("buat");
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (v.total_vote > 0) showToast(`Agenda ini sudah punya ${v.total_vote} suara — agenda terkunci dan tidak bisa diubah sama sekali.`, "info");
  }

  function batalUbah() {
    setEditId(null); setForm(emptyForm);
    setOpsi([{id:1,teks:"",foto:"",visiMisi:"",nomor:1},{id:2,teks:"",foto:"",visiMisi:"",nomor:2}]);
    setInklusiGolput(false); setInklusiNetral(false);
    setTab("daftar");
  }

  async function buatVoting() {
    if (kandidatTerkunci) return showToast("Agenda terkunci: sudah ada suara masuk atau agenda sudah tutup.", "error");
    if(!form.judul.trim()) return showToast("Judul wajib diisi!", "error");
    if(!form.jadwal_mulai || !form.jadwal_selesai || form.jadwal_selesai <= form.jadwal_mulai)
      return showToast("Jadwal mulai dan selesai (jam WIB) wajib diisi, selesai harus sesudah mulai!", "error");
    const validOpsi = opsi.filter(o => o.teks.trim());
    if(validOpsi.length < 2) return showToast(tipe === "PEMILU" ? "Minimal 2 kandidat untuk pemilu!" : "Minimal 2 opsi untuk musyawarah!", "error");
    const kandidat = validOpsi.map(o => ({
      nama: o.teks.trim(),
      foto: tipe === "PEMILU" ? o.foto.trim() : "",
      visiMisi: tipe === "PEMILU" ? o.visiMisi.trim() : "",
      nomor: o.nomor,
      pilihanId: o.pilihanId,
    }));
    if (!editId) {
      if(inklusiGolput) kandidat.push({ nama: "Kotak Kosong / Golput", foto: "", visiMisi: "", nomor: Math.max(...kandidat.map(k=>k.nomor)) + 1, pilihanId: undefined });
      if(inklusiNetral) kandidat.push({ nama: "Netral / Abstain", foto: "", visiMisi: "", nomor: Math.max(...kandidat.map(k=>k.nomor)) + 1, pilihanId: undefined });
    }
    setLoading(true);
    try {
      const j = await aksiAdmin({
        aksi: editId ? "ubah" : "buat",
        id: editId ?? undefined,
        judul: `[${tipe}] ${form.judul.trim()}`,
        deskripsi: form.deskripsi,
        status: form.status,
        jadwal_mulai: form.jadwal_mulai,
        jadwal_selesai: form.jadwal_selesai,
        kandidat,
      });
      showToast("✅ " + (j.msg || "Agenda tersimpan."), "success");
      setEditId(null); setForm(emptyForm);
      setOpsi([{id:1,teks:"",foto:"",visiMisi:"",nomor:1},{id:2,teks:"",foto:"",visiMisi:"",nomor:2}]);
      setInklusiGolput(false); setInklusiNetral(false);
      setTab("daftar"); fetchAll();
    } catch (e: any) {
      showToast(e?.message || "Gagal menyimpan agenda.", "error");
    }
    setLoading(false);
  }

  async function ubahStatus(id:string, status:"aktif"|"tutup") {
    try {
      const j = await aksiAdmin({ aksi: "status", id, status });
      showToast(j.msg || `Status diubah menjadi ${STS[status].label}`, "success"); fetchAll();
    } catch (e: any) { showToast(e?.message || "Gagal mengubah status.", "error"); }
  }

  async function hapus(id:string) {
    if(!confirm("Hapus agenda ini? Hanya agenda yang belum ada suaranya yang bisa dihapus.")) return;
    try {
      const j = await aksiAdmin({ aksi: "hapus", id });
      showToast(j.msg || "Agenda dihapus.", "success"); fetchAll();
    } catch (e: any) { showToast(e?.message || "Gagal menghapus agenda.", "error"); }
  }

  async function terbitkanBeritaAcara(id:string) {
    try {
      const j = await aksiAdmin({ aksi: "berita-acara", id, catatan: catatanBerita[id] || "" });
      showToast(j.msg || "Berita acara diterbitkan.", "success"); fetchAll();
    } catch (e: any) { showToast(e?.message || "Gagal menerbitkan berita acara.", "error"); }
  }

  const totalAktif = list.filter(v=>v.status==="aktif").length;
  const totalVote  = list.reduce((s,v)=>s+v.total_vote,0);

  // Parsing helper for display in admin
  function parseKandidat(str:string) {
    const parts = str.split("|||");
    return { nama: parts[0], foto: parts[1]||null };
  }
  function parseJudul(str:string) {
    if(str.startsWith("[PEMILU] ")) return { tipe:"PEMILU", text:str.replace("[PEMILU] ","") };
    if(str.startsWith("[MUSYAWARAH] ")) return { tipe:"MUSYAWARAH", text:str.replace("[MUSYAWARAH] ","") };
    return { tipe:"STANDAR", text:str };
  }

  return (
    <div className="admin-page heroic-bg" style={{ minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      {/* Toast Notification */}
      {toast.msg&&<div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:toast.type==="success"?"#1E6B3C":toast.type==="error"?"#B23A2A":"#1E2A23",color:"white",padding:"12px 24px",borderRadius:99,zIndex:999,fontSize:15.5,fontWeight:700,boxShadow:"0 10px 25px rgba(0,0,0,0.2)",display:"flex",alignItems:"center",gap:8}}>
        {toast.type==="success"?"🎉":toast.type==="error"?"🚨":"ℹ️"} {toast.msg}
      </div>}

      {/* Header */}
      <header style={{background:"white",borderBottom:"1px solid #E3DCCF",padding:"20px 24px",position:"sticky",top:0,zIndex:10,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:16}}>
        <div style={{display:"flex",alignItems:"center",gap:16}}>
          <div>
            <div style={{fontWeight:900,fontSize:19.5,color:"#16211B",letterSpacing:"-0.02em"}}>Pemungutan Suara Komite 🗳️</div>
            <div style={{fontSize:12.5,color:"#6E7A70",textTransform:"uppercase",letterSpacing:"0.1em",fontWeight:800,marginTop:2}}>{totalAktif} Agenda Aktif • {fRp(totalVote)} Total Partisipan</div>
          </div>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <a href="/voting" target="_blank" style={{padding:"10px 20px",minHeight:44,borderRadius:12,fontSize:14.5,fontWeight:800,border:"2px solid #E3DCCF",color:"#4E5B52",textDecoration:"none",display:"flex",alignItems:"center",gap:8}}>Buka Bilik Suara ↗</a>
          <button onClick={()=>unduhCsv("pemungutan-suara-ciburial.csv",[["Judul Agenda","Status","Tanggal Mulai","Tanggal Selesai","Kandidat / Pilihan","Jumlah Suara","Total Suara Agenda"],...list.flatMap(v=>v.pilihan.length?v.pilihan.map(p=>[parseJudul(v.judul).text,STS[v.status].label,v.tgl_mulai||"",v.tgl_selesai||"",parseKandidat(p.teks).nama,v.status==="tutup"?p.jumlah_vote:"",v.status==="tutup"?v.total_vote:(v.partisipasi??0)]):[[parseJudul(v.judul).text,STS[v.status].label,v.tgl_mulai||"",v.tgl_selesai||"","",0,v.total_vote]])])}
            style={{padding:"0 16px",minHeight:44,borderRadius:12,fontSize:14.5,fontWeight:800,border:"2px solid #E3DCCF",background:"white",color:"#4E5B52",cursor:"pointer"}}>⬇ Unduh CSV</button>
          {(["daftar","buat"] as const).map(t=>(
            <button key={t} onClick={()=>setTab(t)} style={{padding:"10px 20px",borderRadius:12,fontSize:14.5,fontWeight:800,border:"none",cursor:"pointer",background:tab===t?"#16211B":"transparent",color:tab===t?"white":"#4E5B52",transition:"all 0.2s"}}>
              {t==="daftar"?"📋 Daftar Agenda":editId?"✏️ Ubah Agenda":"➕ Rancang Agenda"}
            </button>
          ))}
        </div>
      </header>

      <div style={{maxWidth:1000,margin:"0 auto",padding:"32px 20px"}}>
        
        {/* ===================== TAB BUAT AGENDA ===================== */}
        {tab==="buat"&&(
          <div style={{animation:"fadeIn 0.3s ease-out"}}>
            
            {/* Tipe Selector */}
            <div style={{display:"flex",gap:16,marginBottom:32}}>
              <div onClick={()=>{if(editId)return;setTipe("PEMILU");if(opsi.length===2&&opsi[0].teks==="") setOpsi([{id:1,teks:"Kandidat 1",foto:"",visiMisi:"",nomor:1},{id:2,teks:"Kandidat 2",foto:"",visiMisi:"",nomor:2}]);}} 
                   style={{flex:1,padding:"24px",borderRadius:24,border:`2px solid ${tipe==="PEMILU"?"#3E6B5E":"#E3DCCF"}`,background:tipe==="PEMILU"?"#E7EDF0":"white",cursor:"pointer",transition:"all 0.2s",boxShadow:tipe==="PEMILU"?"0 10px 25px rgba(45,90,64,0.1)":"none"}}>
                <div style={{fontSize:33.5,marginBottom:12}}>🧑‍💼</div>
                <div style={{fontWeight:900,fontSize:17.5,color:tipe==="PEMILU"?"#1C3A2B":"#4E5B52",marginBottom:4}}>Pemilihan (RT/RW/Pemuda)</div>
                <div style={{fontSize:14.5,color:tipe==="PEMILU"?"#3E6B5E":"#6E7A70",fontWeight:600}}>Kandidat dengan opsi tautan foto wajah.</div>
              </div>
              <div onClick={()=>{if(editId)return;setTipe("MUSYAWARAH");if(opsi.length===2&&opsi[0].teks.includes("Kandidat")) setOpsi([{id:1,teks:"Setuju",foto:"",visiMisi:"",nomor:1},{id:2,teks:"Tidak Setuju",foto:"",visiMisi:"",nomor:2}]);}} 
                   style={{flex:1,padding:"24px",borderRadius:24,border:`2px solid ${tipe==="MUSYAWARAH"?"#2E7D4F":"#E3DCCF"}`,background:tipe==="MUSYAWARAH"?"#E7F1E9":"white",cursor:"pointer",transition:"all 0.2s",boxShadow:tipe==="MUSYAWARAH"?"0 10px 25px rgba(16,185,129,0.1)":"none"}}>
                <div style={{fontSize:33.5,marginBottom:12}}>⚖️</div>
                <div style={{fontWeight:900,fontSize:17.5,color:tipe==="MUSYAWARAH"?"#1C3A2B":"#4E5B52",marginBottom:4}}>Musyawarah / Keputusan</div>
                <div style={{fontSize:14.5,color:tipe==="MUSYAWARAH"?"#2E7D4F":"#6E7A70",fontWeight:600}}>Pemungutan suara Setuju/Tidak Setuju.</div>
              </div>
            </div>

            <div style={{background:"white",borderRadius:24,padding:"32px",border:"1px solid #E3DCCF",boxShadow:"0 10px 30px rgba(0,0,0,0.02)"}}>
              <h3 style={{margin:"0 0 24px",color:"#16211B",fontSize:19.5,fontWeight:900}}>{editId?"Ubah Agenda Pemungutan Suara":"Rincian Agenda Pemungutan Suara"}</h3>
              {kandidatTerkunci&&<div style={{background:"#F7EEDD",border:"1.5px solid #F7EEDD",borderRadius:12,padding:"12px 16px",marginBottom:20,fontSize:14.5,fontWeight:700,color:"#66543F"}}>🔒 Agenda ini sudah punya {agendaDiedit?.total_vote} suara. Agenda terkunci supaya suara yang masuk tidak berubah arti.</div>}
              
              <div style={{display:"flex",flexDirection:"column",gap:20,marginBottom:32}}>
                <div>
                  <label style={{display:"block",fontSize:13.5,fontWeight:800,color:"#6E7A70",marginBottom:8,textTransform:"uppercase",letterSpacing:"0.05em"}}>Judul Agenda *</label>
                  <input value={form.judul} onChange={e=>setForm({...form,judul:e.target.value})} placeholder={tipe==="PEMILU"?"Cth: Pemilihan Ketua Pemuda 2026":"Cth: Pembuatan Portal Jaga"} 
                    style={{width:"100%",padding:"14px 16px",borderRadius:12,border:"2px solid #E3DCCF",fontSize:16.5,fontWeight:600,outline:"none",background:"#FAF7F1"}}/>
                </div>
                <div>
                  <label style={{display:"block",fontSize:13.5,fontWeight:800,color:"#6E7A70",marginBottom:8,textTransform:"uppercase",letterSpacing:"0.05em"}}>Deskripsi & Latar Belakang</label>
                  <textarea value={form.deskripsi} onChange={e=>setForm({...form,deskripsi:e.target.value})} placeholder="Penjelasan singkat tujuan agenda..." rows={3}
                    style={{width:"100%",padding:"14px 16px",borderRadius:12,border:"2px solid #E3DCCF",fontSize:15.5,outline:"none",background:"#FAF7F1",resize:"none"}}/>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
                  <div>
                    <label style={{display:"block",fontSize:13.5,fontWeight:800,color:"#6E7A70",marginBottom:8,textTransform:"uppercase",letterSpacing:"0.05em"}}>Mulai (WIB)</label>
                    <input type="datetime-local" value={form.jadwal_mulai} onChange={e=>setForm({...form,jadwal_mulai:e.target.value})} style={{width:"100%",padding:"14px 16px",borderRadius:12,border:"2px solid #E3DCCF",fontSize:15.5,outline:"none",background:"#FAF7F1",fontWeight:600}}/>
                  </div>
                  <div>
                    <label style={{display:"block",fontSize:13.5,fontWeight:800,color:"#6E7A70",marginBottom:8,textTransform:"uppercase",letterSpacing:"0.05em"}}>Tutup Otomatis (WIB)</label>
                    <input type="datetime-local" value={form.jadwal_selesai} onChange={e=>setForm({...form,jadwal_selesai:e.target.value})} style={{width:"100%",padding:"14px 16px",borderRadius:12,border:"2px solid #E3DCCF",fontSize:15.5,outline:"none",background:"#FAF7F1",fontWeight:600}}/>
                  </div>
                </div>
              </div>

              <div style={{marginBottom:32}}>
                <label style={{display:"block",fontSize:13.5,fontWeight:800,color:"#6E7A70",marginBottom:8,textTransform:"uppercase",letterSpacing:"0.05em"}}>Status Agenda</label>
                <select value={form.status} onChange={e=>setForm({...form,status:e.target.value as "draft"|"aktif"})} style={{width:"100%",padding:"14px 16px",borderRadius:12,border:"2px solid #E3DCCF",fontSize:15.5,outline:"none",background:"#FAF7F1",fontWeight:700}}>
                  <option value="draft">Draf (belum dibuka)</option>
                  <option value="aktif">Aktif (dibuka sesuai jadwal)</option>
                </select>
                <div style={{fontSize:13.5,color:"#6E7A70",fontWeight:600,marginTop:8}}>Agenda tutup otomatis pada jam selesai dan tidak bisa dibuka lagi. Sesudah ada suara masuk, agenda terkunci.</div>
              </div>

              <h3 style={{margin:"0 0 16px",color:"#16211B",fontSize:17.5,fontWeight:900,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                Tentukan Pilihan / Kandidat
                {!kandidatTerkunci&&<button onClick={tambahOpsi} style={{background:"#F1ECE1",color:"#16211B",border:"none",borderRadius:8,padding:"0 12px",minHeight:44,fontSize:13.5,fontWeight:800,cursor:"pointer"}}>+ Opsi Baru</button>}
              </h3>
              
              <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:24}}>
                {opsi.map((o,i)=>(
                  <div key={o.id} style={{display:"flex",gap:12,alignItems:"flex-start",background:"#FAF7F1",padding:"16px",borderRadius:16,border:"1px solid #E3DCCF"}}>
                    <div style={{background:"#E3DCCF",color:"#6E7A70",width:28,height:28,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:13.5,flexShrink:0}}>{i+1}</div>
                    <div style={{flex:1,display:"flex",flexDirection:"column",gap:12}}>
                      <div style={{display:"flex",gap:10}}>
                        <label style={{fontSize:12.5,fontWeight:800,color:"#6E7A70"}}>NOMOR URUT
                          <input type="number" min={1} value={o.nomor} disabled={kandidatTerkunci} onChange={e=>ubahNomor(o.id,Number(e.target.value)||1)}
                            style={{display:"block",width:84,marginTop:4,padding:"12px 14px",borderRadius:8,border:"1px solid #E3DCCF",fontSize:15.5,fontWeight:800,outline:"none"}}/>
                        </label>
                        <input value={o.teks} disabled={kandidatTerkunci} onChange={e=>ubahOpsi(o.id,"teks",e.target.value)} placeholder={tipe==="PEMILU"?"Nama Lengkap Kandidat":"Teks Opsi (Setuju/Tolak dsb)"}
                          style={{flex:1,padding:"12px 14px",borderRadius:8,border:"1px solid #E3DCCF",fontSize:15.5,fontWeight:600,outline:"none"}}/>
                      </div>
                      {tipe==="PEMILU"&&<textarea value={o.visiMisi} disabled={kandidatTerkunci} onChange={e=>ubahOpsi(o.id,"visiMisi",e.target.value)} placeholder="Visi-misi kandidat (singkat, tampil di bilik suara dan papan hasil)" rows={2}
                        style={{width:"100%",padding:"12px 14px",borderRadius:8,border:"1px solid #E3DCCF",fontSize:14.5,outline:"none",resize:"vertical"}}/>}
                      {tipe==="PEMILU"&&(
                        <div style={{display:"flex",gap:10,alignItems:"flex-start"}}>
                          {/* Preview thumbnail */}
                          <label htmlFor={`foto-${o.id}`} style={{flexShrink:0,cursor:uploadingId===o.id?"wait":"pointer",position:"relative"}}>
                            <div style={{width:64,height:64,borderRadius:10,overflow:"hidden",border:"2px dashed #E3DCCF",background:"#F1ECE1",display:"flex",alignItems:"center",justifyContent:"center",fontSize:27.5,transition:"border-color 0.2s"}}
                              onMouseEnter={e=>(e.currentTarget.style.borderColor="#3E6B5E")}
                              onMouseLeave={e=>(e.currentTarget.style.borderColor="#E3DCCF")}>
                              {uploadingId===o.id ? (
                                <div style={{fontSize:13.5,color:"#3E6B5E",fontWeight:800,textAlign:"center",lineHeight:1.3}}>⏳<br/>Mengunggah...</div>
                              ) : o.foto ? (
                                <Image src={o.foto} alt="" width={64} height={64} style={{width:"100%",height:"100%",objectFit:"cover"}} onError={e=>{(e.target as HTMLImageElement).style.display="none";}} />
                              ) : "📷"}
                            </div>
                            <div style={{fontSize:10.5,color:"#9C8B76",fontWeight:700,textAlign:"center",marginTop:3,letterSpacing:"0.05em"}}>KETUK GALERI</div>
                            <input id={`foto-${o.id}`} type="file" accept="image/*" style={{display:"none"}}
                              onChange={e=>{ const f=e.target.files?.[0]; if(f) uploadFoto(o.id, f); e.target.value=""; }} />
                          </label>
                          <div style={{flex:1}}>
                            <div style={{fontSize:12.5,color:"#6E7A70",fontWeight:700,marginBottom:4}}>Foto Kandidat</div>
                            <input value={o.foto} onChange={e=>ubahOpsi(o.id,"foto",e.target.value)} placeholder="atau tempel tautan foto..." 
                              style={{width:"100%",padding:"8px 12px",borderRadius:8,border:"1px solid #E3DCCF",fontSize:13.5,outline:"none",background:"white",color:"#4E5B52"}}/>
                            {o.foto && <div style={{fontSize:12.5,color:"#2E7D4F",fontWeight:700,marginTop:4}}>✅ Foto siap digunakan</div>}
                          </div>
                        </div>
                      )}
                    </div>
                    {opsi.length>2&&!kandidatTerkunci&&<button onClick={()=>hapusOpsi(o.id)} style={{background:"#F9ECE8",color:"#C4533A",border:"none",borderRadius:8,width:36,height:36,fontSize:15.5,cursor:"pointer",fontWeight:800,flexShrink:0}}>✕</button>}
                  </div>
                ))}
              </div>

              {/* Opsi tambahan (hanya saat membuat agenda baru) */}
              {!editId&&<div style={{background:"#F1ECE1",borderRadius:16,padding:"20px",marginBottom:32}}>
                <div style={{fontSize:13.5,fontWeight:800,color:"#6E7A70",letterSpacing:"0.05em",textTransform:"uppercase",marginBottom:12}}>Opsi Pintar Tingkat Lanjut</div>
                <div style={{display:"flex",gap:24,flexWrap:"wrap"}}>
                  <label style={{display:"flex",alignItems:"center",gap:8,fontSize:15.5,fontWeight:700,color:"#4E5B52",cursor:"pointer"}}>
                    <input type="checkbox" checked={inklusiGolput} onChange={e=>setInklusiGolput(e.target.checked)} style={{width:18,height:18,accentColor:"#16211B",cursor:"pointer"}}/> Sertakan "Kotak Kosong / Golput"
                  </label>
                  <label style={{display:"flex",alignItems:"center",gap:8,fontSize:15.5,fontWeight:700,color:"#4E5B52",cursor:"pointer"}}>
                    <input type="checkbox" checked={inklusiNetral} onChange={e=>setInklusiNetral(e.target.checked)} style={{width:18,height:18,accentColor:"#16211B",cursor:"pointer"}}/> Sertakan "Netral / Abstain"
                  </label>
                </div>
              </div>}

              <button onClick={buatVoting} disabled={loading} style={{width:"100%",background:loading?"#9C8B76":"#1E2A23",color:"white",border:"none",borderRadius:16,padding:"16px",fontSize:17.5,fontWeight:800,cursor:loading?"not-allowed":"pointer",transition:"all 0.2s",boxShadow:loading?"none":"0 8px 20px rgba(30,41,59,0.3)"}}>
                {loading?"Menyimpan agenda...":editId?"💾 Simpan Perubahan Agenda":"🚀 Buat Agenda Pemungutan Suara Sekarang!"}
              </button>
              {editId&&<button onClick={batalUbah} style={{width:"100%",marginTop:12,minHeight:44,background:"white",color:"#4E5B52",border:"2px solid #E3DCCF",borderRadius:16,padding:"12px",fontSize:16.5,fontWeight:800,cursor:"pointer"}}>Batal Ubah</button>}
            </div>
          </div>
        )}

        {/* ===================== TAB DAFTAR AGENDA ===================== */}
        {tab==="daftar"&&(
          <div style={{display:"flex",flexDirection:"column",gap:24,animation:"fadeIn 0.3s ease-out"}}>
            <section style={{background:"white",borderRadius:24,border:"1px solid #E3DCCF",padding:"24px 28px"}}>
              <h3 style={{margin:"0 0 6px",fontSize:18.5,fontWeight:900,color:"#16211B"}}>Kesiapan DPT per RT</h3>
              <p style={{margin:"0 0 16px",fontSize:14.5,color:"#6E7A70",fontWeight:600}}>Pemilih 18+ terverifikasi tanggal lahir siap memilih. Lengkapi tanggal lahir dan kartu warga yang belum tercatat sebelum hari pemilihan.</p>
              <div style={{overflowX:"auto"}}>
                <table style={{width:"100%",borderCollapse:"collapse",fontSize:14.5,minWidth:560}}>
                  <thead><tr>{["RT","DPT Siap","Belum Tgl Lahir","Di Bawah 18","DPT Belum Kartu","Total Tercatat"].map(h=><th key={h} style={{textAlign:"left",padding:"8px 10px",color:"#6E7A70",fontSize:12.5,textTransform:"uppercase",letterSpacing:"0.05em",borderBottom:"2px solid #E3DCCF"}}>{h}</th>)}</tr></thead>
                  <tbody>{kesiapan.map(r=>(
                    <tr key={r.rt}>
                      <td style={{padding:"10px",fontWeight:900}}>RT {r.rt}</td>
                      <td style={{padding:"10px",fontWeight:900,color:"#1E6B3C"}}>{fRp(r.dpt)}</td>
                      <td style={{padding:"10px",fontWeight:700,color:r.belumTglLahir?"#B23A2A":"#4E5B52"}}>{fRp(r.belumTglLahir)}</td>
                      <td style={{padding:"10px"}}>{fRp(r.diBawah18)}</td>
                      <td style={{padding:"10px",fontWeight:700,color:r.belumKartu?"#B23A2A":"#4E5B52"}}>{r.belumKartu===null?"—":fRp(r.belumKartu)}</td>
                      <td style={{padding:"10px"}}>{fRp(r.totalTercatat)}</td>
                    </tr>))}
                  </tbody>
                </table>
              </div>
            </section>
            <input type="search" value={cari} onChange={e=>setCari(e.target.value)}
              placeholder="Cari judul agenda…" aria-label="Cari agenda pemungutan suara"
              style={{width:"100%",padding:"12px 14px",borderRadius:12,border:"1px solid #E3DCCF",boxSizing:"border-box"}}/>
            {list.filter(v=>!cari.trim()||v.judul.toLowerCase().includes(cari.trim().toLowerCase())).length===0?<div style={{padding:"60px 20px",textAlign:"center",color:"#9C8B76",fontSize:16.5,fontWeight:600}}>Belum ada agenda pemungutan suara dibuat.</div>
            :list.filter(v=>!cari.trim()||v.judul.toLowerCase().includes(cari.trim().toLowerCase())).map(v=>{
              const {tipe:t_tipe, text:t_teks} = parseJudul(v.judul);
              const totalV = v.total_vote;
              const terkunci = (v.partisipasi ?? 0) > 0 || totalV > 0;
              const hasilTerbuka = v.status === "tutup";
              return(
                <div key={v.id} style={{background:"white",borderRadius:24,border:"1px solid #E3DCCF",overflow:"hidden",boxShadow:"0 10px 25px rgba(0,0,0,0.02)"}}>
                  <div style={{padding:"24px 28px",borderBottom:"1px solid #F1ECE1",display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:16}}>
                    <div>
                      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
                        <span style={{background:STS[v.status].bg,color:STS[v.status].color,padding:"4px 12px",borderRadius:99,fontSize:12.5,fontWeight:800,textTransform:"uppercase",letterSpacing:"0.05em"}}>{STS[v.status].label}</span>
                        <span style={{background:t_tipe==="PEMILU"?"#E7EDF0":"#E7F1E9",color:t_tipe==="PEMILU"?"#3E6B5E":"#2E7D4F",padding:"4px 12px",borderRadius:99,fontSize:12.5,fontWeight:800}}>{t_tipe==="PEMILU"?"🧑‍💼 PEMILU KANDIDAT":"⚖️ MUSYAWARAH"}</span>
                      </div>
                      <div style={{fontWeight:900,fontSize:21.5,color:"#16211B",marginBottom:6,letterSpacing:"-0.02em"}}>{t_teks}</div>
                      <div style={{fontSize:14.5,color:"#6E7A70",fontWeight:600}}>{v.jadwal_mulai?formatJadwalWib(v.jadwal_mulai):fTgl(v.tgl_mulai)} — {v.jadwal_selesai?formatJadwalWib(v.jadwal_selesai):"tanpa jam tutup"}</div>
                      {terkunci&&<div style={{fontSize:13.5,color:"#66543F",fontWeight:800,marginTop:6}}>🔒 Terkunci — sudah ada suara masuk</div>}
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontSize:29.5,fontWeight:900,color:"#1E2A23",lineHeight:1}}>{fRp(v.partisipasi ?? totalV)}</div>
                      <div style={{fontSize:12.5,fontWeight:800,color:"#9C8B76",textTransform:"uppercase",letterSpacing:"0.05em",marginTop:6}}>Partisipasi Pemilih</div>
                    </div>
                  </div>

                  <div style={{padding:"16px 28px",background:"#FAF7F1",display:"flex",flexDirection:"column",gap:12}}>
                    {!hasilTerbuka&&<div style={{fontSize:14.5,color:"#6E7A70",fontWeight:700}}>Hasil per kandidat dibuka sesudah agenda tutup. Selama berjalan hanya partisipasi yang tampil.</div>}
                    {v.pilihan.map(p=>{
                      const {nama,foto,visiMisi,nomor} = parseKandidatVoting(p.teks);
                      const pct = totalV===0?0:Math.round((p.jumlah_vote/totalV)*100);
                      return(
                        <div key={p.id} style={{display:"flex",alignItems:"center",gap:16}}>
                          {t_tipe==="PEMILU"&&(
                            <div style={{width:40,height:40,borderRadius:"50%",background:"#E3DCCF",overflow:"hidden",flexShrink:0,border:"2px solid white",boxShadow:"0 2px 8px rgba(0,0,0,0.1)"}}>
                              {foto?<Image src={foto} alt={nama} width={40} height={40} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:19.5}}>👤</div>}
                            </div>
                          )}
                          <div style={{flex:1}}>
                            <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                              <span style={{fontSize:15.5,fontWeight:800,color:"#4E5B52"}}>{nomor?`Nomor ${nomor} · `:""}{nama}{visiMisi?<span style={{display:"block",fontSize:13.5,fontWeight:600,color:"#6E7A70",marginTop:2}}>{visiMisi}</span>:null}</span>
                              {hasilTerbuka&&<span style={{fontSize:14.5,fontWeight:800,color:"#16211B"}}>{fRp(p.jumlah_vote)} <span style={{color:"#9C8B76"}}>({pct}%)</span></span>}
                            </div>
                            {hasilTerbuka&&<div style={{height:8,background:"#E3DCCF",borderRadius:99,overflow:"hidden"}}>
                              <div style={{height:"100%",width:`${pct}%`,background:"#1E2A23",borderRadius:99}}/>
                            </div>}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {(v.partisipasi_per_rt?.length ?? 0) > 0 && (
                    <div style={{padding:"14px 28px",background:"white",borderTop:"1px solid #F1ECE1",fontSize:14.5,fontWeight:700,color:"#4E5B52"}}>
                      Partisipasi per RT: {v.partisipasi_per_rt!.map(r=>`RT ${r.rt} ${fRp(r.suara)}`).join(" · ")}
                    </div>
                  )}
                  {hasilTerbuka && (
                    <div style={{padding:"16px 28px",background:"#F7EEDD",borderTop:"1px solid #F1ECE1"}}>
                      <div style={{fontWeight:900,color:"#16211B",marginBottom:6}}>Berita Acara & Pengumuman Hasil Resmi</div>
                      {v.berita_acara
                        ? <div style={{fontSize:14.5,color:"#4E5B52",fontWeight:600}}>Diterbitkan {formatJadwalWib(v.berita_acara.diterbitkanPada)}{v.berita_acara.catatan?` — ${v.berita_acara.catatan}`:""}</div>
                        : <div style={{fontSize:14.5,color:"#6E7A70",fontWeight:600}}>Belum diterbitkan. Hasil final sudah tampil di papan publik; terbitkan berita acara untuk penetapan resmi.</div>}
                      <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}>
                        <input value={catatanBerita[v.id]||""} onChange={e=>setCatatanBerita({...catatanBerita,[v.id]:e.target.value})} placeholder="Catatan penetapan (opsional)"
                          style={{flex:1,minWidth:220,padding:"10px 12px",borderRadius:8,border:"1px solid #E3DCCF",fontSize:14.5}}/>
                        <button onClick={()=>terbitkanBeritaAcara(v.id)} style={{padding:"0 16px",minHeight:44,borderRadius:8,fontSize:14.5,fontWeight:800,background:"#1E2A23",color:"white",border:"none",cursor:"pointer"}}>{v.berita_acara?"Perbarui Berita Acara":"Terbitkan Berita Acara"}</button>
                      </div>
                    </div>
                  )}
                  <div style={{padding:"12px 28px",background:"white",borderTop:"1px solid #F1ECE1"}}>
                    <button onClick={()=>setExpandId(expandId===v.id?null:v.id)} style={{background:"transparent",border:"none",padding:0,minHeight:44,fontSize:14.5,fontWeight:800,color:"#3E6B5E",cursor:"pointer"}}>
                      {expandId===v.id?"Sembunyikan":"Lihat"} Log Audit ({v.audit?.length ?? 0})
                    </button>
                    {expandId===v.id&&(
                      <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:8}}>
                        {(v.audit?.length ?? 0)===0
                          ? <div style={{fontSize:14.5,color:"#6E7A70"}}>Belum ada catatan audit.</div>
                          : v.audit!.map((a,i)=>(
                            <div key={i} style={{fontSize:14,color:"#4E5B52",background:"#FAF7F1",borderRadius:10,padding:"10px 12px"}}>
                              <b>{a.aksi}</b> · {a.aktor} · {formatJadwalWib(a.pada)}{a.detail?<div style={{marginTop:2}}>{a.detail}</div>:null}
                            </div>))}
                      </div>
                    )}
                  </div>
                  <div style={{padding:"16px 28px",borderTop:"1px solid #F1ECE1",display:"flex",justifyContent:"space-between",background:"white",alignItems:"center",flexWrap:"wrap",gap:16}}>
                    <div style={{display:"flex",gap:8}}>
                      {v.status==="draft"&&<button onClick={()=>ubahStatus(v.id,"aktif")} style={{padding:"8px 16px",borderRadius:8,fontSize:14.5,fontWeight:700,background:"#E7F1E9",color:"#1E6B3C",border:"none",cursor:"pointer"}}>▶ Buka Pemungutan Suara</button>}
                      {v.status==="aktif"&&<button onClick={()=>ubahStatus(v.id,"tutup")} style={{padding:"8px 16px",borderRadius:8,fontSize:14.5,fontWeight:700,background:"#F9ECE8",color:"#B23A2A",border:"none",cursor:"pointer"}}>⏹ Tutup Pemungutan Suara</button>}
                    </div>
                    <div style={{display:"flex",gap:8}}>
                      {!terkunci&&v.status!=="tutup"&&<button onClick={()=>mulaiUbah(v)} style={{padding:"0 16px",minHeight:44,borderRadius:8,fontSize:14.5,fontWeight:700,background:"#E7EDF0",color:"#2D5A40",border:"1px solid #E7EDF0",cursor:"pointer"}}>✏️ Ubah Agenda</button>}
                      {!terkunci&&v.status!=="tutup"&&<button onClick={()=>hapus(v.id)} style={{padding:"0 16px",minHeight:44,borderRadius:8,fontSize:14.5,fontWeight:700,background:"#F9ECE8",color:"#C4533A",border:"none",cursor:"pointer"}}>🗑️ Hapus Agenda</button>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <style>{`@keyframes fadeIn {from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}