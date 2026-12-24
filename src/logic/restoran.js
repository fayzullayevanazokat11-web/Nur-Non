// Restoran hisobi — sof mantiq (UI yo'q). Restoran novvoyxona yonidagi alohida bo'lim: o'z tushumi va
// o'z sof foydasi bor, lekin raqamlari umumiy tizim bilan bog'langan:
//   • non     — novvoyxonadan ichki narxda olinadi: novvoyxonaga daromad, restoranga xarajat (bir xil summa);
//   • masalliq— taom retsepti umumiy xomashyo ro'yxati va narxlaridan; sarfi kun yakunida ombor so'rovnomasiga;
//   • xodim   — restoran lavozimidagilar haqi restorandan ayriladi (novvoyxonadan emas);
//   • qarz    — qarzga yopilgan chek umumiy Qarzlar ro'yxatiga tushadi, novvoyxona daromadiga qo'shilmaydi;
//   • kun     — novvoyxona bilan birga yakunlanadi (tunda 03:00 tamoyili, yozuvSanasi).
// Restoran sof foydasi = tushum − taomlar tannarxi − olingan non − xodimlar haqi − restoran xarajatlari.
import { getIngNarx, ishchiHaqlari, sonOl } from "./hisob";
import { restoranXodimi } from "./konstantalar";

export const OLIB_KETISH = { id: "olib", nom: "Olib ketish" };
export const TURKUMLAR = ["Issiq taom", "Kabob", "Salat", "Ichimlik", "Shirinlik", "Boshqa"];
export const TOLOV_TURLARI = [
  { k: "naqd",  nom: "Naqd",  icon: "cash-outline" },
  { k: "karta", nom: "Karta", icon: "card-outline" },
  { k: "qarz",  nom: "Qarzga", icon: "receipt-outline" },
];
export const tolovNomi = (k) => TOLOV_TURLARI.find((x) => x.k === k)?.nom || "Naqd";

const son = (x) => parseFloat(x) || 0;

// 1 porsiya tannarxi: retsept bo'lsa — masalliqlar narxidan, bo'lmasa — qo'lda yozilgan summa
export function taomTannarxi(taom, narxlar) {
  const r = taom?.retsept || [];
  return r.length ? r.reduce((s, m) => s + getIngNarx(m, narxlar), 0) : sonOl(taom?.tannarx);
}
// Retseptdagi narxi kiritilmagan masalliqlar (tannarx kam chiqib qolmasin — ogohlantiriladi)
export const narxsizlar = (retsept, narxlar) =>
  (retsept || []).filter((m) => son(m.miqdor) > 0 && !(son(narxlar?.[m.id]?.miqdor) > 0 && son(narxlar?.[m.id]?.narx) > 0));

// Savat: [{ taomId, nom, narx, soni }] (narx — buyurtma berilgan paytdagi)
export function savatJami(savat, chegirma = 0) {
  const jami = (savat || []).reduce((s, x) => s + son(x.narx) * son(x.soni), 0);
  const ch = Math.min(jami, Math.max(0, sonOl(chegirma)));
  return { jami, chegirma: ch, summa: jami - ch, soni: (savat || []).reduce((s, x) => s + son(x.soni), 0) };
}

// Yopilgan chek yozuvi. Tannarx va masalliq sarfi shu paytdagi menyu bo'yicha muhrlanadi —
// keyin narx yoki retsept o'zgarsa ham yopilgan chek o'zgarmaydi.
export function chekYasa({ id, sana, soat, vaqt, stol, savat, chegirma, tolov, ism = "", izoh = "", taomlar, narxlar }) {
  const j = savatJami(savat, chegirma);
  const sarf = {};
  let tannarx = 0;
  const qatorlar = (savat || []).filter((x) => son(x.soni) > 0).map((x) => {
    const taom = (taomlar || []).find((t) => t.id === x.taomId);
    const bir = taom ? taomTannarxi(taom, narxlar) : 0;
    tannarx += bir * x.soni;
    (taom?.retsept || []).forEach((m) => { sarf[m.id] = (sarf[m.id] || 0) + son(m.miqdor) * x.soni; }); // g / ml
    return { taomId: x.taomId, nom: x.nom, narx: son(x.narx), soni: x.soni, tannarx: bir };
  });
  return { id, sana, soat, vaqt, stol, savat: qatorlar, chegirma: j.chegirma, summa: j.summa, tolov, ism, izoh, tannarx, sarf };
}

