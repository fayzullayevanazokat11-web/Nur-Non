// Markazlashtirilgan dizayn tizimi — ranglar (C), tipografiya (T),
// spacing (S), radius (R) va yumshoq soya (shadow).
// RN'da fontSize/spacing SON bo'ladi (px emas).
//
// MAVZULAR: foydalanuvchi Markaz menyusidan dizaynni almashtiradi (Za'faron — yorug',
// Tun — qorong'i). `C` — joriy mavzu ranglari (jonli obyekt, almashganda yangilanadi).
// Uslublar `temaStil(() => StyleSheet.create({...}))` bilan e'lon qilinadi —
// mavzu almashganda o'zi qayta hisoblanadi. Ekranlar app/_layout.jsx'da qayta chiziladi.
import { useSyncExternalStore } from "react";
import { Appearance } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Har bir mavzu: bir xil kalitlar to'plami. Grafik ranglari (musbat/manfiy)
// dataviz validator bilan karta foniga nisbatan tekshirilgan.
export const TEMALAR = {
  // "Za'faron" palitrasi — Rishton lagani tuzilishi bilan. ASOSIY ranglar: za'faron sariq va bug'doy.
  //   brand / sariq — tepa qism, tanlangan bo'lim va tanlovlar, asosiy tugma (ustida doim to'q matn);
  //   bugdoy — ikonka doiralari va yumshoq bloklar, bugdoyToq — e'tibor kartasi, bg/panel ham bug'doy tusida.
  // IKKINCHI rang: anor-g'isht (qizil / onQizil — to'ldirilgan doira, menyu/orqaga tugmasi, sonli belgi, lagan
  //   hoshiyasi; qizilBelgi — och/to'q fondagi ikonka va mayda sarlavha). Yozuvli katta tugmalar qizil EMAS.
  // YORDAMCHI (kam): barg yashili (accent) — ijobiy raqam, tahrirlash/havola, "bajarildi" belgisi;
  //   red — qarz/xarajat summasi va xavfli harakat.
  //   naqsh — fon va karta burchagidagi mayin naqshlar: bug'doy tusida (och qizil naqsh pushtiga o'xshab qoladi).
  // Foydalanuvchi talabi: pushti va ko'ksifat (firuza) rang YO'Q, qizil asosiy rang bo'lmaydi.
  // Kalit "non" bo'lib qolgan — foydalanuvchining saqlangan tanlovi yo'qolmasin.
  non: {
    nom: "Za'faron", qorongi: false,
    ranglar: {
      bg: "#FBF3E0",          // asosiy ekran foni — och bug'doy
      surface: "#FFFFFF",     // input/inset
      card: "#FFFFFF",        // kartalar — oq
      panel: "#F3E5C6",       // ichki band / chuqurroq
      border: "#E6D3AB", borderSoft: "#F1E4C8",
      brand: "#FFC02E", onBrand: "#2A1C06", onBrandSub: "#4A3309",
      sariq: "#FFC02E", onSariq: "#2A1C06", onSariqSub: "#5E4310",
      bugdoy: "#FAEDCF", bugdoyToq: "#F0D8A0", bugdoyChiziq: "#E8D09A", naqsh: "#DDB767",
      qizil: "#962D14", onQizil: "#FFF3D9", qizilBelgi: "#962D14", brandQizil: "#872610", brandNaqsh: "#E59F12",
      accent: "#3B6424",      // barg yashili
      red: "#A8401B",         // qarz / xarajat / o'chirish
      text: "#2A1C06", sub: "#624E2B", muted: "#79643E",
      onAccent: "#FFFFFF", onAccentSub: "#DCE8C8",
      bar: "#FFFFFF",
      dangerBg: "#FAE6D3", dangerBorder: "#EBC7A4",
      accentBg: "#FAEDCF", accentBorder: "#E8D09A",
      overlay: "rgba(42,28,6,0.5)",
      musbat: "#3B6424", manfiy: "#C2571A", // grafik: foyda / zarar (zarar nol chizig'idan pastda)
    },
  },
  tun: {
    nom: "Tun", qorongi: true,
    ranglar: {
      bg: "#15110A", surface: "#1B160D", card: "#251E12", panel: "#33291A",
      border: "#4D3F27", borderSoft: "#3A2F1D",
      brand: "#EDB02B", onBrand: "#2A1C06", onBrandSub: "#432E08",
      sariq: "#FFC02E", onSariq: "#2A1C06", onSariqSub: "#5E4310",
      bugdoy: "#3B2F1A", bugdoyToq: "#4C3B1C", bugdoyChiziq: "#645026", naqsh: "#8A6A2C",
      qizil: "#AE3D1B", onQizil: "#FFF3D9", qizilBelgi: "#EC6B42", brandQizil: "#7A200C", brandNaqsh: "#CF8E14",
      accent: "#B5CC7A", red: "#F0935F",
      text: "#FAF0DA", sub: "#DBC79D", muted: "#AD9A74",
      onAccent: "#1A2408", onAccentSub: "#3A4A18",
      bar: "#251E12",
      dangerBg: "#3A2418", dangerBorder: "#5E3B26",
      accentBg: "#33291A", accentBorder: "#5A4824",
      overlay: "rgba(0,0,0,0.6)",
      musbat: "#B5CC7A", manfiy: "#F0935F",
    },
  },
};

// Doira ikonkalar uchun ranglar juftligi [fon, ikonka rangi]
export const doira = (tur) =>
  tur === "gisht" ? [C.qizil, C.onQizil]
  : tur === "sariq" ? [C.sariq, C.onSariq]
  : tur === "yashil" ? [C.accent, C.onAccent]
  : [C.bugdoy, C.qizilBelgi];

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
