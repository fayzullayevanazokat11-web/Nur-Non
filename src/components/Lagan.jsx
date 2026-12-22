// Rishton lagani naqshi — to'q yashil rangli tepa qismning o'ng chetida, yarmi ekrandan tashqarida turadi.
// Suzuvchi bar va uning ostidagi sarlavha naqshni aynan bir joyga chizadi: scroll boshida ikkalasi bitta butun
// lagan bo'lib ko'rinadi. `tepa` — ota elementning tepasi status bar chizig'idan qancha yuqorida ekani.
import { Image, StyleSheet } from "react-native";

const LAGAN = require("../../assets/lagan.png");
const OLCHAM = 204;

export function Lagan({ tepa = 0 }) {
  return <Image source={LAGAN} accessible={false} style={[styles.lagan, { top: tepa + 6 }]} resizeMode="contain" />;
}

const styles = StyleSheet.create({
  lagan: { position: "absolute", right: -74, width: OLCHAM, height: OLCHAM },
});
