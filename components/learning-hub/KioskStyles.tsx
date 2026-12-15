"use client";
// Learning Hub: satu sistem desain situs (hijau/krem/emas/terrazzo),
// ritme baca dan scroll enak di HP — judul serif hangat, kartu tenang,
// target sentuh >=44px, ruang bawah untuk bottom nav.
export function KioskStyles() {
  return <style>{`
    @keyframes fadeInUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @keyframes pulse-ring{0%{transform:scale(.85);opacity:.75}100%{transform:scale(1.7);opacity:0}}
    @keyframes pulse-ring2{0%{transform:scale(.85);opacity:.45}100%{transform:scale(2.3);opacity:0}}

    .lh-page{min-height:100vh;color:var(--warna-teks);position:relative;overflow-x:hidden}
    .lh-card{background:var(--warna-permukaan);border:1px solid var(--warna-garis);border-radius:18px;box-shadow:var(--bayangan-kartu);transition:transform .25s ease,box-shadow .25s ease}
    .lh-card:hover{transform:translateY(-3px);box-shadow:var(--bayangan-angkat)}
    .lh-btn{transition:transform .2s ease,background .2s ease;cursor:pointer;font-family:inherit;min-height:44px}
    .lh-btn:active{transform:scale(.98)}
    .lh-btn-primary{background:var(--warna-aksi);color:#FFFDF8;padding:14px 28px;font-weight:700;font-size:14px;border:none;border-radius:99px}
    .lh-btn-primary:hover{background:var(--warna-aksi-gelap)}
    .lh-btn-outline{background:transparent;border:1.5px solid var(--warna-garis);color:var(--warna-utama);padding:14px 28px;font-weight:600;font-size:14px;border-radius:99px}
    .lh-input{width:100%;padding:14px 18px;border:1.5px solid var(--warna-garis);background:var(--warna-permukaan);border-radius:14px;font-size:15px;font-family:inherit;outline:none;color:var(--warna-teks)}
    .lh-input:focus{border-color:var(--warna-aksi);box-shadow:0 0 0 3px var(--warna-sukses-latar)}

    .lh-feature{background:var(--warna-permukaan);border:1px solid var(--warna-garis);border-radius:18px;padding:22px;cursor:pointer;transition:transform .25s ease,box-shadow .25s ease;text-align:left;font-family:inherit;display:flex;flex-direction:column;gap:12px;box-shadow:var(--bayangan-kartu);width:100%}
    .lh-feature:hover{transform:translateY(-3px);box-shadow:var(--bayangan-angkat)}
    .lh-grid-features{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:16px}
    .lh-book-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px}
    .lh-video-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
    .lh-search{position:sticky;top:76px;z-index:5;background:linear-gradient(var(--warna-latar) 82%,transparent);padding:8px 0 14px;margin-bottom:10px}
    .lh-rak-judul{font-size:17px;font-weight:700;color:var(--warna-utama);margin-bottom:14px;display:flex;align-items:center;gap:8px}
    .lh-rak-geser{display:grid;grid-auto-flow:column;grid-auto-columns:min(240px,calc((100% - 28px)/3));gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 14px;scrollbar-width:none}
    .lh-rak-geser::-webkit-scrollbar{display:none}
    .lh-rak-sel{scroll-snap-align:start;min-width:0}
    .lh-isi{max-width:1100px;margin:0 auto;padding:30px clamp(16px,4vw,24px) 120px}
    @media(min-width:1024px){.lh-isi{padding-bottom:64px}}

    @media(max-width:640px){
      .lh-grid-features{grid-template-columns:1fr;gap:12px}
      .lh-feature{flex-direction:row;align-items:center;padding:16px 18px;gap:14px}
      .lh-feature-ikon{flex-shrink:0}
      .lh-feature-buka{display:none!important}
      .lh-book-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
      .lh-video-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
      .lh-isi{padding-top:22px}
    }
    @media(prefers-reduced-motion:reduce){.lh-card,.lh-feature{transition:none}.lh-card:hover,.lh-feature:hover{transform:none}}
  `}</style>;
}
