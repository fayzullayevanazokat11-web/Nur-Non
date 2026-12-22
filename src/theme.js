// Markazlashtirilgan dizayn tizimi — ranglar (C), tipografiya (T),
// spacing (S), radius (R) va yumshoq soya (shadow).
// RN'da fontSize/spacing SON bo'ladi (px emas).
//
// MAVZULAR: foydalanuvchi Markaz menyusidan dizaynni almashtiradi (Atlas — yorug',
// Tun — qorong'i). `C` — joriy mavzu ranglari (jonli obyekt, almashganda yangilanadi).
// Uslublar `temaStil(() => StyleSheet.create({...}))` bilan e'lon qilinadi —
// mavzu almashganda o'zi qayta hisoblanadi. Ekranlar app/_layout.jsx'da qayta chiziladi.
import { useSyncExternalStore } from "react";
import { Appearance } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Har bir mavzu: bir xil kalitlar to'plami. Grafik ranglari (musbat/manfiy)
// dataviz validator bilan karta foniga nisbatan tekshirilgan.
export const TEMALAR = {
  // "Atlas" palitrasi — Rishton lagani tuzilishi, atlasning iliq ranglari bilan:
  //   o'rmon yashili (brand) — tepa qism va tanlangan bo'lim; barg yashili (accent) — ko'rsatkich, ikonka, tanlov;
  //   za'faron (sariq) — asosiy tugma va e'tibor kartasi (ustida doim to'q matn); bug'doy — yumshoq fonlar;
  //   g'isht rangi (red) — faqat qarz/xarajat summasi va xavfli harakatda.
  // Foydalanuvchi talabi: pushti va ko'ksifat (firuza) rang YO'Q, qizil asosiy rang bo'lmaydi.
  // Kontrast tekshirilgan (matn uchun kamida 4,5:1): barg/oq 6,9 · o'rmon/oq 10,2 · ikkilamchi/oq 7,5.
  // Kalit "non" bo'lib qolgan — foydalanuvchining saqlangan tanlovi yo'qolmasin.
  non: {
    nom: "Atlas", qorongi: false,
    ranglar: {
      bg: "#FAF7EE",          // asosiy ekran foni — un oqi
      surface: "#FFFFFF",     // input/inset
      card: "#FFFFFF",        // kartalar — oq
      panel: "#F1ECDC",       // ichki band / chuqurroq
      border: "#E1D9C2", borderSoft: "#EDE7D6",
      brand: "#27491F", onBrand: "#FFFFFF", onBrandSub: "#DCE6C8",
      sariq: "#FFC02E", onSariq: "#1F1A08", onSariqSub: "#5E4310",
      accent: "#3B6424",      // barg yashili
      red: "#A8401B",         // qarz / xarajat / o'chirish
      text: "#1D1E14", sub: "#57563F", muted: "#6C6952",
      onAccent: "#FFFFFF", onAccentSub: "#DCE8C8",
      bar: "#FFFFFF",
      dangerBg: "#FAEEDD", dangerBorder: "#EBD0AE",
      accentBg: "#EAF0DC", accentBorder: "#CBDAB0",
      overlay: "rgba(24,26,14,0.5)",
      musbat: "#3B6424", manfiy: "#C2571A", // grafik: foyda / zarar (zarar nol chizig'idan pastda)
    },
  },
  tun: {
    nom: "Tun", qorongi: true,
    ranglar: {
      bg: "#12130C", surface: "#181A11", card: "#1F2116", panel: "#2B2E1F",
      border: "#41452E", borderSoft: "#30331F",
      brand: "#2C4F1F", onBrand: "#FFFFFF", onBrandSub: "#DCE6C8",
      sariq: "#FFC02E", onSariq: "#1F1A08", onSariqSub: "#5E4310",
      accent: "#AFCB72", red: "#F2A074",
      text: "#F5F2E2", sub: "#CFCDAE", muted: "#A3A283",
      onAccent: "#1A2408", onAccentSub: "#3A4A18",
      bar: "#1F2116",
      dangerBg: "#33241A", dangerBorder: "#563A27",
      accentBg: "#2A331A", accentBorder: "#455429",
      overlay: "rgba(0,0,0,0.6)",
      musbat: "#AFCB72", manfiy: "#F2A074",
    },
  },
};

// Doira ikonkalar uchun ranglar juftligi [fon, ikonka rangi]
export const doira = (tur) =>
  tur === "bugdoy" ? (joriy === "tun" ? ["#4A3A20", "#F3D9A8"] : ["#F5E6CC", "#8F3B16"])
  : tur === "sariq" ? [C.sariq, C.onSariq]
  : tur === "yashil" ? [C.accent, C.onAccent]
  : [C.accentBg, C.accent];

