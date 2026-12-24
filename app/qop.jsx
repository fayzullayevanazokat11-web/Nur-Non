// Kunlik qop hisobi — TO'LIQ sahifa: hisobot sanasi, per-non kiritish (boshlang
// qoldiq, qop, yaroqsiz, kun oxiri qoldiq), FIFO tafsiloti, ishchilar haqi,
// moliyaviy xulosa va "Saqlash" / "Kunni yakunlash" tugmalari.
// Kun KUNIGA BIR MARTA yakunlanadi. Yakunlangach sahifada faqat shu kunning hisoboti
// (o'qish uchun) va PDF turadi; bekor qilish — Markazda, kun oxirigacha.
import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Image, Pressable, TextInput, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useApp } from "../src/store/AppData";
import { useKechikkan } from "../src/logic/kechikkan";
import { Card } from "../src/components/Card";
import { Btn } from "../src/components/Btn";
import { omborRoyxati, getLavozimLabel } from "../src/logic/konstantalar";
import { QopRasmBolimi } from "../src/components/QopRasmBolimi";
import { SutKirimi } from "../src/components/SutKirimi";
import { DateField } from "../src/components/DateField";
import { KunHisoboti } from "../src/components/KunHisoboti";
import { NonIkon } from "../src/components/XomashyoIkon";
import { sezgi } from "../src/logic/sezgi";
import { kunXulosasiniKorsat } from "../src/components/KunOtishi";
import { ScrollBox } from "../src/components/ScrollBox";
import { SahifaSarlavha } from "../src/components/SahifaSarlavha";
import { RestoranXulosa } from "../src/components/RestoranXulosa";
import { restoranKunlik, restoranSarfi, sarfQosh } from "../src/logic/restoran";
import { C, T, S, R, temaStil } from "../src/theme";
import { hisoblaKunlik, qoldiqlarHisobi, ishchiHaqlari, kunlikXomashyoSarfi, formatSom, bugunSana, kunTugashVaqti, kunRoliBilan, sutLitri, oldingiSana, olishNarxi } from "../src/logic/hisob";

const toStr = (obj) => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [k, String(v)]));
// Taqqoslash uchun: bo'sh maydonlar tashlanadi, kalitlar tartiblanadi
const tekisla = (obj) => JSON.stringify(Object.keys(obj || {})
  .filter((k) => String(obj[k] ?? "").trim() !== "")
  .sort()
  .map((k) => [k, String(obj[k]).trim()]));
// Ish kuni sanasi (kun tunda 03:00 da tugaydi)
const localSana = () => bugunSana();

// Kelmaganlik sababi — har harfda emas, yozish to'xtagach saqlanadi (butun ilova qayta chizilmasin)
function SababMaydon({ label, qiymat, onSaqla }) {
  const [saqla] = useKechikkan(onSaqla);
  return (
    <TextInput
      accessibilityLabel={label}
      defaultValue={qiymat}
      onChangeText={saqla}
      placeholder="Sababi (ixtiyoriy)"
      placeholderTextColor={C.muted}
      style={styles.sababInput}
    />
  );
}

