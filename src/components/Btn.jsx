// Asosiy tugma — za'faron rangda, to'liq yumaloq (matni to'q); ikkilamchisi — chegarali.
// Pressable asosida. Bosilganda prujina bilan kichrayadi (native, barcha tugmalar bilan bir xil his).
// Yozuvi o'zgarsa (masalan "Saqlash" → "Saqlandi") — yangi holat yumshoq paydo bo'ladi.
import { useEffect, useRef } from "react";
import { Animated, Pressable, Text, Easing, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C, T, R, ANIM, temaStil } from "../theme";
import { BOS_KIRISH, BOS_QAYTISH } from "../logic/fizika";

export function Btn({
  children,
  onPress,
  color = C.sariq,
  textColor = C.onSariq,
  icon,
  disabled = false,
  secondary = false,
  ixcham = false, // yonma-yon ikki tugma: yozuv bir qatorga sig'sin
  full = true,
  style,
  sezgiTuri = "bos",
}) {
  const bg = disabled ? C.panel : secondary ? C.surface : color;
  const fg = disabled ? C.muted : secondary ? C.text : textColor;

  const v = useRef(new Animated.Value(0)).current;
  // Prujina (barcha tugmalar bilan bir xil his): bosilganda tez, qo'yilganda yengil "sakrab"
  const animate = (to) =>
    Animated.spring(v, { toValue: to, ...(to ? BOS_KIRISH : BOS_QAYTISH), useNativeDriver: true, restDisplacementThreshold: 0.001, restSpeedThreshold: 0.001 }).start();

  // Holat almashganda (yozuv yoki ikonka) — qisqa "pop"
  const holat = `${String(children)}|${icon || ""}`;
  const pop = useRef(new Animated.Value(1)).current;
  const birinchi = useRef(true);
  useEffect(() => {
    if (birinchi.current) { birinchi.current = false; return; }
    pop.setValue(0);
    Animated.timing(pop, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
  }, [holat]);

  // Animatsiya tugunlari bir marta quriladi (har renderda yangi tugun native grafni qayta ulamasin)
  const tugun = useRef(null);
  if (!tugun.current) {
    tugun.current = {
      scale: Animated.multiply(
        v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] }),
        pop.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] })
      ),
      // Shaffoflik faqat yozuv almashganda (pop); bosilganda o'zgarmaydi
      opacity: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
    };
  }
  const { scale, opacity } = tugun.current;

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      sezgiTuri={sezgiTuri}
      animatsiya={false}
      onPressIn={() => !disabled && animate(1)}
      onPressOut={() => !disabled && animate(0)}
      style={full ? styles.full : undefined}
    >
      <Animated.View
        needsOffscreenAlphaCompositing
        style={[
          styles.base,
          ixcham && styles.ixcham,
          {
            backgroundColor: bg,
            width: full ? "100%" : undefined,
            borderWidth: secondary ? 1 : 0,
            borderColor: C.border,
            opacity,
            transform: [{ scale }],
          },
          style,
        ]}
      >
        {icon ? <Ionicons name={icon} size={ixcham ? 16 : 18} color={fg} style={ixcham ? styles.iconIxcham : styles.icon} /> : null}
        <Text style={[styles.label, ixcham && styles.labelIxcham, { color: fg }]} numberOfLines={ixcham ? 1 : undefined} adjustsFontSizeToFit={ixcham}>{children}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = temaStil(() => StyleSheet.create({
  full: { width: "100%" },
  base: {
    flexDirection: "row",
    borderRadius: R.pill,
    paddingVertical: 15,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  ixcham: { paddingHorizontal: 10 },
  icon:  { marginRight: 8 },
  iconIxcham: { marginRight: 6 },
  label: { fontSize: T.md, fontWeight: "700", letterSpacing: 0.2, flexShrink: 1, textAlign: "center" },
  labelIxcham: { fontSize: 14, letterSpacing: 0 },
}));
