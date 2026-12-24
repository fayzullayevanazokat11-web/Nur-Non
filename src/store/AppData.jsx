// Butun ilova holati — har bir kolleksiya "nurnon:" prefiksi bilan AsyncStorage'da.
import { tikMs, testmi } from "./rejim";
import { createContext, useContext, useState, useEffect, useMemo, useRef } from "react";
import { LayoutAnimation, AppState, Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import usePersistedState, { useHidratsiya } from "./usePersistedState";
import { arxivla } from "../logic/davr";
import { kunYakunEslatmalari, birinchiMartaRuxsat } from "../logic/bildirishnoma";
import { tanishuvTinglash } from "../logic/tanishuvSignal";
import { hammasiniYoz } from "../logic/kechikkan";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { nusxaSaqla, nusxaBormi } from "../logic/avtoZaxira";
import { bugunSana, keyingiSana, oldingiSana, kunRoliBilan } from "../logic/hisob";
import { chekYasa } from "../logic/restoran";
import { ISM_SUKUT } from "../logic/konstantalar";
import { rasmSaqla, rasmFaylOchir, pdfRasmlari } from "../logic/qopRasm";
import { kunlikHtml, pdfUlash, pdfFaylYarat, pdfFaylUlash, pdfFaylOchir } from "../logic/ulashish";
import { getTil, useTil } from "../i18n/til";
import { ogir } from "../i18n/translit";
import { SEED_NONLAR, SEED_ISHCHILAR, SEED_MAHSULOT_NARXLARI } from "../logic/data";

const BRAKSIZ = [];

export const AppDataContext = createContext(null);

export function useApp() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useApp() faqat <AppDataProvider> ichida ishlaydi");
  return ctx;
}

// Import qilinayotgan qiymat kutilgan turga mosmi
export function BAZA_TUR_MOS(qiymat, tur) {
  if (tur === "array") return Array.isArray(qiymat);
  if (tur === "object") return !!qiymat && typeof qiymat === "object" && !Array.isArray(qiymat);
  if (tur === "objectOrNull") return qiymat === null || (typeof qiymat === "object" && !Array.isArray(qiymat));
  if (tur === "string") return typeof qiymat === "string";
  if (tur === "number") return typeof qiymat === "number" && isFinite(qiymat);
  return false;
}

