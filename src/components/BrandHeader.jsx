// Brend bari — asosiy bo'limlar tepasida doim turadi: oq yumaloq menyu tugmasi, nonvoyxona (profil) nomi
// (kiritilmagan bo'lsa "Nur-Non") va ostida joriy sana-vaqt (har 30s yangilanadi). Foni — za'faron rang va lagan naqshi;
// ostidagi sahifa sarlavhasi (SahifaSarlavha) bilan bitta butun ko'rinadi, scroll qilinganda ixcham bar bo'lib qoladi.
// Butun bar bosilganda menyu (Akkaunt, Tarixdagilar, PDFlar, yozuv, dizayn...) ochiladi/yopiladi.
import { tikMs, useRejim, TEZLIKLAR, tezlikQoy } from "../store/rejim";
import { sezgi } from "../logic/sezgi";
import { useEffect, useRef, useState } from "react";
import { Animated, View, Text, Pressable, StyleSheet } from "react-native";
import { BOS_KIRISH, BOS_QAYTISH } from "../logic/fizika";
import { Lagan } from "./Lagan";
import { DevorNaqsh, useJoylar } from "./DevorNaqsh";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store/AppData";
import { ishKuni } from "../logic/hisob";
import { C, T, S, R, temaStil } from "../theme";

const OYLAR = ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"];
const ikki = (n) => String(n).padStart(2, "0");

// Sana — ISH KUNI (tunda 03:00 gacha hali kechagi kun), soat — haqiqiy vaqt
function hozir() {
  const d = new Date();
  const k = ishKuni();
  return {
    sana: `${ikki(k.getDate())} ${OYLAR[k.getMonth()]}`,
    vaqt: `${ikki(d.getHours())}:${ikki(d.getMinutes())}`,
  };
}

// Uzun nonvoyxona nomi to'liq sig'ishi uchun shrift kichrayadi
const nomShrift = (nom) => (nom.length <= 10 ? null : nom.length <= 14 ? { fontSize: 21 } : nom.length <= 18 ? { fontSize: 18 } : { fontSize: 16 });

export function BrandHeader({ onLogo, menuOchiq = false, tepa = 0 }) {
  const { akkauntNomi } = useApp();
  const nom = (akkauntNomi || "").trim() || "Nur-Non";
  const { rejim, tezlik } = useRejim();
  const test = rejim === "test";
  const tezlikNomi = (TEZLIKLAR.find((x) => x.k === tezlik) || {}).nom || `${tezlik}×`;
  const tezlikAlmash = () => {
    const i = TEZLIKLAR.findIndex((x) => x.k === tezlik);
    tezlikQoy(TEZLIKLAR[(i + 1) % TEZLIKLAR.length].k);
    sezgi("bos");
    setTimeout(() => setT(hozir()), 50);
  };
  const [t, setT] = useState(hozir());
  useEffect(() => {
    // 30s (test rejimida — har soniya); ko'rinadigan matn o'zgarmasa qayta chizilmaydi
    const id = setInterval(() => setT((p) => { const n = hozir(); return JSON.stringify(p) === JSON.stringify(n) ? p : n; }), tikMs(30000));
    return () => clearInterval(id);
  }, []);

  const { qayd, joylar } = useJoylar();

  // Bosilganda faqat yumaloq tugma prujina bilan kichrayadi — butun bar qimirlamaydi
  const bos = useRef(new Animated.Value(1)).current;
  const prujina = (to, cfg) => Animated.spring(bos, { toValue: to, ...cfg, useNativeDriver: true }).start();

  return (
    <Pressable
      accessibilityLabel="Menyu"
      accessibilityRole="button"
      accessibilityState={{ expanded: menuOchiq }}
      onPress={onLogo}
      disabled={!onLogo}
      animatsiya={false}
      onPressIn={() => prujina(0.9, BOS_KIRISH)}
      onPressOut={() => prujina(1, BOS_QAYTISH)}
      style={[styles.bar, { paddingTop: tepa + 8 }]}
    >
      <DevorNaqsh joylar={joylar} pastdan />
      <Lagan tepa={tepa} />
      <Animated.View onLayout={qayd("menyu", { doira: true })} style={[styles.menyu, { transform: [{ scale: bos }] }]}>
        <Ionicons name={menuOchiq ? "close" : "menu"} size={24} color={C.onQizil} />
      </Animated.View>
      <View style={styles.flex1} onLayout={qayd("matn", { guruh: true })}>
        <Text onLayout={qayd("nom", { ota: "matn" })} style={[styles.title, nomShrift(nom)]} numberOfLines={1} adjustsFontSizeToFit>{nom}</Text>
        <Text onLayout={qayd("sana", { ota: "matn", osadi: true })} style={styles.sub} numberOfLines={1}>{t.sana} · {t.vaqt}</Text>
      </View>
      {test && (
        // Test maydoni belgisi (asl tizim bilan adashtirmaslik uchun) va vaqt tezligi tugmasi:
        // bosilganda 1× → 60× → Ultra → 1×
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Soat — vaqt tezligini almashtirish (hozir ${tezlikNomi})`}
          onPress={tezlikAlmash}
          onLayout={qayd("test")}
          hitSlop={6}
          style={styles.test}
        >
          <Text style={styles.testTxt}>TEST</Text>
          <View style={styles.tezlikQator}>
            <Ionicons name={tezlik > 1 ? "play-forward" : "play"} size={10} color={C.brand} />
            <Text style={styles.tezlikTxt}>{tezlikNomi}</Text>
          </View>
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = temaStil(() => StyleSheet.create({
  bar: {
    flexDirection: "row", alignItems: "center", gap: S[3], backgroundColor: C.brand,
    paddingBottom: 12, paddingLeft: S[5], paddingRight: 124,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: "hidden",
  },
  menyu: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.qizil, alignItems: "center", justifyContent: "center" },
  flex1: { flex: 1 },
  title: { fontSize: 23, fontWeight: "800", color: C.onBrand, letterSpacing: -0.3, alignSelf: "flex-start" },
  sub:   { alignSelf: "flex-start", fontSize: T.sm, color: C.onBrandSub, fontWeight: "500", marginTop: 1 },
  test:  { alignItems: "center", backgroundColor: C.onBrand, borderRadius: R.sm, paddingVertical: 5, paddingHorizontal: 9 },
  testTxt: { fontSize: 11, fontWeight: "800", color: C.brand, letterSpacing: 0.6 },
  tezlikQator: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 1 },
  tezlikTxt: { fontSize: 10, fontWeight: "700", color: C.brand },
}));