// Hosila tokenlar (eski nomlar ham ishlayveradi)
const toliq = (r) => ({
  ...r,
  accentDim: r.accent + "12",
  redDim: r.red + "0D",
  green: r.accent, greenDim: r.accent + "0D",
  blue: r.accent, blueDim: r.accent + "0D",
});

let joriy = "non";   // amaldagi ranglar (non | tun)
let tanlov = "non";  // foydalanuvchi tanlovi (non | tun | avto — telefon sozlamasiga qarab)
const tizimTema = () => (Appearance.getColorScheme?.() === "dark" ? "tun" : "non");
export const C = toliq(TEMALAR.non.ranglar);

// ── Mavzu holati (butun ilova bo'yicha) ──
const tinglovchilar = new Set();
const xabarBer = () => tinglovchilar.forEach((f) => f());

function qoy(id) {
  if (!TEMALAR[id] || id === joriy) return false;
  joriy = id;
  Object.assign(C, toliq(TEMALAR[id].ranglar));
  return true;
}

export const getTema = () => joriy;
export const temaQorongi = () => !!TEMALAR[joriy]?.qorongi;

export function setTema(id) {
  if (!qoy(id)) return;
  xabarBer();
}

// Foydalanuvchi tanlovi: "non" | "tun" | "avto". Avto — telefon kunduzgi/tungi rejimiga ergashadi.
export const getTanlov = () => tanlov;
export function useTanlov() {
  return useSyncExternalStore(
    (f) => { tinglovchilar.add(f); return () => tinglovchilar.delete(f); },
    getTanlov,
    getTanlov
  );
}
export function tanlovAlmashtir(id) {
  if (id !== "avto" && !TEMALAR[id]) return;
  tanlov = id;
  AsyncStorage.setItem("nurnon:tema", JSON.stringify(id)).catch(() => {});
  const kerak = id === "avto" ? tizimTema() : id;
  if (kerak !== joriy) temaAlmashtir(kerak); else xabarBer();
}
// Telefon rejimi almashsa (avto tanlangan bo'lsa) — mavzu ham almashadi
Appearance.addChangeListener?.(() => { if (tanlov === "avto") temaAlmashtir(tizimTema()); });

// Silliq almashtirish: ildiz layout o'tish pardasini ro'yxatdan o'tkazadi
// (parda yopiladi → mavzu almashadi → parda ochiladi). Bo'lmasa — darhol.
let almashtiruvchi = null;
export const temaAlmashtiruvchi = (f) => { almashtiruvchi = f; return () => { if (almashtiruvchi === f) almashtiruvchi = null; }; };
export function temaAlmashtir(id) {
  if (!TEMALAR[id] || id === joriy) return;
  if (almashtiruvchi) almashtiruvchi(id); else setTema(id);
}

export function useTema() {
  return useSyncExternalStore(
    (f) => { tinglovchilar.add(f); return () => tinglovchilar.delete(f); },
    getTema,
    getTema
  );
}

// Saqlangan mavzuni yuklaymiz (splash ekrani paytida tugaydi)
AsyncStorage.getItem("nurnon:tema")
  .then((raw) => {
    if (!raw) return;
    const t = JSON.parse(raw);
    if (t !== "avto" && !TEMALAR[t]) return;
    tanlov = t;
    qoy(t === "avto" ? tizimTema() : t);
    xabarBer();
  })
  .catch(() => {});

// Mavzuga bog'liq uslublar: birinchi murojaatda va mavzu almashganda qayta hisoblanadi
export function temaStil(yasash) {
  let tema = null;
  let uslub = null;
  const ol = () => {
    if (tema !== joriy) { uslub = yasash(); tema = joriy; }
    return uslub;
  };
  return new Proxy({}, {
    get: (_, k) => ol()[k],
    has: (_, k) => k in ol(),
    ownKeys: () => Reflect.ownKeys(ol()),
    getOwnPropertyDescriptor: (_, k) => {
      const d = Reflect.getOwnPropertyDescriptor(ol(), k);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
}

export const T = { xs: 12, sm: 13, md: 15, lg: 19, xl: 28, xxl: 34 };

// 4pt asosidagi spacing shkalasi
export const S = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 32, 8: 40 };

// Burchak radiuslari — yumshoqroq (premium)
export const R = { sm: 14, md: 18, lg: 24, xl: 30, pill: 999 };

// Juda yengil neytral soya (iOS). Android'da elevation yo'q — u sahifa almashish va
// shaffoflik animatsiyalarida kartalar chetini qoraytirib yuborardi; ajratishni chegara beradi.
export const shadow = {
  shadowColor: "#000000",
  shadowOpacity: 0.05,
  shadowRadius: 5,
  shadowOffset: { width: 0, height: 1 },
  elevation: 0,
};

// Animatsiya — yagona ease-in-out konfiguratsiyasi
export const ANIM = { duration: 220, pressDuration: 140 };
