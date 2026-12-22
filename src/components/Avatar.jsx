// Ism avatari — bosh harflar rangli doirada; rang ismga bog'liq (bitta odamda doim bir xil).
import { View, Text, StyleSheet } from "react-native";
import { doira, temaStil } from "../theme";

function initials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const TURLAR = ["gisht", "yashil", "sariq", "bugdoy"];
const turi = (n = "") => TURLAR[[...String(n)].reduce((s, c) => s + c.charCodeAt(0), 0) % TURLAR.length];

export function Avatar({ name, size = 44 }) {
  const [fon, rang] = doira(turi(name));
  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: size / 2, backgroundColor: fon }]}>
      <Text style={[styles.txt, { color: rang, fontSize: size > 42 ? 16 : 14 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = temaStil(() => StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  txt:  { fontWeight: "800", letterSpacing: 0.3 },
}));
