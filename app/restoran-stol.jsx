// Bitta stol buyurtmasi: menyudan taom qo'shish (−/+), chegirma, to'lov turi va chekni yopish.
// Buyurtma saqlanib turadi — sahifadan chiqib, keyin davom ettirish mumkin. Chek yopilganda savdo yoziladi, stol bo'shaydi.
import { useMemo, useState } from "react";
import { View, Text, Pressable, TextInput, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

import { useApp } from "../src/store/AppData";
import { Card } from "../src/components/Card";
import { Btn } from "../src/components/Btn";
import { Guruh } from "../src/components/Guruh";
import { ScrollBox } from "../src/components/ScrollBox";
import { SahifaSarlavha } from "../src/components/SahifaSarlavha";
import { YakunIzoh } from "../src/components/YakunIzoh";
import { BoshHolat } from "../src/components/BoshHolat";
import { hozirgiSoat } from "../src/components/VaqtField";
import { saqlandiXabar } from "../src/components/Xabarcha";
import { Qidiruv, qidiruvMos } from "../src/components/Qidiruv";
import { useKechikkan } from "../src/logic/kechikkan";
import { formatSom, sonOl } from "../src/logic/hisob";
import { qarzdorlar, qarzdorKaliti } from "../src/logic/qarz";
import { ISM_SUKUT } from "../src/logic/konstantalar";
import { OLIB_KETISH, TOLOV_TURLARI, TURKUMLAR, savatJami } from "../src/logic/restoran";
import { C, T, S, R, temaStil } from "../src/theme";

const orqaga = () => (router.canGoBack() ? router.back() : router.replace("/restoran"));

export default function RestoranStol() {
  const { id } = useLocalSearchParams();
  const stolId = String(id || OLIB_KETISH.id);
  const { restoranTaomlar, restoranStollar, restoranBuyurtmalar, restoranBuyurtmaQoy, restoranChekYop, ochirArxivga, qarzlar } = useApp();
  const stol = stolId === OLIB_KETISH.id ? OLIB_KETISH : (restoranStollar || []).find((x) => String(x.id) === stolId);

  // Savat shu yerda turadi, umumiy ma'lumotga −/+ to'xtagach yoziladi (har bosishda butun ilova qayta chizilmasin)
  // Birinchi o'zgarishgacha saqlangan buyurtma ko'rsatiladi: sahifa ma'lumot yuklanishidan oldin ochilsa ham eski buyurtma yo'qolmaydi
  const [ozgargan, setSavat] = useState(null);
  const savat = ozgargan ?? restoranBuyurtmalar?.[stolId]?.savat ?? [];
  const [saqla] = useKechikkan((s) => restoranBuyurtmaQoy(stolId, s));
  const ozgartir = (taom, farq) => {
    const bor = savat.find((x) => x.taomId === taom.id);
    const soni = Math.max(0, (bor?.soni || 0) + farq);
    const yangi = !bor
      ? (soni > 0 ? [...savat, { taomId: taom.id, nom: taom.nom, narx: parseFloat(taom.narx) || 0, soni }] : savat)
      : soni > 0 ? savat.map((x) => (x.taomId === taom.id ? { ...x, soni } : x)) : savat.filter((x) => x.taomId !== taom.id);
    setSavat(yangi);
    saqla(yangi);
  };
  const soniOl = (taomId) => savat.find((x) => x.taomId === taomId)?.soni || 0;

  const [chegirma, setChegirma] = useState("");
  const [tolov, setTolov] = useState("naqd");
  const [ism, setIsm] = useState("");
  const [qidiruv, setQidiruv] = useState("");
  const hisob = savatJami(savat, chegirma);

  const guruhlar = useMemo(() => (tolov === "qarz" ? qarzdorlar(qarzlar) : []), [tolov, qarzlar]);
  const kalit = qarzdorKaliti(ism);
  const takliflar = kalit ? guruhlar.filter((g) => g.kalit !== kalit && g.kalit.includes(kalit)).slice(0, 4) : [];

  const taomlar = restoranTaomlar || [];
  const bolimlar = TURKUMLAR
    .map((t) => ({ t, list: taomlar.filter((x) => (TURKUMLAR.includes(x.turkum) ? x.turkum : "Boshqa") === t && qidiruvMos(x.nom, qidiruv)) }))
    .filter((b) => b.list.length);

  const yop = () => {
    if (!savat.length) { Alert.alert("Buyurtma bo'sh", "Avval menyudan taom qo'shing."); return; }
    if (sonOl(chegirma) > hisob.jami) { Alert.alert("Chegirma ko'p", `Chegirma buyurtma summasidan (${formatSom(hisob.jami)} so'm) oshmasin.`); return; }
    const kim = tolov === "qarz" ? ` ${ism.trim() || ISM_SUKUT} nomiga qarzga yoziladi.` : "";
    Alert.alert("Chekni yopish", `${stol.nom}: ${formatSom(hisob.summa)} so'm, ${TOLOV_TURLARI.find((x) => x.k === tolov).nom.toLowerCase()}.${kim} Yopilsinmi?`, [
      { text: "Bekor", style: "cancel" },
      { text: "Yopish", onPress: () => {
        restoranChekYop({ stolId, stol: stol.nom, savat, chegirma, tolov, ism, soat: hozirgiSoat() });
        setSavat([]);
        saqlandiXabar("Chek yopildi");
        orqaga();
      } },
    ]);
  };
  const tozala = () => Alert.alert("Buyurtmani bekor qilish", "Shu stoldagi buyurtma o'chiriladi. Davom etasizmi?", [
    { text: "Yo'q", style: "cancel" },
    { text: "Bekor qilish", style: "destructive", onPress: () => { setSavat([]); setChegirma(""); restoranBuyurtmaQoy(stolId, []); } },
  ]);
  const stolOchir = () => {
    if (savat.length) { Alert.alert("Stol band", "Avval buyurtmani yoping yoki bekor qiling."); return; }
    Alert.alert("O'chirish", `«${stol.nom}» o'chirilsinmi?`, [
      { text: "Bekor", style: "cancel" },
      { text: "Ha", style: "destructive", onPress: () => { ochirArxivga("stol", stol.id); orqaga(); } },
    ]);
  };

  if (!stol) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollBox contentContainerStyle={styles.scroll} sarlavha={<SahifaSarlavha eyebrow="RESTORAN" title="Stol topilmadi" />}>
          <BoshHolat icon="grid-outline" sarlavha="Bu stol o'chirilgan" matn="Restoran sahifasidan boshqa stolni tanlang." />
        </ScrollBox>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollBox contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled"
        sarlavha={<SahifaSarlavha eyebrow="BUYURTMA" title={stol.nom} qiymat={formatSom(hisob.jami)} birlik="so'm" subtitle={savat.length ? `${savat.length} xil · ${hisob.soni} ta` : "Hali bo'sh"} />}
      >
        <YakunIzoh />

        {/* CHEK */}
        {savat.length > 0 && (
          <Card style={styles.chek}>
            <View style={styles.boshQ}>
              <Ionicons name="receipt-outline" size={18} color={C.sub} />
              <Text style={styles.boshTxt}>Chek</Text>
              <Pressable accessibilityLabel="Buyurtmani bekor qilish" onPress={tozala} hitSlop={8} style={styles.act}>
                <Text style={[styles.actTxt, { color: C.red }]}>Bekor qilish</Text>
              </Pressable>
            </View>
            {savat.map((x) => (
              <View key={x.taomId} style={styles.chekQ}>
                <Text style={styles.chekNom} numberOfLines={2}>{x.nom} × {x.soni}</Text>
                <Text style={styles.chekSum}>{formatSom(x.narx * x.soni)}</Text>
              </View>
            ))}

            <Text style={styles.lbl}>To'lov</Text>
            <View style={styles.turlar}>
              {TOLOV_TURLARI.map((x) => {
                const faol = tolov === x.k;
                return (
                  <Pressable key={x.k} accessibilityLabel={`To'lov: ${x.nom}`} accessibilityState={{ selected: faol }} onPress={() => setTolov(x.k)} style={[styles.tur, faol && styles.turFaol]}>
                    <Ionicons name={x.icon} size={16} color={faol ? C.onSariq : C.sub} />
                    <Text style={[styles.turTxt, faol && styles.turTxtFaol]} numberOfLines={1}>{x.nom}</Text>
                  </Pressable>
                );
              })}
            </View>
            {tolov === "qarz" && (
              <>
                <Text style={styles.lbl}>Kimga qarzga</Text>
                <TextInput accessibilityLabel="Kimga qarzga" value={ism} onChangeText={setIsm} placeholder={`${ISM_SUKUT} (yozilmasa)`} placeholderTextColor={C.muted} style={styles.input} />
                {takliflar.length > 0 && (
                  <View style={styles.takliflar}>
                    {takliflar.map((g) => (
                      <Pressable key={g.kalit} onPress={() => setIsm(g.ism)} style={styles.taklif}><Text style={styles.taklifTxt}>{g.ism}</Text></Pressable>
                    ))}
                  </View>
                )}
                <Text style={styles.izoh}>Qarzlar ro'yxatiga ham tushadi, to'lovi o'sha yerdan kiritiladi.</Text>
              </>
            )}
            <Text style={styles.lbl}>Chegirma (so'm, ixtiyoriy)</Text>
            <TextInput accessibilityLabel="Chegirma" value={chegirma} onChangeText={setChegirma} placeholder="0" placeholderTextColor={C.muted} keyboardType="numeric" style={styles.input} />

            <View style={styles.jamiQ}>
              <Text style={styles.jamiNom}>To'lanadi</Text>
              <Text style={styles.jamiSum}>{formatSom(hisob.summa)} so'm</Text>
            </View>
            <Btn onPress={yop} icon="checkmark-done-outline" sezgiTuri="tayyor">Chekni yopish</Btn>
          </Card>
        )}

        {/* MENYU */}
        {taomlar.length === 0 ? (
          <BoshHolat icon="fast-food-outline" sarlavha="Menyu bo'sh" matn="Avval Restoran sahifasining Menyu bo'limida taomlarni qo'shing." tugma="Menyuga o'tish" onPress={() => router.replace("/restoran?bolim=menyu")} />
        ) : (
          <>
            {taomlar.length > 8 && <Qidiruv value={qidiruv} onChange={setQidiruv} placeholder="Taomni qidirish" />}
            {bolimlar.length === 0 && <Text style={styles.topilmadi}>Topilmadi</Text>}
            {bolimlar.map(({ t, list }) => (
              <Guruh key={t} sarlavha={t.toUpperCase()} icon="restaurant-outline">
                {list.map((x) => {
                  const soni = soniOl(x.id);
                  return (
                    <View key={x.id} style={[styles.taom, soni > 0 && styles.taomFaol]}>
                      <Pressable accessibilityLabel={`${x.nom}: qo'shish`} onPress={() => ozgartir(x, 1)} style={styles.flex1}>
                        <Text style={styles.taomNom} numberOfLines={2}>{x.nom}</Text>
                        <Text style={styles.taomNarx}>{formatSom(x.narx)} so'm</Text>
                      </Pressable>
                      {soni > 0 && (
                        <>
                          <Pressable accessibilityLabel={`${x.nom}: kamaytirish`} onPress={() => ozgartir(x, -1)} hitSlop={6} style={styles.tugma}>
                            <Ionicons name="remove" size={20} color={C.qizilBelgi} />
                          </Pressable>
                          <Text style={styles.soni}>{soni}</Text>
                        </>
                      )}
                      <Pressable accessibilityLabel={`${x.nom}: yana bitta`} onPress={() => ozgartir(x, 1)} hitSlop={6} style={[styles.tugma, styles.tugmaPlus]}>
                        <Ionicons name="add" size={20} color={C.onSariq} />
                      </Pressable>
                    </View>
                  );
                })}
              </Guruh>
            ))}
          </>
        )}

        {stolId !== OLIB_KETISH.id && (
          <Pressable accessibilityLabel="Stolni o'chirish" onPress={stolOchir} hitSlop={8} style={styles.stolOchir}>
            <Ionicons name="trash-outline" size={15} color={C.red} />
            <Text style={[styles.actTxt, { color: C.red }]}> Stolni o'chirish</Text>
          </Pressable>
        )}
      </ScrollBox>
    </SafeAreaView>
  );
}

const styles = temaStil(() => StyleSheet.create({
  safe:     { flex: 1, backgroundColor: C.brand },
  scroll:   { padding: S[5], paddingBottom: S[8] },
  flex1:    { flex: 1 },
  chek:     { marginBottom: S[5] },
  boshQ:    { flexDirection: "row", alignItems: "center", gap: S[2], marginBottom: S[2] },
  boshTxt:  { flex: 1, fontSize: T.md, fontWeight: "800", color: C.text },
  chekQ:    { flexDirection: "row", justifyContent: "space-between", gap: S[3], paddingVertical: 5 },
  chekNom:  { flex: 1, fontSize: T.sm, color: C.text },
  chekSum:  { fontSize: T.sm, fontWeight: "700", color: C.text },
  lbl:      { fontSize: T.xs, color: C.sub, fontWeight: "600", marginBottom: 6, marginTop: S[3], letterSpacing: 0.3 },
  input:    { borderWidth: 1, borderColor: C.border, borderRadius: R.md, paddingVertical: 12, paddingHorizontal: 14, fontSize: T.md, color: C.text, backgroundColor: C.surface },
  izoh:     { fontSize: 11, color: C.muted, marginTop: 6 },
  turlar:   { flexDirection: "row", gap: S[2] },
  tur:      { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 11, paddingHorizontal: 4, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  turFaol:  { backgroundColor: C.sariq, borderColor: C.sariq },
  turTxt:   { flexShrink: 1, fontSize: T.sm, fontWeight: "700", color: C.sub },
  turTxtFaol:{ color: C.onSariq },
  takliflar:{ flexDirection: "row", flexWrap: "wrap", gap: S[2], marginTop: S[2] },
  taklif:   { paddingVertical: 7, paddingHorizontal: 12, borderRadius: R.pill, backgroundColor: C.bugdoy },
  taklifTxt:{ fontSize: T.xs, fontWeight: "700", color: C.sub },
  jamiQ:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: S[4], marginBottom: S[3] },
  jamiNom:  { fontSize: T.md, fontWeight: "700", color: C.text },
  jamiSum:  { fontSize: T.lg, fontWeight: "800", color: C.text },
  taom:     { flexDirection: "row", alignItems: "center", gap: S[2], paddingVertical: S[3], paddingHorizontal: S[4], minHeight: 64 },
  taomFaol: { backgroundColor: C.bugdoy },
  taomNom:  { fontSize: T.md, fontWeight: "700", color: C.text },
  taomNarx: { fontSize: T.xs, color: C.muted, fontWeight: "600", marginTop: 2 },
  tugma:    { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  tugmaPlus:{ backgroundColor: C.sariq, borderColor: C.sariq },
  soni:     { minWidth: 26, textAlign: "center", fontSize: T.md, fontWeight: "800", color: C.text },
  topilmadi:{ fontSize: T.sm, color: C.muted, textAlign: "center", marginVertical: S[4] },
  act:      { paddingVertical: 2 },
  actTxt:   { fontSize: T.sm, fontWeight: "700" },
  stolOchir:{ flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: S[3] },
}));
