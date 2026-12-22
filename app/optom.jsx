// Optom savdolar ekrani — inline forma yuqorida (modal yo'q). Donadan/umumiy
// chegirma + sof foyda jonli.
import { ISM_SUKUT } from "../src/logic/konstantalar";
import { useEffect, useMemo, useState } from "react";
import { View, Text, Image, Pressable, TextInput, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { useApp } from "../src/store/AppData";
import { Card } from "../src/components/Card";
import { Btn } from "../src/components/Btn";
import { Guruh } from "../src/components/Guruh";
import { ExpandableCard, yopKartalar } from "../src/components/ExpandableCard";
import { saqlandiXabar } from "../src/components/Xabarcha";
import { DateField } from "../src/components/DateField";
import { NonIkon } from "../src/components/XomashyoIkon";
import { VaqtField, hozirgiSoat } from "../src/components/VaqtField";
import { ScrollBox } from "../src/components/ScrollBox";
import { SahifaSarlavha } from "../src/components/SahifaSarlavha";
import { YakunIzoh } from "../src/components/YakunIzoh";
import { NaqshChiziq } from "../src/components/Naqsh";
import { C, T, S, R, temaStil } from "../src/theme";
import { formatSom, optomJami, bugunSana, sonOl } from "../src/logic/hisob";
import { BoshHolat } from "../src/components/BoshHolat";


export default function Optom() {
  const { nonlar, optomlar, setOptomlar, ochirArxivga, yozuvSanasi, sanaYopiqmi } = useApp();
  // Bugun yakunlangan bo'lsa — yangi yozuv ertangi ish kuniga tushadi
  const localSana = yozuvSanasi;
  const BOSH = { ism: "", izoh: "", sana: "", sanaTanlandi: false, soat: "", savat: {}, donaChegirma: "", chegirma: "" };
  const [forma, setForma] = useState(BOSH);
  // Kalkulyatordan kelgan hisob — savat tayyor holda to'ldiriladi
  const { tayyorSavat, setTayyorSavat } = useApp();
  useEffect(() => {
    if (tayyorSavat?.tur !== "optom") return;
    setForma((p) => ({ ...p, savat: tayyorSavat.savat || {} }));
    setTayyorSavat(null);
  }, [tayyorSavat]);

  const optom = useMemo(() => optomJami(optomlar), [optomlar]);

  const savatHisob = useMemo(() => {
    let summa = 0, dona = 0;
    const items = [];
    (nonlar || []).forEach((n) => {
      const soni = parseInt(forma.savat[n.id]) || 0;
      if (soni <= 0) return;
      const narx = parseFloat(n.narx) || 0;
      summa += soni * narx;
      dona += soni;
      items.push({ nonNomi: n.nom, soni, narx });
    });
    const dch = sonOl(forma.donaChegirma);
    const ch = sonOl(forma.chegirma);
    const jamiChegirma = dch * dona + ch;
    return { summa, dona, items, jamiChegirma, yakSumma: Math.max(0, summa - jamiChegirma) };
  }, [forma.savat, forma.donaChegirma, forma.chegirma, nonlar]);

  const yangila = (k, v) => setForma((p) => ({ ...p, [k]: v }));
  const yangilaSavat = (id, v) => setForma((p) => ({ ...p, savat: { ...p.savat, [id]: v } }));
  const tozala = () => { setForma(BOSH); yopKartalar(); };
  const yangilaSana = (v) => setForma((p) => ({ ...p, sana: v, sanaTanlandi: true }));

  const saqla = () => {
    if (savatHisob.items.length === 0) { Alert.alert("Non tanlanmagan", "Kamida bitta non turidan soni kiriting."); return; }
    const sana = forma.sanaTanlandi && forma.sana ? forma.sana : localSana();
    if (forma.sanaTanlandi && sanaYopiqmi(sana)) { Alert.alert("Kun yakunlangan", `${sana} kuni yakunlangan — hisoboti yozilgan, bu yozuv hech bir hisobotga tushmaydi. Boshqa sanani tanlang yoki sanani avtomatik qoldiring.`); return; }
    const soat = forma.soat || hozirgiSoat(); // qo'lda tanlanmasa — hozirgi vaqt
    setOptomlar((prev) => [...prev, {
      id: Date.now(), ism: forma.ism.trim() || ISM_SUKUT, sana, soat, vaqt: Date.now(),
      savat: savatHisob.items, summa: savatHisob.yakSumma, chegirma: savatHisob.jamiChegirma,
      izoh: forma.izoh.trim(),
    }]);
    saqlandiXabar("Optom saqlandi");
    tozala();
  };

  const ochirOptom = (id) => Alert.alert("O'chirish", "Bu savdoni o'chirasizmi?", [
    { text: "Bekor", style: "cancel" },
    { text: "Ha", style: "destructive", onPress: () => { yopKartalar(); ochirArxivga("optom", id); } },
  ]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollBox contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled"
        sarlavha={<SahifaSarlavha eyebrow="OPTOM SAVDOLAR" title="Ulgurji savdo" qiymat={formatSom(optom.summa)} birlik="so'm" subtitle={`${optom.soni} ta savdo`} />}
      >

        {/* INLINE FORMA */}
        <YakunIzoh />
        <Card style={styles.formCard}>
          <View style={styles.formHead}>
            <Ionicons name="add-circle-outline" size={18} color={C.sub} />
            <Text style={styles.formTitle}>Yangi optom savdo</Text>
          </View>

          <Text style={styles.inputLabel}>Sana</Text>
          <DateField value={forma.sana || localSana()} onChange={yangilaSana} />
          <Text style={styles.inputLabel}>Vaqt</Text>
          <VaqtField value={forma.soat} onChange={(v) => setForma((p) => ({ ...p, soat: v }))} />
          {!forma.sanaTanlandi && !forma.soat && <Text style={styles.hint}>Bugungi sana va hozirgi vaqt avtomatik. O'zgartirish uchun bosing.</Text>}

          <Text style={styles.inputLabel}>Xaridor</Text>
          <TextInput accessibilityLabel="Xaridor" value={forma.ism} onChangeText={(v) => yangila("ism", v)} placeholder={`${ISM_SUKUT} (yozilmasa)`} placeholderTextColor={C.muted} style={styles.input} />

          <Text style={styles.inputLabel}>Non turlari (soni)</Text>
          {(nonlar || []).map((n) => (
            <View key={n.id} style={styles.savatRow}>
              <NonIkon non={n} size={16} color={C.qizilBelgi} />
              <Text style={styles.savatNom} numberOfLines={2}>{n.nom}</Text>
              <Text style={styles.savatNarx}>{formatSom(n.narx)}</Text>
              <TextInput value={forma.savat[n.id] ?? ""} onChangeText={(v) => yangilaSavat(n.id, v)} placeholder="0" placeholderTextColor={C.muted} keyboardType="numeric" style={styles.savatInput} />
            </View>
          ))}

          <Text style={styles.inputLabel}>Donadan tushirish (so'm/dona)</Text>
          <TextInput value={forma.donaChegirma} onChangeText={(v) => yangila("donaChegirma", v)} placeholder="0" placeholderTextColor={C.muted} keyboardType="numeric" style={styles.input} />
          <Text style={styles.inputLabel}>Umumiy chegirma (so'm)</Text>
          <TextInput value={forma.chegirma} onChangeText={(v) => yangila("chegirma", v)} placeholder="0" placeholderTextColor={C.muted} keyboardType="numeric" style={styles.input} />

          <Text style={styles.inputLabel}>Izoh</Text>
          <TextInput value={forma.izoh} onChangeText={(v) => yangila("izoh", v)} placeholder="Qo'shimcha izoh (ixtiyoriy)" placeholderTextColor={C.muted} multiline style={[styles.input, styles.inputMulti]} />

          {savatHisob.items.length > 0 && (
            <View style={styles.preview}>
              <View style={styles.previewRow}><Text style={styles.previewLabel}>Jami ({savatHisob.dona} dona)</Text><Text style={styles.previewVal}>{formatSom(savatHisob.summa)} so'm</Text></View>
              {savatHisob.jamiChegirma > 0 && (
                <View style={styles.previewRow}><Text style={styles.previewLabel}>Chegirma</Text><Text style={styles.previewVal}>− {formatSom(savatHisob.jamiChegirma)} so'm</Text></View>
              )}
              <View style={styles.previewRow}><Text style={styles.previewLabel}>To'lov</Text><Text style={[styles.previewVal, { color: C.accent }]}>{formatSom(savatHisob.yakSumma)} so'm</Text></View>
            </View>
          )}

          <View style={styles.formActions}>
            <Btn onPress={saqla}>Saqlash</Btn>
          </View>
        </Card>

        {/* RO'YXAT */}
        <View style={styles.secHead}>
          <Ionicons name="storefront-outline" size={13} color={C.qizilBelgi} />
          <Text style={styles.secTitle}>OPTOM SAVDOLAR</Text>
          <NaqshChiziq />
          <Text style={styles.secCount}>{(optomlar || []).length} ta</Text>
        </View>

        {(optomlar || []).length === 0 ? (
          <BoshHolat icon="storefront-outline" sarlavha="Hali optom savdo yo'q" matn="Do'kon yoki ulgurji xaridorga non bersangiz — yuqoridagi formadan yozing." />
        ) : (
          <Guruh alohida>{[...optomlar].reverse().map((o) => (
              <ExpandableCard
                key={o.id}
                ichki
                header={
                  <View style={styles.mHead}>
                    <Text style={[styles.itemIsm, styles.flex1]} numberOfLines={1}>{o.ism}</Text>
                    <Text style={[styles.itemSumma, { color: C.accent }]} numberOfLines={1}>{formatSom(o.summa)} so'm</Text>
                  </View>
                }
              >
                {(o.savat || []).map((s, i) => (
                  <View key={i} style={styles.savatLine}>
                    <Text style={styles.savatLNom} numberOfLines={1}>{s.nonNomi}</Text>
                    <Text style={styles.savatLV}>{s.soni} dona × {formatSom(s.narx)}</Text>
                  </View>
                ))}
                {o.chegirma > 0 ? <Text style={styles.itemIzoh}>Chegirma: {formatSom(o.chegirma)} so'm</Text> : null}
                {o.izoh ? <Text style={styles.itemIzoh}>{o.izoh}</Text> : null}
                <Text style={styles.itemSana}>{o.sana}{o.soat ? ` · ${o.soat}` : ""}</Text>
                <View style={styles.actions}>
                  <Pressable onPress={() => ochirOptom(o.id)} hitSlop={6} style={styles.actBtn}>
                    <Ionicons name="trash-outline" size={16} color={C.red} />
                    <Text style={[styles.actTxt, { color: C.red }]}> O'chirish</Text>
                  </Pressable>
                </View>
              </ExpandableCard>
          ))}</Guruh>
        )}
      </ScrollBox>
    </SafeAreaView>
  );
}

const styles = temaStil(() => StyleSheet.create({
  safe:     { flex: 1, backgroundColor: C.brand },
  scroll:   { padding: S[5], paddingBottom: S[8] },
  flex1:    { flex: 1 },
  bosh:     { fontSize: T.sm, color: C.muted },

  formCard: { marginBottom: S[5] },
  formHead: { flexDirection: "row", alignItems: "center", gap: S[2], marginBottom: S[4] },
  formTitle:{ fontSize: T.md, fontWeight: "800", color: C.text, flexShrink: 1 },
  inputLabel:{ fontSize: T.xs, color: C.sub, fontWeight: "600", marginBottom: 6, marginTop: S[3], letterSpacing: 0.3 },
  input:    { borderWidth: 1, borderColor: C.border, borderRadius: R.md, paddingVertical: 12, paddingHorizontal: 14, fontSize: T.md, color: C.text, backgroundColor: C.surface },
  inputMulti:{ minHeight: 64, textAlignVertical: "top" },
  hint:     { fontSize: 11, color: C.muted, marginTop: 5, fontStyle: "italic" },
  savatRow: { flexDirection: "row", alignItems: "center", gap: S[2], marginBottom: S[2] },
  savatNom: { flex: 1, fontSize: T.sm, color: C.text },
  savatNarx:{ fontSize: T.xs, color: C.muted, width: 52, textAlign: "right" },
  savatInput:{ width: 70, borderWidth: 1, borderColor: C.border, borderRadius: R.sm, paddingVertical: 8, paddingHorizontal: 10, fontSize: T.sm, color: C.text, backgroundColor: C.surface, textAlign: "right" },
  preview:  { marginTop: S[4], backgroundColor: C.bugdoy, borderWidth: 1, borderColor: C.bugdoyChiziq, borderRadius: R.md, padding: S[3] },
  previewRow:{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: S[1] },
  previewLabel:{ fontSize: T.sm, color: C.sub },
  previewVal:{ fontSize: T.md, fontWeight: "800", color: C.text },
  formActions:{ marginTop: S[4], gap: S[2] },

  secHead:  { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: S[3] },
  secTitle: { fontSize: T.xs, color: C.sub, fontWeight: "700", letterSpacing: 1, flexShrink: 1 },
  secCount: { fontSize: T.sm, color: C.sub, fontWeight: "700" },

  item:     { marginBottom: S[3] },
  mHead:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: S[2] },
  itemIsm:  { fontSize: T.md, fontWeight: "700", color: C.text },
  itemIzoh: { fontSize: T.sm, color: C.sub, marginTop: 2 },
  itemSana: { fontSize: T.xs, color: C.muted, marginTop: 2 },
  itemSumma:{ fontSize: T.md, fontWeight: "800", marginLeft: S[2] },
  savatLine:{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  savatLNom:{ flex: 1, fontSize: T.sm, color: C.text },
  savatLV:  { fontSize: T.xs, color: C.sub, fontWeight: "700", marginLeft: S[2] },
  actions:  { flexDirection: "row", justifyContent: "flex-end", gap: S[4], marginTop: S[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.borderSoft, paddingTop: S[3] },
  actBtn:   { flexDirection: "row", alignItems: "center" },
  actTxt:   { fontSize: T.sm, fontWeight: "700" },
}));
