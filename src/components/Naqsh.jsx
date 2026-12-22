// Milliy naqshlar — hammasi tayyor (oldindan chizilgan) rasm, rangi mavzudan olinadi (tintColor).
// Hech biri bosilmaydi, animatsiya qilinmaydi va ekran o'qigichda aytilmaydi — faqat bezak.
//   <NaqshFon />       — sahifa foni: juda och anor va gul naqshi (matn o'qilishiga xalaqit bermaydi)
//   <Hoshiya />        — rangli bodom naqshli lenta (tepa qismning pastki cheti)
//   <NaqshChiziq />    — bo'lim sarlavhasi yonidagi novda (bo'sh joyni to'ldiradi)
//   <Burchak />        — karta burchagidan ko'rinib turgan lagan bo'lagi
//   <Gulchambar />     — ikonka atrofidagi barglar
//   <NaqshYakun />     — sahifa oxiridagi bezak
import { View, Image, StyleSheet, useWindowDimensions } from "react-native";
import { C, S, temaQorongi } from "../theme";

const FON = require("../../assets/naqsh-fon.png");
const GUL = require("../../assets/naqsh-gul.png");
const GULCHAMBAR = require("../../assets/naqsh-gulchambar.png");
const CHIZIQ = require("../../assets/naqsh-chiziq.png");
const HOSHIYA = require("../../assets/naqsh-hoshiya.png");
const YAKUN = require("../../assets/naqsh-yakun.png");

const PLITKA = 240;     // fon rasmi 240×240 — chetlari bir-biriga ulanadi
const LENTA = 420;      // hoshiya bo'lagining eni
export const HOSHIYA_H = 14;

const bezak = { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" };
const Rasm = ({ manba, style }) => <Image source={manba} accessible={false} fadeDuration={0} resizeMode="stretch" style={style} />;

export function NaqshFon({ rang, kuch }) {
  const { width, height } = useWindowDimensions();
  const soni = Math.ceil(width / PLITKA) * Math.ceil(height / PLITKA);
  const uslub = { width: PLITKA, height: PLITKA, tintColor: rang || C.naqsh };
  return (
    <View {...bezak} style={[StyleSheet.absoluteFill, styles.kes, { opacity: kuch ?? (temaQorongi() ? 0.2 : 0.32) }]}>
      <View style={[styles.tor, { width: Math.ceil(width / PLITKA) * PLITKA }]}>
        {Array.from({ length: soni }, (_, i) => <Rasm key={i} manba={FON} style={uslub} />)}
      </View>
    </View>
  );
}

export function Hoshiya({ style }) {
  const { width } = useWindowDimensions();
  return (
    <View {...bezak} style={[styles.hoshiya, style]}>
      {Array.from({ length: Math.ceil(width / LENTA) }, (_, i) => <Rasm key={i} manba={HOSHIYA} style={styles.lenta} />)}
    </View>
  );
}

export function NaqshChiziq({ rang }) {
  return (
    <View {...bezak} style={styles.chiziq}>
      <Rasm manba={CHIZIQ} style={[styles.chiziqRasm, { tintColor: rang || C.qizilBelgi }]} />
    </View>
  );
}

// Karta ichida birinchi bola bo'lib turadi; `radius` — kartaning burchak radiusi
export function Burchak({ olcham = 130, radius = 0, rang, kuch = 0.42, joy }) {
  return (
    <View {...bezak} style={[StyleSheet.absoluteFill, styles.kes, { borderRadius: radius }]}>
      <Rasm
        manba={GUL}
        style={[styles.burchak, { width: olcham, height: olcham, right: -olcham * 0.32, bottom: -olcham * 0.38, tintColor: rang || C.naqsh, opacity: kuch }, joy]}
      />
    </View>
  );
}

// Ota element (ikonka doirasi) markazida turadi: `olcham` — barglar halqasining diametri, `ota` — doira o'lchami
export function Gulchambar({ olcham, ota, rang, kuch = 1 }) {
  const chet = (ota - olcham) / 2;
  return (
    <View {...bezak} style={[styles.burchak, { left: chet, top: chet, width: olcham, height: olcham }]}>
      <Rasm manba={GULCHAMBAR} style={{ width: olcham, height: olcham, tintColor: rang || C.qizilBelgi, opacity: kuch }} />
    </View>
  );
}

export function NaqshYakun({ style }) {
  return (
    <View {...bezak} style={[styles.yakun, style]}>
      <Rasm manba={YAKUN} style={[styles.yakunRasm, { tintColor: C.qizilBelgi }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  kes:       { overflow: "hidden" },
  tor:       { flexDirection: "row", flexWrap: "wrap" },
  hoshiya:   { position: "absolute", left: 0, right: 0, bottom: 0, height: HOSHIYA_H, flexDirection: "row", overflow: "hidden" },
  lenta:     { width: LENTA, height: HOSHIYA_H },
  chiziq:    { flex: 1, minWidth: 0, height: 12, overflow: "hidden", marginLeft: 4, opacity: 0.8 },
  chiziqRasm:{ width: 640, height: 12 },
  burchak:   { position: "absolute" },
  yakun:     { alignItems: "center", marginTop: S[4], marginBottom: S[2], opacity: 0.9 },
  yakunRasm: { width: 200, height: 32 },
});
