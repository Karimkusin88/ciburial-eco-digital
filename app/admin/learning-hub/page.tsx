"use client";
import { useState, useEffect } from "react";
import { Book, PlaySquare, FileText, Image as ImageIcon, Laptop, CheckCircle, XCircle, Trash2, Edit2, Upload, Folder, Save, Smartphone, Users } from "@/components/ui/IkonTangan";
import Image from "next/image";
import "../admin-styles-heroic.css";
import { supabase, isSupabaseReady } from "@/lib/admin-supabase";

type Tab = "buku"|"video"|"dokumen"|"galeri"|"lab"|"pengguna";
const TABS: {key:Tab;icon:React.ReactNode;label:string}[] = [
  {key:"buku",icon:<Book size={20} />,label:"Buku"},
  {key:"video",icon:<PlaySquare size={20} />,label:"Video"},
  {key:"dokumen",icon:<FileText size={20} />,label:"Dokumen"},
  {key:"galeri",icon:<ImageIcon size={20} />,label:"Galeri"},
  {key:"lab",icon:<Laptop size={20} />,label:"Komputer"},
  {key:"pengguna",icon:<Users size={20} />,label:"Pengguna & Sesi"},
];

const EB = {judul:"",penulis:"",icon:"📕",kategori:"umum",status:"tersedia",deskripsi:"",foto_sampul:"",jenis_buku:"fisik",file_url:""};
const EV = {judul:"",url:"",kategori:"umum",durasi:"",deskripsi:""};
const ED = {judul:"",url:"",tipe:"PDF",ukuran:"",deskripsi:""};
const EG = {judul:"",url:"",deskripsi:""};
const EL = {nomor_pc:"",status:"tersedia",spesifikasi:""};

const IS: React.CSSProperties = {width:"100%",minHeight:44,padding:"11px 14px",borderRadius:10,border:"1.5px solid rgba(45,90,64,0.2)",fontSize:13,background:"#fafaf8",outline:"none",boxSizing:"border-box",fontFamily:"inherit"};

