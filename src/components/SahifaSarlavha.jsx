// Yagona sahifa tepasi — barcha bo'limlarda bir xil: chetdan chetgacha za'faron rang, pastki burchaklari yumaloq,
// o'ng chetida Rishton lagani. ScrollBox'ning `sarlavha` qismiga beriladi (kontent bilan birga suriladi).
//   (←)  EYEBROW            ← yumaloq oq orqaga tugmasi — faqat ichki sahifalarda
//        Sarlavha
//        katta qiymat       ← ixtiyoriy (masalan, jami qarz)
//        izoh
// Bo'lim (tab) sahifalarida tepasida suzuvchi bar turadi — uning ostidan boshlanib, bitta butun ko'rinadi.
import { useContext } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Lagan } from "./Lagan";
import { DevorNaqsh, Sozlar, useJoylar } from "./DevorNaqsh";
import { Hoshiya, HOSHIYA_H } from "./Naqsh";
import { TepaJoy } from "./ScrollBox";
import { C, T, S, temaStil } from "../theme";

const orqagaQayt = () => (router.canGoBack() ? router.back() : router.replace("/"));

export function SahifaSarlavha({ eyebrow, title, qiymat, birlik, subtitle, orqaga = true }) {
  const tepaJoy = useContext(TepaJoy);
  const { qayd, joylar } = useJoylar();
  return (
    <View style={styles.wrap}>
      {/* Suzuvchi bar shu joyni yopib turadi (barning o'z naqshi bor) — naqsh undan pastda boshlanadi */}
      <View style={{ height: tepaJoy }} />
      <View style={[styles.ich, { paddingTop: tepaJoy > 0 ? 2 : S[3] }]}>
      <DevorNaqsh joylar={joylar} pastki={HOSHIYA_H} />
      <Lagan tepa={-tepaJoy} />
      {orqaga ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Orqaga" onPress={orqagaQayt} onLayout={qayd("orqaga", { doira: true })} sezgiTuri="otish" hitSlop={10} style={styles.orqaga}>
          <Ionicons name="arrow-back" size={22} color={C.onQizil} />
        </Pressable>
      ) : null}
      <View style={styles.matn} onLayout={qayd("matn", { guruh: true })}>
        {eyebrow ? <Text style={styles.eyebrow} onLayout={qayd("eyebrow", { ota: "matn" })}>{String(eyebrow).toUpperCase()}</Text> : null}
        <Sozlar matn={title} style={qiymat != null ? styles.titleKichik : styles.title} tashqi={styles.titleTepa} qayd={qayd} kalit="title" ota="matn" />
        {qiymat != null ? (
          <Text style={styles.qiymat} onLayout={qayd("qiymat", { ota: "matn" })} numberOfLines={1} adjustsFontSizeToFit>
            {qiymat}{birlik ? <Text style={styles.birlik}> {birlik}</Text> : null}
          </Text>
        ) : null}
        {subtitle ? <Sozlar matn={subtitle} style={styles.subtitle} tashqi={styles.subtitleTepa} qayd={qayd} kalit="subtitle" ota="matn" /> : null}
      </View>
      </View>
      <Hoshiya />
    </View>
  );
}

const styles = temaStil(() => StyleSheet.create({
  wrap:     { backgroundColor: C.brand, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: "hidden" },
  ich:      { paddingHorizontal: S[5], paddingBottom: S[5] + HOSHIYA_H },
  orqaga:   { width: 44, height: 44, borderRadius: 22, backgroundColor: C.qizil, alignItems: "center", justifyContent: "center", marginBottom: S[4] },
  matn:     { marginRight: 124 }, // naqsh ustiga yozuv chiqmaydi
  eyebrow:  { fontSize: 11, color: C.brandQizil, fontWeight: "700", letterSpacing: 1.2, alignSelf: "flex-start" },
  title:    { fontSize: T.xl, lineHeight: 34, color: C.onBrand, fontWeight: "800", letterSpacing: -0.4 },
  titleKichik:{ fontSize: T.md, color: C.onBrand, fontWeight: "600" },
  titleTepa:{ marginTop: 4 },
  qiymat:   { fontSize: 30, color: C.onBrand, fontWeight: "800", letterSpacing: -0.6, marginTop: 4, alignSelf: "flex-start" },
  birlik:   { fontSize: T.md, color: C.onBrandSub, fontWeight: "600" },
  subtitle: { fontSize: T.sm, lineHeight: 18, color: C.onBrandSub, fontWeight: "500" },
  subtitleTepa:{ marginTop: 5 },
}));
