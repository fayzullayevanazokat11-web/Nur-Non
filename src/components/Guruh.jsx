// Guruhlangan bo'lim — bir nechta qator/karta alohida-alohida "sochilib" yotmasdan, bitta
// yaxlit kartada ingichka ajratgichlar bilan turadi (sozlamalar ro'yxatidek).
//   <Guruh sarlavha="HISOB-KITOB" icon=".." soni="3 ta">  — tepada kichik bo'lim sarlavhasi
//   <GuruhQator icon|image nom izoh qiymat onPress />      — bosiladigan qator (o'q bilan)
//   <Guruh alohida>                                        — har bola o'z oq kartasida (qarzdorlar kabi ro'yxatlar)
//   <KorsatkichQatori items=[...] />                       — 4 ta: 2×2 katak; kamroq: bir kartada ustunlar
// ExpandableCard `ichki` bilan Guruh ichida ham ishlaydi (o'z ramkasi va soyasisiz).
import { Children, Fragment, isValidElement } from "react";
import { View, Text, Image, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "./Card";
import { Bosma } from "./Bosma";
import { Burchak, NaqshChiziq } from "./Naqsh";
import { C, T, S, R, doira, temaStil } from "../theme";

export function GuruhSarlavha({ nom, icon, tint, soni, style }) {
  const rang = tint || C.sub;
  return (
    <View style={[styles.sar, style]}>
      {icon ? <Ionicons name={icon} size={13} color={tint || C.qizilBelgi} /> : null}
      <Text style={[styles.sarNom, { color: rang }]}>{nom}</Text>
      <NaqshChiziq rang={tint} />
      {soni != null ? <Text style={[styles.sarSoni, { color: rang }]}>{soni}</Text> : null}
    </View>
  );
}

export function Guruh({ sarlavha, icon, tint, soni, izoh, alohida = false, children, style }) {
  const bolalar = Children.toArray(children).filter((b) => isValidElement(b));
  if (!bolalar.length) return null;
  return (
    <View style={[styles.wrap, style]}>
      {sarlavha ? <GuruhSarlavha nom={sarlavha} icon={icon} tint={tint} soni={soni} /> : null}
      {izoh ? <Text style={styles.izoh}>{izoh}</Text> : null}
      {alohida ? bolalar.map((b, i) => (
        <Card key={b.key ?? i} animate={false} style={[styles.karta, styles.kartaAlohida]}>{b}</Card>
      )) : <Card animate={false} style={styles.karta}>
        {bolalar.map((b, i) => (
          <Fragment key={b.key ?? i}>
            {i > 0 && <View style={styles.ajrat} />}
            {b}
          </Fragment>
        ))}
      </Card>}
    </View>
  );
}

export function GuruhQator({ rang, icon, image, nom, izoh, qiymat, onPress, accessibilityLabel, ogoh, chap }) {
  const [fon, belgi] = doira(rang);
  return (
    <Bosma
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || nom}
      onPress={onPress}
      kichrayish={0.985}
      style={styles.qator}
    >
      {chap || (
        <View style={[styles.ikon, { backgroundColor: fon }]}>
          {image
            ? <Image source={image} style={[styles.ikonRasm, { tintColor: belgi }]} resizeMode="contain" />
            : <Ionicons name={icon} size={20} color={belgi} />}
        </View>
      )}
      <View style={styles.flex1}>
        <Text style={styles.nom} numberOfLines={1}>{nom}</Text>
        {izoh ? <Text style={[styles.qIzoh, ogoh && { color: C.red }]} numberOfLines={1}>{izoh}</Text> : null}
      </View>
      {qiymat != null ? <Text style={styles.qiymat} numberOfLines={1}>{qiymat}</Text> : null}
      <Ionicons name="chevron-forward" size={17} color={C.muted} />
    </Bosma>
  );
}

// Ko'rsatkichlar: [{ label, qiymat, birlik, icon|image, tint, rang, soni, onPress, accessibilityLabel }]
// 4 ta bo'lsa — 2×2 alohida kartalar (rangli doira ikonka, katta qiymat); kamroq bo'lsa — bitta kartada ustunlar
export function KorsatkichQatori({ items, style }) {
  if (items.length === 4) {
    return (
      <View style={[styles.katak, style]}>
        {[items.slice(0, 2), items.slice(2)].map((q) => (
          <View key={q[0].label} style={styles.katakQator}>{q.map((it) => <Katak key={it.label} it={it} />)}</View>
        ))}
      </View>
    );
  }
  return (
    <Card animate={false} style={[styles.korKarta, style]}>
      <View style={styles.korQator}>
        {items.map((it, i) => (
          <Fragment key={it.label}>
            {i > 0 && <View style={styles.korAjrat} />}
            <KorsatkichUstun it={it} />
          </Fragment>
        ))}
      </View>
    </Card>
  );
}