export default function Qop() {
  const {
    nonlar, ishchilar: xomIshchilar, optomlar, qarzlar, mahsulotNarxlari, braklar, kartalar,
    ozIshlabQoplar, setOzIshlabQoplar, tashqariSonlar, setTashqariSonlar, setKiritmaKuni,
    sotilmaganNon, setSotilmaganNon,
    boshlangichQoldiq, qoldaYaroqsiz, setQoldaYaroqsiz,
    kunlikXarajatlar,
    oxirgiYakunlashVaqti, customMahsulotlar, tashqiKirim, kelmaslikIzohlari, kelmaslikIzohQoy,
    hisobotlarTarixi, kunYakunlanganmi, kunYakunla, lockedDayStats, yakunBekor,
    ertalab, qopRasmlari, davomat, kelishVaqtlari, kunlikRollar, keldiAlmash, sutKirimi,
    restoranSavdolar, restoranNon, restoranXarajatlar, restoranBuyurtmalar,
  } = useApp();
  // Bugun yakunlangan bo'lsa — faqat hisobot ko'rinishi
  const yakunlangan = kunYakunlanganmi();
  const yakunHisoboti = yakunlangan
    ? (hisobotlarTarixi || []).find((h) => h.id === yakunBekor?.snapId) || (hisobotlarTarixi || []).find((h) => h.sana === lockedDayStats?.sana)
    : null;

  // Hisobot sanasi: bo'sh "" => avtomatik bugun har yakunlash'da.
  const [kunlikSana, setKunlikSana] = useState("");
  const [sanaTanlandi, setSanaTanlandi] = useState(false);
  const [fQop, setFQop] = useState(toStr(ozIshlabQoplar));
  const [fTash, setFTash] = useState(toStr(tashqariSonlar));
  const [fSot, setFSot] = useState(toStr(sotilmaganNon));
  const [fYaroqsiz, setFYaroqsiz] = useState(toStr(qoldaYaroqsiz));
  const [tegildi, setTegildi] = useState(false);

  // Hisob qaysi ish kuni uchun yuritiladi: sukut bugun; unutilgan kunni yakunlashda — tanlangan sana.
  // Davomat, kelgan vaqt, brak, xarajat va rasmlar ham SHU sana bo'yicha olinadi.
  const tanSana = sanaTanlandi && kunlikSana ? kunlikSana : localSana();
  const keldilarSana = (davomat || {})[tanSana] || []; // kelgani tasdiqlanganlar
  const kelishVaqti = (kelishVaqtlari || {})[tanSana] || {};
  const rollarSana = (kunlikRollar || {})[tanSana] || {}; // shu kungi ish (lavozim / haq / kimning o'rniga)
  const ishchilar = useMemo(
    () => (xomIshchilar || []).map((w) => (keldilarSana.includes(w.id) ? kunRoliBilan(w, rollarSana[w.id]) : { ...w, kelmadi: true })),
    [xomIshchilar, davomat, kunlikRollar, tanSana]
  );
  const sanaRasmlari = (qopRasmlari || []).filter((r) => r.kun === tanSana);
  // Qadam ko'rsatkichi uchun bo'limlar joyi va holati
  const scrollRef = useRef(null);
  const joylar = useRef({});
  const borQadam = (k) => scrollRef.current?.scrollTo({ y: Math.max(0, (joylar.current[k] || 0) - 12), animated: true });

  // Boshqa joydan yangilansa, joriy formani yangilab turamiz (faqat formaga tegilmasa)
  useEffect(() => { if (!tegildi) setFQop(toStr(ozIshlabQoplar)); }, [ozIshlabQoplar]);
  useEffect(() => { if (!tegildi) setFTash(toStr(tashqariSonlar)); }, [tashqariSonlar]);
  useEffect(() => { if (!tegildi) setFSot(toStr(sotilmaganNon)); }, [sotilmaganNon]);
  useEffect(() => { if (!tegildi) setFYaroqsiz(toStr(qoldaYaroqsiz)); }, [qoldaYaroqsiz]);

  // O'tgan (unutilgan) kun tanlansa — tashqi non soni o'sha kunning Kunlik vazifa kirimidan olinadi
  // (bugungi sonlar boshqa kunga aralashmasin); bugunga qaytilsa — bugungi saqlangan sonlar
  useEffect(() => {
    if (tegildi) return;
    // Bugunga qaytildi (masalan, o'tgan kun yakunlangach) — to'rttala forma saqlangan bugungi holatdan
    if (tanSana === localSana()) {
      setFQop(toStr(ozIshlabQoplar)); setFTash(toStr(tashqariSonlar)); setFSot(toStr(sotilmaganNon)); setFYaroqsiz(toStr(qoldaYaroqsiz));
      return;
    }
    const k = (tashqiKirim || {})[tanSana] || {};
    const ids = new Set([...Object.keys(k.m1 || {}), ...Object.keys(k.m2 || {})]);
    setFTash(Object.fromEntries([...ids].map((id) => [id, String((parseInt((k.m1 || {})[id]) || 0) + (parseInt((k.m2 || {})[id]) || 0))])));
  }, [tanSana]);

  const formaTeg = (setter, key, val) => { setTegildi(true); setter((p) => ({ ...p, [key]: val })); };

  // "Kecha kabi" — oxirgi yakunlangan kunning qop/dona sonlarini bir bosishda to'ldirish
  const oxirgiHisobot = (hisobotlarTarixi || [])[0];
  const kechaKabi = () => {
    if (!oxirgiHisobot) return;
    setTegildi(true);
    setFQop(toStr(oxirgiHisobot.ozIshlabQoplar));
    setFTash(toStr(oxirgiHisobot.tashqariSonlar));
  };

  // Faqat oxirgi yakunlashdan keyingi (bugungi) brak'lar inobatga olinadi.
  const bugungiBrak = useMemo(
    () => (braklar || []).filter((b) => (b.vaqt || 0) > (oxirgiYakunlashVaqti || 0) && (!b.sana || b.sana === tanSana)),
    [braklar, oxirgiYakunlashVaqti, tanSana]
  );
  // O'tgan (unutilgan) kun: uning yozuvlari bugungi yakunlashdan oldin kiritilgan bo'lishi mumkin —
  // shuning uchun "oxirgi yakunlashdan keyingi" filtri faqat bugun uchun; o'tgan kunda — sana bo'yicha
  const chegaraVaqt = tanSana === localSana() ? oxirgiYakunlashVaqti : 0;
  // Tonggi qoldiq: o'tgan sana uchun — undan oldingi kun hisobotining kun oxiri qoldig'i
  // (bir necha kun unutilsa, har biri o'z tonggi qoldig'i bilan yakunlansin)
  const boshlang = useMemo(() => {
    if (tanSana >= localSana()) return boshlangichQoldiq;
    const old = (hisobotlarTarixi || []).find((h) => h.sana === oldingiSana(tanSana));
    return old ? (old.sotilmaganNon || {}) : boshlangichQoldiq;
  }, [tanSana, hisobotlarTarixi, boshlangichQoldiq]);
  const args = {
    nonlar, ishchilar, optomlar, qarzlar, mahsulotNarxlari, braklar,
    ozIshlabQoplar: fQop, tashqariSonlar: fTash, sotilmaganNon: fSot,
    boshlangichQoldiq: boshlang, qoldaYaroqsiz: fYaroqsiz, kunlikXarajatlar, oxirgiYakunlashVaqti: chegaraVaqt, sana: tanSana,
    sutLitr: sutLitri((sutKirimi || {})[tanSana]), restoranNon,
  };
  const stats = useMemo(() => hisoblaKunlik(args), [fQop, fTash, fSot, fYaroqsiz, nonlar, ishchilar, optomlar, qarzlar, mahsulotNarxlari, braklar, boshlang, kunlikXarajatlar, chegaraVaqt, tanSana, sutKirimi, restoranNon]);
  // Restoran — shu kun bilan birga yakunlanadi; o'z sof foydasi alohida hisoblanadi
  const restoran = useMemo(
    () => restoranKunlik({ savdolar: restoranSavdolar, nonOlish: restoranNon, xarajatlar: restoranXarajatlar, nonlar, ishchilar, braklar, ozIshlabQoplar: fQop, sana: tanSana, oxirgiYakunlashVaqti: chegaraVaqt, yakun: true }),
    [restoranSavdolar, restoranNon, restoranXarajatlar, nonlar, ishchilar, braklar, fQop, tanSana, chegaraVaqt]
  );
  const ochiqBuyurtma = Object.keys(restoranBuyurtmalar || {}).length;
  const qadamlar = [
    { k: "qop", nom: "Qop", ok: stats.jamiQop > 0 || stats.jamiNon > 0 },
    { k: "sut", nom: "Sut", ok: sutLitri((sutKirimi || {})[tanSana]) > 0 },
    { k: "rasm", nom: "Rasm", ok: sanaRasmlari.length > 0 },
    { k: "yakun", nom: "Yakunlash", ok: false },
  ];
  // Tashqi non kirimi (Kunlik vazifa): "ertalab 50 + obed 30"
  const kirimKun = (tashqiKirim || {})[tanSana] || {};
  const kirimJami = (id) => (parseInt((kirimKun.m1 || {})[id]) || 0) + (parseInt((kirimKun.m2 || {})[id]) || 0);
  const kirimMatni = (id) => {
    const a = parseInt((kirimKun.m1 || {})[id]) || 0, b = parseInt((kirimKun.m2 || {})[id]) || 0;
    return a || b ? `ertalab ${a} + obeddan keyin ${b}` : "";
  };
  const qoldiqlar = useMemo(() => qoldiqlarHisobi(nonlar, args), [fQop, fTash, fSot, fYaroqsiz, nonlar, boshlang, optomlar, qarzlar, chegaraVaqt, tanSana, restoranNon]);
  const haq = useMemo(() => ishchiHaqlari(nonlar, ishchilar, fQop, bugungiBrak), [nonlar, ishchilar, fQop, bugungiBrak]);

  // Forma saqlanganidan farq qilmasa (va ichida ma'lumot bo'lsa) — tugma "Saqlandi"
  const saqlandi = useMemo(() => {
    const juft = [[fQop, ozIshlabQoplar], [fTash, tashqariSonlar], [fSot, sotilmaganNon], [fYaroqsiz, qoldaYaroqsiz]];
    return juft.every(([f, s]) => tekisla(f) === tekisla(s)) && juft.some(([, s]) => tekisla(s) !== "[]");
  }, [fQop, fTash, fSot, fYaroqsiz, ozIshlabQoplar, tashqariSonlar, sotilmaganNon, qoldaYaroqsiz]);

  const saqla = () => {
    if (saqlandi) return;
    setOzIshlabQoplar(fQop);
    setKiritmaKuni(tanSana); // saqlangan kiritmalar shu ish kuniniki
    setTashqariSonlar(fTash);
    setSotilmaganNon(fSot);
    setQoldaYaroqsiz(fYaroqsiz);
    setTegildi(false);
  };

  const kunniYakunla = (davomatTasdiq = false) => {
    // Boshlangich qoldiq, bugungi ishlab chiqarish yoki bugungi xarajat — yakunlash uchun yetarli
    const hechNarsa = stats.jamiNon <= 0 && stats.jamiQop <= 0 && stats.jamiBoshlang <= 0 && (stats.xarajatJami || 0) <= 0;
    // Faqat restoran ishlagan kun (non yopilmagan) — qop rasmi talab qilinmaydi
    const faqatRestoran = hechNarsa && restoran.faol;
    if (hechNarsa && !faqatRestoran) {
      Alert.alert("Ma'lumot yo'q", "Avval kunlik qop hisobiga ma'lumot kiriting.");
      return;
    }
    if (!sanaRasmlari.length && !faqatRestoran) {
      Alert.alert("Rasm yo'q", "Kunni yakunlash uchun kamida bitta qop rasmini oling — sahifa pastidagi «Rasmga olish» bo'limida.");
      return;
    }
    if (kunYakunlanganmi()) {
      Alert.alert("Kun yakunlangan", "Bugun kun allaqachon yakunlangan. Bir kunda faqat bir marta yakunlanadi.");
      return;
    }
    // Davomat belgilanmagan bo'lsa — hech kimga haq yozilmaydi; avval so'raymiz
    const aktivlar = (ishchilar || []).filter((w) => w.holat === "Aktiv");
    if (!davomatTasdiq && aktivlar.length && !aktivlar.some((w) => !w.kelmadi)) {
      Alert.alert("Davomat belgilanmagan", `Hech bir xodim «Keldi» deb belgilanmagan — bu kun uchun hech kimga ish haqi hisoblanmaydi. Davomatni ${tanSana < localSana() ? "sahifa tepasidagi sana ostida" : "Xodimlar bo'limida"} belgilang. Baribir davom etasizmi?`, [
        { text: "Yo'q", style: "cancel" },
        { text: "Davom etish", onPress: () => kunniYakunla(true) },
      ]);
      return;
    }
    const sanaTekshir = tanSana;
    if (sanaTekshir > localSana()) {
      Alert.alert("Sana noto'g'ri", "Kelajak sana bilan kunni yakunlab bo'lmaydi.");
      return;
    }
    if ((hisobotlarTarixi || []).some((h) => h.sana === sanaTekshir)) {
      Alert.alert("Hisobot bor", `${sanaTekshir} sanasi uchun hisobot allaqachon yozilgan. Bir kun ikki marta yakunlanmaydi.`);
      return;
    }
    const oldingiKun = sanaTekshir !== localSana();
    const ochiqMatn = !oldingiKun && ochiqBuyurtma ? `Restoranda ${ochiqBuyurtma} ta buyurtma hali yopilmagan — ular ertangi kun hisobiga o'tadi. ` : "";
    Alert.alert("Kunni yakunlash", oldingiKun
      ? `${sanaTekshir} sanasi uchun hisobot yoziladi. Bugungi kun yakunlanmaydi va bugungi yozuvlar saqlanadi.${sanaTekshir === oldingiSana(localSana()) ? " Kechagi kun oxiri qoldig'i bugungi tonggi qoldiq bo'ladi." : ""} Davom etasizmi?`
      : ochiqMatn + "Bugungi ma'lumot tarixga yoziladi va kun yopiladi. Bugun qayta yakunlab bo'lmaydi; xato bo'lsa — Markazdan kun oxirigacha bekor qilish mumkin. Davom etasizmi?", [
      { text: "Bekor", style: "cancel" },
      { text: "Yakunlash", onPress: () => {
        setTegildi(false);
        const sana = sanaTekshir;
        const endOfDay = kunTugashVaqti(); // ish kuni tunda 03:00 da tugaydi

        // ── 1) ARXIV: bugungi karta/optom/brak/xarajat yozuvlarini snap ichiga
        //    olamiz (jadval o'chmaydi, ular hisobotlarTarixi'ga ham yoziladi)
        const ms = (e) => e?.vaqt || (e?.sana ? Date.parse(e.sana) : 0);
        const yangi = (e) => ms(e) > (sana === localSana() ? (oxirgiYakunlashVaqti || 0) : 0);
        const bugKarta   = (kartalar || []).filter((e) => e.sana === sana && yangi(e));
        const bugBrak    = (braklar  || []).filter((e) => e.sana === sana && yangi(e));
        const bugOptom   = (optomlar || []).filter((e) => e.sana === sana && yangi(e));
        const bugXarajat = (kunlikXarajatlar || []).filter((e) => e.sana === sana && yangi(e));
        // Qarz: TEGILMAYDI (doimiy qoldiq sifatida qoladi)

        const sum = (arr, key) => arr.reduce((s, x) => s + (parseFloat(x[key]) || 0), 0);
        const kartaSum    = sum(bugKarta, "summa");
        const kartaFoyda  = sum(bugKarta, "sofFoyda");
        const brakSum     = sum(bugBrak, "summa");
        const optomSum    = sum(bugOptom, "summa");
        const xarajatSum  = sum(bugXarajat, "summa");

        // ── 2) LOCK: kun tugaguncha (tunda 03:00 gacha) Markaz'da ko'rsatkichlar shu qiymatda qotib turadi
        const lock = {
          sana,
          lockedUntil: endOfDay,
          snapshot: {
            sofFoyda:    stats.sofFoyda,
            sotilganNon: stats.sotilganNon,
            jamiQop:     stats.jamiQop,
            jamiNon:     stats.jamiNon,
            jamiBoshlang:stats.jamiBoshlang,
            daromad:     stats.daromad,
            xomashyo:    stats.xomashyo,
            ishchiHaq:   stats.ishchiHaq,
            xarajatJami: stats.xarajatJami, sutXarajat: stats.sutXarajat,
            kartaSum, kartaSoni: bugKarta.length, kartaFoyda,
            brakSum,  brakSoni: bugBrak.length,
            optomSum, optomSoni: bugOptom.length,
            xarajatSum, xarajatSoni: bugXarajat.length,
            restoran: restoran.faol ? { chekSoni: restoran.chekSoni, tushum: restoran.tushum, sofFoyda: restoran.sofFoyda } : { chekSoni: 0, tushum: 0, sofFoyda: 0 },
          },
        };

        // ── 3) HISTORY: hisobotlarTarixi jadvaliga to'liq snap yoziladi
        //    (bugungi karta/optom/brak/xarajat yozuvlari ham sana bilan birga)
        const snap = {
          id: Date.now(), sana, vaqt: Date.now(),
          boshlangichQoldiq: boshlang, ozIshlabQoplar: fQop, tashqariSonlar: fTash, qoldaYaroqsiz: fYaroqsiz, sotilmaganNon: fSot,
          nonlarSnapshot: JSON.parse(JSON.stringify(nonlar)),
          ishchilarSnapshot: JSON.parse(JSON.stringify(ishchilar)),
          mahsulotNarxlariSnapshot: JSON.parse(JSON.stringify(mahsulotNarxlari)),
          daromad: stats.daromad, chakanaDaromad: stats.chakanaDaromad, optomDaromad: stats.optomDaromad, qarzDaromad: stats.qarzDaromad, restoranDaromad: stats.restoranDaromad,
          xomashyo: stats.xomashyo, tashqariTannarx: stats.tashqariTannarx, ishchiHaq: stats.ishchiHaq,
          sofFoyda: stats.sofFoyda, sotilganNon: stats.sotilganNon, jamiQop: stats.jamiQop, jamiNon: stats.jamiNon,
          jamiBoshlang: stats.jamiBoshlang, jamiQoldiq: stats.jamiQoldiq, jamiYaroqsiz: stats.jamiYaroqsiz,
          xarajatJami: stats.xarajatJami, sutLitr: stats.sutLitr, sutXarajat: stats.sutXarajat, ishchiHaqlari: haq.list,
          // History qismi — bugungi yozuvlarning to'liq dumpi (Qarz YO'Q):
          arxiv: {
            kartalar:        bugKarta,
            braklar:         bugBrak,
            optomlar:        bugOptom,
            kunlikXarajatlar:bugXarajat,
            kartaSum, kartaFoyda, brakSum, optomSum, xarajatSum,
          },
        };
        // ── 4) Xomashyo sarfi — ombor so'rovnomasi
        // Novvoyxona va restoran sarfi bitta so'rovnomada (sut/suv yo'q): umumiy ombor bir marta tasdiqlanadi
        const maydonlar = omborRoyxati(customMahsulotlar);
        const restoranSarf = restoranSarfi(restoran.cheklar, maydonlar);
        const sarf = sarfQosh(kunlikXomashyoSarfi(nonlar, fQop, maydonlar), restoranSarf);
        if (restoran.faol) snap.restoran = { ...restoran, sarf: restoranSarf.map((x) => ({ id: x.id, nom: x.nom, birlik: x.birlik, qiymat: x.qiymat })) };
        // PDF uchun kunning to'liq tafsiloti: qarzlar va to'lovlar (vaqti bilan),
        // ertalabgi tekshiruv, kelmagan xodimlar, qop rasmlari, xomashyo sarfi
        Object.assign(snap, {
          tafsilot: {
            qarzlar: (qarzlar || []).filter((q) => q.sana === sana && q.manba !== "restoran").map((q) => ({ ism: q.ism, soat: q.soat || "", vaqt: q.vaqt, summa: q.summa, savat: q.savat })),
            tolovlar: (qarzlar || []).flatMap((q) => (q.tolovlar || []).filter((t) => t.sana === sana).map((t) => ({ ism: q.ism, vaqt: t.vaqt, summa: t.summa }))),
            ertalab: ertalab.kun === sana ? { davomat: !!ertalab.davomat, ombor: !!ertalab.ombor, sut: !!ertalab.sut, tashqi: !!ertalab.tashqi, tugallandi: ertalab.tugallandi || 0 } : null,
            // Tashqi non kirimi (2 mahal) — sotib olish narxi bilan
            tashqiKirim: nonlar.filter((n) => n.ozIshlab === false).map((n) => ({
              nom: n.nom, narx: olishNarxi(n),
              m1: parseInt(((tashqiKirim || {})[sana]?.m1 || {})[n.id]) || 0,
              m2: parseInt(((tashqiKirim || {})[sana]?.m2 || {})[n.id]) || 0,
            })).filter((k) => k.m1 || k.m2),
            kelmaganlar: (ishchilar || []).filter((w) => w.kelmadi).map((w) => w.ism),
            davomat: (ishchilar || []).filter((w) => w.holat === "Aktiv").map((w) => ({
              ism: w.ism, keldi: !w.kelmadi, soat: w.kelmadi ? "" : (kelishVaqti || {})[w.id] || "",
              // Shu kungi ish: boshqa lavozim va kimning o'rniga
              lavozim: !w.kelmadi && w.kunRol?.lavozimId ? getLavozimLabel(w) : "",
              orniga: !w.kelmadi && w.kunRol?.orniga ? ((xomIshchilar || []).find((x) => x.id === w.kunRol.orniga)?.ism || "") : "",
              // Kelmagan bo'lsa — sababi (izoh)
              izoh: w.kelmadi ? ((kelmaslikIzohlari || {})[sana] || {})[w.id] || "" : "",
            })),
            rasmSoni: sanaRasmlari.length,
            sut: (sutKirimi || {})[sana] || null,
            xomashyo: sarf.map((x) => ({ nom: x.nom, birlik: x.birlik, qiymat: x.qiymat })),
          },
        });
        const sorov = sarf.length > 0 ? { id: Date.now() + 1, sana, vaqt: Date.now(), manba: restoranSarf.length ? "Qop hisobi va restoran" : "Kunlik qop hisobi", maydonlar: sarf } : null;

        // ── 5) Hammasi bitta amalda: tarix, muhr, so'rovnoma, ertangi tonggi qoldiq
        //    (Karta / Brak / Xarajatlar TOZALANMAYDI — ular o'z tarixida 7 kun saqlanadi)
        kunYakunla({
          snap, lock, sorov,
          forma: { ozIshlabQoplar: fQop, tashqariSonlar: fTash, sotilmaganNon: fSot, qoldaYaroqsiz: fYaroqsiz },
        });
        sezgi("tayyor");
        kunXulosasiniKorsat(sana); // rag'batlantiruvchi kun xulosasi
        setKunlikSana(""); setSanaTanlandi(false);
      }},
    ]);
  };

  // ── Yakunlangan kun: faqat hisobot va PDF ──
  if (yakunlangan) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollBox contentContainerStyle={styles.scroll}
          sarlavha={<SahifaSarlavha eyebrow="KUNLIK HISOB" title="Kunlik qop hisobi" subtitle="Bugungi kun yakunlangan" />}
        >
          {yakunHisoboti ? <KunHisoboti h={yakunHisoboti} /> : (
            <Card><Text style={styles.rowLabel}>Bugungi hisobot topilmadi.</Text></Card>
          )}
        </ScrollBox>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollBox ref={scrollRef} contentContainerStyle={styles.scroll}
        sarlavha={<SahifaSarlavha eyebrow="KUNLIK HISOB" title="Kunlik qop hisobi" subtitle={`${stats.jamiQop} qop · ${stats.jamiNon} dona ishlab`} />}
      >

        {/* Qadamlar: Qop → Sut → Rasm → Yakunlash (bosilsa — o'sha bo'limga) */}
        <View style={styles.qadamlar}>
          {qadamlar.map((q, i) => {
            const faol = !q.ok && qadamlar.slice(0, i).every((x) => x.ok);
            return (
              <Pressable key={q.k} accessibilityRole="button" accessibilityLabel={`Qadam: ${q.nom}`} accessibilityState={{ checked: q.ok }} onPress={() => borQadam(q.k)} style={styles.qadamQ}>
                <View style={[styles.qadamDoira, q.ok && styles.qadamOk, faol && styles.qadamFaol]}>
                  {q.ok ? <Ionicons name="checkmark" size={14} color={C.onAccent} /> : <Text style={[styles.qadamRaqam, faol && { color: C.qizilBelgi }]}>{i + 1}</Text>}
                </View>
                <Text style={[styles.qadamNom, (q.ok || faol) && styles.qadamNomFaol]} numberOfLines={1}>{q.nom}</Text>
                {i < qadamlar.length - 1 && <View style={[styles.qadamChiziq, q.ok && styles.qadamChiziqOk]} />}
              </Pressable>
            );
          })}
        </View>

        {/* Hisobot sanasi */}
        <Card accent style={styles.card}>
          <Text style={styles.fieldLabel}>Hisobot sanasi</Text>
          <DateField value={kunlikSana || localSana()} onChange={(v) => { setKunlikSana(v); setSanaTanlandi(true); }} />
          {!sanaTanlandi && <Text style={styles.sanaHint}>Bugungi kun avtomatik. Boshqa sana uchun kalendarni oching.</Text>}
          {/* O'tgan kun tanlansa — o'sha kun davomati shu yerda belgilanadi (Markazdagi davomat faqat bugunni ko'rsatadi) */}
          {tanSana < localSana() && (
            <View style={styles.otganDavomat}>
              <Text style={styles.fieldLabel}>{tanSana} davomati — kelganlarni belgilang</Text>
              <View style={styles.davChiplar}>
                {(ishchilar || []).filter((w) => w.holat === "Aktiv").map((w) => (
                  <Pressable
                    key={w.id}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: !w.kelmadi }}
                    accessibilityLabel={`${w.ism}: ${tanSana} davomati`}
                    onPress={() => keldiAlmash(w.id, tanSana)}
                    style={[styles.davChip, !w.kelmadi && styles.davChipHa]}
                  >
                    <Ionicons name={w.kelmadi ? "close" : "checkmark"} size={12} color={w.kelmadi ? C.sub : C.onAccent} />
                    <Text style={[styles.davChipTxt, !w.kelmadi && { color: C.onAccent }]}>{w.ism}</Text>
                  </Pressable>
                ))}
              </View>
              {/* Kelmaganlar sababi (ixtiyoriy) — o'sha kun hisobotiga yoziladi */}
              {(ishchilar || []).filter((w) => w.holat === "Aktiv" && w.kelmadi).map((w) => (
                <View key={`${tanSana}-${w.id}`} style={styles.sababQator}>
                  <Text style={styles.sababIsm} numberOfLines={1}>{w.ism}</Text>
                  <SababMaydon
                    label={`${w.ism}: ${tanSana} kelmaganlik sababi`}
                    qiymat={((kelmaslikIzohlari || {})[tanSana] || {})[w.id] || ""}
                    onSaqla={(v) => kelmaslikIzohQoy(w.id, v, tanSana)}
                  />
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Per-non kiritish */}
        <View onLayout={(e) => { joylar.current.qop = e.nativeEvent.layout.y; }} />
        <Card style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="layers-outline" size={18} color={C.sub} />
            <Text style={[styles.cardTitle, styles.flex1]}>Non turlari bo'yicha</Text>
            {oxirgiHisobot && (
              <Pressable accessibilityLabel="Kecha kabi to'ldirish" onPress={kechaKabi} hitSlop={6} style={({ pressed }) => [styles.kechaBtn, pressed && { opacity: 0.7 }]}>
                <Ionicons name="repeat-outline" size={14} color={C.accent} />
                <Text style={styles.kechaTxt}>Kecha kabi</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.gap10} />
          {nonlar.map((n) => {
            const oz = n.ozIshlab !== false;
            const q = qoldiqlar.find((x) => x.id === n.id) || {};
            return (
              <View key={n.id} style={styles.nonRow}>
                <View style={styles.nonHead}>
                  <View style={styles.nonIkon}><NonIkon non={n} size={16} color={C.qizilBelgi} /></View>
                  <Text style={styles.nonNom} numberOfLines={1}>{n.nom}</Text>
                  {q.boshlang > 0 && (
                    <View style={styles.boshlangPill}>
                      <Ionicons name="archive-outline" size={11} color={C.accent} />
                      <Text style={styles.boshlangTxt}> Tonggi: {q.boshlang}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.inputs}>
                  <Field label={oz ? "Qop" : "Dona"}
                    value={(oz ? fQop : fTash)[n.id] ?? ""}
                    onChange={(v) => oz ? formaTeg(setFQop, n.id, v) : formaTeg(setFTash, n.id, v)} />
                  <Field label="Yaroqsiz"
                    value={fYaroqsiz[n.id] ?? ""}
                    onChange={(v) => formaTeg(setFYaroqsiz, n.id, v)} />
                  <Field label="Qoldiq"
                    value={fSot[n.id] ?? ""}
                    onChange={(v) => formaTeg(setFSot, n.id, v)} />
                </View>
                {q.yaroqsiz + q.qoldiq > q.jamiZaxira && (
                  <Text style={styles.ogoh}>Qoldiq va yaroqsiz ({q.yaroqsiz + q.qoldiq}) zaxiradan ({q.jamiZaxira}) ko'p — sonlarni tekshiring.</Text>
                )}
                {!oz && kirimMatni(n.id) ? (
                  <Text style={styles.flow}>Kunlik vazifadan: {kirimMatni(n.id)} · olish {formatSom(olishNarxi(n))} so'm/dona</Text>
                ) : null}
                {!oz && kirimJami(n.id) > 0 && (parseInt(fTash[n.id]) || 0) !== kirimJami(n.id) ? (
                  <Text style={styles.ogoh}>Kunlik vazifadagi kirim ({kirimJami(n.id)} dona) bu yerdagi sondan farq qiladi — hisobga shu yerdagi son olinadi.</Text>
                ) : null}
                {(q.jamiZaxira > 0 || q.boshlang > 0) && (
                  <Text style={styles.flow}>
                    {q.boshlang} + {q.ishlab} = {q.jamiZaxira} · Sotilgan {q.jamiSotilgan}{q.divertedShu > 0 ? ` (${q.divertedShu} ${restoranNon?.length ? "optom/qarz/restoran" : "optom/qarz"})` : ""}{q.yaroqsiz > 0 ? ` · Yaroqsiz ${q.yaroqsiz}` : ""}
                  </Text>
                )}
              </View>
            );
          })}
          {saqlandi ? (
            <Btn onPress={saqla} icon="checkmark-circle" color={C.accent + "1F"} textColor={C.accent}>Saqlandi</Btn>
          ) : (
            <Btn onPress={saqla} icon="save-outline" sezgiTuri="tayyor">Saqlash</Btn>
          )}
        </Card>

        {/* Umumiy son hisoboti */}
        <Card style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="cube-outline" size={18} color={C.sub} />
            <Text style={styles.cardTitle}>Umumiy son</Text>
          </View>
          <View style={styles.gap10} />
          <Row label="Tonggi qoldiq" value={`${stats.jamiBoshlang} dona`} />
          <Row label="Bugungi ishlab" value={`${stats.jamiNon} dona`} />
          <Row label="Sotilgan" value={`${stats.sotilganNon} dona`} />
          <Row label="Yaroqsiz" value={`${stats.jamiYaroqsiz} dona`} color={stats.jamiYaroqsiz > 0 ? C.red : C.text} />
          <Row label="Ertangi qoldiq" value={`${stats.jamiQoldiq} dona`} color={C.accent} bold />
        </Card>

        {/* Moliyaviy xulosa */}
        <Card style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="cash-outline" size={18} color={C.sub} />
            <Text style={styles.cardTitle}>Moliyaviy xulosa</Text>
          </View>
          <View style={styles.gap10} />
          <Row label="Daromad" value={`${formatSom(stats.daromad)} so'm`} />
          {(stats.optomDaromad > 0 || stats.qarzDaromad > 0 || stats.restoranDaromad > 0) && (
            <>
              <Row label="  · chakana" value={`${formatSom(stats.chakanaDaromad)} so'm`} color={C.sub} />
              {stats.optomDaromad > 0 && <Row label="  · optom" value={`${formatSom(stats.optomDaromad)} so'm`} color={C.sub} />}
              {stats.qarzDaromad > 0 && <Row label="  · qarzga" value={`${formatSom(stats.qarzDaromad)} so'm`} color={C.sub} />}
              {stats.restoranDaromad > 0 && <Row label="  · restoranga" value={`${formatSom(stats.restoranDaromad)} so'm`} color={C.sub} />}
            </>
          )}
          {stats.tashqariTannarx > 0 && (
            <Row label="Tashqaridan olingan non" value={`− ${formatSom(stats.tashqariTannarx)} so'm`} color={C.red} />
          )}
          <Row label="Ishchi haqi" value={`${formatSom(stats.ishchiHaq)} so'm`} />
          {stats.xarajatJami > 0 && (
            <Row label="Qo'shimcha xarajat (bugun)" value={`− ${formatSom(stats.xarajatJami)} so'm`} color={C.red} />
          )}
          {stats.sutXarajat > 0 && (
            <Row label={`Sut (${String(stats.sutLitr).replace(".", ",")} l)`} value={`− ${formatSom(stats.sutXarajat)} so'm`} color={C.red} />
          )}
          <View style={styles.divider} />
          <Row label="Sof foyda" value={`${formatSom(stats.sofFoyda)} so'm`} color={stats.sofFoyda >= 0 ? C.green : C.red} bold big />
        </Card>

        {/* Restoran — bugungi natija va umumiy sof foyda */}
        {restoran.faol && <RestoranXulosa r={restoran} novvoyxona={stats.sofFoyda} style={styles.card} />}

        {/* Ishchilar haqi */}
        {haq.list.length > 0 && (
          <Card style={styles.card}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="people-outline" size={18} color={C.sub} />
              <Text style={styles.cardTitle}>Ishchilar haqi (jonli)</Text>
            </View>
            <View style={styles.gap10} />
            {haq.list.map((w) => (
              <View key={w.id} style={styles.haqRow}>
                <Text style={styles.haqNom} numberOfLines={1}>{w.ism}{w.restoran ? " · Restoran" : ""}{w.brak > 0 ? ` (brak −${formatSom(w.brak)})` : ""}</Text>
                <Text style={styles.haqVal}>{formatSom(w.net)} so'm</Text>
              </View>
            ))}
          </Card>
        )}

        {/* Sut kirimi — 2 mahal (Kunlik vazifadan ham kiritiladi); kunlik daromaddan ayriladi */}
        <View onLayout={(e) => { joylar.current.sut = e.nativeEvent.layout.y; }} />
        <Card style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="water-outline" size={18} color={C.sub} />
            <Text style={styles.cardTitle}>Sut kirimi</Text>
          </View>
          <SutKirimi sana={tanSana} />
        </Card>
        <View onLayout={(e) => { joylar.current.rasm = e.nativeEvent.layout.y; }} />
        <QopRasmBolimi kun={tanSana} />
        <View onLayout={(e) => { joylar.current.yakun = e.nativeEvent.layout.y; }} />
        <Btn secondary onPress={() => kunniYakunla()} icon="checkmark-done-outline">Kunni yakunlash</Btn>
        <View style={styles.gap14} />
      </ScrollBox>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange }) {
  return (
    <View style={styles.col}>
      <Text style={styles.lbl}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(v) => onChange(v.replace(/[^\d]/g, ""))}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={C.muted}
        style={styles.input}
      />
    </View>
  );
}

function Row({ label, value, color = C.text, bold, big }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowVal, { color, fontWeight: bold ? "800" : "600", fontSize: big ? T.lg : T.md }]}>{value}</Text>
    </View>
  );
}

