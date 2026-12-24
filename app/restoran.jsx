// Restoran boshqaruvi: Zal (stollar, cheklar), Menyu (taom, narx, retsept), Chiqim (non, xarajat), Hisob (kunlik natija).
// Raqamlari umumiy tizimga bog'langan — qoidalar logic/restoran.js boshida yozilgan.
import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, LayoutAnimation } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";

import { useApp } from "../src/store/AppData";
import { useNovvoyxonaHisobi, useRestoranHisobi } from "../src/store/useBugungiHisob";
import { ScrollBox } from "../src/components/ScrollBox";
import { SahifaSarlavha } from "../src/components/SahifaSarlavha";
import { YakunIzoh } from "../src/components/YakunIzoh";
import { Zal } from "../src/components/restoran/Zal";
import { Menyu } from "../src/components/restoran/Menyu";
import { Chiqim } from "../src/components/restoran/Chiqim";
import { Hisob } from "../src/components/restoran/Hisob";
import { formatSom } from "../src/logic/hisob";
import { C, T, S, R, temaStil } from "../src/theme";

const BOLIMLAR = [
  { k: "zal",    nom: "Zal",    icon: "grid-outline" },
  { k: "menyu",  nom: "Menyu",  icon: "fast-food-outline" },
  { k: "chiqim", nom: "Chiqim", icon: "wallet-outline" },
  { k: "hisob",  nom: "Hisob",  icon: "calculator-outline" },
];

export default function Restoran() {
  const { bolim: boshBolim } = useLocalSearchParams();
  const { kunYakunlangan } = useApp();
  const r = useRestoranHisobi();
  const novvoyxona = useNovvoyxonaHisobi();
  const [bolim, setBolim] = useState("zal");
  useEffect(() => { if (BOLIMLAR.some((x) => x.k === boshBolim)) setBolim(boshBolim); }, [boshBolim]);
  const scrollRef = useRef(null);
  const tanla = (k) => {
    if (k === bolim) return;
    LayoutAnimation.configureNext(LayoutAnimation.create(200, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
    setBolim(k);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollBox ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled"
        sarlavha={<SahifaSarlavha eyebrow="RESTORAN" title={kunYakunlangan ? "Ertangi tushum" : "Bugungi tushum"} qiymat={formatSom(r.tushum)} birlik="so'm" subtitle={r.faol ? `${r.chekSoni} chek · sof foyda ${formatSom(r.sofFoyda)}` : "Hali savdo yo'q"} />}
      >
        <YakunIzoh />
        <View style={styles.segment}>
          {BOLIMLAR.map((x) => {
            const faol = bolim === x.k;
            return (
              <Pressable key={x.k} accessibilityLabel={`Restoran: ${x.nom}`} accessibilityState={{ selected: faol }} onPress={() => tanla(x.k)} style={[styles.seg, faol && styles.segFaol]}>
                <Ionicons name={x.icon} size={17} color={faol ? C.onSariq : C.sub} />
                <Text style={[styles.segTxt, faol && styles.segTxtFaol]} numberOfLines={1}>{x.nom}</Text>
              </Pressable>
            );
          })}
        </View>
        {bolim === "zal" ? <Zal onMenyu={() => tanla("menyu")} />
          : bolim === "menyu" ? <Menyu tepaga={() => scrollRef.current?.scrollToTop?.(true)} />
          : bolim === "chiqim" ? <Chiqim />
          : <Hisob r={r} novvoyxona={novvoyxona.sofFoyda} />}
      </ScrollBox>
    </SafeAreaView>
  );
}

const styles = temaStil(() => StyleSheet.create({
  safe:     { flex: 1, backgroundColor: C.brand },
  scroll:   { padding: S[5], paddingBottom: S[8] },
  segment:  { flexDirection: "row", gap: 4, padding: 4, borderRadius: R.lg, backgroundColor: C.card, borderWidth: 1, borderColor: C.borderSoft, marginBottom: S[5] },
  seg:      { flex: 1, alignItems: "center", gap: 3, paddingVertical: 9, borderRadius: R.lg - 4 },
  segFaol:  { backgroundColor: C.sariq },
  segTxt:   { fontSize: T.xs, fontWeight: "700", color: C.sub },
  segTxtFaol:{ color: C.onSariq },
}));