// Ro'yxatga element qo'shilsa yoki o'chirilsa — qolganlari silliq siljiydi (barcha sahifalarda).
// LayoutAnimation setState updater'i ICHIDA emas (render fazasi), setter chaqirilgan joyda sozlanadi;
// uzunlik o'zgarishi joriy qiymat (ref) bo'yicha oldindan tekshiriladi. Ma'lumot yuklash (import,
// bekor qilish) paytida o'chiq — butun ilova bitta katta commit bilan animatsiyalanmasin.
const silliqAnim = () =>
  LayoutAnimation.configureNext(LayoutAnimation.create(220, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
let silliqJim = false;
const silliqSetter = (set, ol) => (v) => {
  if (!silliqJim) {
    const p = ol();
    const n = typeof v === "function" ? v(p) : v;
    if (Array.isArray(n) && Array.isArray(p) && n.length !== p.length) silliqAnim();
  }
  set(v);
};

// Import: id'li yozuvlar ro'yxatida faqat id'si bor obyektlar qoladi —
// buzilgan matn ilovani ishdan chiqarmasligi uchun
const ID_ROYXATLAR = new Set(["nonlar", "ishchilar", "customMahsulotlar", "qarzlar", "optomlar", "kartalar", "omborlar",
  "omborSorovlar", "omborTasdiqlar", "hisobotlarTarixi", "braklar", "kunlikXarajatlar", "ochirilganlar", "ishHaqiYozuvlari",
  "restoranTaomlar", "restoranStollar", "restoranSavdolar", "restoranNon", "restoranXarajatlar"]);
export function tozalaRoyxat(kalit, qiymat) {
  if (!ID_ROYXATLAR.has(kalit) || !Array.isArray(qiymat)) return qiymat;
  return qiymat.filter((x) => x && typeof x === "object" && !Array.isArray(x) && x.id != null);
}

// Forma taqqoslash: bo'sh maydonlar tashlanadi, kalitlar tartiblanadi (qop.jsx dagi kabi)
const tekisla = (obj) => JSON.stringify(Object.keys(obj || {})
  .filter((k) => String(obj[k] ?? "").trim() !== "")
  .sort()
  .map((k) => [k, String(obj[k]).trim()]));
// Yozuvlar sanasini ko'chirish: `dan` sanali va `vaqtDan` dan keyin kiritilganlar → `ga`.
// Qarz to'lovlari (ichki tolovlar) ham ko'chiriladi.
const sanaKochir = (dan, ga, vaqtDan) => (arr) => {
  const mos = (x) => x && x.sana === dan && (x.hisobVaqt || x.vaqt || 0) > (vaqtDan || 0);
  if (!(arr || []).some((x) => mos(x) || (x?.tolovlar || []).some(mos))) return arr;
  return arr.map((x) => {
    let y = mos(x) ? { ...x, sana: ga } : x;
    if ((y.tolovlar || []).some(mos)) y = { ...y, tolovlar: y.tolovlar.map((t) => (mos(t) ? { ...t, sana: ga } : t)) };
    return y;
  });
};

export function AppDataProvider({ children }) {
  // ── Saqlanadigan ma'lumotlar ──
  const [nonlar, setNonlarXom]                    = usePersistedState("nurnon:nonlar", SEED_NONLAR);
  const [ishchilar, setIshchilarXom]              = usePersistedState("nurnon:ishchilar", SEED_ISHCHILAR);
  const [mahsulotNarxlari, setMahsulotNarxlari]   = usePersistedState("nurnon:mahsulotNarxlari", SEED_MAHSULOT_NARXLARI);
  const [customMahsulotlar, setCustomMahsulotlarXom] = usePersistedState("nurnon:customMahsulotlar", []);
  const [qarzlar, setQarzlarXom]                  = usePersistedState("nurnon:qarzlar", []);
  const [optomlar, setOptomlarXom]                = usePersistedState("nurnon:optomlar", []);
  const [kartalar, setKartalarXom]                = usePersistedState("nurnon:kartalar", []);
  const [omborlar, setOmborlarXom]                = usePersistedState("nurnon:omborlar", []);
  const [omborSorovlar, setOmborSorovlarXom]      = usePersistedState("nurnon:omborSorovlar", []);
  const [omborTasdiqlar, setOmborTasdiqlarXom]    = usePersistedState("nurnon:omborTasdiqlar", []);
  const [hisobotlarTarixi, setHisobotlarTarixiXom] = usePersistedState("nurnon:hisobotlarTarixi", []);
  const [tasdiqlanganKunlar, setTasdiqlanganKunlar] = usePersistedState("nurnon:tasdiqlanganKunlar", []);
  const [kunlikQoplar, setKunlikQoplar]           = usePersistedState("nurnon:kunlikQoplar", []);
  const [braklar, setBraklarXom]                  = usePersistedState("nurnon:braklar", []);
  const [gazNarx, setGazNarx]                     = usePersistedState("nurnon:gazNarx", "350000");
  const [elektroNarx, setElektroNarx]             = usePersistedState("nurnon:elektroNarx", "0");

  // ── Kunlik kiritmalar (ham saqlanadi) ──
  const [ozIshlabQoplar, setOzIshlabQoplar]       = usePersistedState("nurnon:ozIshlabQoplar", {});
  // Saqlangan kunlik kiritmalar (qop/qoldiq/yaroqsiz/olingan dona) qaysi ish kuniga tegishli:
  // Kunlik qop hisobida "Saqlash" — tanlangan sana; yakun bekor qilinsa — o'sha kun; yakunlanib tozalansa — "".
  // Unutilgan kun yakunlanganda kiritmalar faqat aynan o'sha kunniki bo'lsa tozalanadi (taxmin emas).
  const [kiritmaKuni, setKiritmaKuni]             = usePersistedState("nurnon:kiritmaKuni", "");
  const [tashqariSonlar, setTashqariSonlar]       = usePersistedState("nurnon:tashqariSonlar", {});
  const [sotilmaganNon, setSotilmaganNon]         = usePersistedState("nurnon:sotilmaganNon", {});
  const [kunlikQopSoni, setKunlikQopSoni]         = usePersistedState("nurnon:kunlikQopSoni", "");
  // Partiyaviy inventarizatsiya: kechagi qoldiq (bugungi tonggi zaxira) + bugungi qo'lda yaroqsizlar.
  const [boshlangichQoldiq, setBoshlangichQoldiq] = usePersistedState("nurnon:boshlangichQoldiq", {});
  const [qoldaYaroqsiz, setQoldaYaroqsiz]         = usePersistedState("nurnon:qoldaYaroqsiz", {});
  // Kunlik qo'shimcha xarajatlar (7 kun saqlanadi, kunlik sof foydadan ayriladi)
  const [kunlikXarajatlar, setKunlikXarajatlarXom] = usePersistedState("nurnon:kunlikXarajatlar", []);
  // Oxirgi "kunni yakunlash" vaqti (ms). Markaz uchun bugungi karta/brak/xarajat
  // filtri: faqat vaqti > shu qiymat bo'lganlar "hozirgi kun"da hisoblanadi.
  // Yakunlangandan keyin oldingilari avtomatik tarixga o'tadi.
  const [oxirgiYakunlashVaqti, setOxirgiYakunlashVaqti] = usePersistedState("nurnon:oxirgiYakunlashVaqti", 0);
  // "Kunni tugatish" → Markaz ko'rsatkichlari shu kunning oxirigacha
  // (ish kuni tugaguncha — tunda 03:00) muhrlangan qiymatda turadi. Tuzilishi: { sana, lockedUntil, snapshot }.
  // Snapshot ichida sofFoyda, kartaSum, brakSum, optomSum, xarajatSum va h.k.
  const [lockedDayStats, setLockedDayStats]             = usePersistedState("nurnon:lockedDayStats", null);
  // Kun yakunini bekor qilish uchun (shu kun oxirigacha): yakunlashdan oldingi holat
  // { kun, vaqt, snapId, sorovId, oldin: { ... } }
  const [yakunBekor, setYakunBekor]                     = usePersistedState("nurnon:yakunBekor", null);
  // "Tarixdagilar" — foydalanuvchi o'chirgan barcha narsalar 7 kun saqlanadi va qaytarilishi mumkin.
  // Yozuv: { id, tur, vaqt, element, qoshimcha: { indeks, ... } }
  const [ochirilganlar, setOchirilganlarXom]            = usePersistedState("nurnon:ochirilganlar", []);
  // Asosiy akkaunt nomi (Markaz sarlavhasida ko'rinadi, ma'lumot uzatishda birga ketadi)
  const [akkauntNomi, setAkkauntNomi]                   = usePersistedState("nurnon:akkauntNomi", "");
  // Ma'lumot yuklashdan oldingi holat — "Oldingi holatga qaytarish" uchun: { vaqt, akkaunt, data }
  const [importZaxira, setImportZaxira]                 = usePersistedState("nurnon:importZaxira", null);
  // Oylik ish haqi yozuvlari: avans / jarima / bonus / to'lov (400 kun saqlanadi)
  const [ishHaqiYozuvlari, setIshHaqiYozuvlariXom]      = usePersistedState("nurnon:ishHaqiYozuvlari", []);
  // 30 kundan eskirgan kunlik hisobotlarning oylik yig'masi (oylar taqqoslash, oylik ish haqi)
  const [oylikArxiv, setOylikArxiv]                     = usePersistedState("nurnon:oylikArxiv", {});
  // Kechqurungi "Kunni yakunlash" eslatmasi (bildirishnoma) yoqilganmi
  // Kechki eslatma — doim yoqiq (foydalanuvchi o'chira olmaydi; eski "o'chiq" qiymati e'tiborsiz)
  const eslatmaYoqilgan = true;
  const setEslatmaYoqilgan = () => {};
  // Davomat: { "2026-10-17": [kelmagan ishchi id'lari] } — 60 kun saqlanadi
  // Davomat: { "YYYY-MM-DD": [kelgani TASDIQLANGAN xodim id'lari] } — sukut: hali hech kim kelmagan
  const [davomat, setDavomat]                           = usePersistedState("nurnon:keldilar", {});
  // Xodimlar kelgan vaqti (qo'lda kiritiladi): { "2026-10-17": { ishchiId: "07:30" } } — 60 kun
  const [kelishVaqtlari, setKelishVaqtlari]             = usePersistedState("nurnon:kelishVaqtlari", {});
  // Kelmaganlik sababi (izoh): { [sana]: { [xodimId]: "kasal" } }
  const [kelmaslikIzohlari, setKelmaslikIzohlari]       = usePersistedState("nurnon:kelmaslikIzohlari", {});
  // Xodimning shu kungi ishi: { "YYYY-MM-DD": { [id]: { lavozimId?, haq?, orniga? } } }
  const [kunlikRollar, setKunlikRollar]                 = usePersistedState("nurnon:kunlikRollar", {});
  // Sut kirimi (kuniga 2 mahal, litr): { "YYYY-MM-DD": { m1: 40, m2: 35 } } — omborda turmaydi,
  // shu kunning daromadidan to'g'ridan-to'g'ri ayriladi
  const [sutKirimi, setSutKirimi]                       = usePersistedState("nurnon:sutKirimi", {});
  // Tashqaridan keladigan non kirimi: { [sana]: { m1: { [nonId]: soni }, m2: {...} } } — ertalab va obeddan keyin
  const [tashqiKirim, setTashqiKirim]                   = usePersistedState("nurnon:tashqiKirim", {});
  // Oylik maqsad (sof foyda, so'm) — Statistikada bajarilishi ko'rsatiladi; 0 — qo'yilmagan
  // Xomashyo narxlari o'zgarish tarixi: [{ id, nom, eski, yangi, vaqt }] — 180 kun
  const [narxTarixi, setNarxTarixi]                     = usePersistedState("nurnon:narxTarixi", []);
  // Kun xulosasi (03:00) va ertalabki salom ekranlari yoqilganmi (qurilma sozlamasi)
  // Salom va kun xulosasi — doim yoqiq. Faqat avtomatik testlar uchun yashirin kalit (ilovada tugmasi yo'q)
  const [salomTestdaOchiq] = usePersistedState("nurnon:salomOchirTest", false, { hidratsiya: false });
  const salomYoqilgan = salomTestdaOchiq !== true;
  const setSalomYoqilgan = () => {};
  // Ertalabgi qop rasmlari (7 kun, faqat shu telefonda): [{ id, kun, uri, vaqt }]
  const [qopRasmlari, setQopRasmlari]                   = usePersistedState("nurnon:qopRasmlari", []);
  // PDFlar arxivi (30 kun, faqat shu telefonda): [{ hisobotId, sana, uri, hajm, rasmSoni, vaqt }]
  const [pdfArxiv, setPdfArxiv]                         = usePersistedState("nurnon:pdfArxiv", []);
  // Ertalabgi tekshiruv (har ish kuni, 03:00 dan): { kun, davomat, ombor, rasm, tugallandi: ms }
  const [ertalabTekshiruv, setErtalabTekshiruv]         = usePersistedState("nurnon:ertalabTekshiruv", null);
  // Foydalanuvchi o'zgartirgan xomashyo ikonkalari: { xomashyoId: ikonKaliti }
  const [xomashyoIkonlari, setXomashyoIkonlari]         = usePersistedState("nurnon:xomashyoIkonlari", {});
  // ── Restoran (hisobi — logic/restoran.js) ──
  // Menyu: [{ id, nom, narx, turkum, retsept: [{ id, nom, birlik, miqdor }], tannarx }]
  const [restoranTaomlar, setRestoranTaomlarXom]        = usePersistedState("nurnon:restoranTaomlar", []);
  const [restoranStollar, setRestoranStollarXom]        = usePersistedState("nurnon:restoranStollar", []); // [{ id, nom }]
  // Ochiq buyurtmalar: { [stolId]: { ochildi: ms, savat: [{ taomId, nom, narx, soni }] } } — kun yakunidan keyin ham turadi
  const [restoranBuyurtmalar, setRestoranBuyurtmalar]   = usePersistedState("nurnon:restoranBuyurtmalar", {});
  // Yopilgan cheklar, novvoyxonadan olingan non, restoran xarajatlari — 7 kun (kun yakuni hisobotda 30 kun)
  const [restoranSavdolar, setRestoranSavdolarXom]      = usePersistedState("nurnon:restoranSavdolar", []);
  const [restoranNon, setRestoranNonXom]                = usePersistedState("nurnon:restoranNon", []);
  const [restoranXarajatlar, setRestoranXarajatlarXom]  = usePersistedState("nurnon:restoranXarajatlar", []);
  const [restoranSozlama, setRestoranSozlama]           = usePersistedState("nurnon:restoranSozlama", {}); // { nonNarx: { [nonId]: ichki narx } }
  // Barcha saqlangan ma'lumot yuklandi. Tashqi signal sinxron render qiladi, yuklangan
  // qiymatlar esa oddiy navbatda — shuning uchun "tayyor"ni alohida holat orqali
  // keyingi navbatga qo'yamiz: u true bo'lgan renderda barcha qiymatlar allaqachon bor.
  const yuklandi = useHidratsiya();
  const [tayyor, setTayyor] = useState(false);
  useEffect(() => {
    if (!yuklandi || tayyor) return undefined;
    const t = setTimeout(() => setTayyor(true), 0);
    return () => clearTimeout(t);
  }, [yuklandi, tayyor]);

  // Ro'yxat setterlari — uzunlik o'zgarsa silliq animatsiya bilan (identifikatori barqaror)
  const roy = useRef({});
  roy.current = { nonlar, ishchilar, customMahsulotlar, qarzlar, optomlar, kartalar, omborlar, omborSorovlar, omborTasdiqlar,
    hisobotlarTarixi, braklar, kunlikXarajatlar, ochirilganlar, ishHaqiYozuvlari,
    restoranTaomlar, restoranStollar, restoranSavdolar, restoranNon, restoranXarajatlar };
  const sS = (set, k) => silliqSetter(set, () => roy.current[k]);
  const setNonlar = useMemo(() => sS(setNonlarXom, "nonlar"), [setNonlarXom]);
  const setIshchilar = useMemo(() => sS(setIshchilarXom, "ishchilar"), [setIshchilarXom]);
  const setCustomMahsulotlar = useMemo(() => sS(setCustomMahsulotlarXom, "customMahsulotlar"), [setCustomMahsulotlarXom]);
  const setQarzlar = useMemo(() => sS(setQarzlarXom, "qarzlar"), [setQarzlarXom]);
  const setOptomlar = useMemo(() => sS(setOptomlarXom, "optomlar"), [setOptomlarXom]);
  const setKartalar = useMemo(() => sS(setKartalarXom, "kartalar"), [setKartalarXom]);
  const setOmborlar = useMemo(() => sS(setOmborlarXom, "omborlar"), [setOmborlarXom]);
  const setOmborSorovlar = useMemo(() => sS(setOmborSorovlarXom, "omborSorovlar"), [setOmborSorovlarXom]);
  const setOmborTasdiqlar = useMemo(() => sS(setOmborTasdiqlarXom, "omborTasdiqlar"), [setOmborTasdiqlarXom]);
  const setHisobotlarTarixi = useMemo(() => sS(setHisobotlarTarixiXom, "hisobotlarTarixi"), [setHisobotlarTarixiXom]);
  const setBraklar = useMemo(() => sS(setBraklarXom, "braklar"), [setBraklarXom]);
  const setKunlikXarajatlar = useMemo(() => sS(setKunlikXarajatlarXom, "kunlikXarajatlar"), [setKunlikXarajatlarXom]);
  const setOchirilganlar = useMemo(() => sS(setOchirilganlarXom, "ochirilganlar"), [setOchirilganlarXom]);
  const setIshHaqiYozuvlari = useMemo(() => sS(setIshHaqiYozuvlariXom, "ishHaqiYozuvlari"), [setIshHaqiYozuvlariXom]);

  const setRestoranTaomlar = useMemo(() => sS(setRestoranTaomlarXom, "restoranTaomlar"), [setRestoranTaomlarXom]);
  const setRestoranStollar = useMemo(() => sS(setRestoranStollarXom, "restoranStollar"), [setRestoranStollarXom]);
  const setRestoranSavdolar = useMemo(() => sS(setRestoranSavdolarXom, "restoranSavdolar"), [setRestoranSavdolarXom]);
  const setRestoranNon = useMemo(() => sS(setRestoranNonXom, "restoranNon"), [setRestoranNonXom]);
  const setRestoranXarajatlar = useMemo(() => sS(setRestoranXarajatlarXom, "restoranXarajatlar"), [setRestoranXarajatlarXom]);
  // Kunga bog'langan pul yozuvlari (qarzdan tashqari — uning vaqti qarz yoshini belgilaydi). Yakun bekor
  // qilinganda yoki tiklanganda yozuvlar kundan kunga birga ko'chadi
  const kunYozuvSetterlari = [setKartalarXom, setBraklarXom, setOptomlarXom, setKunlikXarajatlarXom,
    setRestoranSavdolarXom, setRestoranNonXom, setRestoranXarajatlarXom];
  const yozuvlarniKochir = (f, qarzHam = true) => { kunYozuvSetterlari.forEach((set) => set(f)); if (qarzHam) setQarzlarXom(f); };

  // ── Vaqtinchalik oqim bayroqlari (saqlanmaydi) ──
  const [qopTasdiqlandi, setQopTasdiqlandi]       = useState(false);
  const [hisobotYopildi, setHisobotYopildi]       = useState(false);

  // Avtomatik tozalash: karta/optom va to'langan qarz 7 kun, kunlik hisobotlar
  // 30 kun saqlanadi (eskirganlari oylik arxivga yig'ma bo'lib o'tadi), ish haqi
  // yozuvlari 400 kun. Saqlangan ma'lumot to'liq yuklangandan keyin va har 6 soatda ishlaydi.
  const hisobotRef = useRef(hisobotlarTarixi);
  hisobotRef.current = hisobotlarTarixi;
  useEffect(() => {
    if (!tayyor) return undefined;
    const yuritish = () => {
      const now = Date.now();
      const D = 86400000;
      const yosh = (e) => now - (e.vaqt || (e.sana ? Date.parse(e.sana) : now) || now);
      const eski = (hisobotRef.current || []).filter((h) => (now - (h.vaqt || now)) >= 30 * D);
      if (eski.length) {
        const idlar = new Set(eski.map((h) => h.id));
        setOylikArxiv((a) => arxivla(a, eski));
        setHisobotlarTarixiXom((p) => (p || []).filter((h) => !idlar.has(h.id)));
      }
      setKartalarXom((p) => p.filter((k) => yosh(k) < 7 * D));
      setOptomlarXom((p) => p.filter((o) => yosh(o) < 7 * D));
      setQarzlarXom((p) => p.filter((q) => !q.tolangan || (now - (q.tolanganVaqt || now)) < 7 * D));
      setBraklarXom((p) => p.filter((b) => (now - (b.vaqt || now)) < 7 * D));
      setOmborTasdiqlarXom((p) => p.filter((t) => (now - (t.vaqt || now)) < 30 * D));
      setKunlikXarajatlarXom((p) => p.filter((x) => (now - (x.vaqt || now)) < 7 * D));
      [setRestoranSavdolarXom, setRestoranNonXom, setRestoranXarajatlarXom].forEach((set) => set((p) => (p || []).filter((x) => (now - (x.vaqt || now)) < 7 * D)));
      setOchirilganlarXom((p) => (p || []).filter((x) => (now - (x.vaqt || now)) < 7 * D));
      setIshHaqiYozuvlariXom((p) => (p || []).filter((x) => (now - (x.vaqt || now)) < 400 * D));
      setNarxTarixi((p) => (p || []).filter((x) => (now - (x.vaqt || now)) < 180 * D));
      // Qop rasmlari 7 kun saqlanadi — eskilari fayli bilan o'chiriladi
      setQopRasmlari((p) => (p || []).filter((r) => {
        const qol = (now - (r.vaqt || now)) < 7 * D;
        if (!qol) rasmFaylOchir(r.uri);
        return qol;
      }));
      setDavomat((p) => Object.fromEntries(Object.entries(p || {}).filter(([s]) => (now - (Date.parse(s) || now)) < 60 * D)));
      setKelishVaqtlari((p) => Object.fromEntries(Object.entries(p || {}).filter(([s]) => (now - (Date.parse(s) || now)) < 60 * D)));
      setKelmaslikIzohlari((p) => Object.fromEntries(Object.entries(p || {}).filter(([s]) => (now - (Date.parse(s) || now)) < 60 * D)));
      setKunlikRollar((p) => Object.fromEntries(Object.entries(p || {}).filter(([s]) => (now - (Date.parse(s) || now)) < 60 * D)));
      setSutKirimi((p) => Object.fromEntries(Object.entries(p || {}).filter(([s]) => (now - (Date.parse(s) || now)) < 60 * D)));
      setTashqiKirim((p) => Object.fromEntries(Object.entries(p || {}).filter(([s]) => (now - (Date.parse(s) || now)) < 60 * D)));
    };
    yuritish();
    // Test maydonida vaqt tezlashtirilishi mumkin — tozalash har daqiqada (Ultra'da = har kun)
    const t = setInterval(yuritish, testmi() ? 60 * 1000 : 6 * 60 * 60 * 1000);
    return () => clearInterval(t);
  }, [tayyor]);

  // O'zaro integratsiya: nonlar o'zgarganda, mavjud non id'lariga tegishli bo'lmagan
  // qoldiq/yaroqsiz/qop yozuvlarini avtomatik tozalash (storage'da yetim qolmasligi uchun).
  useEffect(() => {
    const idlar = new Set((nonlar || []).map((n) => String(n.id)));
    const tozala = (obj) => {
      const yangi = {};
      let ozgardi = false;
      Object.keys(obj || {}).forEach((k) => {
        if (idlar.has(String(k))) yangi[k] = obj[k];
        else ozgardi = true;
      });
      return ozgardi ? yangi : obj;
    };
    setBoshlangichQoldiq((p) => tozala(p));
    setSotilmaganNon((p) => tozala(p));
    setQoldaYaroqsiz((p) => tozala(p));
    setOzIshlabQoplar((p) => tozala(p));
    setTashqariSonlar((p) => tozala(p));
  }, [nonlar]);

  // Kechqurungi bildirishnoma rejasi — sozlama, yakunlangan kun yoki yozuv o'zgarsa yangilanadi
  const yakunSana = lockedDayStats?.kun || lockedDayStats?.sana || "";

  // ── KUNNI YAKUNLASH — kuniga bir marta. Hamma o'zgarish bitta joyda (atomik):
  //    hisobot tarixga, Markaz muhrlanadi, xomashyo so'rovnomasi, ertangi tonggi qoldiq.
  //    Oldingi holat saqlanadi — shu kun oxirigacha Markazdan bekor qilish mumkin.
  // Har chaqirilganda yangidan tekshiriladi (tunda 03:00 dan keyin eski qiymat qolib ketmasin)
  const kunYakunlanganmi = () => !!(lockedDayStats
    && (lockedDayStats.kun || lockedDayStats.sana) === bugunSana()
    && (!lockedDayStats.lockedUntil || Date.now() <= lockedDayStats.lockedUntil));
  const kunYakunlangan = kunYakunlanganmi();
  // Sana yopiqmi: hisoboti yozilgan yoki bugun yakunlangan
  const sanaYopiqmi = (s) => (hisobotlarTarixi || []).some((h) => h.sana === s) || (s === bugunSana() && kunYakunlanganmi());
  // Yangi yozuv (karta, brak, optom, qarz, xarajat) sanasi: bugun yakunlangan bo'lsa —
  // ertangi ish kuni (aks holda 03:00 gacha kiritilgani hech bir hisobotga tushmay qolardi).
  const yozuvSanasi = () => (kunYakunlanganmi() ? keyingiSana(bugunSana()) : bugunSana());

  // vaqt — yakunlash vaqti (Tarixdagilardan tiklanganda — asl yakun vaqti, yakundan keyingi yozuvlar yo'qolmasin)
  const kunYakunla = ({ snap, lock, sorov, forma, vaqt: berilganVaqt }) => {
    // O'tgan sana bilan yakunlash (unutilgan kun): hisobot tarixga yoziladi, qoldiq ertangi
    // tonggiga o'tadi, lekin BUGUNGI kun yakunlangan deb belgilanmaydi va bugungi yozuvlar
    // (karta, xarajat...) yo'qolmaydi — shuning uchun muhr va "oxirgi yakunlash vaqti" tegilmaydi.
    const bugunmi = snap.sana === bugunSana();
    if (bugunmi && kunYakunlanganmi()) return false;
    const vaqt = berilganVaqt || Date.now();
    const almashganHisobot = (hisobotlarTarixi || []).find((h) => h.sana === snap.sana) || null;
    const almashganSorov = sorov ? (omborSorovlar || []).find((s) => s.sana === sorov.sana) || null : null;
    if (bugunmi) {
      setYakunBekor({
        kun: bugunSana(), vaqt, snapId: snap.id, sorovId: sorov?.id || null,
        oldin: {
          lockedDayStats, oxirgiYakunlashVaqti, boshlangichQoldiq,
          ozIshlabQoplar: forma.ozIshlabQoplar, tashqariSonlar: forma.tashqariSonlar,
          sotilmaganNon: forma.sotilmaganNon, qoldaYaroqsiz: forma.qoldaYaroqsiz,
          almashganHisobot, almashganSorov,
        },
      });
      setLockedDayStats({ ...lock, kun: bugunSana() });
    }
    setHisobotlarTarixi((prev) => [snap, ...(prev || []).filter((h) => h.sana !== snap.sana)].sort((a, b) => String(b.sana).localeCompare(String(a.sana))));
    if (sorov) setOmborSorovlar((prev) => [sorov, ...(prev || []).filter((s) => s.sana !== sorov.sana)]);
    if (bugunmi) {
      setOxirgiYakunlashVaqti(vaqt);
      // Kun oxiri qoldiq → ertangi tonggi zaxira; bugungi kiritmalar tozalanadi
      setBoshlangichQoldiq(forma.sotilmaganNon || {});
      setSotilmaganNon({}); setOzIshlabQoplar({}); setTashqariSonlar({}); setQoldaYaroqsiz({}); setKiritmaKuni("");
    } else if (snap.sana === oldingiSana(bugunSana())) {
      // Unutilgan KECHAGI kun: uning qoldig'i bugungi tonggi qoldiq bo'ladi.
      setBoshlangichQoldiq(forma.sotilmaganNon || {});
      // Saqlangan kiritmalar aynan kechagi formaning o'zi bo'lsa (kecha kiritilib, yakunlanmay qolgan) —
      // ular endi hisobotda; bugunga ikkinchi marta tushmasligi uchun tozalanadi. Farq qilsa — bugunniki, tegilmaydi.
      kechagiKiritmalarniTozala(forma, snap.sana);
    }
    // Undan ham eski kun — faqat hisobot yoziladi, bugungi holat o'zgarmaydi
    return true;
  };

  // Saqlangan kunlik kiritmalar berilgan forma bilan bir xil bo'lsa — tozalanadi
  // Saqlangan kiritmalar yakunlangan kunniki bo'lsa — endi ular hisobotda, bugunga ikkinchi marta tushmasligi
  // uchun tozalanadi. Qaysi kunniki ekani belgidan (kiritmaKuni) olinadi: bugun saqlangani (hatto kechagisiga
  // teng bo'lsa ham) tegilmaydi. Belgi yo'q eski ma'lumotda — taxmin: har bir saqlangan maydon bo'sh yoki
  // hisobotdagining aynan o'zi bo'lsa.
  const kechagiKiritmalarniTozala = (forma, sana) => {
    const juft = [[ozIshlabQoplar, forma.ozIshlabQoplar], [sotilmaganNon, forma.sotilmaganNon], [qoldaYaroqsiz, forma.qoldaYaroqsiz], [tashqariSonlar, forma.tashqariSonlar]];
    const bosh = (x) => tekisla(x) === "[]";
    if (!juft.some(([s]) => !bosh(s))) return;
    const ularniki = kiritmaKuni
      ? kiritmaKuni === sana
      : juft.every(([s, f]) => bosh(s) || tekisla(s) === tekisla(f));
    if (ularniki) {
      setOzIshlabQoplar({}); setSotilmaganNon({}); setQoldaYaroqsiz({});
      // Olingan dona bugungi Kunlik vazifa kirimidan qayta tuziladi (bugun tashqi non kelgan bo'lsa — yo'qolmasin)
      const k = (tashqiKirim || {})[bugunSana()] || {};
      const bugungi = {};
      new Set([...Object.keys(k.m1 || {}), ...Object.keys(k.m2 || {})]).forEach((id) => {
        const n = (parseInt((k.m1 || {})[id]) || 0) + (parseInt((k.m2 || {})[id]) || 0);
        if (n > 0) bugungi[id] = String(n);
      });
      setTashqariSonlar(bugungi);
      setKiritmaKuni(Object.keys(bugungi).length ? bugunSana() : "");
    }
  };

  // Bekor qilish mumkinmi: faqat shu kuni va yakun hali turgan bo'lsa
  const yakunBekorMumkinmi = () => !!(yakunBekor && yakunBekor.kun === bugunSana() && kunYakunlanganmi());
  const yakunBekorMumkin = yakunBekorMumkinmi();

  const kunYakuniniBekor = () => {
    if (!yakunBekorMumkinmi()) return false;
    const { snapId, sorovId, oldin } = yakunBekor;
    // Tarixdagilar'ga: bekor qilingan yakunni qayta tiklash mumkin bo'lsin
    const snap = (hisobotlarTarixi || []).find((h) => h.id === snapId);
    if (snap) {
      const tasdiq = sorovId ? (omborTasdiqlar || []).find((t) => t.sorovId === sorovId) : null;
      const sorov = sorovId
        ? (omborSorovlar || []).find((s) => s.id === sorovId)
          || (tasdiq ? { id: sorovId, sana: tasdiq.sana, vaqt: tasdiq.vaqt, manba: tasdiq.manba, maydonlar: tasdiq.maydonlar } : null)
        : null;
      amalArxivga("kunYakuni", {
        kun: yakunBekor.kun, sana: snap.sana, snap, lock: lockedDayStats, sorov, vaqtAsl: yakunBekor.vaqt || 0,
        forma: {
          ozIshlabQoplar: oldin.ozIshlabQoplar || {}, tashqariSonlar: oldin.tashqariSonlar || {},
          sotilmaganNon: oldin.sotilmaganNon || {}, qoldaYaroqsiz: oldin.qoldaYaroqsiz || {},
        },
      });
    }
    setHisobotlarTarixi((prev) => {
      const qolgan = (prev || []).filter((h) => h.id !== snapId);
      if (oldin.almashganHisobot && !qolgan.some((h) => h.id === oldin.almashganHisobot.id)) qolgan.push(oldin.almashganHisobot);
      return qolgan.sort((a, b) => String(b.sana).localeCompare(String(a.sana)));
    });
    if (sorovId) {
      // So'rovnoma tasdiqlangan bo'lsa — ombor chiqimi ham qaytariladi
      const tasdiq = (omborTasdiqlar || []).find((t) => t.sorovId === sorovId);
      if (tasdiq) {
        setOmborTasdiqlar((prev) => (prev || []).filter((t) => t.id !== tasdiq.id));
        setOmborlar((prev) => (prev || []).filter((h) => h.id !== tasdiq.omborId));
      }
      setOmborSorovlar((prev) => {
        const q = (prev || []).filter((s) => s.id !== sorovId);
        return oldin.almashganSorov && !q.some((s) => s.id === oldin.almashganSorov.id) ? [oldin.almashganSorov, ...q] : q;
      });
    }
    // Yakundan keyin ertangi sanaga yozilganlar — yana bugungi kunga qaytadi
    const bugungaQaytar = sanaKochir(keyingiSana(yakunBekor.kun), yakunBekor.kun, yakunBekor.vaqt || 0);
    yozuvlarniKochir(bugungaQaytar);
    setLockedDayStats(oldin.lockedDayStats || null);
    setOxirgiYakunlashVaqti(oldin.oxirgiYakunlashVaqti || 0);
    setBoshlangichQoldiq(oldin.boshlangichQoldiq || {});
    setOzIshlabQoplar(oldin.ozIshlabQoplar || {});
    setKiritmaKuni(yakunBekor.kun); // kiritmalarga yana o'sha kun formasi qaytdi
    setTashqariSonlar(oldin.tashqariSonlar || {});
    setSotilmaganNon(oldin.sotilmaganNon || {});
    setQoldaYaroqsiz(oldin.qoldaYaroqsiz || {});
    setYakunBekor(null);
    return true;
  };

  // ── Xomashyo narxi o'zgarishlarini yozib borish (yozish tugagach, 2.5 soniyadan keyin) ──
  // Faqat 1 birlik (g/ml) narxi haqiqatan o'zgarganda yoziladi; vaqtincha bo'sh maydon e'tiborsiz.
  const narxRef = useRef(null);
  useEffect(() => {
    if (!tayyor) return undefined;
    const birlik = (p) => (p && parseFloat(p.miqdor) > 0 && parseFloat(p.narx) > 0 ? parseFloat(p.narx) / parseFloat(p.miqdor) : null);
    if (narxRef.current === null) { narxRef.current = { ...(mahsulotNarxlari || {}) }; return undefined; }
    const t = setTimeout(() => {
      const eski = narxRef.current || {};
      const yangi = mahsulotNarxlari || {};
      const vaqt = Date.now();
      const ozgar = [];
      const keyingi = { ...eski };
      Object.keys(yangi).forEach((id) => {
        const b = birlik(yangi[id]);
        if (b == null) return;
        const a = birlik(eski[id]);
        if (a != null && Math.abs(a - b) > 1e-9) ozgar.push({ id: `${id}-${vaqt}`, xId: id, eski: eski[id], yangi: yangi[id], vaqt });
        keyingi[id] = yangi[id];
      });
      narxRef.current = keyingi;
      if (ozgar.length) setNarxTarixi((p) => [...ozgar, ...(p || [])].slice(0, 100));
    }, 2500);
    return () => clearTimeout(t);
  }, [tayyor, mahsulotNarxlari]);

  // ── Ish kuni almashishini kuzatish ──
  // Ilova tun 03:00 dan oshib ochiq tursa, "bugun" eskirib qolmasin: kun o'zgargan zahoti
  // butun ilova qayta chiziladi (davomat, ertalabgi tekshiruv va h.k. yangi kunga o'tadi).
  const [, setKunKalit] = useState(bugunSana());
  useEffect(() => {
    const tekshir = () => setKunKalit((p) => { const b = bugunSana(); return p === b ? p : b; });
    const t = setInterval(tekshir, tikMs(30000));
    // Fonga o'tilganda maydonlarda kechiktirib saqlanayotgan qiymatlar darhol yoziladi (yo'qolmasin)
    const sub = AppState.addEventListener("change", (h) => { if (h === "active") tekshir(); else hammasiniYoz(); });
    return () => { clearInterval(t); sub.remove(); };
  }, []);

  // ── Davomat: kun boshida hech kim kelmagan; xodim "Keldi" deb tasdiqlanadi.
  //    Tasdiqlanmagan (kelmagan) xodimga bugungi haq yozilmaydi. Vaqt kiritilmasa — vaqtida kelgan.
  const bugun = bugunSana();
  const keldilar = useMemo(() => (davomat || {})[bugun] || [], [davomat, bugun]);
  const kelmaganlar = useMemo(() => (ishchilar || []).map((w) => w.id).filter((id) => !keldilar.includes(id)), [ishchilar, keldilar]);
  // sana — sukut bugun; o'tgan (yakunlanmagan) kunni yakunlashda o'sha kun davomati belgilanadi
  const keldiAlmash = (id, sana = bugun) => {
    const kelyapti = !((davomat || {})[sana] || []).includes(id);
    setDavomat((p) => {
      const joriy = (p || {})[sana] || [];
      const yangi = joriy.includes(id) ? joriy.filter((x) => x !== id) : [...joriy, id];
      return { ...(p || {}), [sana]: yangi };
    });
    setKunlikRollar((p) => {
      const kun = { ...((p || {})[sana] || {}) };
      let ozgardi = false;
      if (!kelyapti && kun[id]) { delete kun[id]; ozgardi = true; } // kelmadi — uning bugungi ishi ham o'chadi
      if (kelyapti) {
        // O'zi keldi — boshqalarning "uning o'rniga" belgisi endi noto'g'ri
        Object.keys(kun).forEach((k) => {
          if (kun[k]?.orniga === id) { const { orniga, ...qol } = kun[k]; if (Object.keys(qol).length) kun[k] = qol; else delete kun[k]; ozgardi = true; }
        });
      }
      return ozgardi ? { ...(p || {}), [sana]: kun } : p;
    });
  };
  // Bugun kelgan vaqtlar va ularni o'rnatish ("" — o'chirish)
  const kelishVaqti = useMemo(() => (kelishVaqtlari || {})[bugun] || {}, [kelishVaqtlari, bugun]);
  const kelmaslikIzohi = useMemo(() => (kelmaslikIzohlari || {})[bugun] || {}, [kelmaslikIzohlari, bugun]);
  const kelmaslikIzohQoy = (id, matn, sana = bugun) => setKelmaslikIzohlari((p) => {
    const kun = { ...((p || {})[sana] || {}) };
    if (String(matn || "").trim()) kun[id] = matn; else delete kun[id];
    return { ...(p || {}), [sana]: kun };
  });
  const kelishVaqtiQoy = (id, soat) => setKelishVaqtlari((p) => {
    const kun = { ...((p || {})[bugun] || {}) };
    if (soat) kun[id] = soat; else delete kun[id];
    return { ...(p || {}), [bugun]: kun };
  });
  // Bugungi ish (boshqa lavozim / boshqa haq / kimningdir o'rniga). patch — qisman; null qiymat o'chiradi
  const kunlikRol = useMemo(() => (kunlikRollar || {})[bugun] || {}, [kunlikRollar, bugun]);
  // Sut: mahal — "m1" | "m2"; litr bo'sh bo'lsa o'chiriladi. Kiritilsa — kunlik vazifaning 3-qadami bajarildi
  const sutQoy = (sana, mahal, litr) => {
    setSutKirimi((p) => {
      const kun = { ...((p || {})[sana] || {}) };
      if (litr > 0) kun[mahal] = litr; else delete kun[mahal];
      return { ...(p || {}), [sana]: kun };
    });
    // Kunlik vazifaning 3-qadami: kamida bir mahal sut yozilsa bajarildi, ikkalasi ham o'chirilsa — bekor
    if (sana === bugunSana() && !ertalabOl().tugallandi) {
      const boshqa = parseFloat(((sutKirimi || {})[sana] || {})[mahal === "m1" ? "m2" : "m1"]) || 0;
      ertalabBelgila("sut", litr > 0 || boshqa > 0);
    }
  };
  // Tashqi non kirimi (Kunlik vazifa, 4-qadam). Bugungi kun yakunlanmagan bo'lsa — ikkala mahal yig'indisi
  // Kunlik qop hisobidagi "olingan dona"ga (tashqariSonlar) yoziladi: sotib olish narxi × son sof foydadan ayriladi.
  const tashqiKirimQoy = (sana, mahal, nonId, soni) => {
    const n = Math.max(0, parseInt(soni) || 0);
    const eski = (tashqiKirim || {})[sana] || {};
    const yangiMahal = { ...(eski[mahal] || {}) };
    if (n > 0) yangiMahal[nonId] = n; else delete yangiMahal[nonId];
    const yangiKun = { ...eski, [mahal]: yangiMahal };
    setTashqiKirim((p) => ({ ...(p || {}), [sana]: { ...((p || {})[sana] || {}), [mahal]: yangiMahal } }));
    if (sana === bugunSana() && !kunYakunlanganmi()) {
      const jamiOl = (k) => (parseInt((k.m1 || {})[nonId]) || 0) + (parseInt((k.m2 || {})[nonId]) || 0);
      const jami = jamiOl(yangiKun), eskiJami = jamiOl(eski);
      setTashqariSonlar((p) => {
        // Qop hisobida qo'lda boshqa son saqlangan bo'lsa — jim almashtirilmaydi (u yerda farq ogohlantirishi chiqadi)
        const joriy = (p || {})[nonId];
        if (joriy != null && String(joriy) !== "" && (parseInt(joriy) || 0) !== eskiJami) return p;
        const q = { ...(p || {}) };
        if (jami > 0) q[nonId] = String(jami); else delete q[nonId];
        return q;
      });
      if (!kiritmaKuni) setKiritmaKuni(bugunSana()); // olingan dona — bugungi kiritma
      // Ertalabgi kirim yozilsa — qadam bajarildi (vazifa tasdiqlangandan keyin belgilar o'zgarmaydi)
      if (ertalabOl().tugallandi) return;
      const ertalabgi = Object.values(yangiKun.m1 || {}).some((v) => v > 0) || Object.values(yangiKun.m2 || {}).some((v) => v > 0);
      ertalabBelgila("tashqi", ertalabgi);
    }
  };
  const kunlikRolQoy = (id, patch) => setKunlikRollar((p) => {
    const kun = { ...((p || {})[bugun] || {}) };
    const yangi = { ...(kun[id] || {}), ...(patch || {}) };
    Object.keys(yangi).forEach((k) => { if (yangi[k] === null || yangi[k] === undefined || yangi[k] === "") delete yangi[k]; });
    if (patch === null || !Object.keys(yangi).length) delete kun[id]; else kun[id] = yangi;
    return { ...(p || {}), [bugun]: kun };
  });
  // Haq hisoblash uchun xodimlar ro'yxati (kelmaganlar belgilangan, bugungi ish qo'llangan)
  const ishchilarHaq = useMemo(
    () => (ishchilar || []).map((w) => (kelmaganlar.includes(w.id) ? { ...w, kelmadi: true } : kunRoliBilan(w, kunlikRol[w.id]))),
    [ishchilar, kelmaganlar, kunlikRol]
  );
  // Bildirishnoma ruxsati berilgach eslatmalarni qayta rejalashtirish uchun
  const [eslatmaKalit, setEslatmaKalit] = useState(0);
  const eslatmaYangila = () => setEslatmaKalit((k) => k + 1);
  // Yozuv (lotin/kirill) almashsa — bildirishnoma matni ham yangi yozuvda qayta rejalashtiriladi
  const joriyTil = useTil();
  useEffect(() => {
    // Test maydonida bildirishnomalarga tegilmaydi (asl tizimning kechki eslatmasi buzilmasin)
    if (!tayyor || testmi()) return;
    kunYakunEslatmalari({
      yoqilgan: !!eslatmaYoqilgan,
      yakunlanganSana: yakunSana,
      sarlavha: ogir("Kunni yakunlashni unutmang", joriyTil),
      matn: ogir("Bugungi qop hisobini kiriting va «Kunni yakunlash»ni bosing.", joriyTil),
      kanalNomi: ogir("Eslatmalar", joriyTil),
    });
  }, [tayyor, eslatmaYoqilgan, yakunSana, eslatmaKalit, joriyTil]);

  // Kechki eslatma standart: ruxsat hali so'ralmagan bo'lsa — bir marta so'raladi, berilsa eslatmalar
  // darhol rejalashtiriladi. Yo'riqnoma ochiq paytda so'ralmaydi (tizim oynasi uning ustida chiqmasin):
  // yo'riqnoma ko'rilgan bo'lsa — ilova ochilgach, aks holda — u yopilgach. Test maydonida emas.
  useEffect(() => {
    if (!tayyor || testmi()) return undefined;
    let tirik = true, t = null;
    const sora = (kut) => {
      clearTimeout(t);
      t = setTimeout(() => { if (tirik) birinchiMartaRuxsat().then((bor) => { if (bor && tirik) eslatmaYangila(); }); }, kut);
    };
    AsyncStorage.getItem("nurnon:tanishuv").then((v) => {
      let korilgan = false;
      try { korilgan = v != null && JSON.parse(v) === true; } catch {}
      if (korilgan) sora(2500);
    }).catch(() => {});
    const off = tanishuvTinglash(() => sora(1200));
    return () => { tirik = false; clearTimeout(t); off(); };
  }, [tayyor]);

  // ── Tarixdagilar: o'chirish (arxivga) va qaytarish ──
  // tur → [joriy ro'yxat, setter]
  const KOLLEKSIYA = {
    qarz: [qarzlar, setQarzlar],
    optom: [optomlar, setOptomlar],
    karta: [kartalar, setKartalar],
    brak: [braklar, setBraklar],
    xarajat: [kunlikXarajatlar, setKunlikXarajatlar],
    ishchi: [ishchilar, setIshchilar],
    non: [nonlar, setNonlar],
    hisobot: [hisobotlarTarixi, setHisobotlarTarixi],
    omborSorov: [omborSorovlar, setOmborSorovlar],
    omborSet: [omborlar, setOmborlar],
    omborTasdiq: [omborTasdiqlar, setOmborTasdiqlar],
    ingredient: [customMahsulotlar, setCustomMahsulotlar],
    ishHaqi: [ishHaqiYozuvlari, setIshHaqiYozuvlari],
    restoranSavdo: [restoranSavdolar, setRestoranSavdolar],
    restoranNon: [restoranNon, setRestoranNon],
    restoranXarajat: [restoranXarajatlar, setRestoranXarajatlar],
    taom: [restoranTaomlar, setRestoranTaomlar],
    stol: [restoranStollar, setRestoranStollar],
  };

  // Elementni ro'yxatdan olib tashlaydi va "Tarixdagilar"ga yozadi (asl o'rni bilan).
  // qoshimcha — qaytarishda kerak bo'ladigan bog'liq ma'lumotlar (masalan, ishchi narxlari).
  const ochirArxivga = (tur, id, qoshimcha = {}) => {
    const k = KOLLEKSIYA[tur];
    if (!k) return;
    const [royxat, set] = k;
    const indeks = (royxat || []).findIndex((x) => x.id === id);
    if (indeks < 0) return;
    const element = royxat[indeks];
    // Non: shu kungi kiritmalari (qop, tonggi qoldiq, qoldiq, yaroqsiz, olingan dona) ham saqlanadi —
    // shu kuni qaytarilsa, ular ham tiklanadi (aks holda yetim kalit sifatida tozalanib yo'qolardi)
    if (tur === "non") {
      const k = String(id);
      qoshimcha = { ...qoshimcha, kun: bugunSana(), yakunlangan: kunYakunlanganmi(), kunlik: {
        boshlangichQoldiq: (boshlangichQoldiq || {})[k], ozIshlabQoplar: (ozIshlabQoplar || {})[k],
        tashqariSonlar: (tashqariSonlar || {})[k], sotilmaganNon: (sotilmaganNon || {})[k], qoldaYaroqsiz: (qoldaYaroqsiz || {})[k],
      } };
    }
    // Qarzga yopilgan restoran cheki va uning qarzi — bitta savdoning ikki tomoni: birga o'chadi, birga qaytadi
    if (tur === "restoranSavdo" && element.qarzId) {
      const qarz = (qarzlar || []).find((q) => q.id === element.qarzId);
      if (qarz) { qoshimcha = { ...qoshimcha, qarz }; setQarzlar((p) => (p || []).filter((q) => q.id !== qarz.id)); }
    }
    if (tur === "qarz" && element.manba === "restoran") {
      const savdo = (restoranSavdolar || []).find((c) => c.qarzId === id);
      if (savdo) { qoshimcha = { ...qoshimcha, savdo }; setRestoranSavdolar((p) => (p || []).filter((c) => c.id !== savdo.id)); }
    }
    set((p) => (p || []).filter((x) => x.id !== id));
    setOchirilganlar((p) => [
      { id: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`, tur, vaqt: Date.now(), element, qoshimcha: { ...qoshimcha, indeks } },
      ...(p || []),
    ]);
  };

  // Salbiy amallar (haydash, zaxirani nollash, to'lovni bekor qilish, kun yakunini
  // bekor qilish, ma'lumot yuklash) — ro'yxatdan hech narsa olinmaydi, faqat qaytarish
  // uchun "Tarixdagilar"ga yoziladi. element — amalni ortga qaytarishga yetadigan ma'lumot.
  const amalArxivga = (tur, element, qoshimcha = {}) => setOchirilganlar((p) => [
    { id: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`, tur, vaqt: Date.now(), amal: true, element, qoshimcha },
    ...(p || []),
  ]);

  // Har bir amalni ortga qaytarish. Natija: true yoki nima uchun bo'lmagani (matn)
  const AMALLAR = {
    haydash: (e) => {
      const w = (ishchilar || []).find((x) => x.id === e.id);
      if (!w) return "Xodim topilmadi — o'chirilgan bo'lishi mumkin.";
      // Keyin ishga qaytarilgan (ta'til va h.k.) bo'lsa — eski holat yangi holatni bosib ketmasin
      if (w.holat !== "Ishdan ketgan") return "Xodim allaqachon ishga qaytarilgan.";
      setIshchilar((p) => (p || []).map((w) => (w.id === e.id ? { ...w, holat: e.holat || "Aktiv", tatilQaytishSana: e.tatilQaytishSana || "" } : w)));
      return true;
    },
    nollash: (e) => {
      if (!(omborlar || []).some((h) => h.id === e.id)) return "Bu nollash allaqachon bekor qilingan.";
      setOmborlar((p) => (p || []).filter((h) => h.id !== e.id));
      return true;
    },
    zaxiraYangilash: (e) => {
      if (!(omborlar || []).some((h) => h.id === e.id)) return "Bu yangilash allaqachon bekor qilingan.";
      setOmborlar((p) => (p || []).filter((h) => h.id !== e.id));
      return true;
    },
    tolovBekor: (e) => {
      const qismlar = (e.qismlar || []).filter((x) => x && x.tolov);
      if (!qismlar.some((x) => (qarzlar || []).some((q) => q.id === x.qarzId))) return "Qarz topilmadi — o'chirilgan bo'lishi mumkin.";
      // Qarz keyinroq boshqa to'lov bilan yopilgan bo'lsa — qayta tiklash ikki marta to'lash bo'lardi
      const ortiqcha = qismlar.some((x) => {
        const q = (qarzlar || []).find((y) => y.id === x.qarzId);
        if (!q || (q.tolovlar || []).some((t) => t.id === x.tolov.id)) return false;
        const tolangan = (q.tolovlar || []).reduce((s, t) => s + (parseFloat(t.summa) || 0), 0);
        const qoldiq = q.tolangan && !(q.tolovlar || []).length ? 0 : (parseFloat(q.summa) || 0) - tolangan;
        return (parseFloat(x.tolov.summa) || 0) > qoldiq + 0.5;
      });
      if (ortiqcha) return "Bu qarz keyinroq boshqa to'lov bilan yopilgan — eski to'lovni qayta tiklab bo'lmaydi.";
      setQarzlar((p) => (p || []).map((q) => {
        const mos = qismlar.filter((x) => x.qarzId === q.id);
        if (!mos.length) return q;
        const tolovlar = [...(q.tolovlar || [])];
        mos.forEach((x) => { if (!tolovlar.some((t) => t.id === x.tolov.id)) tolovlar.push(x.tolov); });
        tolovlar.sort((a, b) => (a.vaqt || 0) - (b.vaqt || 0));
        const yopiq = tolovlar.reduce((s, t) => s + (parseFloat(t.summa) || 0), 0) >= (parseFloat(q.summa) || 0) - 0.5;
        return { ...q, tolovlar, tolangan: yopiq, tolanganVaqt: yopiq ? (q.tolanganVaqt || mos[0].tolanganVaqt || mos[0].tolov.vaqt) : null };
      }));
      return true;
    },
    kunYakuni: (e) => {
      if (!e.snap) return "Hisobot ma'lumoti topilmadi.";
      if (e.kun === bugunSana()) {
        // Shu ish kuni hali tugamagan — kun xuddi avvalgidek qayta yakunlanadi
        if (kunYakunlanganmi()) return "Bugun kun qayta yakunlangan. Avval uni Markazdan bekor qiling.";
        // Asl yakun vaqti bilan: yakundan keyin kiritilgan yozuvlar (hisobotda yo'q) yakundan keyingi
        // yozuvlar kabi ertangi kunga o'tadi va ertangi hisobotga tushadi
        kunYakunla({ snap: e.snap, lock: e.lock, sorov: e.sorov, forma: e.forma || {}, vaqt: e.vaqtAsl || undefined });
        if (e.vaqtAsl) {
          const ertagaOtkaz = sanaKochir(e.kun, keyingiSana(e.kun), e.vaqtAsl);
          yozuvlarniKochir(ertagaOtkaz);
        }
        return true;
      }
      // Kun o'tib ketgan — hisobot tarixga qaytadi
      if ((hisobotlarTarixi || []).some((h) => h.sana === e.snap.sana)) return `${e.snap.sana} uchun hisobot allaqachon bor.`;
      setHisobotlarTarixi((p) => [...(p || []), e.snap].sort((a, b) => String(b.sana).localeCompare(String(a.sana))));
      // Kecha yakuni bekor qilinib, qayta yakunlanmay qolgan bo'lsa: bekor qilish o'sha kun formasini
      // kiritmalarga qaytargan edi — endi ular hisobotda. Tonggi qoldiq — o'sha kun oxiri qoldig'i.
      // Faqat bugun hali ochiq bo'lsa: bugun yakunlangan bo'lsa, boshlangichQoldiq allaqachon ERTANGI tonggi
      // qoldiq (bugungi kun oxiri) — uni eski kun qoldig'i bilan bosib bo'lmaydi.
      if (e.snap.sana === oldingiSana(bugunSana()) && !kunYakunlanganmi()) {
        setBoshlangichQoldiq((e.forma || {}).sotilmaganNon || {});
        kechagiKiritmalarniTozala(e.forma || {}, e.snap.sana);
      }
      // Asl yakundan keyin kiritilgan yozuvlar (bekor qilinganda o'sha kunga qaytgan) — keyingi kunga.
      // Keyingi kun ham yopilgan (hisoboti bor) bo'lsa — joriy ochiq ish kuniga: vaqti yangilanadi
      // (asli asliVaqt'da), aks holda "oxirgi yakundan keyingi" filtridan o'tmay, hech bir hisobotga tushmasdi.
      if (e.vaqtAsl) {
        const keyingi = keyingiSana(e.kun);
        if (!sanaYopiqmi(keyingi)) {
          const k = sanaKochir(e.kun, keyingi, e.vaqtAsl);
          yozuvlarniKochir(k);
        } else {
          const ga = yozuvSanasi(), hozir = Date.now();
          const mos = (x) => x && x.sana === e.kun && (x.vaqt || 0) > e.vaqtAsl;
          const yangila = (arr) => ((arr || []).some(mos) ? arr.map((x) => (mos(x) ? { ...x, sana: ga, vaqt: hozir, asliVaqt: x.vaqt } : x)) : arr);
          yozuvlarniKochir(yangila, false);
          // Qarz vaqti qarz yoshini belgilaydi — o'zgarmaydi; hisobga kirishi uchun alohida hisobVaqt
          // qo'yiladi (to'lovlari ham ko'chadi)
          setQarzlarXom((arr) => {
            const k = sanaKochir(e.kun, ga, e.vaqtAsl)(arr);
            if (k === arr) return arr;
            return k.map((x, i) => (x.sana === ga && arr[i]?.sana === e.kun && mos(arr[i]) ? { ...x, hisobVaqt: hozir } : x));
          });
        }
      }
      // O'sha kunning xomashyo so'rovnomasi ham qaytadi (ombordan hali ayrilmagan bo'lsa)
      if (e.sorov && !(omborTasdiqlar || []).some((t) => t.sorovId === e.sorov.id)) {
        setOmborSorovlar((p) => ((p || []).some((s) => s.sana === e.sorov.sana) ? p : [e.sorov, ...(p || [])]));
      }
      return true;
    },
    import: (e) => {
      if (!importZaxira || importZaxira.vaqt !== e.zaxiraVaqt) return "Yuklashdan oldingi holat nusxasi topilmadi.";
      zaxiradanQaytar();
      return true;
    },
  };

  // Elementni asl ro'yxatiga, asl o'rniga qaytaradi (amal bo'lsa — amalni ortga qaytaradi).
  // Natija: true, false yoki qaytarib bo'lmaganining sababi (matn)
  const qaytar = (yozuvId) => {
    const y = (ochirilganlar || []).find((x) => x.id === yozuvId);
    if (!y) return false;
    if (y.amal) {
      const f = AMALLAR[y.tur];
      if (!f) return false;
      const n = f(y.element || {}, y.qoshimcha || {});
      if (n !== true) return n || false;
      setOchirilganlar((p) => (p || []).filter((x) => x.id !== yozuvId));
      return true;
    }
    if (!KOLLEKSIYA[y.tur]) return false;
    // Bir sanaga ikkita hisobot bo'lmasin (o'chirilgandan keyin shu kun qayta yakunlangan bo'lishi mumkin)
    if (y.tur === "hisobot" && (hisobotlarTarixi || []).some((h) => h.sana === y.element?.sana && h.id !== y.element?.id))
      return `${y.element.sana} uchun hisobot allaqachon bor.`;
    // Bir xil nomli ikkita non/xodim bo'lmasin (o'chirilgandan keyin shu nomda yangisi qo'shilgan bo'lishi mumkin):
    // nom bo'yicha bog'lanishlar (xodim stavkalari, optom savati) buziladi
    const nomi = (x) => String(x?.nom ?? x?.ism ?? "").trim().toLowerCase();
    if ((y.tur === "non" || y.tur === "ishchi") && (KOLLEKSIYA[y.tur][0] || []).some((x) => x.id !== y.element?.id && nomi(x) === nomi(y.element)))
      return `«${y.element?.nom || y.element?.ism}» nomli ${y.tur === "non" ? "non" : "xodim"} allaqachon bor — avval uni boshqa nomga o'zgartiring.`;
    // Pul yozuvi yakunlangan (hisoboti yozilgan) kunga qaytsa va o'sha hisobotga KIRMAGAN bo'lsa (hisobotdan
    // oldin o'chirilgan yoki hisobotdan keyin kiritilgan) — hech bir hisobotga tushmay qolardi, shuning uchun
    // u joriy ochiq ish kuniga (yozuvSanasi) o'tadi. Hisobotga kirgani (hisobotdan keyin o'chirilgan) — o'z
    // sanasida qaytadi (aks holda ikki marta sanalardi).
    const kunigaMosla = (el) => {
      if (!el?.sana || !sanaYopiqmi(el.sana)) return el;
      const hv = (hisobotlarTarixi || []).find((h) => h.sana === el.sana)?.vaqt || 0;
      const hisobotdaBor = hv > 0 && (el.vaqt || 0) <= hv && (y.vaqt || 0) > hv;
      return hisobotdaBor ? el : { ...el, sana: yozuvSanasi(), vaqt: Date.now(), ...(el.vaqt ? { asliVaqt: el.vaqt } : {}) };
    };
    // (Qarz bundan mustasno: uning vaqti qarz yoshi va to'lov tartibini belgilaydi — o'z sanasida qaytadi)
    const element = ["karta", "optom", "xarajat", "brak", "restoranSavdo", "restoranNon", "restoranXarajat"].includes(y.tur) ? kunigaMosla(y.element) : y.element;
    const q = y.qoshimcha || {};
    const kirit = (set, el, indeks) => set((p) => {
      const a = [...(p || [])];
      if (a.some((x) => x.id === el.id)) return a; // allaqachon bor — takrorlamaymiz
      a.splice(Math.min(indeks ?? a.length, a.length), 0, el);
      return a;
    });
    kirit(KOLLEKSIYA[y.tur][1], element, q.indeks);
    if (y.tur === "restoranSavdo" && q.qarz) kirit(setQarzlar, q.qarz);
    if (y.tur === "qarz" && q.savdo) kirit(setRestoranSavdolar, kunigaMosla(q.savdo), 0);
    // Non shu kuni qaytarilsa — shu kungi kiritmalari ham qaytadi (bo'sh bo'lmaganlari)
    if (y.tur === "non" && q.kunlik && q.kun === bugunSana()) {
      const k = String(y.element.id);
      const tikla = (set, v) => { if (v !== undefined && v !== null && v !== "") set((p) => ((p || {})[k] !== undefined ? p : { ...(p || {}), [k]: v })); };
      if (!!q.yakunlangan === kunYakunlanganmi()) {
        // O'chirilgandagi holat bilan bir xil — hammasi joyiga
        tikla(setBoshlangichQoldiq, q.kunlik.boshlangichQoldiq); tikla(setOzIshlabQoplar, q.kunlik.ozIshlabQoplar);
        tikla(setTashqariSonlar, q.kunlik.tashqariSonlar); tikla(setSotilmaganNon, q.kunlik.sotilmaganNon); tikla(setQoldaYaroqsiz, q.kunlik.qoldaYaroqsiz);
      } else if (!q.yakunlangan && kunYakunlanganmi()) {
        // Kun ochiqligida o'chirilib, yakunlangandan keyin qaytarildi: kiritmalar endi ertangi kunniki —
        // faqat kun oxiri qoldig'i ertangi tonggi qoldiq bo'lib o'tadi
        tikla(setBoshlangichQoldiq, q.kunlik.sotilmaganNon);
      }
    }
    if (y.tur === "ingredient" && q.narx) {
      setMahsulotNarxlari((p) => ({ ...p, [y.element.id]: q.narx }));
    }
    if (y.tur === "omborTasdiq" && q.omborEntry) {
      kirit(setOmborlar, q.omborEntry, 0);
    }
    if (y.tur === "non" && q.ishchiNarxlari) {
      const nom = y.element.nom;
      setIshchilar((p) => (p || []).map((w) => {
        if (!(w.id in q.ishchiNarxlari)) return w;
        const turlari = w.nonTurlari || [];
        return {
          ...w,
          nonNarxlari: { ...(w.nonNarxlari || {}), [nom]: q.ishchiNarxlari[w.id] },
          nonTurlari: turlari.includes(nom) ? turlari : [...turlari, nom],
        };
      }));
    }
    setOchirilganlar((p) => (p || []).filter((x) => x.id !== yozuvId));
    return true;
  };

  // ── Restoran: stol buyurtmasi va chekni yopish ──
  const restoranBuyurtmaQoy = (stolId, savat) => setRestoranBuyurtmalar((p) => {
    const q = { ...(p || {}) };
    const toza = (savat || []).filter((x) => x.soni > 0);
    if (toza.length) q[stolId] = { ...(q[stolId] || { ochildi: Date.now() }), savat: toza }; else delete q[stolId];
    return q;
  });
  // Chek yopiladi: savdo yoziladi, stol bo'shaydi; qarzga bo'lsa — umumiy Qarzlar ro'yxatiga ham tushadi
  const restoranChekYop = ({ stolId, stol, savat, chegirma, tolov, ism, soat }) => {
    const vaqt = Date.now(), sana = yozuvSanasi();
    const qarzdor = tolov === "qarz" ? String(ism || "").trim() || ISM_SUKUT : "";
    const chek = chekYasa({ id: vaqt, sana, soat, vaqt, stol, savat, chegirma, tolov, ism: qarzdor, taomlar: restoranTaomlar, narxlar: mahsulotNarxlari });
    if (tolov === "qarz") {
      chek.qarzId = vaqt + 1;
      setQarzlar((p) => [...(p || []), {
        id: chek.qarzId, manba: "restoran", ism: qarzdor, sana, soat, vaqt,
        savat: chek.savat.map((x) => ({ nonNomi: x.nom, soni: x.soni, narx: x.narx })), summa: chek.summa, chegirma: chek.chegirma,
        izoh: `Restoran · ${stol}`, tolangan: false, tolanganVaqt: null, tolovlar: [],
      }]);
    }
    setRestoranSavdolar((p) => [chek, ...(p || [])]);
    restoranBuyurtmaQoy(stolId, []);
    return chek;
  };

  const butunlayOchir = (yozuvId) => setOchirilganlar((p) => (p || []).filter((x) => x.id !== yozuvId));

  // ── Ertalabgi tekshiruv: davomat va ombor ko'rilgach "tugallandi" ──
  // Faqat joriy ish kuniga tegishli; yangi kun (03:00) boshlanganda o'zi bo'shaydi.
  const ertalabOl = () => {
    const e = ertalabTekshiruv;
    return e && e.kun === bugunSana() ? e : { kun: bugunSana(), davomat: false, ombor: false, sut: false, tashqi: false, korildi: {}, tugallandi: 0 };
  };
  const ertalab = ertalabOl();
  // Funksional yangilash: ketma-ket chaqiruvlar (rasm qo'shish, belgilash) bir-birining ustiga yozmasin
  const ertalabBosh = () => ({ kun: bugunSana(), davomat: false, ombor: false, sut: false, tashqi: false, korildi: {}, tugallandi: 0 });
  // Qadam sahifasi haqiqatan ochildi (Xodimlar/Ombor fokusga keldi) — shundan keyingina belgilash mumkin
  const ertalabKorildi = (qadam) =>
    setErtalabTekshiruv((p) => {
      const b = p && p.kun === bugunSana() ? p : ertalabBosh();
      return (b.korildi || {})[qadam] ? p : { ...b, korildi: { ...(b.korildi || {}), [qadam]: true } };
    });
  const ertalabBelgila = (qadam, qiymat = true) =>
    setErtalabTekshiruv((p) => ({ ...(p && p.kun === bugunSana() ? p : ertalabBosh()), [qadam]: !!qiymat }));
  const ertalabTugalla = () =>
    setErtalabTekshiruv((p) => ({ ...(p && p.kun === bugunSana() ? p : ertalabBosh()), tugallandi: Date.now() }));
  // Markazdagi havoladan kelinganini bildiradi — sahifada "Tayyor" belgisi chiqadi
  const [ertalabYonalish, setErtalabYonalish] = useState(null); // "davomat" | "ombor" | null
  const [ertalabPanel, setErtalabPanel] = useState(false);
  // Kalkulyatordan Qarz/Optom formasiga o'tkaziladigan savat: { tur: "qarz" | "optom", savat }
  const [tayyorSavat, setTayyorSavat] = useState(null);

  // ── Qop rasmlari (Kunlik qop hisobi tagida olinadi; kun — qaysi ish kuniga tegishli) ──
  const bugungiRasmlar = (qopRasmlari || []).filter((r) => r.kun === bugunSana());
  const qopRasmQosh = async (urilar, kun = bugunSana()) => {
    const yangilar = [];
    for (const [i, uri] of (urilar || []).entries()) {
      const id = `${Date.now()}-${i}`;
      yangilar.push({ id, kun, uri: await rasmSaqla(uri, id), vaqt: Date.now() });
    }
    if (!yangilar.length) return 0;
    setQopRasmlari((p) => [...(p || []), ...yangilar]);
    return yangilar.length;
  };
  const qopRasmOchir = (id) => setQopRasmlari((p) => (p || []).filter((r) => {
    if (r.id !== id) return true;
    rasmFaylOchir(r.uri);
    return false;
  }));

  // ── PDFlar arxivi: har bir kunlik hisobot (oxirgi 30 kun) uchun PDF fayl rasmlari bilan
  //    saqlanadi. Kun yakunlanganda darrov yaratiladi (rasmlar 7 kundan keyin o'chsa ham PDF qoladi);
  //    yakun bekor qilinsa yoki hisobot 30 kundan eskirsa — fayli o'chiriladi.
  const pdfArxivRef = useRef(pdfArxiv); pdfArxivRef.current = pdfArxiv;
  const pdfMalumot = useRef({}); pdfMalumot.current = { hisobotlarTarixi, qopRasmlari, akkauntNomi, nonlar, ochirilganlar, importZaxira };
  const pdfBand = useRef(false);
  const [pdfTik, setPdfTik] = useState(0);
  // PDF ilova tilida (lotin/kirill) yoziladi: til almashsa — arxivdagi PDF'lar yangi yozuvda qayta yaratiladi (joriyTil)
  const pdfKutish = useRef(false);
  useEffect(() => {
    if (!tayyor || Platform.OS === "web") return;
    if (pdfBand.current) { pdfKutish.current = true; return; }
    pdfBand.current = true;
    (async () => {
      try {
        const { hisobotlarTarixi: hs, qopRasmlari: rs, akkauntNomi: akk, nonlar: nl, ochirilganlar: och, importZaxira: iz } = pdfMalumot.current;
        const chegara = Date.now() - 30 * 86400000;
        const hisobotlar = (hs || []).filter((h) => (h.vaqt || 0) >= chegara);
        const idlar = new Set(hisobotlar.map((h) => h.id));
        // Hisobot Tarixdagilar'da yoki "Oldingi holat" nusxasida turgan bo'lsa — rasmli PDF fayli o'chirilmaydi
        // (qaytarilsa, rasmlar 7 kundan keyin o'chgan bo'lsa ham PDF ichida saqlanib qoladi)
        (och || []).forEach((y) => {
          const h = y.tur === "hisobot" ? y.element : y.tur === "kunYakuni" ? y.element?.snap : null;
          if (h?.id != null && (h.vaqt || 0) >= chegara) idlar.add(h.id);
        });
        (iz?.data?.hisobotlarTarixi || []).forEach((h) => { if (h?.id != null && (h.vaqt || 0) >= chegara) idlar.add(h.id); });
        const ortiqcha = (pdfArxivRef.current || []).filter((e) => !idlar.has(e.hisobotId));
        if (ortiqcha.length) {
          ortiqcha.forEach((e) => pdfFaylOchir(e.uri));
          setPdfArxiv((p) => (p || []).filter((e) => idlar.has(e.hisobotId)));
        }
        const til = getTil();
        // Boshqa yozuvda (lotin/kirill) yaratilganlari "yo'q" hisoblanadi — qayta yaratiladi
        const bor = new Set((pdfArxivRef.current || []).filter((e) => (e.til || "lotin") === til).map((e) => e.hisobotId));
        for (const h of hisobotlar) {
          if (bor.has(h.id)) continue;
          const rasmlar = await pdfRasmlari(rs, h.sana);
          // Boshqa yozuvdagi eski PDF'da rasmlar bor, ular esa endi o'chgan (7 kundan eski) — qayta
          // yaratilsa rasmlar yo'qoladi. Bunday PDF eski yozuvida qoladi (rasmlari bilan).
          const avvalgi = (pdfArxivRef.current || []).find((e) => e.hisobotId === h.id);
          if (avvalgi && rasmlar.length < (avvalgi.rasmSoni || 0)) continue;
          const f = await pdfFaylYarat(kunlikHtml(h, { akkaunt: akk, nonlar: nl, rasmlar }), `nur-non-${h.sana}-${h.id}`).catch(() => null);
          if (!f) continue;
          if (getTil() !== til) break; // yaratish paytida til yana almashdi — keyingi aylanishda qayta
          const eski = (pdfArxivRef.current || []).find((e) => e.hisobotId === h.id);
          if (eski?.uri && eski.uri !== f.uri) pdfFaylOchir(eski.uri);
          setPdfArxiv((p) => [...(p || []).filter((e) => e.hisobotId !== h.id), { hisobotId: h.id, sana: h.sana, uri: f.uri, hajm: f.hajm, rasmSoni: rasmlar.length, vaqt: Date.now(), til }]);
        }
      } finally {
        pdfBand.current = false;
        if (pdfKutish.current) { pdfKutish.current = false; setPdfTik((x) => x + 1); }
      }
    })();
  }, [tayyor, hisobotlarTarixi, pdfTik, joriyTil, ochirilganlar, importZaxira]);

  // Hisobot PDF'ini ulashish: arxivda tayyor fayl bo'lsa — o'sha, bo'lmasa yangidan yaratiladi
  const hisobotPdfUlash = async (h) => {
    // Arxivdagi fayl joriy yozuvda (lotin/kirill) bo'lsa — o'sha; boshqa yozuvda bo'lsa yangidan yaratiladi,
    // lekin rasmlar endi o'chgan bo'lsa (eski hisobot) — rasmli arxiv fayli afzal
    const rasmlar = await pdfRasmlari(qopRasmlari, h.sana);
    const e = (pdfArxiv || []).find((x) => x.hisobotId === h.id
      && ((x.til || "lotin") === getTil() || rasmlar.length < (x.rasmSoni || 0)));
    if (e?.uri && Platform.OS !== "web") {
      const fayl = await FileSystem.getInfoAsync(e.uri).catch(() => null);
      if (fayl?.exists) return pdfFaylUlash(e.uri, `nur-non-${h.sana}`);
    }
    return pdfUlash(kunlikHtml(h, { akkaunt: akkauntNomi, nonlar, rasmlar }), `nur-non-${h.sana}`);
  };

  // ── Ikonkalar: xomashyo (asosiylari ham) va non ikonkasini almashtirish ──
  const xomashyoIkonQoy = (id, kalit) => {
    setXomashyoIkonlari((p) => ({ ...(p || {}), [id]: kalit }));
    setCustomMahsulotlarXom((p) => (p || []).map((m) => (m.id === id ? { ...m, ikon: kalit } : m)));
  };

  // ── Ma'lumotlarni uzatish: butun baza bitta matnga va qaytib ──
  // kalit → [joriy qiymat, setter, kutilgan tur]
  const BAZA = {
    nonlar: [nonlar, setNonlar, "array"],
    ishchilar: [ishchilar, setIshchilar, "array"],
    mahsulotNarxlari: [mahsulotNarxlari, setMahsulotNarxlari, "object"],
    customMahsulotlar: [customMahsulotlar, setCustomMahsulotlar, "array"],
    qarzlar: [qarzlar, setQarzlar, "array"],
    optomlar: [optomlar, setOptomlar, "array"],
    kartalar: [kartalar, setKartalar, "array"],
    omborlar: [omborlar, setOmborlar, "array"],
    omborSorovlar: [omborSorovlar, setOmborSorovlar, "array"],
    omborTasdiqlar: [omborTasdiqlar, setOmborTasdiqlar, "array"],
    hisobotlarTarixi: [hisobotlarTarixi, setHisobotlarTarixi, "array"],
    tasdiqlanganKunlar: [tasdiqlanganKunlar, setTasdiqlanganKunlar, "array"],
    kunlikQoplar: [kunlikQoplar, setKunlikQoplar, "array"],
    braklar: [braklar, setBraklar, "array"],
    gazNarx: [gazNarx, setGazNarx, "string"],
    elektroNarx: [elektroNarx, setElektroNarx, "string"],
    ozIshlabQoplar: [ozIshlabQoplar, setOzIshlabQoplar, "object"],
    tashqariSonlar: [tashqariSonlar, setTashqariSonlar, "object"],
    sotilmaganNon: [sotilmaganNon, setSotilmaganNon, "object"],
    kunlikQopSoni: [kunlikQopSoni, setKunlikQopSoni, "string"],
    boshlangichQoldiq: [boshlangichQoldiq, setBoshlangichQoldiq, "object"],
    qoldaYaroqsiz: [qoldaYaroqsiz, setQoldaYaroqsiz, "object"],
    kunlikXarajatlar: [kunlikXarajatlar, setKunlikXarajatlar, "array"],
    oxirgiYakunlashVaqti: [oxirgiYakunlashVaqti, setOxirgiYakunlashVaqti, "number"],
    lockedDayStats: [lockedDayStats, setLockedDayStats, "objectOrNull"],
    ochirilganlar: [ochirilganlar, setOchirilganlar, "array"],
    ishHaqiYozuvlari: [ishHaqiYozuvlari, setIshHaqiYozuvlari, "array"],
    oylikArxiv: [oylikArxiv, setOylikArxiv, "object"],
    keldilar: [davomat, setDavomat, "object"],
    kelmaslikIzohlari: [kelmaslikIzohlari, setKelmaslikIzohlari, "object"],
    kelishVaqtlari: [kelishVaqtlari, setKelishVaqtlari, "object"],
    kunlikRollar: [kunlikRollar, setKunlikRollar, "object"],
    sutKirimi: [sutKirimi, setSutKirimi, "object"],
    tashqiKirim: [tashqiKirim, setTashqiKirim, "object"],
    narxTarixi: [narxTarixi, setNarxTarixi, "array"],
    xomashyoIkonlari: [xomashyoIkonlari, setXomashyoIkonlari, "object"],
    ertalabTekshiruv: [ertalabTekshiruv, setErtalabTekshiruv, "objectOrNull"],
    kiritmaKuni: [kiritmaKuni, setKiritmaKuni, "string"],
    restoranTaomlar: [restoranTaomlar, setRestoranTaomlar, "array"],
    restoranStollar: [restoranStollar, setRestoranStollar, "array"],
    restoranBuyurtmalar: [restoranBuyurtmalar, setRestoranBuyurtmalar, "object"],
    restoranSavdolar: [restoranSavdolar, setRestoranSavdolar, "array"],
    restoranNon: [restoranNon, setRestoranNon, "array"],
    restoranXarajatlar: [restoranXarajatlar, setRestoranXarajatlar, "array"],
    restoranSozlama: [restoranSozlama, setRestoranSozlama, "object"],
  };

  // Joriy bazaning to'liq nusxasi
  const eksportMalumot = () => {
    const data = {};
    Object.keys(BAZA).forEach((k) => { data[k] = BAZA[k][0]; });
    return { v: 1, ilova: "nur-non", akkaunt: akkauntNomi || "", vaqt: Date.now(), data };
  };

  // Matndan kelgan bazani o'rnatadi (faqat to'g'ri turdagi kalitlar). Avval joriy
  // holat zaxiraga olinadi — kerak bo'lsa "Oldingi holatga qaytarish" mumkin.
  const importMalumot = (paket, { zaxiraOl = true } = {}) => {
    const data = paket?.data || {};
    const zaxira = zaxiraOl ? eksportMalumot() : null;
    if (zaxira) setImportZaxira(zaxira);
    let soni = 0;
    silliqJim = true;
    try {
      Object.keys(BAZA).forEach((k) => {
        if (!(k in data) || !BAZA_TUR_MOS(data[k], BAZA[k][2])) return;
        BAZA[k][1](tozalaRoyxat(k, data[k]));
        soni++;
      });
    } finally { silliqJim = false; }
    // Tarixdagilar'ga (yuklangan ro'yxat ustiga): oldingi holatga qaytarish mumkin
    if (zaxira && soni > 0) amalArxivga("import", { akkaunt: zaxira.akkaunt || "", zaxiraVaqt: zaxira.vaqt, yangiAkkaunt: String(paket?.akkaunt || "") });
    if (typeof paket?.akkaunt === "string" && paket.akkaunt.trim()) setAkkauntNomi(paket.akkaunt.trim());
    if (zaxiraOl) setYakunBekor(null); // boshqa ma'lumot yuklandi — eski kun yakunini bekor qilib bo'lmaydi
    setQopTasdiqlandi(false);
    setHisobotYopildi(false);
    return soni;
  };

  // ── Avtomatik zaxira nusxa: ilova ochilganda (faqat bugungi yo'q bo'lsa — ochilishdagi
  //    holat bugungi yaxshi nusxani bosib ketmasin), kun yakunlanganda
  //    va ilova fonga o'tganda (eng ko'pi 10 daqiqada bir) bugungi nusxa yoziladi ──
  const eksportRef = useRef(eksportMalumot);
  eksportRef.current = eksportMalumot;
  const [oxirgiNusxa, setOxirgiNusxa] = useState(0);
  const oxirgiNusxaRef = useRef(0);
  const nusxaOl = (majburiy = false) => {
    if (testmi()) return; // Test maydoni avtomatik zaxira nusxaga yozilmaydi (asl nusxalar saqlanadi)
    const hozir = Date.now();
    if (!majburiy && hozir - oxirgiNusxaRef.current < 10 * 60 * 1000) return;
    oxirgiNusxaRef.current = hozir;
    nusxaSaqla(eksportRef.current(), bugunSana()).then(() => setOxirgiNusxa(Date.now())).catch(() => {});
  };
  useEffect(() => {
    if (!tayyor || testmi()) return undefined;
    const t = setTimeout(() => {
      nusxaBormi(bugunSana()).then((bor) => { if (!bor) nusxaOl(true); else setOxirgiNusxa(Date.now()); }).catch(() => {});
    }, 3000);
    const sub = AppState.addEventListener("change", (h) => { if (h === "background") nusxaOl(); });
    return () => { clearTimeout(t); sub.remove(); };
  }, [tayyor]);
  useEffect(() => { if (tayyor && yakunSana) nusxaOl(true); }, [tayyor, yakunSana]);

  // ── Katta amallarni bekor qilish (10 soniya): amal oldidagi holat saqlanadi ──
  const [bekor, setBekor] = useState(null); // { id, matn, paket }
  const bekorTaklif = (matn, paket) => setBekor({ id: Date.now(), matn, paket });
  const bekorQil = () => {
    if (!bekor) return false;
    importMalumot(bekor.paket, { zaxiraOl: false });
    setBekor(null);
    return true;
  };
  const bekorYop = () => setBekor(null);

  const zaxiradanQaytar = () => {
    if (!importZaxira) return false;
    importMalumot(importZaxira, { zaxiraOl: false });
    setAkkauntNomi(importZaxira.akkaunt || "");
    setImportZaxira(null);
    return true;
  };

  const value = {
    nonlar, setNonlar,
    ishchilar, setIshchilar,
    mahsulotNarxlari, setMahsulotNarxlari,
    customMahsulotlar, setCustomMahsulotlar,
    qarzlar, setQarzlar,
    optomlar, setOptomlar,
    kartalar, setKartalar,
    omborlar, setOmborlar,
    omborSorovlar, setOmborSorovlar,
    omborTasdiqlar, setOmborTasdiqlar,
    hisobotlarTarixi, setHisobotlarTarixi,
    tasdiqlanganKunlar, setTasdiqlanganKunlar,
    kunlikQoplar, setKunlikQoplar,
    // Brak bo'limi olib tashlangan — eski brak yozuvlari ishchi haqidan ayrilmasin (ma'lumot nusxada qoladi)
    braklar: BRAKSIZ, setBraklar,
    gazNarx, setGazNarx,
    elektroNarx, setElektroNarx,
    ozIshlabQoplar, setOzIshlabQoplar, kiritmaKuni, setKiritmaKuni,
    tashqariSonlar, setTashqariSonlar,
    sotilmaganNon, setSotilmaganNon,
    kunlikQopSoni, setKunlikQopSoni,
    boshlangichQoldiq, setBoshlangichQoldiq,
    qoldaYaroqsiz, setQoldaYaroqsiz,
    kunlikXarajatlar, setKunlikXarajatlar,
    restoranTaomlar, setRestoranTaomlar, restoranStollar, setRestoranStollar,
    restoranBuyurtmalar, restoranBuyurtmaQoy, restoranChekYop, restoranSavdolar,
    restoranNon, setRestoranNon, restoranXarajatlar, setRestoranXarajatlar, restoranSozlama, setRestoranSozlama,
    oxirgiYakunlashVaqti, setOxirgiYakunlashVaqti,
    lockedDayStats, setLockedDayStats,
    kunYakunlangan, kunYakunlanganmi, yozuvSanasi, sanaYopiqmi, kunYakunla, yakunBekor, yakunBekorMumkin, yakunBekorMumkinmi, kunYakuniniBekor,
    ochirilganlar, ochirArxivga, amalArxivga, qaytar, butunlayOchir,
    akkauntNomi, setAkkauntNomi,
    ishHaqiYozuvlari, setIshHaqiYozuvlari,
    oylikArxiv, setOylikArxiv,
    eslatmaYoqilgan, setEslatmaYoqilgan, eslatmaYangila,
    davomat, setDavomat, keldilar, kelmaganlar, keldiAlmash, ishchilarHaq,
    kelmaslikIzohlari, kelmaslikIzohi, kelmaslikIzohQoy,
    kelishVaqtlari, kelishVaqti, kelishVaqtiQoy,
    kunlikRollar, setKunlikRollar, kunlikRol, kunlikRolQoy,
    sutKirimi, sutQoy, tashqiKirim, tashqiKirimQoy,
    narxTarixi, setNarxTarixi,
    xomashyoIkonlari, xomashyoIkonQoy,
    salomYoqilgan, setSalomYoqilgan,
    tayyorSavat, setTayyorSavat,
    qopRasmlari, bugungiRasmlar, qopRasmQosh, qopRasmOchir,
    pdfArxiv, hisobotPdfUlash,
    ertalab, ertalabBelgila, ertalabTugalla, ertalabKorildi, ertalabYonalish, setErtalabYonalish, ertalabPanel, setErtalabPanel,
    oxirgiNusxa, nusxaOl,
    bekor, bekorTaklif, bekorQil, bekorYop,
    tayyor,
    eksportMalumot, importMalumot, importZaxira, zaxiradanQaytar,
    qopTasdiqlandi, setQopTasdiqlandi,
    hisobotYopildi, setHisobotYopildi,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
