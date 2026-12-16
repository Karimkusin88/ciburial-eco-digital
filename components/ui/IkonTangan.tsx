import React from "react";

/* Keluarga ikon art gambar tangan Ciburial (model ilustrasi Kiva):
   simpel dan polos, garis hijau tua, satu aksen kuning/hijau muda,
   tanpa detail berlebihan. Pengganti satu keluarga untuk semua ikon
   situs; nama dan props mengikuti pemakaian lama (size, className,
   style, color) supaya tidak ada fungsi yang patah. */
const G = "#2E7D4F", GT = "#0E4D2E", A = "#C9A961", T = "#C9A961", SG = "#8FD0A8", KR = "#FFF6E3";
const L = { stroke: GT, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const N = { fill: "none", ...L };

const ISI: Record<string, React.ReactNode> = {
  AlertCircle: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={A} {...L} /><path d="M24.2 15c.3 5-.2 9.5.3 14.5" {...N} strokeWidth={3.6} /><circle cx="24.3" cy="34.5" r="2.2" fill={GT} /></>),
  AlertTriangle: (<><path d="M24.5 8.5 41 39.5c-11 .8-22.5-.5-33.5.3Z" fill={A} {...L} /><path d="M24.3 19c.2 4-.2 7.5.2 11" {...N} strokeWidth={3.6} /><circle cx="24.4" cy="35" r="2.1" fill={GT} /></>),
  Anchor: (<><circle cx="24" cy="10" r="4.5" fill={KR} {...L} /><path d="M24 15c.3 9-.3 17 .3 25.5M13 24.5c7 .6 14.5-.4 21.5.3M9.5 31c1 6.5 7 11 14.5 11S37.5 37.5 38.5 31M9.5 31l-1.5 6M9.5 31l6 .8M38.5 31l1.5 6M38.5 31l-6 .8" {...N} /></>),
  ArrowDownCircle: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={SG} {...L} /><path d="M24 15.5c.3 6-.2 11.5.2 17M16.5 26c2.5 2.3 5 4.5 7.5 6.8 2.6-2.3 5.2-4.5 7.8-6.8" {...N} strokeWidth={3.4} /></>),
  ArrowLeft: (<><path d="M40 24.3c-9 .5-18-.5-27 .3M20.5 14.5c-3.2 3.3-6.3 6.7-9.3 10 3 3.4 6 6.8 9 10.2" {...N} strokeWidth={3.8} /></>),
  ArrowRight: (<><path d="M8 23.7c9-.5 18 .5 27-.3M27.5 13.5c3.2 3.3 6.3 6.7 9.3 10-3 3.4-6 6.8-9 10.2" {...N} strokeWidth={3.8} /></>),
  ArrowUpCircle: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={SG} {...L} /><path d="M24.2 32.5c-.3-6 .2-11.5-.2-17M16.5 22c2.5-2.3 5-4.5 7.5-6.8 2.6 2.3 5.2 4.5 7.8 6.8" {...N} strokeWidth={3.4} /></>),
  Baby: (<><path d="M24 8c8-.5 14.5 5.5 14 13.5C37.5 29.5 31.5 35 24 34.8c-7.8-.2-13.5-6-13.3-13.5C11 13.5 16.5 8.5 24 8Z" fill={KR} {...L} /><path d="M24 8.5c.5-2.5 2.8-3.8 5-3" {...N} /><circle cx="18.5" cy="21" r="1.8" fill={GT} /><circle cx="29.5" cy="21" r="1.8" fill={GT} /><path d="M20 27.5c2.5 1.8 5.5 1.8 8 0" {...N} /><circle cx="15" cy="25.5" r="2.6" fill={T} opacity=".65" /><circle cx="33" cy="25.5" r="2.6" fill={T} opacity=".65" /></>),
  Banknote: (<><path d="M6.5 14.5c11.5-1 23.5.8 35-.5v20c-11.5 1.2-23.5-.6-35 .5Z" fill={SG} {...L} /><circle cx="24" cy="24" r="6" fill={KR} {...L} /><path d="M24 20.5v7M21.8 22.3c1-1 3.5-1 4.5.2M21.8 26c1 1 3.5 1 4.5-.2" {...N} strokeWidth={2} /></>),
  Basket: (<><path d="M10 22.5c9.3-.8 18.8.5 28-.3l-3.2 17.3H13.2Z" fill={T} {...L} /><path d="M16.5 22c.8-8.5 4-13.5 7.8-13.7 3.7-.2 6.8 4.7 7.4 13.2" {...N} strokeWidth={3.4} /><path d="M12.5 29.5c7.7-.7 15.5.4 23-.3M15 35.5c6-.5 12 .3 18-.2M19 23l1.8 16M24.2 22.7l.2 16.8M29.5 22.5l-1.8 16.5" {...N} strokeWidth={2.2} /></>),
  BarChart2: (<><path d="M9 7.5c.5 11-.3 21.5.5 32.5 10 .6 20.5-.4 30.5.3" {...N} /><path d="M16 33V23M24.5 33V15.5M33 33V20" stroke={G} strokeWidth="5.5" strokeLinecap="round" /><path d="M16 33V23M33 33V20" stroke={A} strokeWidth="5.5" strokeLinecap="round" strokeDasharray="0 100" /></>),
  Book: (<><path d="M13 8.5c7.5-.8 15.5.5 22.5-.3v31c-7 .8-15-.5-22.5.3Z" fill={T} {...L} /><path d="M13 8.5v31M18 15.5c4.5-.5 9 .3 13.5-.3M18 22c4.5-.5 9 .3 13.5-.3" {...N} stroke={KR} /></>),
  BookOpen: (<><path d="M11 12c4-1 9-1 13 1v24c-4-2-9-2-13-1Z" fill={KR} {...L} /><path d="M37 12c-4-1-9-1-13 1v24c4-2 9-2 13-1Z" fill={A} {...L} /></>),
  Bookmark: (<><path d="M14 7.5c6.5-.6 13.5.5 20-.3v33l-10-7.5-10 7.8Z" fill={A} {...L} /></>),
  Bot: (<><path d="M11 17.5c8.5-.8 17.5.5 26-.3v19c-8.5.8-17.5-.5-26 .3Z" fill={SG} {...L} /><path d="M24 17v-6M24 11c2-1.5 4.5-1.8 6.5-.5" {...N} /><circle cx="31.5" cy="10" r="2.4" fill={A} {...L} /><circle cx="18" cy="25" r="2.4" fill={GT} /><circle cx="30" cy="25" r="2.4" fill={GT} /><path d="M19 31.5c3.3.6 6.7-.4 10 .2" {...N} /></>),
  Building: (<><path d="M13 41V9.5c7-.8 14.5.5 21.5-.3V41M8 41.5c10.5-.8 21.5.5 32-.3" {...N} /><path d="M13 9.5c7-.8 14.5.5 21.5-.3V41H13Z" fill={KR} {...L} /><path d="M19 16h4M26 16h4M19 23h4M26 23h4M19 30h4M26 30h4" stroke={G} strokeWidth="3.4" strokeLinecap="round" /></>),
  Calendar: (<><path d="M9 12.5c10-.9 20.5.6 30-.4v27c-10 .9-20.5-.6-30 .4Z" fill={KR} {...L} /><path d="M9 20.5c10-.9 20.5.6 30-.4" {...N} /><path d="M16 8v8M32 8v8" {...N} strokeWidth={3.6} /><circle cx="17" cy="28" r="2.3" fill={T} /><circle cx="24.5" cy="28" r="2.3" fill={G} /><circle cx="32" cy="28" r="2.3" fill={A} /></>),
  CalendarDays: (<><path d="M9 12.5c10-.9 20.5.6 30-.4v27c-10 .9-20.5-.6-30 .4Z" fill={KR} {...L} /><path d="M9 20.5c10-.9 20.5.6 30-.4" {...N} /><path d="M16 8v8M32 8v8" {...N} strokeWidth={3.6} /><path d="M15 27h4M22.5 27h4M30 27h4M15 33.5h4M22.5 33.5h4" stroke={G} strokeWidth="3.2" strokeLinecap="round" /></>),
  Camera: (<><path d="M7.5 17.5c11-.9 22.5.6 33-.4v20c-11 .9-22.5-.6-33 .4Z" fill={T} {...L} /><path d="M17 17.5l3.5-6h7l3.5 6" fill={A} {...L} /><circle cx="24" cy="27" r="6.5" fill={KR} {...L} /><circle cx="24" cy="27" r="3" fill={GT} /></>),
  CheckCircle: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={G} {...L} /><path d="M16.5 24.5c2.3 2.2 4.5 4.5 6.8 6.8 3.5-4.3 7-8.5 10.5-12.8" {...N} stroke={KR} strokeWidth={3.8} /></>),
  ChevronLeft: (<><path d="M31 10.5C25.5 15 20 19.8 15 24.3c5 4.3 10.3 8.8 15.5 13.2" {...N} strokeWidth={4} /></>),
  ChevronRight: (<><path d="M17 10.5c5.5 4.5 11 9.3 16 13.8-5 4.3-10.3 8.8-15.5 13.2" {...N} strokeWidth={4} /></>),
  ClipboardList: (<><path d="M12 10.5c8-.8 16.5.5 24-.3v30c-8 .8-16.5-.5-24 .3Z" fill={KR} {...L} /><path d="M18.5 7.5h11v7h-11Z" fill={A} {...L} /><path d="M17 22h14M17 28.5h14M17 35h9" stroke={G} strokeWidth="3.2" strokeLinecap="round" /></>),
  Clock: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={KR} {...L} /><path d="M24 15.5c.3 4-.2 7.5.2 11.5 3.5.8 6.8 2 10 3.8" {...N} strokeWidth={3.6} /></>),
  Cloud: (<><path d="M15 36.5c-5.5-.3-9.5-4.5-9-9.8.5-4.8 4.5-8.2 9.3-8.2C17 12.5 22.5 9 28.5 10.3c5.5 1.2 9 6 8.5 11.5 3.8 1 6 4.5 5.3 8.3-.7 3.8-4.3 6.2-8.3 6Z" fill={KR} {...L} /></>),
  CloudFog: (<><path d="M16 29c-5 0-8.5-3.8-8-8.5.5-4.3 4.3-7.3 8.8-7C18.5 8.3 24 5.8 29.5 7.3c4.8 1.3 7.8 5.5 7.3 10.5 3.3 1 5.3 4 4.8 7.3-.5 3.3-3.8 5.3-7.5 5.2" fill={KR} {...L} /><path d="M13 36.5c7-.7 14.5.5 21.5-.3M17 42.5c5-.5 10.5.4 15.5-.3" stroke={SG} strokeWidth="3.6" strokeLinecap="round" fill="none" /></>),
  CloudLightning: (<><path d="M16 30c-5 0-8.5-3.8-8-8.5.5-4.3 4.3-7.3 8.8-7C18.5 9.3 24 6.8 29.5 8.3c4.8 1.3 7.8 5.5 7.3 10.5 3.3 1 5.3 4 4.8 7.3-.5 3.3-3.8 5.3-7.5 5.2" fill={KR} {...L} /><path d="M25.5 29 19 40h6l-2.5 7 9-12h-6.5Z" fill={A} {...L} /></>),
  CloudRain: (<><path d="M16 29c-5 0-8.5-3.8-8-8.5.5-4.3 4.3-7.3 8.8-7C18.5 9.3 24 6.8 29.5 8.3c4.8 1.3 7.8 5.5 7.3 10.5 3.3 1 5.3 4 4.8 7.3-.5 3.3-3.8 5.3-7.5 5.2" fill={KR} {...L} /><path d="M16 35.5l-2 6M25 35.5l-2 6M34 35.5l-2 6" stroke={G} strokeWidth="3.6" strokeLinecap="round" fill="none" /></>),
  CloudSnow: (<><path d="M16 29c-5 0-8.5-3.8-8-8.5.5-4.3 4.3-7.3 8.8-7C18.5 9.3 24 6.8 29.5 8.3c4.8 1.3 7.8 5.5 7.3 10.5 3.3 1 5.3 4 4.8 7.3-.5 3.3-3.8 5.3-7.5 5.2" fill={KR} {...L} /><circle cx="16" cy="38" r="2.2" fill={SG} /><circle cx="25" cy="41" r="2.2" fill={SG} /><circle cx="34" cy="38" r="2.2" fill={SG} /></>),
  CloudSun: (<><circle cx="33" cy="14" r="6" fill={A} {...L} /><path d="M33 4v3M42 8l-2 2.5M44 15h-3.5" stroke={A} strokeWidth="3.4" strokeLinecap="round" fill="none" /><path d="M14.5 38c-5.3-.3-9-4.3-8.5-9.3.5-4.5 4.3-7.8 8.8-7.8 1.7-5.5 7-8.8 12.5-7.5 5 1.2 8.3 5.8 7.8 11 3.5 1 5.5 4.3 4.8 7.8-.7 3.5-4 5.8-7.8 5.7Z" fill={KR} {...L} /></>),
  KasKampung: (<><path d="M24.4 4.8c4.6-.5 8.6 3.2 8.4 7.8-.2 4.4-4.1 7.9-8.7 7.6-4.4-.3-7.7-3.9-7.4-8.3.3-4.1 3.5-6.8 7.7-7.1Z" fill={A} {...L} strokeWidth={3.2} /><path d="M21.6 9.2c1.8-.6 3.9-.2 5 .9M24.3 8.6c.2 2.6-.2 5.2.2 7.8" {...N} strokeWidth={2.3} /><path d="M9.8 24.6c9.6-1.1 19.4.4 29-1-.4 5.9.2 11.9-.5 17.8-9.5 1.2-19.3-.4-28.8.9.5-5.9-.1-11.8.3-17.7Z" fill={G} {...L} strokeWidth={3.3} /><path d="M17.2 28.6c4.9-.5 9.9.2 14.8-.5" fill="none" stroke={GT} strokeWidth="3.4" strokeLinecap="round" /><circle cx="24.3" cy="36.2" r="2.6" fill={KR} {...L} strokeWidth={2.4} /><path d="M24.3 37.8v2.6" {...N} strokeWidth={2.4} /></>),
  Crypto: (<><path d="M24.3 5.6 39.6 14.2c.4 6.6-.2 13.2.3 19.8L24.6 42.8 9.2 34c-.4-6.6.2-13.2-.3-19.8Z" fill={SG} {...L} strokeWidth={3.3} /><path d="M24.4 13.2 31.8 24.1l-7.3 4.4-7.4-4.3Z" fill={A} {...L} strokeWidth={2.8} /><path d="M17.1 27.2l7.4 8.1 7.3-8.2-7.3 3.4Z" fill={G} {...L} strokeWidth={2.8} /><circle cx="10.8" cy="10.8" r="2" fill={A} /><circle cx="38.2" cy="38.6" r="2" fill={A} /></>),
  Coins: (<><circle cx="24" cy="24" r="15" fill={A} {...L} /><path d="M24 15l2.8 6 6.5.8-4.8 4.5 1.3 6.4L24 29.5l-5.8 3.2 1.3-6.4-4.8-4.5 6.5-.8Z" fill={KR} stroke={GT} strokeWidth="2.2" strokeLinejoin="round" /></>),
  CornerDownRight: (<><path d="M13 9.5c.5 8-.3 15.5.5 23 7.5.6 15-.4 22.5.3M27.5 23.5c3 3.2 6 6.5 9 9.8-3 3-6.2 6-9.5 9" {...N} strokeWidth={3.8} /></>),
  CreditCard: (<><path d="M6.5 13.5c11.5-1 23.5.8 35-.5v21c-11.5 1.2-23.5-.6-35 .5Z" fill={SG} {...L} /><path d="M6.5 20.5c11.5-1 23.5.8 35-.5v6c-11.5 1.2-23.5-.6-35 .5Z" fill={GT} /><path d="M12 31.5h9" stroke={KR} strokeWidth="3.4" strokeLinecap="round" /></>),
  Droplets: (<><path d="M17 7.5c4.5 6 8.5 10.8 8.3 16-.2 5-4 8.5-8.8 8.3-4.5-.2-7.8-3.8-7.5-8.5.3-5 4-9.8 8-15.8Z" fill={SG} {...L} /><path d="M33.5 18.5c3.5 4.8 6.5 8.5 6.3 12.5-.2 4-3.3 6.8-7 6.5-3.5-.2-6-3-5.8-6.8.3-4 3.3-7.8 6.5-12.2Z" fill={G} {...L} /></>),
  Edit2: (<><path d="M33.5 8.5l6 6L18 36.5l-8.5 2 2.3-8.3Z" fill={A} {...L} /><path d="M29 13l6 6" {...N} /></>),
  ExternalLink: (<><path d="M20 10.5H10.5v27H37.5V28" fill={KR} {...L} /><path d="M27 8.5h12.5V21M39 9.5 25.5 23" {...N} strokeWidth={3.6} /></>),
  Eye: (<><path d="M5.5 24C11 15.5 17.5 11 24.3 11.2 31 11.5 37.5 16 42.5 24c-5.3 8.3-11.8 12.8-18.5 12.8C17.3 36.8 10.8 32.3 5.5 24Z" fill={KR} {...L} /><circle cx="24" cy="24" r="6.5" fill={G} {...L} /><circle cx="24" cy="24" r="2.6" fill={GT} /></>),
  FileText: (<><path d="M13.5 6.5h13L36 16v25.5H13.5Z" fill={KR} {...L} /><path d="M26.5 6.5V16H36" fill={SG} {...L} /><path d="M18.5 24h12M18.5 30.5h12M18.5 37h8" stroke={G} strokeWidth="3.2" strokeLinecap="round" /></>),
  Folder: (<><path d="M6.5 14.5c5.5-.6 11 .4 16.5-.3l4 5.5c5-.4 10 .3 14.5-.3v20c-11.5 1-23.5-.7-35 .4Z" fill={A} {...L} /><path d="M6.5 20c11.5-1 23.5.7 35-.4" {...N} /></>),
  FlowerPot: (<><path d="M24 27c.2-5-.3-9 .3-13.5" {...N} /><path d="M24.2 20c-5.5.3-9.5-2.7-10.3-8 5.3-.4 9.3 2.5 10.3 8ZM24.4 17.5c.7-5.3 4.2-8.7 9.3-9-.5 5.2-3.8 8.5-9.3 9Z" fill={G} {...L} /><circle cx="24.3" cy="10.5" r="4.2" fill={A} {...L} /><path d="M13.5 27.5c7-.7 14 .4 21-.3l-2.3 13.3H15.8Z" fill={T} {...L} /><path d="M12 27.8c8-.7 16 .4 24-.3" {...N} strokeWidth={3.6} /></>),
  Gift: (<><path d="M9 20.5c10-.9 20.5.6 30-.4v20c-10 .9-20.5-.6-30 .4Z" fill={T} {...L} /><path d="M7 13.5c11.3-1 22.7.7 34-.4v7.5c-11.3 1-22.7-.7-34 .4Z" fill={A} {...L} /><path d="M24 13v27.5M24 13c-5 .3-8.5-1.5-8.8-4.8C15 5 19 3.8 21.5 6c1.8 1.6 2.5 4.3 2.5 7Zm0 0c5 .3 8.5-1.5 8.8-4.8C33 5 29 3.8 26.5 6c-1.8 1.6-2.5 4.3-2.5 7Z" {...N} /></>),
  Globe: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={SG} {...L} /><path d="M8.5 24c10 .7 21-.5 31 .3M24 7.8c-4.5 5-6.5 10.5-6.3 16.2.2 5.8 2.5 11.3 6.8 16M24 7.8c4.5 5 6.5 10.5 6.3 16.2-.2 5.8-2.5 11.3-6.8 16" {...N} strokeWidth={2.2} /></>),
  GraduationCap: (<><path d="M24 13 43 21.5 24 30 5 21.5Z" fill={GT} {...L} /><path d="M14 25.5V35c6.5 3.5 13.5 3.8 20 .3v-9.8M43 21.5V33" {...N} /><circle cx="43" cy="35.5" r="2.6" fill={A} {...L} /></>),
  Hammer: (<><path d="M29 6.5c5.5 1 10 4.8 12 10l-6.5 3.5-4.8-5.8-5.2 4.3-4.8-5.7Z" fill={SG} {...L} /><path d="M24.5 18.5 10 39.5a3.5 3.5 0 0 0 5.5 4L29 24" fill={T} {...L} /></>),
  HandCoins: (<><circle cx="24" cy="16" r="9" fill={A} {...L} /><path d="M24 12v8" stroke={GT} strokeWidth="2.6" strokeLinecap="round" /><path d="M8 34c5 5 10 7.5 16 7.5S35 39 40 34Z" fill={G} {...L} /></>),
  HandHeart: (<><path d="M24 31C17.5 26 13.5 21.5 14 16.5c.4-4.8 5.3-6.8 8.3-4 1.2 1.1 2 2.5 2.5 3.8.5-1.5 1.6-3 3.3-4C31.5 10 36 12.8 35.5 17.5 35 23.5 30 27.5 24 31Z" fill={A} {...L} /><path d="M8 37c5 4 10.5 6 16 6s11-2 16-6Z" fill={G} {...L} /></>),
  Heart: (<><path d="M24 40C16 34 11 29 11.5 22 12 16.5 17.5 14 21 17c1.5 1.3 2.5 3 3 4.5.6-1.7 1.8-3.5 3.8-4.8C32 14 37 17 36.5 22.5 36 29.5 30.5 34.5 24 40Z" fill={A} {...L} /><path d="M14 10l-2-3M24 8V4M34 10l2-3" {...N} strokeWidth={2.6} /></>),
  History: (<><path d="M10.5 15.5A16 16 0 1 1 8 27" {...N} strokeWidth={3.6} /><path d="M9.5 8.5v8h8" {...N} strokeWidth={3.6} /><path d="M24 16.5c.3 3.5-.2 6.8.2 10.3 3 .8 5.8 1.8 8.5 3.2" {...N} strokeWidth={3.4} /></>),
  Home: (<><path d="M7.5 23 24 8.5 40.5 23" {...N} strokeWidth={4} /><path d="M12.5 20.5V40h23V20.5" fill={KR} {...L} /><path d="M19.5 40V29.5h9V40" fill={T} {...L} /></>),
  Image: (<><path d="M8.5 10.5c10.3-.9 21 .6 31-.4v27.5c-10.3.9-21-.6-31 .4Z" fill={KR} {...L} /><circle cx="17.5" cy="19" r="3.5" fill={A} {...L} /><path d="M9 35.5 20 24.5l7 6.5 5.5-4.5 7 6.5" fill={SG} {...L} /></>),
  ImagePlus: (<><path d="M8.5 10.5c10.3-.9 21 .6 31-.4v27.5c-10.3.9-21-.6-31 .4Z" fill={KR} {...L} /><circle cx="17.5" cy="19" r="3.5" fill={A} {...L} /><path d="M9 35.5 20 24.5l7 6.5 5.5-4.5 7 6.5" fill={SG} {...L} /><circle cx="38.5" cy="38.5" r="7" fill={G} {...L} /><path d="M38.5 34.5v8M34.5 38.5h8" stroke={KR} strokeWidth="3.2" strokeLinecap="round" /></>),
  Inbox: (<><path d="M8 14.5h32l-3 22.5H11Z" fill={KR} {...L} /><path d="M8 29.5h10l2.5 4h7l2.5-4h10" {...N} /></>),
  Info: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={SG} {...L} /><path d="M24.2 21.5c.2 4-.2 8 .2 12" {...N} stroke={KR} strokeWidth={3.8} /><circle cx="24.3" cy="15" r="2.3" fill={KR} /></>),
  Lamp: (<><path d="M17.5 7.5h13l5.5 15H12Z" fill={A} {...L} /><path d="M24 22.5V37M15 41.5c6-.6 12.5.4 18.5-.3" {...N} strokeWidth={3.6} /></>),
  Landmark: (<><path d="M24 6.5 42 17H6Z" fill={T} {...L} /><path d="M11 21v15M19 21v15M29 21v15M37 21v15M7.5 40.5c10.8-.8 22.2.5 33-.3" {...N} strokeWidth={3.6} /><circle cx="24" cy="13.5" r="2.4" fill={KR} /></>),
  Laptop: (<><path d="M11 11.5c8.7-.7 17.8.5 26.5-.3v21c-8.7.7-17.8-.5-26.5.3Z" fill={SG} {...L} /><path d="M6.5 37.5c11.7-.9 23.8.6 35-.4l-2.5 4.5H9Z" fill={GT} {...L} /></>),
  LayoutDashboard: (<><path d="M8.5 8.5h14v14h-14ZM25.5 8.5h14v9h-14ZM25.5 20.5h14v19h-14ZM8.5 25.5h14v14h-14Z" fill={SG} {...L} /></>),
  LayoutGrid: (<><path d="M8.5 8.5h14v14h-14ZM25.5 8.5h14v14h-14ZM8.5 25.5h14v14h-14ZM25.5 25.5h14v14h-14Z" fill={A} {...L} /></>),
  Leaf: (<><path d="M39.5 8.5C25 9 12.5 16.5 10 30c-1 5.5.8 9.5.8 9.5S15 41 20.5 39C34 34 39 21.5 39.5 8.5Z" fill={G} {...L} /><path d="M11 39.5C17 29 26 19.5 37 11.5" {...N} stroke={KR} /></>),
  Lightbulb: (<><path d="M24 6.5c7.5-.3 13.5 5.5 13 13-.3 5-3 8.3-5.5 11.3-1.3 1.5-2 3.2-2.2 5.2H19c-.3-2-1-3.8-2.3-5.3C14 28 11.3 24.5 11 19.5 10.5 12.3 16.5 6.8 24 6.5Z" fill={A} {...L} /><path d="M19.5 41h9M20.5 45h7" {...N} strokeWidth={3.4} /></>),
  Loader: (<><path d="M24 7v7M36.5 11.5l-5 5M41 24h-7M36.5 36.5l-5-5M24 41v-7M11.5 36.5l5-5M7 24h7M11.5 11.5l5 5" stroke={G} strokeWidth="4" strokeLinecap="round" fill="none" /></>),
  Loader2: (<><path d="M38.5 24a14.5 14.5 0 1 1-4.3-10.2" {...N} stroke={G} strokeWidth={4} /><path d="M38.5 7.5v8h-8" {...N} stroke={G} strokeWidth={4} /></>),
  Lock: (<><path d="M11.5 21.5c8.3-.7 17 .5 25-.3v19c-8.3.7-17-.5-25 .3Z" fill={A} {...L} /><path d="M17 21.5v-5.3c0-4.5 3.2-7.7 7.2-7.5 3.8.2 6.8 3.3 6.8 7.5v5.3" {...N} strokeWidth={3.8} /><circle cx="24" cy="30.5" r="3" fill={GT} /></>),
  LogIn: (<><path d="M20 9.5H10.5v29H20M28.5 15.5l8 8.5-8 8.5M36 24H17" {...N} strokeWidth={3.8} /></>),
  LogOut: (<><path d="M28 9.5h9.5v29H28M19.5 15.5l-8 8.5 8 8.5M12 24h19" {...N} strokeWidth={3.8} /></>),
  Mail: (<><path d="M6.5 13.5c11.5-1 23.5.8 35-.5v21c-11.5 1.2-23.5-.6-35 .5Z" fill={KR} {...L} /><path d="M7.5 15 24 27.5 40.5 14.5" {...N} /></>),
  MapPin: (<><path d="M24 42.5C15.5 33.5 11 27 11.3 19.8 11.6 12.8 17 7.8 24.3 8c7 .2 12.3 5.5 12.2 12.5-.2 7-5 13.5-12.5 22Z" fill={T} {...L} /><circle cx="24" cy="20" r="5" fill={KR} {...L} /></>),
  Megaphone: (<><path d="M10 21v8l20 8V13Z" fill={A} {...L} /><path d="M15 30v7a3.5 3.5 0 0 0 7 0v-4" {...N} /><path d="M36 19c2 3.5 2 7.5 0 11" stroke={G} strokeWidth="3.6" strokeLinecap="round" fill="none" /></>),
  MessageSquare: (<><path d="M8.5 10.5c10.3-.9 21 .6 31-.4v24c-10.3.9-21-.6-31 .4Z" fill={KR} {...L} /><path d="M15 34.5v8l10-8" fill={KR} {...L} /><path d="M15 19h18M15 26h12" stroke={G} strokeWidth="3.2" strokeLinecap="round" /></>),
  Mic: (<><path d="M24 6.5c4-.2 7 3 6.8 7.3v10c-.2 4-3.3 7-7.3 6.8-3.8-.2-6.5-3.3-6.3-7.3v-10C17.5 9.3 20 6.8 24 6.5Z" fill={T} {...L} /><path d="M11.5 22.5c.3 7.5 5.8 12.8 12.8 12.5 6.8-.3 12-5.8 12.2-12.5M24 35.5V42M16.5 42.5c5-.5 10.5.4 15.5-.3" {...N} strokeWidth={3.4} /></>),
  Monitor: (<><path d="M7.5 10.5c11-.9 22.5.6 33-.4v23c-11 .9-22.5-.6-33 .4Z" fill={SG} {...L} /><path d="M24 33.5V40M15.5 41.5c5.7-.6 11.8.4 17.5-.3" {...N} strokeWidth={3.6} /></>),
  Moon: (<><path d="M36.5 31.5c-3.5 5.5-9.8 8.3-16 7C12.8 36.8 7.8 29.8 9 22 10.2 14.3 16.8 9 24.5 9.5c2.3.2 4.5.8 6.5 2-4.3 1.8-7 5.8-7 10.5 0 5.5 4.3 10 9.8 10.5.8 0 1.7-.3 2.7-1Z" fill={A} {...L} /></>),
  Newspaper: (<><path d="M10.5 10.5c8.7-.7 17.8.5 26.5-.3v29c-8.7.7-17.8-.5-26.5.3Z" fill={KR} {...L} /><path d="M37 16.5h3.5v20c0 2-1.5 3.5-3.5 3.5" {...N} /><path d="M15.5 17h7v7h-7ZM26 17h6.5M26 23h6.5M15.5 29h17M15.5 34.5h17" stroke={G} strokeWidth="2.8" strokeLinecap="round" fill="none" /></>),
  Package: (<><path d="M24 6.5 40.5 15v18L24 41.5 7.5 33V15Z" fill={T} {...L} /><path d="M7.5 15 24 23.5 40.5 15M24 23.5v18" {...N} stroke={KR} /></>),
  PartyPopper: (<><path d="M10 38 20.5 20.5l7 7Z" fill={A} {...L} /><path d="M27 13c1.5-2.5 4.5-3.5 7-2.5M32.5 19c2.8-.8 5.8.3 7.3 2.8M22.5 9.5c.3-2.8 2.3-5 5-5.5" stroke={T} strokeWidth="3.4" strokeLinecap="round" fill="none" /><circle cx="36" cy="28" r="2.2" fill={G} /><circle cx="29" cy="34" r="2.2" fill={SG} /></>),
  PenTool: (<><path d="M24 6.5 38.5 33 24 27.5 9.5 33Z" fill={SG} {...L} /><circle cx="24" cy="22" r="3.5" fill={KR} {...L} /><path d="M24 25.5V41" {...N} /></>),
  PlaySquare: (<><path d="M9.5 9.5c9.7-.8 19.8.6 29.5-.4v29.5c-9.7.8-19.8-.6-29.5.4Z" fill={T} {...L} /><path d="M20.5 17.5 33 24l-12.5 6.8Z" fill={KR} {...L} /></>),
  Plus: (<><path d="M24 10.5c.3 9-.3 18 .3 27M10.5 24.3c9-.5 18 .5 27-.3" {...N} strokeWidth={4.2} /></>),
  Power: (<><path d="M15.5 13.5A14.5 14.5 0 1 0 32.5 13.5" {...N} stroke={T} strokeWidth={4} /><path d="M24 7.5c.3 6-.2 11.5.2 17.5" {...N} stroke={T} strokeWidth={4} /></>),
  QrCode: (<><path d="M9 9h12v12H9ZM27 9h12v12H27ZM9 27h12v12H9Z" fill={KR} {...L} /><path d="M13 13h4v4h-4ZM31 13h4v4h-4ZM13 31h4v4h-4Z" fill={GT} /><path d="M27 27h5v5h-5ZM35 35h5v5h-5ZM27 38h4" stroke={G} strokeWidth="3.4" strokeLinecap="round" fill="none" /></>),
  Quote: (<><path d="M10 32.5c-1.8-7 .8-13.8 7-17.5l2.3 3.8c-3 1.8-4.8 4.3-5.3 7.5h6.5v12H10.8Z" fill={A} {...L} /><path d="M27 32.5c-1.8-7 .8-13.8 7-17.5l2.3 3.8c-3 1.8-4.8 4.3-5.3 7.5h6.5v12H27.8Z" fill={SG} {...L} /></>),
  Radio: (<><path d="M8.5 19.5c10.3-.9 21 .6 31-.4v19c-10.3.9-21-.6-31 .4Z" fill={T} {...L} /><path d="M13 19.5 33 7.5" {...N} strokeWidth={3.4} /><circle cx="16.5" cy="28.5" r="4.5" fill={KR} {...L} /><path d="M26 25h9M26 31h9" stroke={KR} strokeWidth="3.2" strokeLinecap="round" /></>),
  Recycle: (<><path d="M13.5 19.5C17 12 27 9.5 34 14l4.5 4" fill="none" stroke={G} strokeWidth="4.6" strokeLinecap="round" /><path d="M39.5 7.5c.3 3.8.2 7-.5 10.5-3.5-.8-6.8-1-10.2-.8" fill="none" stroke={G} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" /><path d="M34.5 31C31 38.5 21 41 14 36.5L9.5 32.5" fill="none" stroke={A} strokeWidth="4.6" strokeLinecap="round" /><path d="M8.5 42.5c-.3-3.8-.2-7 .5-10.5 3.5.8 6.8 1 10.2.8" fill="none" stroke={A} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" /></>),
  RefreshCcw: (<><path d="M38.5 24a14.5 14.5 0 1 1-4.3-10.2" {...N} stroke={G} strokeWidth={3.8} /><path d="M38.5 7.5v8h-8" {...N} stroke={G} strokeWidth={3.8} /></>),
  RefreshCw: (<><path d="M38.5 24a14.5 14.5 0 1 1-4.3-10.2" {...N} stroke={G} strokeWidth={3.8} /><path d="M38.5 7.5v8h-8" {...N} stroke={G} strokeWidth={3.8} /></>),
  Save: (<><path d="M10.5 8.5h20L39.5 17v22.5h-29Z" fill={SG} {...L} /><path d="M16.5 8.5V20h15V8.5M16.5 39.5V27h15v12.5" fill={KR} {...L} /></>),
  Scale: (<><path d="M24 8.5V37M14 42.5c6.7-.6 13.8.4 20.5-.3M10 14.5c9.3-.7 19 .5 28-.3" {...N} strokeWidth={3.6} /><path d="M10 14.5 4.5 27h11Z" fill={A} {...L} /><path d="M38 14.5 32.5 27h11Z" fill={SG} {...L} /><circle cx="24" cy="9" r="2.6" fill={T} {...L} /></>),
  Scan: (<><path d="M9 17V9.5h7.5M31.5 9.5H39V17M39 31v7.5h-7.5M16.5 38.5H9V31" {...N} strokeWidth={3.8} /><path d="M10 24.3c9.3-.6 18.7.4 28-.3" stroke={T} strokeWidth="3.6" strokeLinecap="round" fill="none" /></>),
  Search: (<><circle cx="21.5" cy="21.5" r="12" fill={KR} {...L} /><path d="M30.5 30.5 41 41" {...N} strokeWidth={4.2} /></>),
  Send: (<><path d="M41.5 7.5 22 41l-4.5-13.5L5 22.5Z" fill={SG} {...L} /><path d="M41.5 7.5 17.5 27.5" {...N} /></>),
  Settings: (<><circle cx="24" cy="24" r="6" fill={KR} {...L} /><path d="M24 6.5v7M24 34.5v7M6.5 24h7M34.5 24h7M11.5 11.5l5 5M31.5 31.5l5 5M36.5 11.5l-5 5M16.5 31.5l-5 5" stroke={G} strokeWidth="4.4" strokeLinecap="round" fill="none" /></>),
  Shield: (<><path d="M24.5 5.5c4.8 2.4 9.8 4.2 14.8 5.5.5 7.5-.3 14-3.8 19.5-2.8 4.5-6.8 8-11.5 10.5-4.5-2.8-8.3-6.5-10.8-11C10.5 24.5 9.8 18 10.5 11c4.8-1.5 9.5-3.3 14-5.5Z" fill={SG} {...L} /></>),
  ShieldCheck: (<><path d="M24.5 5.5c4.8 2.4 9.8 4.2 14.8 5.5.5 7.5-.3 14-3.8 19.5-2.8 4.5-6.8 8-11.5 10.5-4.5-2.8-8.3-6.5-10.8-11C10.5 24.5 9.8 18 10.5 11c4.8-1.5 9.5-3.3 14-5.5Z" fill={G} {...L} /><path d="M17.5 24c2 2 4 4 6 6 3-3.8 6-7.5 9-11.3" {...N} stroke={KR} strokeWidth={3.6} /></>),
  ShoppingBag: (<><path d="M9.5 17.5c9.7-.8 19.8.6 29.5-.4l-2.3 22.5H11.8Z" fill={T} {...L} /><path d="M17 17.5v-3.3c0-4 3-7 7.2-6.8 4 .2 6.8 3.3 6.8 7.3v2.8" {...N} strokeWidth={3.6} /></>),
  ShoppingCart: (<><path d="M6.5 10.5h6l4.5 22h20.5l4-16.5H14" fill={KR} {...L} /><circle cx="18.5" cy="39.5" r="3.2" fill={A} {...L} /><circle cx="34.5" cy="39.5" r="3.2" fill={A} {...L} /></>),
  Shirt: (<><path d="M17.5 8.5 7 15.5l4.8 7.3 3.7-2.4v19.8h17V20.4l3.7 2.4L41 15.5 30.5 8.5c-1.2 3.4-3.7 5.2-6.5 5.2s-5.3-1.8-6.5-5.2Z" fill={SG} {...L} /><path d="M15.5 32c5.7-.6 11.4.4 17-.3" {...N} stroke={KR} strokeWidth={2.4} /></>),
  Signal: (<><path d="M10 38V29M19 38V22M28 38V15M37 38V9" stroke={G} strokeWidth="5" strokeLinecap="round" fill="none" /></>),
  Smartphone: (<><path d="M16.5 6.5c5-.5 10.5.4 15.5-.3v35.5c-5 .6-10.5-.4-15.5.3Z" fill={SG} {...L} /><path d="M21.5 36.5h5" stroke={KR} strokeWidth="3.4" strokeLinecap="round" /></>),
  Smile: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={A} {...L} /><circle cx="17.5" cy="20" r="2" fill={GT} /><circle cx="30.5" cy="20" r="2" fill={GT} /><path d="M16.5 28.5c4.5 4 10.5 4.3 15 .3" {...N} strokeWidth={3.4} /></>),
  Soup: (<><path d="M7 24.5c11.3-1 22.7.7 34-.4-1 9.5-7.8 15.8-17.3 15.5C14.5 39.3 8 33.5 7 24.5Z" fill={T} {...L} /><path d="M17 17.5c-2-2.8 2-4.5 0-7.5M25 17.5c-2-2.8 2-4.5 0-7.5M33 17.5c-2-2.8 2-4.5 0-7.5" stroke={SG} strokeWidth="3.4" strokeLinecap="round" fill="none" /></>),
  Sparkles: (<><path d="M20 7.5l2.3 9.2L31.5 19l-9.2 2.3L20 30.5l-2.3-9.2L8.5 19l9.2-2.3Z" fill={A} {...L} /><path d="M36.5 26.5l1.5 6 6 1.5-6 1.5-1.5 6-1.5-6-6-1.5 6-1.5Z" fill={SG} {...L} /></>),
  Sprout: (<><path d="M24 42c0-6 0-10 1-15" {...N} /><path d="M25 28c-6 0-11-4-12-11 6 0 11 4 12 11Z" fill={G} {...L} /><path d="M25 25c1-7 6-11 12-11 0 7-5 11-12 11Z" fill={A} {...L} /></>),
  Square: (<><path d="M11 11.5c8.7-.7 17.8.5 26.5-.3v26.5c-8.7.7-17.8-.5-26.5.3Z" fill={KR} {...L} /></>),
  Star: (<><path d="M24.3 6.5l5.2 11.3 12.3 1.7-9 8.5 2.2 12.2-10.8-6-10.7 6 2.2-12.2-9-8.5 12.3-1.7Z" fill={A} {...L} /></>),
  Stethoscope: (<><path d="M13 8.5v11c0 6 4.5 10 10.5 9.8 5.8-.2 9.8-4.3 9.8-10V8.5" {...N} strokeWidth={3.6} /><circle cx="13" cy="8.5" r="3" fill={T} {...L} /><circle cx="33.3" cy="8.5" r="3" fill={T} {...L} /><path d="M23.5 29.5v4.3c0 4 3 6.8 7 6.5" {...N} strokeWidth={3.6} /><circle cx="34.5" cy="38.5" r="4.5" fill={SG} {...L} /></>),
  Store: (<><path d="M9.5 20.5 12 10.5h24l2.5 10c-4.8 3.3-9.8 3.5-14.5.5-4.8 3-9.8 2.8-14.5-.5Z" fill={T} {...L} /><path d="M12.5 24.5V40h23V24.5M19 40V30h10v10" fill={KR} {...L} /></>),
  Sun: (<><circle cx="24" cy="24" r="9" fill={A} {...L} /><path d="M24 5.5v5M24 37.5v5M5.5 24h5M37.5 24h5M11 11l3.5 3.5M33.5 33.5 37 37M37 11l-3.5 3.5M14.5 33.5 11 37" stroke={A} strokeWidth="3.8" strokeLinecap="round" fill="none" /></>),
  Sunset: (<><path d="M13 33a11 11 0 0 1 22 0Z" fill={A} {...L} /><path d="M24 12.5V7M10.5 18l-3.5-3.5M37.5 18l3.5-3.5M7 39.5c11.3-1 22.7.7 34-.4M12 44.5c8-.7 16.5.5 24-.3" stroke={T} strokeWidth="3.6" strokeLinecap="round" fill="none" /></>),
  Swords: (<><path d="M10 38.5 33.5 10l4.5 1.3-1.8 4.7L15.5 41Z" fill={SG} {...L} /><path d="M38 38.5 14.5 10 10 11.3l1.8 4.7L32.5 41Z" fill={A} {...L} /></>),
  Target: (<><circle cx="24" cy="24" r="16.5" fill={KR} {...L} /><circle cx="24" cy="24" r="10.5" fill={T} {...L} /><circle cx="24" cy="24" r="4.5" fill={KR} {...L} /></>),
  Trash2: (<><path d="M13 15.5c7.3-.6 14.7.5 22-.3l-2 25.3H15Z" fill={SG} {...L} /><path d="M9.5 15.5c9.7-.8 19.8.6 29.5-.4M19 15.5V9.5h10v6M20 22.5v13M28 22.5v13" {...N} strokeWidth={3.4} /></>),
  TreePine: (<><path d="M24 5.5 34 19h-5.5L37 30.5H11L19.5 19H14Z" fill={G} {...L} /><path d="M24 30.5V42M16.5 42.5c5-.6 10.5.4 15.5-.3" {...N} strokeWidth={3.8} /></>),
  TrendingDown: (<><path d="M7.5 13.5 19 24l7.5-6 14 13.5" {...N} stroke={T} strokeWidth={4} /><path d="M31.5 31.5h9.5V22" {...N} stroke={T} strokeWidth={4} /></>),
  TrendingUp: (<><path d="M7.5 34.5 19 24l7.5 6 14-13.5" {...N} stroke={G} strokeWidth={4} /><path d="M31.5 16.5h9.5V26" {...N} stroke={G} strokeWidth={4} /></>),
  Trophy: (<><path d="M15 8.5h18v11c0 6-4 10-9.3 9.8C18.8 28 15 24.3 15 18.5Z" fill={A} {...L} /><path d="M15 12H8.5c0 6 3 9.8 8 10.5M33 12h6.5c0 6-3 9.8-8 10.5M24 29.5V37M15.5 41.5c5.7-.6 11.8.4 17.5-.3" {...N} strokeWidth={3.6} /></>),
  Truck: (<><path d="M6.5 14.5c8.7-.7 17.8.5 26.5-.3v20H6.5Z" fill={SG} {...L} /><path d="M33 21.5h5.5l4 6.5v6.2H33" fill={A} {...L} /><circle cx="14.5" cy="37.5" r="3.8" fill={KR} {...L} /><circle cx="35.5" cy="37.5" r="3.8" fill={KR} {...L} /></>),
  Upload: (<><path d="M24 33.5c.3-8-.3-15.5.3-23.5M15.5 18.5c2.8-3.2 5.7-6.3 8.8-9.3 3 3 6 6 9 9" {...N} strokeWidth={3.8} /><path d="M9.5 33.5v7.5h29v-7.5" {...N} strokeWidth={3.8} /></>),
  User: (<><circle cx="24" cy="16.5" r="8" fill={A} {...L} /><path d="M9.5 41c1.8-7.5 7.5-11.5 14.8-11.3 7 .2 12.5 4.5 14.2 11.3" fill={SG} {...L} /></>),
  UserCheck: (<><circle cx="20" cy="16.5" r="8" fill={A} {...L} /><path d="M6.5 41c1.5-7 6.5-11 13.3-11 5 .2 9.3 2.8 11.7 7.3" fill={SG} {...L} /><path d="M29.5 35.5l4.3 4.3 8.2-9" {...N} stroke={G} strokeWidth={4} /></>),
  UserCircle: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={KR} {...L} /><circle cx="24" cy="19.5" r="5.5" fill={A} {...L} /><path d="M13.5 38.5c2.3-5.3 6.3-8 10.8-7.8 4.3.2 8 3 10.2 7.8" fill={SG} {...L} /></>),
  UserPlus: (<><circle cx="20" cy="16.5" r="8" fill={A} {...L} /><path d="M6.5 41c1.5-7 6.5-11 13.3-11 5 .2 9.3 2.8 11.7 7.3" fill={SG} {...L} /><path d="M36.5 29.5v12M30.5 35.5h12" {...N} stroke={G} strokeWidth={4} /></>),
  Users: (<><circle cx="18" cy="16.5" r="7.5" fill={A} {...L} /><path d="M5.5 40.5c1.5-7 6.3-10.8 12.8-10.5 6.3.2 11 4.3 12.2 10.5" fill={SG} {...L} /><circle cx="34.5" cy="18" r="6" fill={T} {...L} /><path d="M33.5 29.8c5 .5 8.8 4 10 10.2" fill={KR} {...L} /></>),
  Video: (<><path d="M8.5 14.5c8-.7 16.5.5 24-.3v19.5c-8 .7-16.5-.5-24 .3Z" fill={SG} {...L} /><path d="M32.5 22.5 42 16v16.5l-9.5-6.3Z" fill={T} {...L} /></>),
  Vote: (<><rect x="10" y="24" width="28" height="15" rx="3" fill={G} {...L} /><path d="M19 24l2-13h7l-1 13" fill={KR} {...L} /><path d="M17 31.5h14" stroke={KR} strokeWidth="3.4" strokeLinecap="round" /></>),
  Wallet: (<><path d="M9.5 13.5c10.3-.9 21 .6 31-.4v24c-10.3.9-21-.6-31 .4Z" fill={T} {...L} /><path d="M9.5 17.5c3-3.5 7.5-5 12-4.5" {...N} /><path d="M28.5 24.5h12v8h-12Z" fill={KR} {...L} /><circle cx="33.5" cy="28.5" r="1.9" fill={GT} /></>),
  Wheat: (<><path d="M24 43.5c.3-11-.3-21.5.3-32.5" {...N} /><path d="M24.3 20c-5.5.5-9.8-2.8-10.5-8.5 5.5-.5 9.8 2.8 10.5 8.5ZM24.3 20c5.5.5 9.8-2.8 10.5-8.5-5.5-.5-9.8 2.8-10.5 8.5ZM24.3 29.5c-5.5.5-9.8-2.8-10.5-8.5 5.5-.5 9.8 2.8 10.5 8.5ZM24.3 29.5c5.5.5 9.8-2.8 10.5-8.5-5.5-.5-9.8 2.8-10.5 8.5Z" fill={A} {...L} /></>),
  Wrench: (<><path d="M31.5 7.5a9.5 9.5 0 0 0-9.8 12.2L9 32.4a5.2 5.2 0 1 0 7.4 7.4l12.7-12.7A9.5 9.5 0 0 0 41.3 17l-7 7-6.3-1.7-1.7-6.3Z" fill={A} {...L} /><path d="M13.5 35.5l2.8 2.8" {...N} strokeWidth={2.6} /></>),
  Wifi: (<><path d="M7.5 18.5C17 9.5 31 9.3 40.5 18M13 25.5c6.8-6 15.5-6.2 22.3-.3M18.5 32.3c3.5-2.8 7.8-3 11.3-.3" {...N} stroke={G} strokeWidth={4} /><circle cx="24" cy="39" r="2.8" fill={T} /></>),
  Wind: (<><path d="M7.5 19.5h22c4.5 0 6.5-6.5 2.8-9.3-2.8-2-6.8-.8-8.3 2.3M6.5 28.5h29c4.5 0 6.8 6.8 3 9.8-3 2.3-7.3 1-8.8-2.5" {...N} stroke={SG} strokeWidth={3.8} /></>),
  X: (<><path d="M13.5 13.5c7 7 14 14 21 21M34.5 13.5c-7 7-14 14-21 21" {...N} strokeWidth={4.2} /></>),
  XCircle: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={T} {...L} /><path d="M17.5 17.5c4.3 4.3 8.7 8.7 13 13M30.5 17.5c-4.3 4.3-8.7 8.7-13 13" {...N} stroke={KR} strokeWidth={3.8} /></>),
  Zap: (<><path d="M27.5 5.5 12 27.5h10.5L19.5 43 37 20H26Z" fill={A} {...L} /></>),
  ZoomIn: (<><circle cx="21.5" cy="21.5" r="12" fill={KR} {...L} /><path d="M30.5 30.5 41 41M21.5 15.5v12M15.5 21.5h12" {...N} strokeWidth={3.8} /></>),
};

