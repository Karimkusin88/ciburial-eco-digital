// Verifikasi magic bytes unggahan (server): ekstensi/MIME dari browser
// tidak dipercaya sendirian.
export function tandaFileCocok(ext: string, buf: Buffer): boolean {
  const e = ext.toLowerCase();
  const ascii = (a:number,b:number)=>buf.subarray(a,b).toString("ascii");
  if (e==="jpg"||e==="jpeg") return buf.length>3 && buf[0]===0xff && buf[1]===0xd8 && buf[2]===0xff;
  if (e==="png") return buf.length>8 && buf.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
  if (e==="gif") return ascii(0,6)==="GIF87a"||ascii(0,6)==="GIF89a";
  if (e==="webp") return ascii(0,4)==="RIFF" && ascii(8,12)==="WEBP";
  if (e==="avif") return ascii(4,8)==="ftyp" && ["avif","avis"].includes(ascii(8,12));
  if (e==="pdf") return ascii(0,5)==="%PDF-";
  if (e==="mp4"||e==="mov") return ascii(4,8)==="ftyp";
  if (e==="webm") return buf.length>4 && buf[0]===0x1a && buf[1]===0x45 && buf[2]===0xdf && buf[3]===0xa3;
  if (["docx","pptx","xlsx"].includes(e)) return buf.length>4 && buf[0]===0x50 && buf[1]===0x4b;
  if (["doc","ppt","xls"].includes(e)) return buf.length>8 && buf.subarray(0,8).equals(Buffer.from([0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]));
  return false;
}