const styles = temaStil(() => StyleSheet.create({
  qadamlar:  { flexDirection: "row", marginBottom: S[4] },
  qadamQ:    { flex: 1, alignItems: "center" },
  qadamDoira:{ width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.surface, alignItems: "center", justifyContent: "center", zIndex: 1 },
  qadamOk:   { backgroundColor: C.accent, borderColor: C.accent },
  qadamFaol: { borderColor: C.qizilBelgi, borderWidth: 2 },
  qadamRaqam:{ fontSize: 12, fontWeight: "800", color: C.muted },
  qadamNom:  { fontSize: 11, fontWeight: "700", color: C.muted, marginTop: 4 },
  qadamNomFaol:{ color: C.text },
  qadamChiziq:{ position: "absolute", top: 14, left: "50%", right: "-50%", height: 2, backgroundColor: C.borderSoft, marginLeft: 18, marginRight: 18 },
  qadamChiziqOk:{ backgroundColor: C.accent },
  safe: { flex: 1, backgroundColor: C.brand },
  scroll: { padding: S[5], paddingBottom: S[8] },
  flex1: { flex: 1 },
  card: { marginBottom: S[4] },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardTitle: { fontSize: T.md, fontWeight: "700", color: C.text },
  kechaBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 6, paddingHorizontal: 11, borderRadius: R.pill, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  kechaTxt: { fontSize: T.xs, fontWeight: "800", color: C.accent },
  fieldLabel: { fontSize: T.xs, color: C.sub, fontWeight: "600", marginBottom: 6, letterSpacing: 0.3 },
  sanaHint:   { fontSize: 11, color: C.muted, marginTop: 6, fontStyle: "italic" },
  gap10: { height: S[3] },
  gap14: { height: S[4] },

  nonRow: { marginBottom: S[3], paddingBottom: S[3], borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.borderSoft },
  nonHead: { flexDirection: "row", alignItems: "center", gap: S[2], marginBottom: 6, flexWrap: "wrap" },
  nonNom: { fontSize: T.md, fontWeight: "700", color: C.text },
  nonIkon: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: C.bugdoy },
  boshlangPill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 2, borderRadius: R.pill, backgroundColor: C.bugdoy },
  boshlangTxt: { fontSize: 11, color: C.accent, fontWeight: "700" },
  inputs: { flexDirection: "row", gap: S[2] },
  col: { flex: 1 },
  lbl: { fontSize: 10, color: C.sub, fontWeight: "700", marginBottom: 4, letterSpacing: 0.3, textTransform: "uppercase" },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: R.sm, paddingVertical: 9, paddingHorizontal: 10, fontSize: T.sm, color: C.text, backgroundColor: C.surface, textAlign: "center" },
  flow: { fontSize: 11, color: C.muted, marginTop: 6, lineHeight: 15 },
  ogoh: { fontSize: 11, color: C.red, fontWeight: "700", marginTop: 6, lineHeight: 15 },
  sababQator:{ flexDirection: "row", alignItems: "center", gap: S[2], marginTop: 6 },
  sababIsm:  { width: 96, fontSize: 12, fontWeight: "700", color: C.sub },
  sababInput:{ flex: 1, borderWidth: 1, borderColor: C.borderSoft, borderRadius: R.sm, paddingVertical: 6, paddingHorizontal: 9, fontSize: 12, color: C.text, backgroundColor: C.surface },
  otganDavomat: { marginTop: S[3] },
  davChiplar: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  davChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 6, paddingHorizontal: 10, borderRadius: R.pill, backgroundColor: C.panel },
  davChipHa: { backgroundColor: C.accent },
  davChipTxt: { fontSize: 12, fontWeight: "700", color: C.sub },

  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  rowLabel: { flex: 1, fontSize: T.sm, color: C.sub },
  rowVal: { color: C.text, marginLeft: S[2] },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: C.borderSoft, marginVertical: S[2] },

  haqRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: S[2] },
  haqNom: { flex: 1, fontSize: T.sm, color: C.text },
  haqVal: { fontSize: T.sm, color: C.accent, fontWeight: "800", marginLeft: S[2] },
}));
