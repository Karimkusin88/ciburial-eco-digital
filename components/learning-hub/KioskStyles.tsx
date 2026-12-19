"use client";
// Ruang Belajar: arah mockup yang disetujui Ubay 19 Des 2026.
// Sampul dan thumbnail asli tampil di layar pertama; token warna,
// logo, terrazzo, dan tipografi mengikuti identitas Ciburial.
export function KioskStyles() {
  return <style>{`
    @keyframes lh-fade{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @keyframes lh-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
    .lh-page{min-height:100vh;color:var(--warna-teks);position:relative;overflow-x:hidden}
    .lh-wrap{width:min(1120px,100%);margin:0 auto;padding:0 24px}
    .lh-btn{font-family:inherit;cursor:pointer;min-height:44px;transition:transform .2s ease,background .2s ease,color .2s ease}
    .lh-btn:active{transform:scale(.98)}
    .lh-btn:focus-visible,.lh-tab:focus-visible,.lh-chip:focus-visible,.lh-book:focus-visible,.lh-video:focus-visible,.lh-surat-baris:focus-visible{outline:3px solid var(--warna-aksen-terang);outline-offset:3px}

    .lh-top{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--warna-latar) 94%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid color-mix(in srgb,var(--warna-garis) 72%,transparent)}
    .lh-top-isi{display:flex;align-items:center;gap:12px;padding:14px 0}
    .lh-logo{width:38px;height:38px;flex:0 0 auto}
    .lh-brand{min-width:0}
    .lh-brand-judul{font-family:var(--font-cormorant,'Fraunces'),Georgia,serif;font-size:22px;line-height:1.05;font-weight:600;color:var(--warna-utama)}
    .lh-brand-sub{font-size:11.5px;color:var(--warna-teks-samar);margin-top:2px}
    .lh-tabs{margin-left:auto;display:flex;gap:4px;align-items:center}
    .lh-tab{border:0;background:transparent;color:var(--warna-teks-lembut);padding:10px 14px;border-radius:99px;font:inherit;font-size:14px;font-weight:650;cursor:pointer;min-height:44px;white-space:nowrap}
    .lh-tab:hover{background:var(--warna-permukaan-lembut);color:var(--warna-utama)}
    .lh-tab.aktif{background:var(--warna-utama);color:#FFFDF8}
    .lh-user{margin-left:auto;display:flex;align-items:center;gap:12px}

    .lh-main{padding:22px 0 120px}
    .lh-hero>*{min-width:0}.lh-hero{border-radius:26px;background:linear-gradient(rgba(23,138,76,.92),rgba(14,77,46,.96)),var(--tekstur-terrazzo);background-size:auto,520px auto;color:#FFFDF8;padding:44px 48px;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(280px,.75fr);gap:32px;overflow:hidden;animation:lh-fade .5s ease both}
    .lh-eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--warna-aksen-terang);font-weight:750;margin-bottom:14px}
    .lh-hero h1{font-family:var(--font-cormorant,'Fraunces'),Georgia,serif;font-size:52px;line-height:1.05;font-weight:500;letter-spacing:-.01em}
    .lh-hero h1 em{font-style:italic;color:var(--warna-aksen-terang)}
    .lh-hero p{margin:16px 0 24px;font-size:16px;line-height:1.65;color:#EAF4EC;max-width:46ch}
    .lh-search-hero{display:flex;width:100%;max-width:520px;background:#FFFDF8;border-radius:99px;padding:6px;box-shadow:0 16px 36px rgba(10,45,28,.18)}
    .lh-search-hero input{flex:1;min-width:0;border:0;outline:0;padding:10px 16px;font:inherit;font-size:15px;background:transparent;color:var(--warna-teks)}
    .lh-search-hero button{border:0;background:var(--warna-utama);color:#FFFDF8;border-radius:99px;padding:11px 22px;font:inherit;font-weight:750;cursor:pointer;min-height:44px}
    .lh-chips{display:flex;max-width:100%;gap:8px;margin-top:16px;flex-wrap:wrap}
    .lh-chip{border:1px solid rgba(255,253,248,.48);background:transparent;color:#FFFDF8;padding:8px 13px;border-radius:99px;font:inherit;font-size:13px;font-weight:650;cursor:pointer;min-height:40px;white-space:nowrap}
    .lh-chip:hover,.lh-chip.aktif{background:rgba(255,253,248,.16)}
    .lh-chip.gelap{border-color:var(--warna-garis);color:var(--warna-teks-lembut);background:var(--warna-permukaan)}
    .lh-chip.gelap:hover{background:var(--warna-permukaan-lembut)}
    .lh-chip.gelap.aktif{background:var(--warna-utama);border-color:var(--warna-utama);color:#FFFDF8}
    .lh-fan{position:relative;min-height:300px}
    .lh-fan img{position:absolute;width:168px;aspect-ratio:3/4;object-fit:cover;border-radius:8px 14px 14px 8px;box-shadow:0 24px 48px rgba(0,0,0,.35);border-left:6px solid rgba(0,0,0,.18);background:var(--warna-permukaan-lembut)}
    .lh-fan img:nth-child(1){left:6%;top:34px;transform:rotate(-8deg)}
    .lh-fan img:nth-child(2){left:34%;top:6px;transform:rotate(2deg);z-index:2;width:184px}
    .lh-fan img:nth-child(3){right:2%;top:40px;transform:rotate(9deg)}
    .lh-fan-kosong{position:absolute;inset:28px 8% 18px;border:1px solid rgba(255,253,248,.28);border-radius:18px;display:grid;place-items:center;color:#EAF4EC;text-align:center;padding:24px;line-height:1.6}

    .lh-section{padding:42px 0 6px}
    .lh-sec-head{display:flex;align-items:baseline;gap:14px;margin-bottom:6px}
    .lh-sec-head h2,.lh-page-title{font-family:var(--font-cormorant,'Fraunces'),Georgia,serif;font-size:32px;line-height:1.12;font-weight:550;color:var(--warna-utama)}
    .lh-sec-head p{color:var(--warna-teks-samar);font-size:14px;line-height:1.5}
    .lh-sec-link{margin-left:auto;color:var(--warna-aksi);font-weight:750;font-size:14px;text-decoration:none;white-space:nowrap;border:0;background:none;font-family:inherit;cursor:pointer;padding:10px 0;min-height:44px}
    .lh-sec-link:hover{text-decoration:underline}
    .lh-shelf{display:grid;grid-auto-flow:column;grid-auto-columns:172px;gap:22px;overflow-x:auto;padding:18px 4px 2px;scrollbar-width:none;scroll-snap-type:x proximity}
    .lh-shelf::-webkit-scrollbar{display:none}
    .lh-book{text-decoration:none;color:inherit;min-width:0;scroll-snap-align:start;display:block;border-radius:12px}
    .lh-book-cover{width:100%;aspect-ratio:3/4;object-fit:cover;display:block;border-radius:6px 12px 12px 6px;border-left:5px solid rgba(23,61,41,.16);box-shadow:0 12px 26px rgba(28,58,43,.18);background:var(--warna-utama-pekat);transition:transform .25s ease}
    .lh-book:hover .lh-book-cover{transform:translateY(-6px) rotate(-1deg)}
    .lh-book-cover-kosong{width:100%;aspect-ratio:3/4;border-radius:6px 12px 12px 6px;border-left:5px solid rgba(23,61,41,.16);box-shadow:0 12px 26px rgba(28,58,43,.18);background:linear-gradient(160deg,var(--warna-hijau-kiva),var(--warna-utama-pekat));color:#FFFDF8;padding:18px 16px;display:flex;flex-direction:column;transition:transform .25s ease}
    .lh-book:hover .lh-book-cover-kosong{transform:translateY(-6px) rotate(-1deg)}
    .lh-book-cover-kosong small{font-size:11px;font-weight:750;color:var(--warna-aksen-terang);margin-bottom:auto}
    .lh-book-cover-kosong strong{font-family:var(--font-cormorant,'Fraunces'),Georgia,serif;font-size:20px;line-height:1.2;font-weight:600}
    .lh-book h3{font-size:14.5px;line-height:1.35;margin:12px 0 3px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
    .lh-book span{font-size:12.5px;color:var(--warna-teks-samar);line-height:1.45;display:block}
    .lh-plank{height:8px;border-radius:99px;background:linear-gradient(#C8A15C,#A97F3C);margin:16px 0 0;box-shadow:0 10px 18px rgba(107,81,56,.25)}
    .lh-cols{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(280px,.85fr);gap:44px}
    .lh-vids{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding-top:16px}
    .lh-video{text-decoration:none;color:inherit;min-width:0;display:block;border-radius:16px}
    .lh-thumb{position:relative;border-radius:16px;overflow:hidden;background:var(--warna-permukaan-lembut);box-shadow:0 12px 28px rgba(28,58,43,.13)}
    .lh-thumb img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;transition:transform .3s ease}
    .lh-video:hover .lh-thumb img{transform:scale(1.025)}
    .lh-play{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(transparent 55%,rgba(16,40,28,.45));color:var(--warna-utama)}
    .lh-play span{width:52px;height:52px;border-radius:50%;background:#FFFDF8;display:grid;place-items:center;box-shadow:0 10px 24px rgba(0,0,0,.3)}
    .lh-video h3{font-size:15.5px;line-height:1.4;margin:12px 0 3px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
    .lh-video>span{font-size:12.5px;color:var(--warna-teks-samar)}
    .lh-surat-list{padding-top:8px}
    .lh-surat-baris{width:100%;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:15px 2px;border:0;border-bottom:1px solid var(--warna-garis);background:transparent;color:var(--warna-teks);text-decoration:none;font:inherit;font-weight:650;font-size:15px;text-align:left;cursor:pointer;min-height:52px}
    .lh-surat-baris:hover{color:var(--warna-utama)}
    .lh-surat-baris span:last-child{color:var(--warna-aksen);flex:0 0 auto}
    .lh-note{margin:44px 0 8px;background:var(--warna-permukaan-lembut);border-radius:18px;padding:22px 26px;display:flex;gap:18px;align-items:center}
    .lh-note b{font-family:var(--font-cormorant,'Fraunces'),Georgia,serif;font-size:20px;color:var(--warna-utama)}
    .lh-note p{color:var(--warna-teks-lembut);font-size:14.5px;line-height:1.6;margin-top:3px}
    .lh-note a{margin-left:auto;background:var(--warna-aksi);color:#FFFDF8;text-decoration:none;font-weight:750;padding:12px 20px;border-radius:99px;white-space:nowrap;min-height:44px;display:inline-flex;align-items:center}
    .lh-note a:hover{background:var(--warna-aksi-gelap)}

    .lh-view{animation:lh-fade .45s ease both;padding-top:14px}
    .lh-view-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:18px}
    .lh-view-head p{color:var(--warna-teks-lembut);line-height:1.65;max-width:62ch;margin-top:7px}
    .lh-toolbar{position:sticky;top:68px;z-index:8;background:linear-gradient(var(--warna-latar) 86%,transparent);padding:10px 0 14px;margin-bottom:8px}
    .lh-search-box{position:relative;max-width:620px}
    .lh-search-box input{width:100%;min-height:50px;padding:13px 18px 13px 46px;border-radius:99px;border:1.5px solid var(--warna-garis);background:var(--warna-permukaan);font:inherit;font-size:15px;outline:none;color:var(--warna-teks);box-shadow:var(--bayangan-kartu)}
    .lh-search-box input:focus{border-color:var(--warna-aksi);box-shadow:0 0 0 3px var(--warna-sukses-latar)}
    .lh-search-ikon{position:absolute;left:17px;top:50%;transform:translateY(-50%);color:var(--warna-aksi);display:grid;place-items:center}
    .lh-filter-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
    .lh-book-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:24px 20px;padding-top:16px}
    .lh-video-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px 20px;padding-top:16px}
    .lh-rak-blok{padding:24px 0 8px;border-top:1px solid var(--warna-garis)}
    .lh-rak-blok:first-of-type{border-top:0}
    .lh-rak-head{display:flex;align-items:baseline;gap:12px}
    .lh-rak-head h3{font-family:var(--font-cormorant,'Fraunces'),Georgia,serif;font-size:26px;color:var(--warna-utama);font-weight:550}
    .lh-rak-head span{font-size:13px;color:var(--warna-teks-samar)}
    .lh-rak-head button{margin-left:auto}
    .lh-more{display:flex;justify-content:center;padding:24px 0 6px}
    .lh-more button,.lh-outline-btn{border:1.5px solid var(--warna-garis);background:var(--warna-permukaan);color:var(--warna-utama);border-radius:99px;padding:11px 20px;font:inherit;font-weight:750;cursor:pointer;min-height:44px}
    .lh-more button:hover,.lh-outline-btn:hover{background:var(--warna-permukaan-lembut)}
    .lh-empty{text-align:center;padding:56px 20px;color:var(--warna-teks-samar);font-size:14.5px;line-height:1.65;display:flex;flex-direction:column;align-items:center;gap:12px}
    .lh-skeleton{background:linear-gradient(100deg,var(--warna-permukaan-lembut) 35%,#FFFDF8 50%,var(--warna-permukaan-lembut) 65%);background-size:200% 100%;animation:lh-shimmer 1.4s infinite;border-radius:12px}
    .lh-skeleton-cover{aspect-ratio:3/4}
    .lh-skeleton-line{height:14px;margin-top:12px}
    .lh-skeleton-line.pendek{width:58%}
    .lh-skeleton-video{aspect-ratio:16/9;border-radius:16px}

    .lh-surat-detail{border-bottom:1px solid var(--warna-garis);padding:4px 0 20px}
    .lh-surat-guna{color:var(--warna-teks-lembut);font-size:14px;line-height:1.65;margin:2px 0 14px;max-width:68ch}
    .lh-surat-isi{white-space:pre-wrap;word-break:break-word;font-family:Georgia,'Times New Roman',serif;font-size:13.5px;line-height:1.7;color:var(--warna-teks);background:#FFFDF8;border:1px solid var(--warna-garis);border-radius:12px;padding:20px 18px;margin:0}
    .lh-surat-aksi{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
    .lh-primary-btn{border:0;background:var(--warna-aksi);color:#FFFDF8;border-radius:99px;padding:11px 20px;font:inherit;font-weight:750;cursor:pointer;min-height:44px}
    .lh-primary-btn:hover{background:var(--warna-aksi-gelap)}
    .lh-doc-link{display:flex;align-items:center;gap:14px;padding:16px 2px;border-bottom:1px solid var(--warna-garis);color:var(--warna-teks);text-decoration:none;min-height:64px}
    .lh-doc-ikon{width:44px;height:44px;border-radius:12px;background:var(--warna-info-latar);color:var(--warna-info);display:grid;place-items:center;flex:0 0 auto}
    .lh-assistant{max-width:760px;margin:28px auto 0;background:var(--warna-permukaan-lembut);border-radius:22px;padding:34px;text-align:left}
    .lh-assistant h2{font-family:var(--font-cormorant,'Fraunces'),Georgia,serif;font-size:34px;color:var(--warna-utama);font-weight:550;line-height:1.15}
    .lh-assistant p{color:var(--warna-teks-lembut);line-height:1.7;margin:12px 0 22px;max-width:58ch}
    .lh-session{margin-top:34px;padding:18px 20px;border-radius:16px;background:var(--warna-sukses-latar);border:1.5px solid var(--warna-garis);display:flex;flex-wrap:wrap;align-items:center;gap:14px}

    @media(min-width:1024px){.lh-main{padding-bottom:72px}}
    @media(max-width:820px){
      .lh-hero{grid-template-columns:1fr}
      .lh-fan{min-height:250px}
      .lh-cols{grid-template-columns:1fr;gap:8px}
      .lh-book-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
      .lh-video-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    }
    @media(max-width:640px){
      .lh-wrap{padding:0 16px}
      .lh-top-isi{flex-wrap:wrap;padding:12px 0 10px;row-gap:8px}
      .lh-tabs{order:3;width:100%;margin-left:0;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}
      .lh-tabs::-webkit-scrollbar{display:none}
      .lh-tab{padding:9px 13px}
      .lh-user{margin-left:auto}
      .lh-main{padding-top:16px}
      .lh-hero{padding:30px 22px 0;border-radius:22px;gap:10px}
      .lh-hero h1{font-size:38px}
      .lh-hero p{font-size:15px}
      .lh-search-hero button{padding-inline:17px}
      .lh-chips{flex-wrap:nowrap;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}
      .lh-chips::-webkit-scrollbar{display:none}
      .lh-fan{min-height:190px;margin-top:4px}
      .lh-fan img{width:118px}
      .lh-fan img:nth-child(1){left:2%}
      .lh-fan img:nth-child(2){width:130px;left:32%}
      .lh-fan img:nth-child(3){right:0}
      .lh-section{padding-top:32px}
      .lh-sec-head h2,.lh-page-title{font-size:27px}
      .lh-sec-head p{display:none}
      .lh-shelf{grid-auto-columns:138px;gap:16px}
      .lh-vids{grid-template-columns:1fr}
      .lh-note{flex-direction:column;align-items:flex-start;padding:22px}
      .lh-note a{margin:0}
      .lh-toolbar{top:118px}
      .lh-filter-chips{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}
      .lh-filter-chips::-webkit-scrollbar{display:none}
      .lh-book-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 14px}
      .lh-video-grid{grid-template-columns:1fr;gap:28px}
      .lh-view-head{display:block}
      .lh-assistant{padding:26px 22px}
      .lh-assistant h2{font-size:30px}
    }
    @media(prefers-reduced-motion:reduce){
      .lh-hero,.lh-view{animation:none}
      .lh-book-cover,.lh-book-cover-kosong,.lh-thumb img,.lh-btn{transition:none}
      .lh-book:hover .lh-book-cover,.lh-book:hover .lh-book-cover-kosong,.lh-video:hover .lh-thumb img{transform:none}
      .lh-skeleton{animation:none}
    }
  `}</style>;
}
