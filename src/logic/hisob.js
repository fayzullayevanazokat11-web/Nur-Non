// Sof biznes mantiq (React/UI yo'q). Eski App111.jsx hisob-kitoblari 1:1 ko'chirilgan.
import { HISOBOT_UN_IDLAR, OMBOR_MAYDONLAR, restoranXodimi } from "./konstantalar";

// ISH KUNI — novvoyxona kuni tunda soat 03:00 da tugaydi. 00:00–02:59 oralig'i hali
// OLDINGI kunga tegishli (masalan, 23-oktabr 01:30 → 22-oktabr ish kuni).
// Sana bilan bog'liq hamma narsa (yozuvlar sanasi, kunni yakunlash, Markaz, statistika,
// eslatmalar, zaxira nusxa, davomat) shu helperlardan foydalanadi. LOKAL vaqt, UTC emas.
export const KUN_TUGASH_SOAT = 3;
const ikkiS = (n) => String(n).padStart(2, "0");

// Ish kuni boshlanishi (shu kun 00:00 lokal) — Date obyekt
export function ishKuni(ms = Date.now()) {
  const d = new Date(ms - KUN_TUGASH_SOAT * 3600000);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
export function ishKuniSana(ms = Date.now()) {
  const d = ishKuni(ms);
  return `${d.getFullYear()}-${ikkiS(d.getMonth() + 1)}-${ikkiS(d.getDate())}`;
}
export function bugunSana() {
  return ishKuniSana();
}
// "YYYY-MM-DD" dan keyingi kalendar kuni
export function keyingiSana(sana) {
  const [y, m, d] = String(sana).split("-").map(Number);
  const t = new Date(y, m - 1, d + 1);
  return `${t.getFullYear()}-${ikkiS(t.getMonth() + 1)}-${ikkiS(t.getDate())}`;
}
// "YYYY-MM-DD" dan oldingi kalendar kuni
export function oldingiSana(sana) {
  const [y, m, d] = String(sana).split("-").map(Number);
  const t = new Date(y, m - 1, d - 1);
  return `${t.getFullYear()}-${ikkiS(t.getMonth() + 1)}-${ikkiS(t.getDate())}`;
}
// Joriy ish kuni qachon tugaydi (keyingi 03:00 dan bir millisoniya oldin)
export function kunTugashVaqti(ms = Date.now()) {
  const d = ishKuni(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, KUN_TUGASH_SOAT, 0, 0, 0).getTime() - 1;
}

// Xodimning shu kungi ishi: boshqa lavozimda ishlashi (o'sha kungi haq bilan) yoki kimningdir
// o'rniga ishlashi mumkin. rol: { lavozimId?, haqTuri?, haq?, nonTurlari?, orniga? }.
//   haqTuri "kunlik" (sukut) — haq: o'sha kun uchun qat'iy summa (qop soniga bog'liq emas);
//   haqTuri "qop"            — haq: 1 qop uchun; nonTurlari'dagi nonlarning bugungi qoplariga ko'payadi.
// Haq kiritilmasa — o'zining odatdagi haqi (kimningdir o'rniga ishlasa ham — o'ziniki).
export function kunRoliBilan(w, rol) {
  if (!w || !rol) return w;
  const n = { ...w, kunRol: rol };
  if (rol.lavozimId) n.lavozimId = rol.lavozimId;
  const haq = rol.haq !== undefined && rol.haq !== null && String(rol.haq).trim() !== "" ? sonOl(rol.haq) : null;
  // Bir nechta non turi (masalan, Patir va Qora non) — har biriga alohida 1 qop narxi (rol.nonNarxlari)
  const turNarx = rol.nonNarxlari && Object.values(rol.nonNarxlari).some((v) => sonOl(v) > 0) ? rol.nonNarxlari : null;
  if (rol.haqTuri === "qop" && (haq !== null || turNarx)) {
    const turlar = rol.nonTurlari || w.nonTurlari || [];
    n.haqTuri = "qop"; n.miqdor = 0; n.nonTurlari = turlar;
    n.nonNarxlari = Object.fromEntries(turlar.map((t) => [t, turNarx ? sonOl(turNarx[t]) : haq]));
  } else if (haq !== null) {
    n.haqTuri = "kunlik"; n.miqdor = haq; n.nonTurlari = []; n.nonNarxlari = {};
  }
  return n;
}

// ── Sut: 1 litr narxi (Xomashyo narxlaridan) va kunlik kirim (2 mahal) ──
export function sutLitrNarxi(narxlar) {
  return getIngNarx({ id: "sut", miqdor: 1000, narx: 0 }, narxlar); // 1000 ml = 1 l
}
export function sutLitri(kun) {
  return Object.values(kun || {}).reduce((s, v) => s + (parseFloat(v) || 0), 0);
}

// ── Bir qop xamiridan nechta non: barcha xomashyo (g, ml ≈ g) yig'indisi ÷ bitta non xamiri vazni ──
export function xamirVazni(mahsulotlar) {
  return (mahsulotlar || []).reduce((s, m) => s + (parseFloat(m.miqdor) || 0), 0); // gramm
}
export function xamirdanNonSoni(mahsulotlar, nonVazni) {
  const v = parseFloat(nonVazni) || 0;
  return v > 0 ? Math.floor(xamirVazni(mahsulotlar) / v) : 0;
}
// Eski yozuvlarda vazn yo'q — saqlangan non sonidan tiklanadi (son o'zgarmasin)
export function nonVazniOl(non) {
  if (parseFloat(non?.nonVazni) > 0) return parseFloat(non.nonVazni);
  const son = parseFloat(non?.nonSoni) || 0;
  return son > 0 ? Math.floor(xamirVazni(non.mahsulotlar) / son) : 0; // pastga — qayta hisoblaganda son kamaymasin
}

// ── Ingredient va tannarx ──
export function getIngNarx(m, narxlar) {
  // Raqam bo'yicha tekshiriladi: "0" satri rost hisoblanib Infinity/NaN bermasin
  const p = narxlar?.[m.id];
  const pm = parseFloat(p?.miqdor) || 0, pn = parseFloat(p?.narx) || 0, mm = parseFloat(m?.miqdor) || 0;
  if (pm > 0 && pn > 0 && mm > 0) return Math.round((mm / pm) * pn);
  const n = parseFloat(m?.narx);
  return isFinite(n) ? n : 0;
}

export function getQopTannarx(non, narxlar) {
  return (non.mahsulotlar || []).reduce((s, m) => s + getIngNarx(m, narxlar), 0);
}

// Tashqaridan olinadigan nonning 1 dona SOTIB OLISH narxi. Yangi yozuvlarda to'g'ridan kiritiladi
// (olishNarxi); eskilarida — sotuv narxi − kiritilgan foyda (foyda kiritilmagan bo'lsa 2000 so'm).
const kiritilgan = (v) => v !== undefined && v !== null && String(v).trim() !== "";
export function olishNarxi(non) {
  if (kiritilgan(non?.olishNarxi)) return Math.max(0, parseFloat(non.olishNarxi) || 0);
  const narx = parseFloat(non?.narx) || 0;
  return Math.max(0, narx - (kiritilgan(non?.tashqariFoyda) ? (parseFloat(non.tashqariFoyda) || 0) : 2000));
}

// Bitta nondan qoladigan foyda: o'zimizniki → narx − (1 qop xomashyo / non soni);
// tashqaridan → sotuv narxi − sotib olish narxi.
export function donaFoyda(non, narxlar) {
  if (non.ozIshlab === false) return Math.round((parseFloat(non.narx) || 0) - olishNarxi(non));
  const son = parseFloat(non.nonSoni) || 0;
  if (son <= 0) return 0;
  return Math.round((parseFloat(non.narx) || 0) - getQopTannarx(non, narxlar) / son);
}

// Bugun optom/qarz orqali ketgan nonlar (kunlik hisobdan ayriladi).
// oxirgiYakunlashVaqti'dan keyin yaratilganlargina kiradi — eskilar tarixga ketgan.
// sana — hisob qaysi ish kuni uchun yuritilayotgani (sukut: bugun; o'tgan sana bilan yakunlashda boshqa)
// hisobVaqt — yozuv boshqa kunga ko'chirilganda (masalan, qarz: uning asl vaqti qarz yoshini belgilaydi
// va o'zgartirilmaydi) qaysi kun hisobiga kirishini bildiruvchi vaqt
const hisobVaqti = (e) => e.hisobVaqt || e.vaqt || 0;
// Restoranda qarzga yopilgan chek ham Qarzlar ro'yxatida turadi, lekin u non emas — novvoyxona hisobiga kirmaydi
const nonQarzi = (q) => q.manba !== "restoran";

// restoranNon — restoranga ichki narxda berilgan non: optom kabi chiqim (savat, summa)
function divertedByNon(optomlar, qarzlar, oxirgiYakunlashVaqti = 0, sana = bugunSana(), restoranNon = []) {
  const bugun = sana;
  const yangi = (e) => hisobVaqti(e) > (oxirgiYakunlashVaqti || 0);
  const map = {};
  [...(optomlar || []), ...(restoranNon || [])].filter((o) => o.sana === bugun && yangi(o)).forEach((o) =>
    (o.savat || []).forEach((s) => { map[s.nonNomi] = (map[s.nonNomi] || 0) + (s.soni || 0); }));
  (qarzlar || []).filter((q) => nonQarzi(q) && q.sana === bugun && yangi(q)).forEach((q) => {
    const savat = q.savat || [{ nonNomi: q.nonNomi, soni: q.soni }];
    savat.forEach((s) => { map[s.nonNomi] = (map[s.nonNomi] || 0) + (s.soni || 0); });
  });
  return map;
}

// Shu kuni optom va qarzga sotilgan summa (chegirmadan keyin) — kunlik daromadga kiradi.
// Qarz sotilgan kuni daromad bo'ladi; keyingi to'lovlar qayta hisoblanmaydi.
function optomQarzSummasi(optomlar, qarzlar, oxirgiYakunlashVaqti = 0, sana = bugunSana(), restoranNon = []) {
  const yangi = (e) => hisobVaqti(e) > (oxirgiYakunlashVaqti || 0);
  const yig = (arr) => (arr || []).filter((e) => e.sana === sana && yangi(e)).reduce((s, e) => s + sonOl(e.summa), 0);
  return { optom: yig(optomlar), qarz: yig((qarzlar || []).filter(nonQarzi)), restoran: yig(restoranNon) };
}

// Kunlik ko'rsatkichlar (sof foyda, sotilgan, qop).
// Partiyaviy inventarizatsiya: boshlangichQoldiq (kechagi) + bugungi ishlab chiqarish
// − sotilganlar − qoldaYaroqsiz = ertangi qoldiq (sotilmaganNon).
// FIFO: jami sonda nazarda tutiladi (boshlang -> ishlab tartibida sotilganlar).
export function hisoblaKunlik({
  nonlar = [], ishchilar = [], ozIshlabQoplar = {}, tashqariSonlar = {},
  sotilmaganNon = {}, optomlar = [], qarzlar = [], mahsulotNarxlari = {}, braklar = [],
  boshlangichQoldiq = {}, qoldaYaroqsiz = {}, kunlikXarajatlar = [], oxirgiYakunlashVaqti = 0,
  sana = bugunSana(), sutLitr = 0, restoranNon = [],
}) {
  const diverted = divertedByNon(optomlar, qarzlar, oxirgiYakunlashVaqti, sana, restoranNon);
  let jamiNon = 0, jamiQop = 0, jamiBoshlang = 0, jamiQoldiq = 0, jamiYaroqsiz = 0;
  // Sotilgan non — har bir non bo'yicha alohida (bitta nonning ortiqcha qoldig'i boshqasini kamaytirmasin)
  let sotilgan = 0;
  // xomashyo — o'z ishlab chiqarishimiz xomashyosi (faqat ma'lumot uchun, sof foydadan ayrilmaydi).
  // tashqariTannarx — tashqaridan olingan nonning sotib olish narxi (sof foydadan ayriladi).
  let daromad = 0, xomashyo = 0, tashqariTannarx = 0;

  nonlar.forEach((non) => {
    const norma = parseFloat(non.nonSoni) || 0;
    const narx = parseFloat(non.narx) || 0;
    const boshlang = parseInt(boshlangichQoldiq[non.id]) || 0;
    const yaroqsiz = parseInt(qoldaYaroqsiz[non.id]) || 0;
    const qoldiq = parseInt(sotilmaganNon[non.id]) || 0; // kun oxiri qoldiq = ertangi boshlang'ich
    const divertedShu = diverted[non.nom] || 0;
    jamiBoshlang += boshlang;
    jamiQoldiq += qoldiq;
    jamiYaroqsiz += yaroqsiz;

    if (non.ozIshlab !== false) {
      const qopSoni = parseInt(ozIshlabQoplar[non.id]) || 0;
      const ishlab = qopSoni * norma;
      jamiQop += qopSoni; jamiNon += ishlab;
      sotilgan += Math.max(0, boshlang + ishlab - yaroqsiz - qoldiq);
      // Sotilgan retail = umumiy zaxira − chiqimlar (yaroqsiz, qoldiq, diverted)
      const retailSold = Math.max(0, boshlang + ishlab - yaroqsiz - qoldiq - divertedShu);
      daromad += retailSold * narx;
      const qopTannarx = getQopTannarx(non, mahsulotNarxlari);
      // Bugungi xomashyo: faqat bugun pishirilgan qop (kechagi qoldiq tannarxi kecha hisoblangan).
      xomashyo += qopSoni * qopTannarx;
    } else {
      const olingan = parseInt(tashqariSonlar[non.id]) || 0;
      jamiNon += olingan;
      sotilgan += Math.max(0, boshlang + olingan - yaroqsiz - qoldiq);
      const retailSold = Math.max(0, boshlang + olingan - yaroqsiz - qoldiq - divertedShu);
      daromad += retailSold * narx;
      // Sotib olish narxi (1 dona) × olingan son
      const tannarx = olishNarxi(non);
      // Optom/qarzga ketgani ham sotib olingan — uning daromadi ham kunlikka kiradi
      tashqariTannarx += olingan * tannarx;
    }
  });

  // Optom, qarz va restoranga berilgan non summasi — daromadga qo'shiladi (chakana narxi emas, kelishilgan summa)
  const oq = optomQarzSummasi(optomlar, qarzlar, oxirgiYakunlashVaqti, sana, restoranNon);
  const chetgaSumma = oq.optom + oq.qarz + oq.restoran;
  const chakanaDaromad = daromad;
  daromad += chetgaSumma;

  // Faqat oxirgi yakunlashdan keyingi va shu kunga tegishli brak'lar gross'dan ayrilsin.
  const bugungiBrak = (braklar || []).filter((b) => (b.vaqt || 0) > (oxirgiYakunlashVaqti || 0) && (!b.sana || b.sana === sana));
  // Restoran xodimlari haqi restoran hisobida (logic/restoran.js)
  const haq = ishchiHaqlari(nonlar, (ishchilar || []).filter((w) => !restoranXodimi(w)), ozIshlabQoplar, bugungiBrak);
  const ishchiHaq = haq.jami;
  const brakAyirma = haq.list.reduce((s, x) => s + (x.gross - x.net), 0);

  // Bugungi qo'shimcha xarajatlar — bugungi sanali VA oxirgi yakunlashdan keyin
  // yaratilgani sof foydadan ayriladi. Yakunlash bo'lganidan oldingilari tarix.
  const bugun = sana;
  const yangi = (e) => (e.vaqt || 0) > (oxirgiYakunlashVaqti || 0);
  const xarajatJami = (kunlikXarajatlar || [])
    .filter((x) => x.sana === bugun && yangi(x))
    .reduce((s, x) => s + (parseFloat(x.summa) || 0), 0);

  // Kun "boshlandi" deb hisoblanishi uchun BUGUNGI ishlab chiqarish yoki bugungi
  // xarajat bo'lishi kerak. Faqat kechagi qoldiq (boshlang) bo'lsa — sofFoyda 0
  // (aks holda kunlik ishchi haqi darrov ayrilib, kun boshidan minusga kirib ketadi).
  // Sut omborda turmaydi — shu kuni kelgan litr × 1 litr narxi daromaddan to'g'ridan-to'g'ri ayriladi
  const sutXarajat = Math.round((parseFloat(sutLitr) || 0) * sutLitrNarxi(mahsulotNarxlari));
  // Faqat tonggi qoldiq sotilgan kun ham "boshlangan": kun oxiri qoldig'i yozilgan bo'lsa
  // (kun boshida maydon bo'sh — shuning uchun darrov minusga kirmaydi)
  const qoldiqKiritildi = Object.values(sotilmaganNon || {}).some((v) => String(v ?? "").trim() !== "");
  const kunBoshlandi = jamiQop > 0 || jamiNon > 0 || xarajatJami > 0 || sutXarajat > 0 || chetgaSumma > 0
    || (jamiBoshlang > 0 && qoldiqKiritildi);
  // O'z xomashyomiz sof foydadan AYRILMAYDI — u ombor (keltirilgan set) orqali alohida
  // hisoblanadi. Tashqaridan olingan non narxi esa omborda yo'q, shuning uchun ayriladi.
  const sofFoyda = kunBoshlandi ? Math.round(daromad - tashqariTannarx - ishchiHaq - xarajatJami - sutXarajat) : 0;
  // Bugun sotilgan jami (retail + diverted) — nonlar bo'yicha yig'indi
  const sotilganNon = sotilgan;

  return {
    sofFoyda, jamiNon, jamiQop, sotilganNon,
    jamiBoshlang, jamiQoldiq, jamiYaroqsiz,
    daromad: Math.round(daromad), chakanaDaromad: Math.round(chakanaDaromad),
    optomDaromad: Math.round(oq.optom), qarzDaromad: Math.round(oq.qarz), restoranDaromad: Math.round(oq.restoran), xomashyo: Math.round(xomashyo), tashqariTannarx: Math.round(tashqariTannarx),
    ishchiHaq: Math.round(ishchiHaq), brakAyirma: Math.round(brakAyirma),
    xarajatJami: Math.round(xarajatJami), sutLitr: parseFloat(sutLitr) || 0, sutXarajat,
  };
}

// Har non uchun partiyaviy zaxira tafsiloti: boshlang + ishlab − sotilgan − yaroqsiz − qoldiq.
// FIFO ko'rinishi (boshlang avval, keyin bugungi). Sotilgan tafsiloti: avval boshlang,
// keyin ishlab partiyasidan ketadi.
export function qoldiqlarHisobi(nonlar, { boshlangichQoldiq = {}, ozIshlabQoplar = {}, tashqariSonlar = {}, qoldaYaroqsiz = {}, sotilmaganNon = {}, optomlar = [], qarzlar = [], oxirgiYakunlashVaqti = 0, sana = bugunSana(), restoranNon = [] } = {}) {
  const diverted = divertedByNon(optomlar, qarzlar, oxirgiYakunlashVaqti, sana, restoranNon);
  return (nonlar || []).map((non) => {
    const norma = parseFloat(non.nonSoni) || 0;
    const oz = non.ozIshlab !== false;
    const boshlang = parseInt(boshlangichQoldiq[non.id]) || 0;
    const ishlab = oz ? (parseInt(ozIshlabQoplar[non.id]) || 0) * norma : (parseInt(tashqariSonlar[non.id]) || 0);
    const yaroqsiz = parseInt(qoldaYaroqsiz[non.id]) || 0;
    const qoldiq = parseInt(sotilmaganNon[non.id]) || 0;
    const divertedShu = diverted[non.nom] || 0;
    const jamiZaxira = boshlang + ishlab;
    const jamiSotilgan = Math.max(0, jamiZaxira - yaroqsiz - qoldiq); // retail + diverted
    const retailSold = Math.max(0, jamiSotilgan - divertedShu);
    // FIFO: avval boshlang partiyasidan ketadi
    const boshlangdanSotilgan = Math.min(boshlang, jamiSotilgan);
    const ishlabdanSotilgan = jamiSotilgan - boshlangdanSotilgan;
    return {
      id: non.id, nom: non.nom, oz,
      boshlang, ishlab, yaroqsiz, qoldiq, divertedShu,
      jamiZaxira, jamiSotilgan, retailSold,
      boshlangdanSotilgan, ishlabdanSotilgan,
    };
  });
}

// Ishchi haqi hisoblanadimi: faqat Aktiv bo'lsa va bugun ishga kelgan bo'lsa.
// Ta'tilda bo'lsa yoki davomatda "kelmadi" belgilangan bo'lsa — hisoblanmaydi.
export function ishchiHisoblanadi(w) {
  if (!w) return false;
  return w.holat === "Aktiv" && !w.kelmadi;
}

// Har bir ishchining kunlik haqi taqsimoti (kunlik yoki qop bo'yicha) + brak ayirmasi.
// Ta'tildagi ishchi umuman hisoblanmaydi.
// Qaytaradi: { list: [{ id, ism, haqTuri, gross, brak, net, detal:[{nom,qop,summa}] }], jami }
export function ishchiHaqlari(nonlar, ishchilar, ozIshlabQoplar = {}, braklar = []) {
  const list = [];
  (ishchilar || []).filter((w) => ishchiHisoblanadi(w)).forEach((w) => {
    let gross = 0;
    const detal = [];
    if (w.haqTuri === "qop") {
      (nonlar || []).filter((n) => n.ozIshlab !== false).forEach((n) => {
        if (!(w.nonTurlari || []).includes(n.nom)) return;
        const qop = parseInt((ozIshlabQoplar || {})[n.id]) || 0;
        if (qop <= 0) return;
        const rate = parseFloat((w.nonNarxlari || {})[n.nom]) || 0;
        const s = qop * rate;
        if (s > 0) { gross += s; detal.push({ nom: n.nom, qop, summa: Math.round(s) }); }
      });
    } else {
      gross = parseFloat(w.miqdor) || 0;
    }
    const brak = (braklar || []).filter((b2) => b2.ishchiId === w.id).reduce((s, b2) => s + (parseFloat(b2.summa) || 0), 0);
    const net = Math.max(0, gross - brak);
    if (gross > 0 || brak > 0) {
      list.push({ id: w.id, ism: w.ism, haqTuri: w.haqTuri || "kunlik", gross: Math.round(gross), brak: Math.round(brak), net: Math.round(net), detal, ...(restoranXodimi(w) ? { restoran: true } : {}) });
    }
  });
  return { list, jami: list.reduce((s, x) => s + x.net, 0) };
}

// un → qop (50 kg), yog' → plastik quti (5 litr). Baza birligi kg/litr.
export function omborKattaBirlik(id) {
  if (HISOBOT_UN_IDLAR.includes(id)) return { birlik: "qop", faktor: 50 };
  if (id === "yog") return { birlik: "plastik quti", faktor: 5 };
  return null;
}

// "63 qop 23 kg" / "53 plastik quti 3 litr" ko'rinishida matn
export function zaxiraMatni(id, qiymat, bazaBirlik) {
  const katta = omborKattaBirlik(id);
  const manfiy = qiymat < 0;
  const abs = Math.abs(qiymat);
  const pref = manfiy ? "−" : "";
  const son = (x) => (x >= 100 ? formatSom(x) : x >= 1 ? +x.toFixed(1) : +x.toFixed(2));
  if (!katta) return abs === 0 ? `0 ${bazaBirlik}` : `${pref}${son(abs)} ${bazaBirlik}`;
  if (abs === 0) return `0 ${katta.birlik}`;
  const kattaSon = Math.floor(abs / katta.faktor);
  const qoldiq = +(abs - kattaSon * katta.faktor).toFixed(1);
  if (kattaSon > 0 && qoldiq > 0) return `${pref}${kattaSon} ${katta.birlik} ${qoldiq} ${bazaBirlik}`;
  if (kattaSon > 0) return `${pref}${kattaSon} ${katta.birlik}`;
  return `${pref}${qoldiq} ${bazaBirlik}`;
}

// Ombor balansi: set kirimlari − ayirish chiqimlari
export function omborBalans(omborlar, maydonlar = OMBOR_MAYDONLAR) {
  const balans = {};
  maydonlar.forEach((m) => { balans[m.id] = { ...m, qiymat: 0 }; });
  (omborlar || []).forEach((h) =>
    (h.maydonlar || []).forEach((m) => { if (balans[m.id]) balans[m.id].qiymat += parseFloat(m.qiymat) || 0; }));
  return Object.values(balans);
}

// Kunlik qop hisobidan kelib chiqadigan xomashyo sarfi (xomashyo ro'yxatidagi mahsulotlar).
// Retsept birligi g/ml → ombor bazasi kg/litr (1000 ga bo'linadi).
// Natija: [{ id, nom, emoji, birlik, qiymat }] — qiymat = ketadigan miqdor (baza birlikda).
export function kunlikXomashyoSarfi(nonlar, ozIshlabQoplar, maydonlar = OMBOR_MAYDONLAR) {
  const agg = {};
  (nonlar || []).forEach((n) => {
    if (n.ozIshlab === false) return;
    const qop = parseFloat((ozIshlabQoplar || {})[n.id]) || 0;
    if (qop <= 0) return;
    (n.mahsulotlar || []).forEach((m) => {
      const om = maydonlar.find((x) => x.id === m.id);
      if (!om) return; // faqat xomashyo ro'yxatidagi mahsulotlar
      const miq = (parseFloat(m.miqdor) || 0) * qop;
      if (!agg[m.id]) agg[m.id] = { id: m.id, nom: om.nom, emoji: om.emoji, birlik: om.birlik, qiymat: 0 };
      agg[m.id].qiymat += miq / 1000;
    });
  });
  return Object.values(agg).filter((x) => x.qiymat > 0);
}

// Faol (to'lanmagan) qarzlar jami
// Faol qarzlar: qoldiq (qisman to'lovlar ayirilgan) va qarzdorlar soni
export function qarzJami(qarzlar) {
  const faol = (qarzlar || []).filter((q) => !q.tolangan);
  const qoldiq = (q) => Math.max(0, (parseFloat(q.summa) || 0) - (q.tolovlar || []).reduce((s, t) => s + (parseFloat(t.summa) || 0), 0));
  const ochiq = faol.filter((q) => qoldiq(q) > 0);
  const kishilar = new Set(ochiq.map((q) => String(q.ism || "").trim().replace(/\s+/g, " ").toLowerCase()));
  return { soni: ochiq.length, kishi: kishilar.size, summa: ochiq.reduce((s, q) => s + qoldiq(q), 0) };
}

// Optom savdolar jami
export function optomJami(optomlar) {
  const list = optomlar || [];
  return { soni: list.length, summa: list.reduce((s, o) => s + (parseFloat(o.summa) || 0), 0) };
}

// Karta to'lovlari jami
export function kartaJami(kartalar) {
  const list = kartalar || [];
  return {
    soni: list.length,
    summa: list.reduce((s, k) => s + (parseFloat(k.summa) || 0), 0),
    sofFoyda: list.reduce((s, k) => s + (parseFloat(k.sofFoyda) || 0), 0),
  };
}

// Karta to'lovi: o'rtacha non narxi asosida ~nechta non chiqadi va undan sof foyda.
// (o'zimiz ishlab chiqaradigan nonlarning o'rtacha narxi va o'rtacha bitta non tannarxi)
export function kartaHisob(summa, nonlar, mahsulotNarxlari) {
  const oz = (nonlar || []).filter(
    (n) => n.ozIshlab !== false && parseFloat(n.narx) > 0 && parseFloat(n.nonSoni) > 0
  );
  if (oz.length === 0 || !summa) return { dona: 0, sofFoyda: 0, avgNarx: 0 };
  const avgNarx = oz.reduce((s, n) => s + parseFloat(n.narx), 0) / oz.length;
  const avgTannarx = oz.reduce((s, n) => s + getQopTannarx(n, mahsulotNarxlari) / parseFloat(n.nonSoni), 0) / oz.length;
  const dona = avgNarx > 0 ? Math.round(summa / avgNarx) : 0;
  const sofFoyda = Math.round(summa - dona * avgTannarx);
  return { dona, sofFoyda, avgNarx: Math.round(avgNarx) };
}

// Foydalanuvchi kiritgan sonni o'qish: "12,5" (vergul), "50 000" (bo'shliq) ham to'g'ri o'qiladi.
// parseFloat("12,5") jimgina 12 qaytarardi — kasr yo'qolardi.
export function sonOl(x) {
  const n = parseFloat(String(x ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

// So'm formatlash (Hermes Intl'ga bog'liq emas)
export function formatSom(n) {
  const x = Math.round(Number(n) || 0);
  const s = Math.abs(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (x < 0 ? "-" : "") + s;
}

// Katta summani qisqa ko'rsatish: 3 680 000 → "3,68 mln", 125 000 → "125 ming". Kichik joylar uchun.
export function formatQisqa(n) {
  const x = Math.round(Number(n) || 0);
  const a = Math.abs(x), z = x < 0 ? "-" : "";
  const kasr = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
  if (a >= 1e9) return `${z}${kasr(a / 1e9)} mlrd`;
  if (a >= 1e6) return `${z}${kasr(a / 1e6)} mln`;
  if (a >= 1e5) return `${z}${Math.round(a / 1e3)} ming`;
  return formatSom(x);
}