const yangimi = (chegara) => (e) => (e.vaqt || 0) > (chegara || 0);
export const kunYozuvlari = (arr, sana, chegara = 0) => (arr || []).filter((e) => e.sana === sana && yangimi(chegara)(e));

// Bir kunlik restoran hisobi. yakun — kun yopilayotganda: sotuv bo'lmasa ham kelgan xodim haqi hisobga olinadi
// (kun davomida esa birinchi yozuvgacha 0 — ertalab darrov minusga kirmasin, novvoyxonadagi kabi).
export function restoranKunlik({
  savdolar, nonOlish, xarajatlar, nonlar, ishchilar, ozIshlabQoplar, braklar, sana, oxirgiYakunlashVaqti = 0, yakun = false,
}) {
  const cheklar = kunYozuvlari(savdolar, sana, oxirgiYakunlashVaqti);
  const nonlarR = kunYozuvlari(nonOlish, sana, oxirgiYakunlashVaqti);
  const xar = kunYozuvlari(xarajatlar, sana, oxirgiYakunlashVaqti);
  const yig = (arr, k) => arr.reduce((s, x) => s + son(x[k]), 0);
  const tolovli = (k) => yig(cheklar.filter((c) => (c.tolov || "naqd") === k), "summa");
  const haq = ishchiHaqlari(nonlar, (ishchilar || []).filter(restoranXodimi), ozIshlabQoplar, kunYozuvlari(braklar, sana, oxirgiYakunlashVaqti));
  const taomlar = new Map();
  cheklar.forEach((c) => (c.savat || []).forEach((x) => {
    const t = taomlar.get(x.nom) || { nom: x.nom, soni: 0, summa: 0 };
    t.soni += son(x.soni); t.summa += son(x.soni) * son(x.narx);
    taomlar.set(x.nom, t);
  }));
  const tushum = yig(cheklar, "summa"), tannarx = yig(cheklar, "tannarx");
  const nonXarajat = yig(nonlarR, "summa"), xarajatJami = yig(xar, "summa");
  const faol = cheklar.length > 0 || nonXarajat > 0 || xarajatJami > 0 || (yakun && haq.jami > 0);
  return {
    faol,
    chekSoni: cheklar.length,
    tushum: Math.round(tushum), naqd: Math.round(tolovli("naqd")), karta: Math.round(tolovli("karta")), qarz: Math.round(tolovli("qarz")),
    chegirma: Math.round(yig(cheklar, "chegirma")),
    tannarx: Math.round(tannarx), nonXarajat: Math.round(nonXarajat),
    nonSoni: nonlarR.reduce((s, r) => s + (r.savat || []).reduce((a, x) => a + son(x.soni), 0), 0),
    ishchiHaq: Math.round(haq.jami), xarajatJami: Math.round(xarajatJami),
    sofFoyda: faol ? Math.round(tushum - tannarx - nonXarajat - haq.jami - xarajatJami) : 0,
    taomlar: [...taomlar.values()].sort((a, b) => b.soni - a.soni || b.summa - a.summa),
    cheklar, nonOlish: nonlarR, xarajatlar: xar,
  };
}

// Kunlik masalliq sarfi — ombor birligida (kg / litr), novvoyxona sarfi bilan bir xil ko'rinishda
export function restoranSarfi(cheklar, maydonlar) {
  const yig = {};
  (cheklar || []).forEach((c) => Object.entries(c.sarf || {}).forEach(([id, g]) => { yig[id] = (yig[id] || 0) + son(g); }));
  return (maydonlar || []).filter((m) => yig[m.id] > 0)
    .map((m) => ({ id: m.id, nom: m.nom, emoji: m.emoji, birlik: m.birlik, qiymat: yig[m.id] / 1000 }));
}
// Ikki sarfni (novvoyxona + restoran) bitta ombor so'rovnomasiga birlashtirish
export function sarfQosh(a, b) {
  const r = (a || []).map((x) => ({ ...x }));
  (b || []).forEach((x) => {
    const bor = r.find((y) => y.id === x.id);
    if (bor) bor.qiymat += x.qiymat; else r.push({ ...x });
  });
  return r;
}