function Katak({ it }) {
  const [fon, belgi] = doira(it.rang);
  return (
    <Bosma accessibilityRole="button" accessibilityLabel={it.accessibilityLabel || it.label} onPress={it.onPress} kichrayish={0.96} tashqi={styles.flex1} style={styles.katakKarta}>
      <Burchak olcham={104} radius={R.lg - 1} />
      <View style={styles.katakUst}>
        <View style={[styles.ikon, { backgroundColor: fon }]}>
          {it.image
            ? <Image source={it.image} style={[styles.ikonRasm, { tintColor: belgi }]} resizeMode="contain" />
            : <Ionicons name={it.icon} size={20} color={belgi} />}
        </View>
        {it.soni > 0 ? <View style={styles.katakSoni}><Text style={styles.katakSoniTxt}>{it.soni}</Text></View> : null}
      </View>
      <Text style={styles.katakNom} numberOfLines={1}>{it.label}</Text>
      <Text style={styles.katakQiymat} numberOfLines={1} adjustsFontSizeToFit>{it.qiymat}</Text>
      {it.birlik ? <Text style={styles.katakBirlik} numberOfLines={1}>{it.birlik}</Text> : null}
    </Bosma>
  );
}

function KorsatkichUstun({ it }) {
  return (
    <View style={[styles.flex1, styles.korUstun]}>
      <View style={styles.korUst}>
        {it.icon ? <Ionicons name={it.icon} size={15} color={it.tint || C.qizilBelgi} /> : null}
        <Text style={styles.korLabel} numberOfLines={1}>{it.label}</Text>
      </View>
      <Text style={styles.korQiymat} numberOfLines={1} adjustsFontSizeToFit>{it.qiymat}</Text>
      {it.birlik ? <Text style={styles.korBirlik} numberOfLines={1}>{it.birlik}</Text> : null}
    </View>
  );
}

const styles = temaStil(() => StyleSheet.create({
  wrap:     { marginBottom: S[5] },
  sar:      { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: S[2], paddingHorizontal: S[1] },
  sarNom:   { flexShrink: 1, fontSize: T.xs, fontWeight: "800", letterSpacing: 1.1 },
  sarSoni:  { fontSize: T.xs, fontWeight: "700" },
  izoh:     { fontSize: 11, color: C.muted, marginTop: -4, marginBottom: S[2], paddingHorizontal: S[1] },
  karta:    { padding: 0, overflow: "hidden" },
  kartaAlohida: { marginBottom: S[2] + 2 },
  ajrat:    { height: StyleSheet.hairlineWidth, backgroundColor: C.borderSoft, marginLeft: S[4] },
  qator:    { flexDirection: "row", alignItems: "center", gap: S[3], paddingVertical: S[3], paddingHorizontal: S[4], minHeight: 64 },
  ikon:     { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  ikonRasm: { width: 22, height: 22 },
  flex1:    { flex: 1 },
  nom:      { fontSize: T.md, fontWeight: "800", color: C.text, letterSpacing: -0.2 },
  qIzoh:    { fontSize: 11, color: C.muted, fontWeight: "600", marginTop: 2 },
  qiymat:   { fontSize: T.sm, fontWeight: "800", color: C.accent, maxWidth: 120 },

  korKarta: { padding: 0, marginBottom: S[4], overflow: "hidden" },
  korQator: { flexDirection: "row" },
  katak:    { gap: S[3], marginBottom: S[5] },
  katakQator:{ flexDirection: "row", gap: S[3] },
  katakKarta:{ backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.borderSoft, padding: S[4] },
  katakUst: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: S[3] },
  katakNom: { fontSize: T.sm, color: C.sub, fontWeight: "600" },
  katakQiymat:{ fontSize: 22, fontWeight: "800", color: C.text, letterSpacing: -0.4, marginTop: 2 },
  katakBirlik:{ fontSize: T.xs, color: C.muted, fontWeight: "500", marginTop: 2 },
  katakSoni:{ minWidth: 24, height: 24, paddingHorizontal: 7, borderRadius: 12, backgroundColor: C.qizil, alignItems: "center", justifyContent: "center" },
  katakSoniTxt:{ fontSize: 12, fontWeight: "700", color: C.onQizil },
  korUstun: { paddingVertical: S[3], paddingHorizontal: S[3] },
  korAjrat: { width: StyleSheet.hairlineWidth, backgroundColor: C.borderSoft, marginVertical: S[3] },
  korUst:   { flexDirection: "row", alignItems: "center", gap: 4 },
  korLabel: { flexShrink: 1, fontSize: 10, color: C.muted, fontWeight: "700", letterSpacing: 0, textTransform: "uppercase" },
  korQiymat:{ fontSize: 20, fontWeight: "800", color: C.text, letterSpacing: -0.3, marginTop: S[2] },
  korBirlik:{ fontSize: 10, color: C.muted, fontWeight: "600", marginTop: 1 },
}));
