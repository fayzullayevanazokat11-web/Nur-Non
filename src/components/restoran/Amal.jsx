// Ro'yxat kartasi ichidagi kichik amal tugmasi (Tahrirlash / O'chirish)
import { Pressable, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../../theme";
import { umumiy as u } from "./uslub";

export function Amal({ nom, icon, xavfli, onPress, label }) {
  const rang = xavfli ? C.red : C.accent;
  return (
    <Pressable accessibilityLabel={label || nom} onPress={onPress} hitSlop={6} style={u.act}>
      <Ionicons name={icon} size={16} color={rang} />
      <Text style={[u.actTxt, { color: rang }]}> {nom}</Text>
    </Pressable>
  );
}
