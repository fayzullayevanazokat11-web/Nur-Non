// Ochilish ekrani — za'faron fonda to'q "Non" logosi, pastda Rishton lagani. ~2.2s.
import { useEffect, useRef } from "react";
import { View, Text, Image, Animated, StyleSheet } from "react-native";
import { DevorNaqsh, useJoylar } from "./DevorNaqsh";
import { C, temaStil } from "../theme";

const LOGO = require("../../assets/logo-belgi.png");
const LAGAN = require("../../assets/lagan.png");

export function Splash({ onDone }) {
  const op = useRef(new Animated.Value(0)).current;
  const sc = useRef(new Animated.Value(0.92)).current;

  const { qayd, joylar } = useJoylar();

  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.spring(sc, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(() => {
      Animated.timing(op, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => onDone && onDone());
    }, 2200);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={styles.wrap}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: op }]}>
        <DevorNaqsh joylar={joylar} qadam={39} />
      </Animated.View>
      <Animated.View onLayout={qayd("logo", { pad: 10 })} style={[styles.markaz, { opacity: op, transform: [{ scale: sc }] }]}>
        <Image source={LOGO} style={styles.logo} resizeMode="contain" />
        <Text style={styles.sub}>Boshqaruv tizimi</Text>
      </Animated.View>
      <Animated.View style={[styles.lagan, { opacity: op }]}>
        <Image source={LAGAN} style={styles.laganRasm} resizeMode="contain" />
      </Animated.View>
    </View>
  );
}

const styles = temaStil(() => StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: C.brand,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    zIndex: 999,
  },
  markaz: { alignItems: "center", marginBottom: 120 },
  logo:   { width: 210, height: 77, tintColor: C.onBrand },
  sub:    { fontSize: 15, color: C.onBrandSub, marginTop: 14, letterSpacing: 1.2, fontWeight: "600" },
  lagan:  { position: "absolute", bottom: -170, alignSelf: "center" },
  laganRasm: { width: 340, height: 340 },
}));