export default function AdminLearningHub() {
  const [tab, setTab] = useState<Tab>("buku");
  const [toast, setToast] = useState<{ pesan: string; ok: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string|null>(null);
  const [books, setBooks] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [galeri, setGaleri] = useState<any[]>([]);
  const [labPCs, setLabPCs] = useState<any[]>([]);
  const [pengguna, setPengguna] = useState<any[]>([]);
  const [sesi, setSesi] = useState<any[]>([]);
  const [gagalPengguna, setGagalPengguna] = useState("");
  const [fB, setFB] = useState({...EB});
  const [fV, setFV] = useState({...EV});
  const [fD, setFD] = useState({...ED});
  const [fG, setFG] = useState({...EG});
  const [fL, setFL] = useState({...EL});

  const showToast = (pesan: string, ok = true) => { setToast({ pesan, ok }); setTimeout(()=>setToast(null),4000); };

  async function fetchAll() {
    if(!isSupabaseReady()) return;
    const [b,v,d,g,l] = await Promise.all([
      supabase.from("buku_perpustakaan").select("*").order("judul"),
      supabase.from("video_pembelajaran").select("*").order("created_at",{ascending:false}),
      supabase.from("dokumen_hub").select("*").order("created_at",{ascending:false}),
      supabase.from("galeri_hub").select("*").order("created_at",{ascending:false}),
      supabase.from("lab_komputer").select("*").order("nomor_pc"),
    ]);
    if(b.data) setBooks(b.data);
    if(v.data) setVideos(v.data);
    if(d.data) setDocs(d.data);
    if(g.data) setGaleri(g.data);
    if(l.data) setLabPCs(l.data);
    // Baca-saja: daftar pengguna & sesi belajar. Kolom sensitif
    // (kata sandi/PIN/token) tidak pernah ditampilkan.
    // Kolom user_learning tidak terdokumentasi di kode; coba set kolom aman
    // berurutan, jangan pernah select * (bisa ikut membawa kata sandi).
    let u: any = { data: null, error: { message: "belum dicoba" } };
    for (const kolom of ["id,nama,username,email,kelas,peran,created_at","id,nama,username,email,created_at","id,nama_lengkap,username,created_at","id,nama,created_at","id,created_at"]) {
      u = await supabase.from("user_learning").select(kolom).limit(200);
      if (!u.error) break;
    }
    const ss = await supabase.from("sesi_learning").select("id,aktivitas,tanggal").order("tanggal",{ascending:false}).limit(100);
    if (u.error && ss.error) setGagalPengguna("Daftar pengguna dan sesi gagal dimuat.");
    else {
      setGagalPengguna("");
      if (u.data) setPengguna(u.data);
      if (ss.data) setSesi(ss.data);
    }
  }

  useEffect(()=>{ fetchAll(); },[]);

  async function uploadFile(file: File, bucket: string): Promise<string|null> {
    setUploading(true);
    const ext = file.name.split('.').pop();
    const name = `${bucket}-${Date.now()}.${ext}`;
    const {error} = await supabase.storage.from(bucket).upload(name, file, {upsert:true});
    setUploading(false);
    if(error){ showToast("Unggah gagal: "+error.message, false); return null; }
    const {data} = supabase.storage.from(bucket).getPublicUrl(name);
    showToast("Berkas berhasil diunggah.");
    return data.publicUrl;
  }

  function openAdd() {
    setEditId(null);
    setFB({...EB}); setFV({...EV}); setFD({...ED}); setFG({...EG}); setFL({...EL});
    setShowModal(true);
  }

  function openEdit(item:any) {
    setEditId(item.id);
    if(tab==="buku") setFB({judul:item.judul,penulis:item.penulis||"",icon:item.icon||"📕",kategori:item.kategori||"umum",status:item.status||"tersedia",deskripsi:item.deskripsi||"",foto_sampul:item.foto_sampul||"",jenis_buku:item.jenis_buku||"fisik",file_url:item.file_url||""});
    if(tab==="video") setFV({judul:item.judul,url:item.url||"",kategori:item.kategori||"umum",durasi:item.durasi||"",deskripsi:item.deskripsi||""});
    if(tab==="dokumen") setFD({judul:item.judul,url:item.url||"",tipe:item.tipe||"PDF",ukuran:item.ukuran||"",deskripsi:item.deskripsi||""});
    if(tab==="galeri") setFG({judul:item.judul||"",url:item.url||"",deskripsi:item.deskripsi||""});
    if(tab==="lab") setFL({nomor_pc:String(item.nomor_pc||""),status:item.status||"tersedia",spesifikasi:item.spesifikasi||""});
    setShowModal(true);
  }

  async function handleSave() {
    if(!isSupabaseReady()) return;
    setLoading(true);
    let tbl="", payload:any={};
    if(tab==="buku"){ tbl="buku_perpustakaan"; payload=fB; if(!payload.judul){showToast("Judul wajib diisi.",false);setLoading(false);return;} }
    if(tab==="video"){ tbl="video_pembelajaran"; payload=fV; if(!payload.judul||!payload.url){showToast("Judul dan tautan video wajib diisi.",false);setLoading(false);return;} }
    if(tab==="dokumen"){ tbl="dokumen_hub"; payload=fD; if(!payload.judul||!payload.url){showToast("Judul dan tautan dokumen wajib diisi.",false);setLoading(false);return;} }
    if(tab==="galeri"){ tbl="galeri_hub"; payload=fG; if(!payload.url){showToast("Foto wajib diisi.",false);setLoading(false);return;} }
    if(tab==="lab"){ tbl="lab_komputer"; payload={...fL,nomor_pc:Number(fL.nomor_pc)}; if(!fL.nomor_pc){showToast("Nomor komputer wajib diisi.",false);setLoading(false);return;} }
    if(!tbl){ setLoading(false); return; }
    const {error} = editId
      ? await supabase.from(tbl).update(payload).eq("id",editId)
      : await supabase.from(tbl).insert(payload);
    setLoading(false);
    if(error) {
      // Jujur + formulir tetap terbuka dengan isian utuh untuk diperbaiki.
      showToast("Gagal menyimpan: " + error.message + " Isianmu tidak hilang.", false);
      return;
    }
    showToast(editId ? "Perubahan tersimpan." : "Data baru tersimpan.");
    setShowModal(false); setEditId(null); fetchAll();
  }

  async function handleDelete(id:string) {
    if(!confirm("Hapus data ini? Data yang terhapus tidak bisa dikembalikan.")) return;
    const tblMap:Record<string,string> = {buku:"buku_perpustakaan",video:"video_pembelajaran",dokumen:"dokumen_hub",galeri:"galeri_hub",lab:"lab_komputer"};
    const {error} = await supabase.from(tblMap[tab]).delete().eq("id",id);
    if(error) showToast("Gagal menghapus: " + error.message, false);
    else { showToast("Data terhapus."); fetchAll(); }
  }

  const counts = {buku:books.length,video:videos.length,dokumen:docs.length,galeri:galeri.length,lab:labPCs.length,pengguna:pengguna.length};
  const currentList = tab==="buku"?books:tab==="video"?videos:tab==="dokumen"?docs:tab==="galeri"?galeri:tab==="lab"?labPCs:[];

  // Upload helper component inline
  function UploadOrUrl({label, value, onChange, bucket, accept, urlPlaceholder}:{label:string;value:string;onChange:(v:string)=>void;bucket:string;accept:string;urlPlaceholder:string}) {
    return (
      <div>
        <div style={{fontSize:11,fontWeight:700,color:"#7a9a7e",marginBottom:8,textTransform:"uppercase",letterSpacing:".06em"}}>{label}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
          <div style={{padding:"10px 12px",borderRadius:10,background:"rgba(46,125,79,0.06)",border:"1.5px solid rgba(46,125,79,0.2)",fontSize:11,fontWeight:700,color:"#2d5a40",textAlign:"center",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}><Smartphone size={14} /> Dari Tautan</div>
          <div style={{padding:"10px 12px",borderRadius:10,background:"rgba(46,125,79,0.06)",border:"1.5px solid rgba(46,125,79,0.2)",fontSize:11,fontWeight:700,color:"#2d5a40",textAlign:"center",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}><Upload size={14} /> Unggah Berkas</div>
        </div>
        <input style={{...IS,marginBottom:8}} placeholder={urlPlaceholder} value={value} onChange={e=>onChange(e.target.value)} />
        <label style={{display:"flex",alignItems:"center",gap:10,minHeight:44,padding:"10px 14px",borderRadius:10,border:"1.5px dashed rgba(45,90,64,0.3)",cursor:"pointer",background:"rgba(46,125,79,0.03)"}}>
          <Folder size={18} color="#2d5a40" />
          <span style={{fontSize:12,color:"#4E5B52",fontWeight:600}}>{uploading?"Mengunggah…":"Pilih berkas dari perangkat"}</span>
          <input type="file" accept={accept} style={{display:"none"}} onChange={async e=>{
            const file=e.target.files?.[0]; if(!file) return;
            const url = await uploadFile(file, bucket);
            if(url) onChange(url);
          }}/>
        </label>
        {value && (
          <div style={{marginTop:8,padding:"8px 12px",borderRadius:8,background:"rgba(46,125,79,0.06)",fontSize:11,color:"#2d5a40",fontWeight:600,wordBreak:"break-all"}}>
            <CheckCircle size={14} style={{display:"inline",marginRight:4}} /> {value.startsWith("http")?value.substring(0,60)+"...":value}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="admin-page heroic-bg" style={{minHeight:"100vh",fontFamily:"'Segoe UI',system-ui,sans-serif"}}>
      {toast && <div role={toast.ok?"status":"alert"} style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:toast.ok?"#2d5a40":"#8B2020",color:"white",padding:"12px 20px",borderRadius:12,zIndex:999,fontSize:14,fontWeight:700,boxShadow:"0 4px 20px rgba(0,0,0,.15)",maxWidth:"92vw",display:"flex",alignItems:"center",gap:8}}>{toast.ok?<CheckCircle size={16}/>:<XCircle size={16}/>} {toast.pesan}</div>}

      <div style={{maxWidth:960,margin:"0 auto",padding:"24px 16px 0",display:"flex",flexWrap:"wrap",gap:12,alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <h1 style={{margin:0,fontSize:24,fontWeight:800,color:"#1a2e1f",display:"flex",alignItems:"center",gap:8}}><Book size={22} /> Ruang Belajar</h1>
          <p style={{margin:"4px 0 0",fontSize:14,color:"#4E5B52"}}>Kelola buku, video, dokumen, galeri, komputer, dan lihat pengguna serta sesi belajar.</p>
        </div>
        {tab!=="pengguna" && (
          <button onClick={openAdd} style={{minHeight:44,background:"#2d5a40",color:"white",border:"none",borderRadius:12,padding:"10px 20px",fontWeight:700,fontSize:14,cursor:"pointer"}}>+ Tambah Data</button>
        )}
      </div>

      <div style={{maxWidth:960,margin:"0 auto",padding:"20px 16px"}}>
        {/* Stat cards */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:12,marginBottom:20}}>
          {TABS.map(t=>(
            <button key={t.key} onClick={()=>setTab(t.key)} aria-pressed={tab===t.key} style={{minHeight:44,background:"white",borderRadius:14,padding:"14px 8px",border:`2px solid ${tab===t.key?"#2E7D4F":"rgba(45,90,64,0.1)"}`,textAlign:"center",cursor:"pointer",fontFamily:"inherit"}}>
              <div style={{display:"flex",justifyContent:"center",marginBottom:4,color:"#2d5a40"}}>{t.icon}</div>
              <div style={{fontSize:22,fontWeight:900,color:"#1a2e1f"}}>{counts[t.key]}</div>
              <div style={{fontSize:11,color:tab===t.key?"#2d5a40":"#7a9a7e",fontWeight:700}}>{t.label}</div>
            </button>
          ))}
        </div>

        {tab==="pengguna" ? (
          <div style={{display:"flex",flexDirection:"column",gap:16}}>
            {gagalPengguna && <div role="alert" style={{background:"#fdf0f0",border:"1px solid #e5b4b4",color:"#8b2020",borderRadius:12,padding:"12px 16px",fontSize:14}}>{gagalPengguna}</div>}
            <section className="card-heroic" style={{padding:20}}>
              <h2 style={{margin:"0 0 4px",fontSize:16,fontWeight:800,color:"#1a2e1f"}}>Pengguna Ruang Belajar ({pengguna.length})</h2>
              <p style={{margin:"0 0 14px",fontSize:13,color:"#7a9a7e"}}>Baca-saja. Kata sandi dan data sensitif tidak ditampilkan.</p>
              {pengguna.length===0 ? <p style={{color:"#a8b5a9",margin:0}}>Belum ada pengguna tercatat.</p> : (
                <ul style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:10}}>
                  {pengguna.map((u,i)=>(
                    <li key={u.id||i} style={{borderBottom:"1px solid rgba(0,0,0,0.05)",paddingBottom:10}}>
                      <div style={{fontWeight:700,color:"#1a2e1f",fontSize:14}}>{u.nama||u.nama_lengkap||u.username||u.email||"Pengguna"}</div>
                      <div style={{fontSize:12,color:"#7a9a7e"}}>
                        {[u.username&&u.nama?("@"+u.username):null, u.kelas||u.kategori||u.peran||u.role||null,
                          u.created_at?("terdaftar "+new Date(u.created_at).toLocaleDateString("id-ID")):null]
                          .filter(Boolean).join(" · ") || "—"}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card-heroic" style={{padding:20}}>
              <h2 style={{margin:"0 0 4px",fontSize:16,fontWeight:800,color:"#1a2e1f"}}>Sesi Belajar Terakhir ({sesi.length})</h2>
              <p style={{margin:"0 0 14px",fontSize:13,color:"#7a9a7e"}}>Baca-saja, 100 sesi paling baru.</p>
              {sesi.length===0 ? <p style={{color:"#a8b5a9",margin:0}}>Belum ada sesi belajar tercatat.</p> : (
                <ul style={{listStyle:"none",margin:0,padding:0,display:"flex",flexDirection:"column",gap:10}}>
                  {sesi.map((x,i)=>(
                    <li key={x.id||i} style={{borderBottom:"1px solid rgba(0,0,0,0.05)",paddingBottom:10,fontSize:14,color:"#33503d"}}>
                      <strong>{x.aktivitas||"Sesi belajar"}</strong>
                      <span style={{color:"#7a9a7e",fontSize:12}}> · {x.tanggal?new Date(x.tanggal).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}):"tanggal tidak tercatat"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : (
        <div className="card-heroic" style={{padding:0,overflow:"hidden"}}>
          <div style={{padding:"16px 20px",borderBottom:"1px solid rgba(45,90,64,0.08)"}}>
            <div style={{fontWeight:800,fontSize:14,color:"#1a2e1f",display:"flex",alignItems:"center",gap:8}}>
              {tab==="buku"?<Book size={18}/>:tab==="video"?<PlaySquare size={18}/>:tab==="dokumen"?<FileText size={18}/>:tab==="galeri"?<ImageIcon size={18}/>:<Laptop size={18}/>} 
              Daftar {TABS.find(t=>t.key===tab)?.label} ({currentList.length})
            </div>
          </div>
          {currentList.length===0 ? (
            <div style={{padding:60,textAlign:"center",color:"#a8b5a9",fontWeight:600}}>
              <div style={{fontSize:40,marginBottom:12,opacity:.3}}>📭</div>
              Belum ada data. Tekan “+ Tambah Data” untuk mulai.
            </div>
          ) : (
            <div style={{maxHeight:520,overflowY:"auto"}}>
              {currentList.map(item=>(
                <div key={item.id} style={{padding:"14px 20px",borderBottom:"1px solid rgba(0,0,0,0.04)",display:"flex",alignItems:"center",gap:14,transition:"background .2s"}}
                  onMouseOver={e=>(e.currentTarget.style.background="rgba(46,125,79,0.02)")}
                  onMouseOut={e=>(e.currentTarget.style.background="")}>
                  {/* Thumbnail */}
                  {(tab==="buku"&&item.foto_sampul) ? (
                    <Image src={item.foto_sampul} alt="" width={44} height={56} style={{width:44,height:56,borderRadius:8,objectFit:"cover",flexShrink:0,border:"1px solid rgba(0,0,0,0.08)"}}/>
                  ) : tab==="galeri"&&item.url ? (
                    <Image src={item.url} alt="" width={56} height={44} style={{width:56,height:44,borderRadius:8,objectFit:"cover",flexShrink:0}}/>
                  ) : (
                    <div style={{width:44,height:44,borderRadius:12,background:"rgba(46,125,79,0.08)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0,color:"#2d5a40"}}>
                      {tab==="buku"?<Book size={20}/>:tab==="video"?<PlaySquare size={20}/>:tab==="dokumen"?<FileText size={20}/>:tab==="galeri"?<ImageIcon size={20}/>:<Laptop size={20}/>}
                    </div>
                  )}
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:14,fontWeight:700,color:"#1a2e1f",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                      {tab==="lab"?`Komputer ${item.nomor_pc}`:item.judul}
                    </div>
                    <div style={{fontSize:12,color:"#7a9a7e",marginTop:2}}>
                      {tab==="buku"&&<><span style={{fontWeight:800,color:item.jenis_buku==="ebook"?"#3E6B5E":"#A9761F"}}>[{item.jenis_buku==="ebook"?"Buku Digital":"Fisik"}]</span> {item.penulis||"—"} · {item.kategori}</>}
                      {tab==="video"&&`${item.kategori||"Umum"} · ${item.durasi||"—"}`}
                      {tab==="dokumen"&&`${item.tipe||"PDF"} · ${item.ukuran||"—"}`}
                      {tab==="galeri"&&(item.deskripsi||"Foto kegiatan")}
                      {tab==="lab"&&(item.spesifikasi||"—")}
                    </div>
                  </div>
                  {(tab==="buku"||tab==="lab")&&(
                    <span style={{fontSize:10,fontWeight:800,padding:"4px 10px",borderRadius:99,flexShrink:0,background:item.status==="tersedia"?"rgba(46,125,79,0.1)":"rgba(220,53,69,0.08)",color:item.status==="tersedia"?"#2d5a40":"#8b2020"}}>{{tersedia:"Tersedia",dipinjam:"Dipinjam",dipakai:"Sedang dipakai",maintenance:"Perawatan"}[item.status as string]||item.status}</span>
                  )}
                  <div style={{display:"flex",gap:6,flexShrink:0}}>
                    <button onClick={()=>openEdit(item)} aria-label="Ubah data" style={{minWidth:44,minHeight:44,padding:"6px 10px",borderRadius:8,background:"rgba(45,90,64,0.06)",border:"1px solid rgba(45,90,64,0.12)",color:"#2d5a40",cursor:"pointer",fontSize:12,fontWeight:700}}><Edit2 size={14} /></button>
                    <button onClick={()=>handleDelete(item.id)} aria-label="Hapus data" style={{minWidth:44,minHeight:44,padding:"6px 10px",borderRadius:8,background:"rgba(139,32,32,0.05)",border:"1px solid rgba(139,32,32,0.1)",color:"#8B2020",cursor:"pointer",fontSize:12}}><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:50,padding:20}}>
          <div style={{background:"white",borderRadius:20,width:"100%",maxWidth:520,padding:28,maxHeight:"88vh",overflowY:"auto"}}>
            <h2 style={{margin:"0 0 20px",fontSize:20,fontWeight:800,color:"#1a2e1f"}}>{editId?"Ubah":"Tambah"} {TABS.find(t=>t.key===tab)?.label}</h2>

            {tab==="buku" && (
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <select style={{...IS,fontWeight:700,color:"#2d5a40"}} value={fB.jenis_buku} onChange={e=>setFB({...fB,jenis_buku:e.target.value})}>
                  <option value="fisik">📚 Jenis: Buku Fisik (Cetak)</option>
                  <option value="ebook">📱 Jenis: Buku Digital</option>
                </select>
                <input style={IS} placeholder="Judul buku *" value={fB.judul} onChange={e=>setFB({...fB,judul:e.target.value})}/>
                <input style={IS} placeholder="Penulis / Pengarang" value={fB.penulis} onChange={e=>setFB({...fB,penulis:e.target.value})}/>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <input style={IS} placeholder="Emoji icon (📕)" value={fB.icon} onChange={e=>setFB({...fB,icon:e.target.value})}/>
                  <div style={{position: "relative"}}>
                    <input list="kategori-buku-list" style={{...IS, width:"100%"}} placeholder="Kategori (cth: Agama Anak)" value={fB.kategori} onChange={e=>setFB({...fB,kategori:e.target.value})}/>
                    <datalist id="kategori-buku-list">
                      {["Agama Dewasa","Agama Anak","Teknologi","Pertanian Dasar","Novel Fiksi","Bisnis & UMKM","Pendidikan Anak"].map(k=><option key={k} value={k}/>)}
                    </datalist>
                  </div>
                </div>
                {fB.jenis_buku === "fisik" && (
                  <select style={IS} value={fB.status} onChange={e=>setFB({...fB,status:e.target.value})}>
                    <option value="tersedia">✅ Tersedia</option>
                    <option value="dipinjam">📤 Dipinjam</option>
                  </select>
                )}
                {fB.jenis_buku === "ebook" && (
                  <UploadOrUrl label="Berkas PDF Buku Digital" value={fB.file_url} onChange={v=>setFB({...fB,file_url:v})} bucket="dokumen-hub" accept=".pdf" urlPlaceholder="Tautan berkas PDF buku digital"/>
                )}
                <UploadOrUrl label="Foto Sampul" value={fB.foto_sampul} onChange={v=>setFB({...fB,foto_sampul:v})} bucket="buku-sampul" accept="image/*" urlPlaceholder="Tautan gambar sampul buku"/>
                {fB.foto_sampul && <Image src={fB.foto_sampul} alt="" width={200} height={160} style={{height: 160, width: "auto", borderRadius:10,objectFit:"cover",border:"1px solid rgba(0,0,0,0.08)"}}/>}
                <textarea style={{...IS,minHeight:80}} placeholder="Deskripsi / sinopsis singkat" value={fB.deskripsi} onChange={e=>setFB({...fB,deskripsi:e.target.value})}/>
              </div>
            )}

            {tab==="video" && (
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <input style={IS} placeholder="Judul video *" value={fV.judul} onChange={e=>setFV({...fV,judul:e.target.value})}/>
                <UploadOrUrl label="Berkas / Tautan Video *" value={fV.url} onChange={v=>setFV({...fV,url:v})} bucket="video-hub" accept="video/*" urlPlaceholder="https://youtube.com/watch?v=... atau URL video"/>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <div style={{position: "relative"}}>
                    <input list="kategori-video-list" style={{...IS, width:"100%"}} placeholder="Kategori Video" value={fV.kategori} onChange={e=>setFV({...fV,kategori:e.target.value})}/>
                    <datalist id="kategori-video-list">
                      {["UMKM & Bisnis","Pertanian Modern","Koding Dasar","Kesehatan","Kajian Agama"].map(k=><option key={k} value={k}/>)}
                    </datalist>
                  </div>
                  <input style={IS} placeholder="Durasi (cth: 15:30)" value={fV.durasi} onChange={e=>setFV({...fV,durasi:e.target.value})}/>
                </div>
                <textarea style={{...IS,minHeight:80}} placeholder="Deskripsi video" value={fV.deskripsi} onChange={e=>setFV({...fV,deskripsi:e.target.value})}/>
              </div>
            )}

            {tab==="dokumen" && (
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <input style={IS} placeholder="Judul dokumen *" value={fD.judul} onChange={e=>setFD({...fD,judul:e.target.value})}/>
                <UploadOrUrl label="Berkas / Tautan Dokumen *" value={fD.url} onChange={v=>setFD({...fD,url:v})} bucket="dokumen-hub" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx" urlPlaceholder="https://drive.google.com/... atau URL dokumen"/>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  <select style={IS} value={fD.tipe} onChange={e=>setFD({...fD,tipe:e.target.value})}>
                    {["PDF","DOC","PPT","XLS","Lainnya"].map(k=><option key={k}>{k}</option>)}
                  </select>
                  <input style={IS} placeholder="Ukuran (cth: 2.5 MB)" value={fD.ukuran} onChange={e=>setFD({...fD,ukuran:e.target.value})}/>
                </div>
                <textarea style={{...IS,minHeight:80}} placeholder="Deskripsi dokumen" value={fD.deskripsi} onChange={e=>setFD({...fD,deskripsi:e.target.value})}/>
              </div>
            )}

            {tab==="galeri" && (
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <input style={IS} placeholder="Judul / nama foto" value={fG.judul} onChange={e=>setFG({...fG,judul:e.target.value})}/>
                <UploadOrUrl label="Foto Kegiatan *" value={fG.url} onChange={v=>setFG({...fG,url:v})} bucket="galeri-hub" accept="image/*" urlPlaceholder="Tautan foto (https://…)"/>
                {fG.url && <Image src={fG.url} alt="" width={200} height={180} style={{height: 180, width: "auto", borderRadius:12,objectFit:"cover"}}/>}
                <textarea style={{...IS,minHeight:80}} placeholder="Keterangan foto / kegiatan" value={fG.deskripsi} onChange={e=>setFG({...fG,deskripsi:e.target.value})}/>
              </div>
            )}

            {tab==="lab" && (
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <input type="number" style={IS} placeholder="Nomor komputer *" value={fL.nomor_pc} onChange={e=>setFL({...fL,nomor_pc:e.target.value})}/>
                <select style={IS} value={fL.status} onChange={e=>setFL({...fL,status:e.target.value})}>
                  <option value="tersedia">✅ Tersedia</option>
                  <option value="dipakai">🔄 Sedang Dipakai</option>
                  <option value="maintenance">🔧 Perawatan</option>
                </select>
                <textarea style={{...IS,minHeight:80}} placeholder="Spesifikasi (cth: Intel i5 Gen12, RAM 8GB, SSD 256GB)" value={fL.spesifikasi} onChange={e=>setFL({...fL,spesifikasi:e.target.value})}/>
              </div>
            )}

            <div style={{display:"flex",gap:12,marginTop:24}}>
              <button onClick={()=>{setShowModal(false);setEditId(null);}} style={{flex:1,minHeight:44,padding:14,borderRadius:12,border:"1px solid #ddd",background:"white",fontSize:13,fontWeight:600,cursor:"pointer"}}>Batal</button>
              <button onClick={handleSave} disabled={loading||uploading} className="btn-heroic" style={{flex:2,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                {uploading?<><Upload size={18} /> Mengunggah…</>:loading?"Menyimpan…":<><Save size={18} /> Simpan</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
