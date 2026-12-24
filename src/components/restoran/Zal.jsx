// Zal: stollar (bo'sh / band), olib ketish va oxirgi yopilgan cheklar
import { useEffect, useState } from "react";
import { View, Text, TextInput, Alert, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { useApp } from "../../store/AppData";
import { Bosma } from "../Bosma";
import { Btn } from "../Btn";
import { BoshHolat } from "../BoshHolat";
import { ExpandableCard, yopKartalar } from "../ExpandableCard";
import { Guruh, GuruhSarlavha } from "../Guruh";
import { saqlandiXabar } from "../Xabarcha";
import { formatSom } from "../../logic/hisob";
import { OLIB_KETISH, savatJami, tolovNomi } from "../../logic/restoran";
import { C, T, S, R, temaStil } from "../../theme";
import { Amal } from "./Amal";
import { umumiy as u } from "./uslub";

const otgan = (ms, hozir) => {
  const d = Math.max(0, Math.floor((hozir - (ms || hozir)) / 60000));
  return d < 1 ? "hozirgina" : d < 60 ? `${d} daqiqa` : d < 1440 ? `${Math.floor(d / 60)} soat` : `${Math.floor(d / 1440)} kun`;
};

function Stol({ stol, buyurtma, hozir }) {
  const band = !!buyurtma;
  const j = savatJami(buyurtma?.savat);
  return (
    <Bosma
      accessibilityRole="button"
      accessibilityLabel={`${stol.nom}: ${band ? "band" : "bo'sh"}`}
      onPress={() => router.push(`/restoran-stol?id=${stol.id}`)}
      kichrayish={0.96}
      tashqi={styles.joy}
      style={[styles.stol, band && styles.stolBand]}
    >
      <View style={styles.stolUst}>
        <Ionicons name={stol.id === OLIB_KETISH.id ? "bag-handle-outline" : "restaurant-outline"} size={17} color={C.qizilBelgi} />
        <Text style={styles.stolNom} numberOfLines={1}>{stol.nom}</Text>
      </View>
      <Text style={[styles.stolSum, !band && styles.stolBosh]} numberOfLines={1}>{band ? formatSom(j.jami) : stol.id === OLIB_KETISH.id ? "Yangi buyurtma" : "Bo'sh"}</Text>
      <Text style={styles.stolIzoh} numberOfLines={1}>{band ? `${j.soni} ta · ${otgan(buyurtma.ochildi, hozir)}` : "\u00a0"}</Text>
    </Bosma>
  );
}

export function Zal({ onMenyu }) {
  const { restoranStollar, setRestoranStollar, restoranBuyurtmalar, restoranSavdolar, restoranTaomlar, ochirArxivga } = useApp();
  const [nom, setNom] = useState("");
  const [hozir, setHozir] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setHozir(Date.now()), 30000); return () => clearInterval(t); }, []);

  const stollar = restoranStollar || [];
  const mavjud = (n) => [OLIB_KETISH, ...stollar].some((s) => s.nom.trim().toLowerCase() === n.trim().toLowerCase());
  let k = stollar.length + 1;
  while (mavjud(`${k}-stol`)) k += 1;
  const taklif = `${k}-stol`;
  const qosh = () => {
    const n = nom.trim() || taklif;
    if (mavjud(n)) { Alert.alert("Bunday stol bor", "Boshqa nom yozing."); return; }
    setRestoranStollar((p) => [...(p || []), { id: Date.now(), nom: n }]);
    setNom("");
    saqlandiXabar("Stol qo'shildi");
  };

  const cheklar = [...(restoranSavdolar || [])].sort((a, b) => (b.vaqt || 0) - (a.vaqt || 0));
  const ochir = (c) => Alert.alert("O'chirish", c.qarzId ? "Bu chek va uning qarzi o'chiriladi. Davom etasizmi?" : "Bu chekni o'chirasizmi?", [
    { text: "Bekor", style: "cancel" },
    { text: "Ha", style: "destructive", onPress: () => { yopKartalar(); ochirArxivga("restoranSavdo", c.id); } },
  ]);

  const joylar = [OLIB_KETISH, ...stollar];
  const qatorlar = [];
  for (let i = 0; i < joylar.length; i += 2) qatorlar.push(joylar.slice(i, i + 2));

  return (
    <View>
      {!(restoranTaomlar || []).length && (
        <BoshHolat style={u.forma} icon="fast-food-outline" sarlavha="Avval menyu tuzing" matn="Taom nomi, narxi va retseptini kiriting — keyin stollarga buyurtma yozasiz." tugma="Menyuga o'tish" onPress={onMenyu} />
      )}

      <GuruhSarlavha nom="ZAL" icon="grid-outline" soni={`${Object.keys(restoranBuyurtmalar || {}).length} ta band`} />
      <View style={styles.zal}>
        {qatorlar.map((q) => (
          <View key={q[0].id} style={styles.qator}>
            {q.map((s) => <Stol key={s.id} stol={s} buyurtma={(restoranBuyurtmalar || {})[s.id]} hozir={hozir} />)}
            {q.length === 1 && <View style={styles.joy} />}
          </View>
        ))}
      </View>

      <Guruh>
        <ExpandableCard ichki header={<View style={u.boshQ}><Ionicons name="add-circle-outline" size={18} color={C.sub} /><Text style={u.boshTxt}>Stol qo'shish</Text></View>}>
          <TextInput accessibilityLabel="Stol nomi" value={nom} onChangeText={setNom} placeholder={`${taklif} (yozilmasa)`} placeholderTextColor={C.muted} style={u.input} />
          <View style={u.amallar}><Btn onPress={qosh}>Qo'shish</Btn></View>
        </ExpandableCard>
      </Guruh>

      <GuruhSarlavha nom="YOPILGAN CHEKLAR (7 kun)" icon="receipt-outline" soni={`${cheklar.length} ta`} />
      {cheklar.length === 0 ? (
        <BoshHolat icon="receipt-outline" sarlavha="Hali chek yo'q" matn="Stolni tanlab buyurtma yozing va chekni yoping — savdo shu yerda ko'rinadi." />
      ) : (
        <Guruh alohida>{cheklar.map((c) => (
          <ExpandableCard
            key={c.id}
            ichki
            header={
              <View style={u.elQ}>
                <View style={u.flex1}>
                  <Text style={u.elNom} numberOfLines={1}>{c.stol}</Text>
                  <Text style={u.elIzoh} numberOfLines={2}>{c.sana} · {c.soat} · {tolovNomi(c.tolov)}{c.ism ? ` (${c.ism})` : ""}</Text>
                </View>
                <Text style={u.elSum} numberOfLines={1}>{formatSom(c.summa)}</Text>
              </View>
            }
          >
            {(c.savat || []).map((x) => (
              <View key={x.taomId} style={u.qatorQ}><Text style={u.qatorNom}>{x.nom} × {x.soni}</Text><Text style={u.qatorSum}>{formatSom(x.narx * x.soni)}</Text></View>
            ))}
            {c.chegirma > 0 && <View style={u.qatorQ}><Text style={u.qatorNom}>Chegirma</Text><Text style={u.qatorSum}>− {formatSom(c.chegirma)}</Text></View>}
            <View style={u.qatorQ}><Text style={u.qatorNom}>Taomlar tannarxi</Text><Text style={u.qatorSum}>{formatSom(c.tannarx)}</Text></View>
            <View style={u.tugmalar}><Amal nom="O'chirish" icon="trash-outline" xavfli onPress={() => ochir(c)} label={`${c.stol} chekini o'chirish`} /></View>
          </ExpandableCard>
        ))}</Guruh>
      )}
    </View>
  );
}

const styles = temaStil(() => StyleSheet.create({
  zal:      { gap: S[3], marginBottom: S[4] },
  qator:    { flexDirection: "row", gap: S[3] },
  joy:      { flex: 1 },
  stol:     { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.borderSoft, padding: S[4] },
  stolBand: { backgroundColor: C.bugdoyToq, borderColor: C.bugdoyChiziq },
  stolUst:  { flexDirection: "row", alignItems: "center", gap: 6 },
  stolNom:  { flex: 1, fontSize: T.sm, fontWeight: "700", color: C.sub },
  stolSum:  { fontSize: T.lg, fontWeight: "800", color: C.text, marginTop: S[2] },
  stolBosh: { fontSize: T.md, fontWeight: "600", color: C.muted },
  stolIzoh: { fontSize: 11, fontWeight: "600", color: C.sub, marginTop: 2 },
}));
