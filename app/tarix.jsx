// Statistika va kunlik hisobotlar tarixi — yuqorida grafik va ko'rsatkichlar,
// pastda har kunlik hisobot (jadval ko'rinishi).
// 30 kun davomida saqlanadi (AppData useEffect avtomatik tozalaydi).
// Har bir hisobot ichida 'Kun oxiri' qatori = Daromad − Ishchi haqi (alohida muhim ko'rsatkich).
import { View, Text, Image, Pressable, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { useApp } from "../src/store/AppData";
import { Card } from "../src/components/Card";
import { Guruh } from "../src/components/Guruh";
import { ExpandableCard, yopKartalar } from "../src/components/ExpandableCard";
import { ScrollBox } from "../src/components/ScrollBox";
import { SahifaSarlavha } from "../src/components/SahifaSarlavha";
import { Statistika } from "../src/components/Statistika";
import { NaqshChiziq } from "../src/components/Naqsh";
import { C, T, S, R, temaStil } from "../src/theme";
import { formatSom } from "../src/logic/hisob";
import { sanaChiroyli, kunTahlili } from "../src/logic/davr";
import { Qidiruv, qidiruvMos } from "../src/components/Qidiruv";
import { memo, useMemo, useState } from "react";
import { kunlikHtml, pdfUlash } from "../src/logic/ulashish";

// Qidiruvga yozilganda Statistika (grafik) qayta chizilmaydi — props'lari o'zgarmaydi
const StatistikaM = memo(Statistika);
const BOSH = [];

export default function Tarix() {
  const { nonlar, hisobotlarTarixi, ochirArxivga, akkauntNomi, oylikArxiv, hisobotPdfUlash } = useApp();
  const [qidiruv, setQidiruv] = useState("");
  // Har kun tahlili bir marta (qidiruvga yozilganda qayta hisoblanmaydi)
  const tahlillar = useMemo(() => new Map((hisobotlarTarixi || []).slice(0, 30).map((h) => [h.id, kunTahlili(h, hisobotlarTarixi)])), [hisobotlarTarixi]);
  const korinadigan = [...(hisobotlarTarixi || [])].slice(0, 30).filter((h) => qidiruvMos(`${h.sana} ${sanaChiroyli(h.sana)}`, qidiruv));
  const pdf = (h) => hisobotPdfUlash(h)
    .catch(() => Alert.alert("Xatolik", "PDF tayyorlab bo'lmadi."));

  const ochirHisobot = (id) =>
    Alert.alert("O'chirish", "Shu sanadagi hisobotni o'chirasizmi?", [
      { text: "Bekor", style: "cancel" },
      { text: "Ha", style: "destructive", onPress: () => { yopKartalar(); ochirArxivga("hisobot", id); } },
    ]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollBox contentContainerStyle={styles.scroll}
        sarlavha={<SahifaSarlavha eyebrow="HISOBOTLAR TARIXI" title="Statistika" subtitle={`30 kun davomida saqlanadi · ${(hisobotlarTarixi || []).length} ta`} />}
      >

        {((hisobotlarTarixi || []).length > 0 || Object.keys(oylikArxiv || {}).length > 0) && <StatistikaM hisobotlar={hisobotlarTarixi || BOSH} nonlar={nonlar} arxiv={oylikArxiv} akkaunt={akkauntNomi} />}

        {(hisobotlarTarixi || []).length > 0 && (
          <>
            <View style={styles.secHead}>
              <Ionicons name="calendar-outline" size={13} color={C.qizilBelgi} />
              <Text style={styles.secTitle}>KUNLIK HISOBOTLAR</Text>
              <NaqshChiziq />
            </View>
            {(hisobotlarTarixi || []).length > 7 && <Qidiruv value={qidiruv} onChange={setQidiruv} placeholder="Sana yoki kun (masalan: juma, 12)" />}
          </>
        )}

        {(hisobotlarTarixi || []).length === 0 ? (
          <Card><Text style={styles.bosh}>Hali hisobot yo'q. Kunlik qop hisobi sahifasidagi "Kunni yakunlash"ni bossangiz, hisobot shu yerda paydo bo'ladi.</Text></Card>
        ) : korinadigan.length === 0 ? (
          <Text style={styles.topilmadi}>«{qidiruv.trim()}» bo'yicha hisobot topilmadi</Text>
        ) : (
          <Guruh alohida>{korinadigan.map((h) => {
            const tahlil = tahlillar.get(h.id) || kunTahlili(h, hisobotlarTarixi);
            const daromad = parseFloat(h.daromad) || 0;
            const ishchiHaq = parseFloat(h.ishchiHaq) || 0;
            const kunOxiri = daromad - ishchiHaq;
            return (
              <ExpandableCard
                key={h.id}
                ichki
                header={
                  <View style={styles.mHead}>
                    <Text style={[styles.itemIsm, styles.flex1]} numberOfLines={2}>{sanaChiroyli(h.sana)}</Text>
                    {tahlil && (
                      <View style={[styles.belgi, tahlil.past ? styles.belgiPast : styles.belgiYaxshi]}>
                        <Ionicons name={tahlil.past ? "trending-down" : "trending-up"} size={11} color={tahlil.past ? C.red : C.accent} />
                        <Text style={[styles.belgiTxt, { color: tahlil.past ? C.red : C.accent }]}>{tahlil.foiz > 0 ? "+" : ""}{tahlil.foiz}%</Text>
                      </View>
                    )}
                    <Text style={[styles.itemSumma, { color: (h.sofFoyda || 0) >= 0 ? C.green : C.red }]} numberOfLines={1}>{formatSom(h.sofFoyda)}</Text>
                  </View>
                }
              >
                {tahlil && (
                  <View style={[styles.tahlil, tahlil.past && styles.tahlilPast]}>
                    <Text style={styles.tahlilBosh}>
                      Sof foyda o'rtachadan {Math.abs(tahlil.foiz)}% {tahlil.past ? "kam" : "ko'p"}
                    </Text>
                    <Text style={styles.tahlilMatn}>
                      {tahlil.sabablar.length ? `Ehtimoliy sabab: ${tahlil.sabablar.join("; ")}.` : "Aniq sabab topilmadi — narxlar yoki qoldiqni tekshiring."}
                    </Text>
                  </View>
                )}
                <View style={styles.histWrap}>
                  {(h.nonlarSnapshot || nonlar).map((n) => {
                    const oz = n.ozIshlab !== false;
                    const q = oz ? (parseInt((h.ozIshlabQoplar || {})[n.id]) || 0) : (parseInt((h.tashqariSonlar || {})[n.id]) || 0);
                    if (q <= 0) return null;
                    return (
                      <View key={n.id} style={styles.histRow}>
                        <Text style={styles.histNom} numberOfLines={1}>{n.nom}</Text>
                        <Text style={styles.histVal}>{q} {oz ? "qop" : "dona"}</Text>
                      </View>
                    );
                  })}
                  <View style={styles.histDiv} />
                  <View style={styles.histRow}><Text style={styles.histNom}>Daromad</Text><Text style={styles.histVal}>{formatSom(daromad)} so'm</Text></View>
                  <View style={styles.histRow}><Text style={styles.histNom}>Ishchi haqi</Text><Text style={styles.histVal}>{formatSom(ishchiHaq)} so'm</Text></View>
                  {(h.ishchiHaqlari || []).filter((w) => !w.restoran).map((w) => (
                    <View key={w.id} style={styles.histSubRow}>
                      <Text style={styles.histSubNom} numberOfLines={1}>· {w.ism}{w.brak > 0 ? ` (brak −${formatSom(w.brak)})` : ""}</Text>
                      <Text style={styles.histSubVal}>{formatSom(w.net)} so'm</Text>
                    </View>
                  ))}
                  <View style={styles.histRow}><Text style={styles.histNom}>Ishlab / sotilgan</Text><Text style={styles.histVal}>{h.jamiNon || 0} / {h.sotilganNon || 0} dona</Text></View>

                  {/* KUN OXIRI — alohida ajratilgan muhim qator (Daromad − Ishchi haqi) */}
                  <View style={styles.kunOxiriBox}>
                    <View style={styles.histRow}>
                      <Text style={styles.kunOxiriLbl}>Kun oxiri</Text>
                      <Text style={[styles.kunOxiriVal, { color: kunOxiri >= 0 ? C.accent : C.red }]}>{formatSom(kunOxiri)} so'm</Text>
                    </View>
                    <Text style={styles.kunOxiriHint}>Kunlik aylanma − ishchilar haqi (qo'shimcha xarajatdan oldin)</Text>
                  </View>

                  <View style={styles.histRow}><Text style={styles.histNomB}>Sof foyda</Text><Text style={styles.histValB}>{formatSom(h.sofFoyda)} so'm</Text></View>
                  {h.restoran && (
                    <>
                      <View style={styles.histDiv} />
                      <View style={styles.histRow}><Text style={styles.histNom}>Restoran tushumi · {h.restoran.chekSoni} chek</Text><Text style={styles.histVal}>{formatSom(h.restoran.tushum)} so'm</Text></View>
                      <View style={styles.histRow}><Text style={styles.histNomB}>Restoran sof foydasi</Text><Text style={styles.histValB}>{formatSom(h.restoran.sofFoyda)} so'm</Text></View>
                    </>
                  )}
                </View>
                <View style={styles.actions}>
                  <Pressable accessibilityLabel={`${h.sana}: PDF ulashish`} onPress={() => pdf(h)} hitSlop={6} style={styles.actBtn}>
                    <Ionicons name="document-outline" size={16} color={C.accent} />
                    <Text style={[styles.actTxt, { color: C.accent }]}> PDF</Text>
                  </Pressable>
                  <View style={styles.flex1} />
                  <Pressable accessibilityLabel="O'chirish" onPress={() => ochirHisobot(h.id)} hitSlop={6} style={styles.actBtn}>
                    <Ionicons name="trash-outline" size={16} color={C.red} />
                    <Text style={[styles.actTxt, { color: C.red }]}> O'chirish</Text>
                  </Pressable>
                </View>
              </ExpandableCard>
            );
          })}</Guruh>
        )}
      </ScrollBox>
    </SafeAreaView>
  );
}

const styles = temaStil(() => StyleSheet.create({
  belgi:    { flexDirection: "row", alignItems: "center", gap: 3, paddingVertical: 2, paddingHorizontal: 7, borderRadius: R.pill, marginRight: S[2] },
  belgiPast:{ backgroundColor: C.red + "14" },
  belgiYaxshi:{ backgroundColor: C.bugdoy },
  belgiTxt: { fontSize: 11, fontWeight: "800" },
  tahlil:   { backgroundColor: C.bugdoy, borderRadius: R.sm, padding: S[3], marginBottom: S[3] },
  tahlilPast:{ backgroundColor: C.red + "0D" },
  tahlilBosh:{ fontSize: T.sm, fontWeight: "800", color: C.text },
  tahlilMatn:{ fontSize: T.xs, color: C.sub, marginTop: 3, lineHeight: 17 },
  safe:     { flex: 1, backgroundColor: C.brand },
  scroll:   { padding: S[5], paddingBottom: S[8] },
  flex1:    { flex: 1 },
  bosh:     { fontSize: T.sm, color: C.muted },
  topilmadi:{ fontSize: T.sm, color: C.muted, textAlign: "center", paddingVertical: S[5] },
  secHead:  { flexDirection: "row", alignItems: "center", gap: 6, marginTop: S[2], marginBottom: S[3] },
  secTitle: { fontSize: T.xs, color: C.sub, fontWeight: "700", letterSpacing: 1, flexShrink: 1 },

  item:     { marginBottom: S[3] },
  mHead:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: S[2] },
  itemIsm:  { fontSize: T.md, fontWeight: "700", color: C.text },
  itemSumma:{ fontSize: T.md, fontWeight: "800", marginLeft: S[2] },

  histWrap: { paddingTop: S[1] },
  histRow:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 5 },
  histNom:  { fontSize: T.sm, color: C.sub, flex: 1 },
  histVal:  { fontSize: T.sm, color: C.text, fontWeight: "700", marginLeft: S[2] },
  histNomB: { fontSize: T.md, color: C.text, fontWeight: "800", flex: 1 },
  histValB: { fontSize: T.md, color: C.green, fontWeight: "800", marginLeft: S[2] },
  histSubRow:{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 3, paddingLeft: S[3] },
  histSubNom:{ fontSize: T.xs, color: C.muted, flex: 1 },
  histSubVal:{ fontSize: T.xs, color: C.sub, fontWeight: "600", marginLeft: S[2] },
  histDiv:  { height: 1, backgroundColor: C.borderSoft, marginVertical: S[2] },

  // Kun oxiri — alohida ajralib turuvchi box
  kunOxiriBox: { marginTop: S[3], marginBottom: S[2], backgroundColor: C.bugdoy, borderWidth: 1, borderColor: C.bugdoyChiziq, borderRadius: R.md, paddingVertical: S[2], paddingHorizontal: S[3] },
  kunOxiriLbl: { fontSize: T.sm, color: C.text, fontWeight: "800", flex: 1 },
  kunOxiriVal: { fontSize: T.md, fontWeight: "800", marginLeft: S[2] },
  kunOxiriHint:{ fontSize: 10, color: C.muted, marginTop: 2, fontStyle: "italic" },

  actions:  { flexDirection: "row", alignItems: "center", gap: S[4], marginTop: S[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.borderSoft, paddingTop: S[3] },
  actBtn:   { flexDirection: "row", alignItems: "center" },
  actTxt:   { fontSize: T.sm, fontWeight: "700" },
}));
