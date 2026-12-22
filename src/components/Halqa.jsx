// Aylana ko'rsatkich (0..1) — faqat View'lardan: ikki yarim doira o'z yarmi ichida buriladi (qo'shimcha modul yo'q).
import { View, StyleSheet } from "react-native";

export function Halqa({ ulush = 0, olcham = 44, qalin = 4, rang, iz, children }) {
  const u = Math.max(0, Math.min(1, ulush));
  const yarim = (tomon, burchak) => (
    <View style={[styles.yarim, { width: olcham / 2, height: olcham }, tomon === "ong" ? { right: 0 } : { left: 0 }]}>
      <View
        style={{
          position: "absolute", top: 0, [tomon === "ong" ? "right" : "left"]: 0, width: olcham, height: olcham,
          borderRadius: olcham / 2, borderWidth: qalin, borderColor: "transparent",
          borderTopColor: rang, [tomon === "ong" ? "borderRightColor" : "borderLeftColor"]: rang,
          transform: [{ rotate: `${burchak}deg` }],
        }}
      />
    </View>
  );
  return (
    <View style={{ width: olcham, height: olcham, alignItems: "center", justifyContent: "center" }}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: olcham / 2, borderWidth: qalin, borderColor: iz }]} />
      {u > 0 && yarim("ong", -135 + Math.min(u, 0.5) * 360)}
      {u > 0.5 && yarim("chap", u * 360 - 405)}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  yarim: { position: "absolute", top: 0, overflow: "hidden" },
});