export type IkonProps = {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
  color?: string;
  strokeWidth?: number | string;
  [key: string]: unknown;
};

function buat(nama: string) {
  function Ikon({ size = 24, className, style, color, strokeWidth: _sw, ...sisa }: IkonProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        className={className}
        style={{ flexShrink: 0, ...(color ? { color } : {}), ...style }}
        aria-hidden="true"
        focusable="false"
        {...(sisa as React.SVGProps<SVGSVGElement>)}
      >
        {ISI[nama] ?? ISI.Sparkles}
      </svg>
    );
  }
  Ikon.displayName = nama;
  return Ikon;
}

export const AlertCircle = buat("AlertCircle");
export const AlertTriangle = buat("AlertTriangle");
export const Anchor = buat("Anchor");
export const ArrowDownCircle = buat("ArrowDownCircle");
export const ArrowLeft = buat("ArrowLeft");
export const ArrowRight = buat("ArrowRight");
export const ArrowUpCircle = buat("ArrowUpCircle");
export const Baby = buat("Baby");
export const Banknote = buat("Banknote");
export const Basket = buat("Basket");
export const BarChart2 = buat("BarChart2");
export const Book = buat("Book");
export const BookOpen = buat("BookOpen");
export const Bookmark = buat("Bookmark");
export const Bot = buat("Bot");
export const Building = buat("Building");
export const Calendar = buat("Calendar");
export const CalendarDays = buat("CalendarDays");
export const Camera = buat("Camera");
export const CheckCircle = buat("CheckCircle");
export const ChevronLeft = buat("ChevronLeft");
export const ChevronRight = buat("ChevronRight");
export const ClipboardList = buat("ClipboardList");
export const Clock = buat("Clock");
export const Cloud = buat("Cloud");
export const CloudFog = buat("CloudFog");
export const CloudLightning = buat("CloudLightning");
export const CloudRain = buat("CloudRain");
export const CloudSnow = buat("CloudSnow");
export const CloudSun = buat("CloudSun");
export const Coins = buat("Coins");
export const KasKampung = buat("KasKampung");
export const Crypto = buat("Crypto");
export const CornerDownRight = buat("CornerDownRight");
export const CreditCard = buat("CreditCard");
export const Droplets = buat("Droplets");
export const Edit2 = buat("Edit2");
export const ExternalLink = buat("ExternalLink");
export const Eye = buat("Eye");
export const FileText = buat("FileText");
export const Folder = buat("Folder");
export const FlowerPot = buat("FlowerPot");
export const Gift = buat("Gift");
export const Globe = buat("Globe");
export const GraduationCap = buat("GraduationCap");
export const Hammer = buat("Hammer");
export const HandCoins = buat("HandCoins");
export const HandHeart = buat("HandHeart");
export const Heart = buat("Heart");
export const History = buat("History");
export const Home = buat("Home");
export const Image = buat("Image");
export const ImagePlus = buat("ImagePlus");
export const Inbox = buat("Inbox");
export const Info = buat("Info");
export const Lamp = buat("Lamp");
export const Landmark = buat("Landmark");
export const Laptop = buat("Laptop");
export const LayoutDashboard = buat("LayoutDashboard");
export const LayoutGrid = buat("LayoutGrid");
export const Leaf = buat("Leaf");
export const Lightbulb = buat("Lightbulb");
export const Loader = buat("Loader");
export const Loader2 = buat("Loader2");
export const Lock = buat("Lock");
export const LogIn = buat("LogIn");
export const LogOut = buat("LogOut");
export const Mail = buat("Mail");
export const MapPin = buat("MapPin");
export const Megaphone = buat("Megaphone");
export const MessageSquare = buat("MessageSquare");
export const Mic = buat("Mic");
export const Monitor = buat("Monitor");
export const Moon = buat("Moon");
export const Newspaper = buat("Newspaper");
export const Package = buat("Package");
export const PartyPopper = buat("PartyPopper");
export const PenTool = buat("PenTool");
export const PlaySquare = buat("PlaySquare");
export const Plus = buat("Plus");
export const Power = buat("Power");
export const QrCode = buat("QrCode");
export const Quote = buat("Quote");
export const Radio = buat("Radio");
export const Recycle = buat("Recycle");
export const RefreshCcw = buat("RefreshCcw");
export const RefreshCw = buat("RefreshCw");
export const Save = buat("Save");
export const Scale = buat("Scale");
export const Scan = buat("Scan");
export const Search = buat("Search");
export const Send = buat("Send");
export const Settings = buat("Settings");
export const Shield = buat("Shield");
export const ShieldCheck = buat("ShieldCheck");
export const ShoppingBag = buat("ShoppingBag");
export const ShoppingCart = buat("ShoppingCart");
export const Shirt = buat("Shirt");
export const Signal = buat("Signal");
export const Smartphone = buat("Smartphone");
export const Smile = buat("Smile");
export const Soup = buat("Soup");
export const Sparkles = buat("Sparkles");
export const Sprout = buat("Sprout");
export const Square = buat("Square");
export const Star = buat("Star");
export const Stethoscope = buat("Stethoscope");
export const Store = buat("Store");
export const Sun = buat("Sun");
export const Sunset = buat("Sunset");
export const Swords = buat("Swords");
export const Target = buat("Target");
export const Trash2 = buat("Trash2");
export const TreePine = buat("TreePine");
export const TrendingDown = buat("TrendingDown");
export const TrendingUp = buat("TrendingUp");
export const Trophy = buat("Trophy");
export const Truck = buat("Truck");
export const Upload = buat("Upload");
export const User = buat("User");
export const UserCheck = buat("UserCheck");
export const UserCircle = buat("UserCircle");
export const UserPlus = buat("UserPlus");
export const Users = buat("Users");
export const Video = buat("Video");
export const Vote = buat("Vote");
export const Wallet = buat("Wallet");
export const Wheat = buat("Wheat");
export const Wrench = buat("Wrench");
export const Wifi = buat("Wifi");
export const Wind = buat("Wind");
export const X = buat("X");
export const XCircle = buat("XCircle");
export const Zap = buat("Zap");
export const ZoomIn = buat("ZoomIn");
