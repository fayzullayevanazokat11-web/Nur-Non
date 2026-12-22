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
import { Hoshiya, HOSHIYA_H } from "./Naqsh";
import { TepaJoy } from "./ScrollBox";
import { C, T, S, temaStil } from "../theme";

const orqagaQayt = () => (router.canGoBack() ? router.back() : router.replace("/"));

export function SahifaSarlavha({ eyebrow, title, qiymat, birlik, subtitle, orqaga = true }) {
  const tepaJoy = useContext(TepaJoy);
  return (
    <View style={[styles.wrap, { paddingTop: tepaJoy > 0 ? tepaJoy + 2 : S[3] }]}>
      <Lagan />
      <Hoshiya />
      {orqaga ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Orqaga" onPress={orqagaQayt} sezgiTuri="otish" hitSlop={10} style={styles.orqaga}>
          <Ionicons name="arrow-back" size={22} color={C.onQizil} />
        </Pressable>
      ) : null}
      <View style={styles.matn}>
        {eyebrow ? <Text style={styles.eyebrow}>{String(eyebrow).toUpperCase()}</Text> : null}
        <Text style={qiymat != null ? styles.titleKichik : styles.title}>{title}</Text>
        {qiymat != null ? (
          <Text style={styles.qiymat} numberOfLines={1} adjustsFontSizeToFit>
            {qiymat}{birlik ? <Text style={styles.birlik}> {birlik}</Text> : null}
          </Text>
        ) : null}
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = temaStil(() => StyleSheet.create({
  wrap:     { backgroundColor: C.brand, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, paddingHorizontal: S[5], paddingBottom: S[5] + HOSHIYA_H, overflow: "hidden", minHeight: 156 },
  orqaga:   { width: 44, height: 44, borderRadius: 22, backgroundColor: C.qizil, alignItems: "center", justifyContent: "center", marginBottom: S[4] },
  matn:     { marginRight: 124 }, // naqsh ustiga yozuv chiqmaydi
  eyebrow:  { fontSize: 11, color: C.brandQizil, fontWeight: "700", letterSpacing: 1.2 },
  title:    { fontSize: T.xl, lineHeight: 34, color: C.onBrand, fontWeight: "800", letterSpacing: -0.4, marginTop: 4 },
  titleKichik:{ fontSize: T.md, color: C.onBrand, fontWeight: "600", marginTop: 4 },
  qiymat:   { fontSize: 30, color: C.onBrand, fontWeight: "800", letterSpacing: -0.6, marginTop: 4 },
  birlik:   { fontSize: T.md, color: C.onBrandSub, fontWeight: "600" },
  subtitle: { fontSize: T.sm, lineHeight: 18, color: C.onBrandSub, fontWeight: "500", marginTop: 5 },
}));
