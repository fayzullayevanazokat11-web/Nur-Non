// Restoran moliyaviy xulosasi — Kunlik qop hisobi, yakunlangan kun hisoboti va Restoran sahifasida bir xil ko'rinadi.
// r — restoranKunlik() natijasi (yoki hisobotdagi nusxasi). novvoyxona berilsa — umumiy sof foyda ham chiqadi.
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "./Card";
import { formatSom } from "../logic/hisob";
import { C, T, S, temaStil } from "../theme";

const som = (x) => `${formatSom(x)} so'm`;

function Qator({ nom, qiymat, minus, ichki, qalin }) {
  const v = parseFloat(qiymat) || 0;
  return (
    <View style={styles.qator}>
      <Text style={[styles.nom, ichki && styles.ichki, qalin && styles.nomQalin]}>{nom}</Text>
      <Text style={[styles.qiymat, ichki && styles.ichkiQiymat, qalin && styles.qalin, (minus || v < 0) && { color: C.red }, qalin && v >= 0 && { color: C.green }]} numberOfLines={1}>
        {minus ? "− " : ""}{som(v)}
      </Text>
    </View>
  );
}

export function RestoranXulosa({ r, novvoyxona, sarlavha = "Restoran", style }) {
  const tolovlar = [["· naqd", r.naqd], ["· karta", r.karta], ["· qarzga", r.qarz]].filter(([, v]) => v > 0);
  const ayirmalar = [["Taomlar tannarxi", r.tannarx], ["Novvoyxonadan olingan non", r.nonXarajat], ["Restoran xodimlari haqi", r.ishchiHaq], ["Restoran xarajatlari", r.xarajatJami]].filter(([, v]) => v > 0);
  return (
    <Card style={style}>
      <View style={styles.bosh}>
        <Ionicons name="restaurant-outline" size={18} color={C.sub} />
        <Text style={styles.sarlavha}>{sarlavha}</Text>
        <Text style={styles.soni}>{r.chekSoni} chek</Text>
      </View>
      <Qator nom="Tushum" qiymat={r.tushum} />
      {tolovlar.map(([nom, v]) => <Qator key={nom} nom={nom} qiymat={v} ichki />)}
      {ayirmalar.map(([nom, v]) => <Qator key={nom} nom={nom} qiymat={v} minus />)}
      <View style={styles.chiziq} />
      <Qator nom="Restoran sof foydasi" qiymat={r.sofFoyda} qalin />
      {novvoyxona != null && (
        <>
          <Qator nom="Novvoyxona sof foydasi" qiymat={novvoyxona} />
          <View style={styles.chiziq} />
          <Qator nom="Umumiy sof foyda" qiymat={(parseFloat(novvoyxona) || 0) + r.sofFoyda} qalin />
        </>
      )}
    </Card>
  );
}

const styles = temaStil(() => StyleSheet.create({
  bosh:     { flexDirection: "row", alignItems: "center", gap: S[2], marginBottom: S[3] },
  sarlavha: { flex: 1, fontSize: T.md, fontWeight: "800", color: C.text },
  soni:     { fontSize: T.xs, fontWeight: "700", color: C.muted },
  qator:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: S[3], paddingVertical: 5 },
  nom:      { flex: 1, fontSize: T.sm, color: C.sub },
  ichki:    { paddingLeft: S[3], color: C.muted },
  nomQalin: { color: C.text, fontWeight: "700" },
  qiymat:   { fontSize: T.sm, fontWeight: "700", color: C.text },
  ichkiQiymat:{ fontWeight: "500", color: C.sub },
  qalin:    { fontSize: T.md, fontWeight: "800" },
  chiziq:   { height: StyleSheet.hairlineWidth, backgroundColor: C.border, marginVertical: S[2] },
}));
