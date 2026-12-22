// Za'faron yuzalar uchun devor naqshi: bir rangli, bir xil takrorlanadigan sakkiz qirrali yulduzlar (koshin) — fondan
// biroz to'qroq, xolos. Asosiy bezak lagan bo'lib qoladi, naqsh u bilan bahslashmaydi. Yulduz yozuv yoki tugmaga
// tegsa — chizilmaydi, shuning uchun yozuv atrofi doim toza. Yozuvlar uzunligi har sahifada va har yozuvda
// (lotin/kirill) har xil — haqiqiy joyi onLayout bilan o'lchanadi.
//
//   const { qayd, joylar } = useJoylar();
//   <View onLayout={qayd("matn")}> <Text onLayout={qayd("nom", { ota: "matn" })}>..  — ota: ichma-ich turgan element
//   <DevorNaqsh joylar={joylar} />                                                  — birinchi bola bo'lib turadi
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";
import { C } from "../theme";

// Yozuv biroz o'zgarganda (masalan, soat) naqsh qimirlab ketmasin — joylar qadamlab yaxlitlanadi
const QADAM = 8;

export function useJoylar(kechikish = 0) {
  const xom = useRef({});        // kalit → { x, y, w, h, ota, sozlama }
  const faol = useRef(new Set()); // shu chizishda ishlatilgan kalitlar (yo'q bo'lgan so'zlar to'siq bo'lib qolmasin)
  const vaqt = useRef(null);
  const [joylar, setJoylar] = useState(null);
  faol.current = new Set();

  const yig = useCallback(() => {
    vaqt.current = null;
    const r = [];
    for (const k of faol.current) {
      const o = xom.current[k];
      if (!o) return; // hali hammasi o'lchanmagan
      if (o.guruh) continue;
      let { x, y } = o;
      for (let p = o.ota; p; p = xom.current[p]?.ota) { x += xom.current[p]?.x || 0; y += xom.current[p]?.y || 0; }
      if (o.doira) { r.push({ cx: Math.round(x + o.w / 2), cy: Math.round(y + o.h / 2), r: Math.round(o.w / 2) + 4 }); continue; }
      const x0 = Math.floor(x / 4) * 4;
      r.push({ x: x0, y: Math.round(y), w: Math.ceil((x + o.w - x0) / QADAM) * QADAM, h: Math.round(o.h), p: o.pad ?? 1 });
    }
    setJoylar((p) => (JSON.stringify(p) === JSON.stringify(r) ? p : r));
  }, []);
  const rejala = () => { if (vaqt.current) clearTimeout(vaqt.current); vaqt.current = setTimeout(yig, xom.current.tayyor ? kechikish : 0); };
  // Element yo'qolganda onLayout kelmaydi — har chizishdan keyin ham tekshiriladi
  const kalitlar = useRef("");
  useEffect(() => { const k = [...faol.current].join(); if (k !== kalitlar.current) { kalitlar.current = k; rejala(); } });
  useEffect(() => () => clearTimeout(vaqt.current), []);

  // sozlama: ota — ichida turgan element kaliti; guruh — o'zi to'siq emas; doira — yumaloq; pad — atrofidagi
  // bo'sh joy (dp); osadi — eni faqat kattalashadi (soat kabi tez-tez o'zgaradigan yozuv)
  const qayd = (kalit, sozlama) => {
    faol.current.add(kalit);
    return (e) => {
      const l = e.nativeEvent.layout, eski = xom.current[kalit];
      xom.current[kalit] = { x: l.x, y: l.y, w: sozlama?.osadi && eski ? Math.max(eski.w, l.width) : l.width, h: l.height, ...sozlama };
      rejala();
    };
  };
  return { qayd, joylar };
}

// So'zma-so'z satr: har so'z alohida o'lchanadi, qisqa satr yonidagi bo'sh joy ham naqsh bilan to'ladi
export function Sozlar({ matn, style, qayd, kalit, ota, pad, tashqi }) {
  const s = StyleSheet.flatten(style) || {};
  return (
    <View accessible accessibilityLabel={String(matn)} onLayout={qayd(kalit, { ota, guruh: true })} style={[styles.sozlar, { columnGap: (s.fontSize || 14) * 0.26 }, tashqi]}>
      {String(matn).split(/\s+/).filter(Boolean).map((x, i) => (
        <Text key={i} style={style} onLayout={qayd(`${kalit}-${i}`, { ota: kalit, pad })}>{x}</Text>
      ))}
    </View>
  );
}

const f = (n) => Math.round(n * 10) / 10;
// Sakkiz qirrali yulduz (ikki kvadrat birlashmasi) — tashqi radiusi r
function yulduz(cx, cy, r) {
  let s = "";
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.765 : r;
    s += `${i ? "L" : "M"}${f(cx + Math.cos(a) * q)} ${f(cy + Math.sin(a) * q)}`;
  }
  return s + "Z";
}

// Yulduzlar uchlari bilan tegib turadi (orasida xoch shakli hosil bo'ladi). pastdan: qatorlar pastki chetdan
// boshlab sanaladi — suzuvchi bar va uning ostidagi sarlavha naqshi chegarada bir-biriga ulanadi
function hisobla(W, H, toSiq, qadam, pastdan) {
  const r = qadam / 2;
  let tash = "", ich = "";
  for (let j = 0; j * qadam < H + r; j++) {
    const y = pastdan ? H - r - j * qadam : r + j * qadam;
    for (let x = 0; x < W + r; x += qadam) {
      const tegadi = toSiq.some((t) => {
        if (t.r != null) return Math.hypot(x - t.cx, y - t.cy) < t.r + r;
        const dx = Math.max(t.x - x, 0, x - t.x - t.w), dy = Math.max(t.y - y, 0, y - t.y - t.h);
        return Math.hypot(dx, dy) < r + t.p;
      });
      if (tegadi) continue;
      tash += yulduz(x, y, r - 0.6);
      ich += yulduz(x, y, r * 0.3);
    }
  }
  return { tash, ich };
}

export function DevorNaqsh({ joylar, pastki = 0, qadam = 26, pastdan = false }) {
  const [o, setO] = useState(null);
  const naqsh = useMemo(() => (o && joylar ? hisobla(o.w, o.h, joylar, qadam, pastdan) : null), [o, joylar, qadam, pastdan]);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width), h = Math.round(e.nativeEvent.layout.height); setO((p) => (p && p.w === w && p.h === h ? p : { w, h })); }}
      style={[StyleSheet.absoluteFill, { bottom: pastki }]}
    >
      {naqsh && (
        <Svg width={o.w} height={o.h}>
          <Path d={naqsh.tash} fill="none" stroke={C.brandNaqsh} strokeWidth={qadam / 18} strokeLinejoin="round" />
          <Path d={naqsh.ich} fill={C.brandNaqsh} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sozlar: { flexDirection: "row", flexWrap: "wrap", alignSelf: "flex-start" },
});
