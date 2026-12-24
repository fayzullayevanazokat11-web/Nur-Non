// Restoran chiqimlari: novvoyxonadan ichki narxda olingan non va restoranning o'z xarajatlari
import { useMemo, useState } from "react";
import { View, Text, TextInput, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useApp } from "../../store/AppData";
import { Btn } from "../Btn";
import { BoshHolat } from "../BoshHolat";
import { ExpandableCard, yopKartalar } from "../ExpandableCard";
import { Guruh, GuruhSarlavha } from "../Guruh";
import { NonIkon } from "../XomashyoIkon";
import { hozirgiSoat } from "../VaqtField";
import { saqlandiXabar } from "../Xabarcha";
import { formatSom, sonOl } from "../../logic/hisob";
import { C } from "../../theme";
import { Amal } from "./Amal";
import { umumiy as u } from "./uslub";

export function Chiqim() {
  const { nonlar, restoranNon, setRestoranNon, restoranXarajatlar, setRestoranXarajatlar, restoranSozlama, setRestoranSozlama, yozuvSanasi, ochirArxivga } = useApp();
  const [soni, setSoni] = useState({});
  const [narx, setNarx] = useState({}); // shu safar o'zgartirilgan ichki narxlar
  const [xar, setXar] = useState({ summa: "", izoh: "" });

  // Ichki narx: oxirgi marta yozilgani, bo'lmasa — nonning sotuv narxi
  const narxOl = (n) => narx[n.id] ?? String(restoranSozlama?.nonNarx?.[n.id] ?? n.narx ?? "");
  const savat = (nonlar || []).map((n) => ({ nonId: n.id, nonNomi: n.nom, soni: parseInt(soni[n.id]) || 0, narx: sonOl(narxOl(n)) })).filter((x) => x.soni > 0);
  const summa = savat.reduce((s, x) => s + x.soni * x.narx, 0);

  const nonSaqla = () => {
    if (!savat.length) { Alert.alert("Non tanlanmagan", "Kamida bitta non turidan soni kiriting."); return; }
    if (savat.some((x) => x.narx <= 0)) { Alert.alert("Narx kiritilmagan", "Olingan non narxini kiriting."); return; }
    const vaqt = Date.now();
    setRestoranNon((p) => [{ id: vaqt, sana: yozuvSanasi(), soat: hozirgiSoat(), vaqt, savat: savat.map(({ nonNomi, soni: s, narx: b }) => ({ nonNomi, soni: s, narx: b })), summa }, ...(p || [])]);
    setRestoranSozlama((p) => ({ ...(p || {}), nonNarx: { ...(p?.nonNarx || {}), ...Object.fromEntries(savat.map((x) => [x.nonId, x.narx])) } }));
    setSoni({}); setNarx({});
    saqlandiXabar("Non yozildi");
    yopKartalar();
  };
  const xarSaqla = () => {
    const s = sonOl(xar.summa);
    if (s <= 0) { Alert.alert("Summa kiritilmagan", "Xarajat summasini kiriting."); return; }
    if (!xar.izoh.trim()) { Alert.alert("Izoh kiritilmagan", "Xarajat nimaga ketganini yozing."); return; }
    const vaqt = Date.now();
    setRestoranXarajatlar((p) => [{ id: vaqt, sana: yozuvSanasi(), soat: hozirgiSoat(), vaqt, summa: s, izoh: xar.izoh.trim() }, ...(p || [])]);
    setXar({ summa: "", izoh: "" });
    saqlandiXabar("Xarajat saqlandi");
    yopKartalar();
  };

  const royxat = useMemo(() => [
    ...(restoranNon || []).map((x) => ({ ...x, tur: "restoranNon", nom: (x.savat || []).map((s) => `${s.nonNomi} ×${s.soni}`).join(", "), manba: "Novvoyxonadan" })),
    ...(restoranXarajatlar || []).map((x) => ({ ...x, tur: "restoranXarajat", nom: x.izoh, manba: "Xarajat" })),
  ].sort((a, b) => (b.vaqt || 0) - (a.vaqt || 0)), [restoranNon, restoranXarajatlar]);
  const ochir = (x) => Alert.alert("O'chirish", "Bu yozuvni o'chirasizmi?", [
    { text: "Bekor", style: "cancel" },
    { text: "Ha", style: "destructive", onPress: () => { yopKartalar(); ochirArxivga(x.tur, x.id); } },
  ]);

  return (
    <View>
      <Guruh>
        <ExpandableCard ichki header={<View style={u.boshQ}><Ionicons name="swap-horizontal-outline" size={18} color={C.sub} /><Text style={u.boshTxt}>Novvoyxonadan non olish</Text></View>}>
          <Text style={u.izoh}>Restoranga xarajat, novvoyxonaga daromad bo'lib yoziladi va non qoldig'idan ayriladi.</Text>
          <View style={[u.savatQ, { marginTop: 10 }]}><Text style={[u.savatNom, { color: C.muted }]}>Non</Text><Text style={[u.kichikInput, sarlavha]}>Narxi</Text><Text style={[u.kichikInput, sarlavha, { width: 62 }]}>Soni</Text></View>
          {(nonlar || []).map((n) => (
            <View key={n.id} style={u.savatQ}>
              <NonIkon non={n} size={16} color={C.qizilBelgi} />
              <Text style={u.savatNom} numberOfLines={2}>{n.nom}</Text>
              <TextInput accessibilityLabel={`${n.nom} ichki narxi`} value={narxOl(n)} onChangeText={(v) => setNarx((p) => ({ ...p, [n.id]: v }))} keyboardType="numeric" placeholder="0" placeholderTextColor={C.muted} style={u.kichikInput} />
              <TextInput accessibilityLabel={`${n.nom} soni`} value={soni[n.id] ?? ""} onChangeText={(v) => setSoni((p) => ({ ...p, [n.id]: v.replace(/[^\d]/g, "") }))} keyboardType="number-pad" placeholder="0" placeholderTextColor={C.muted} style={[u.kichikInput, { width: 62 }]} />
            </View>
          ))}
          {savat.length > 0 && <View style={u.quti}><View style={u.qutiQ}><Text style={u.qutiNom}>Jami {savat.reduce((s, x) => s + x.soni, 0)} dona</Text><Text style={u.qutiSum}>{formatSom(summa)} so'm</Text></View></View>}
          <View style={u.amallar}><Btn onPress={nonSaqla}>Nonni yozish</Btn></View>
        </ExpandableCard>
        <ExpandableCard ichki header={<View style={u.boshQ}><Ionicons name="cash-outline" size={18} color={C.sub} /><Text style={u.boshTxt}>Restoran xarajati</Text></View>}>
          <Text style={u.lbl}>Summa (so'm) *</Text>
          <TextInput accessibilityLabel="Restoran xarajati summasi" value={xar.summa} onChangeText={(v) => setXar((p) => ({ ...p, summa: v }))} placeholder="0" placeholderTextColor={C.muted} keyboardType="numeric" style={u.input} />
          <Text style={u.lbl}>Nimaga ketgan *</Text>
          <TextInput accessibilityLabel="Restoran xarajati izohi" value={xar.izoh} onChangeText={(v) => setXar((p) => ({ ...p, izoh: v }))} placeholder="Masalan: Gaz, salfetka, idish" placeholderTextColor={C.muted} style={u.input} />
          <Text style={u.izoh}>Retseptdagi masalliqni bu yerga yozmang — u taom tannarxida allaqachon hisoblangan, xaridi Omborga kiritiladi.</Text>
          <View style={u.amallar}><Btn onPress={xarSaqla}>Xarajatni saqlash</Btn></View>
        </ExpandableCard>
      </Guruh>

      <GuruhSarlavha nom="CHIQIMLAR (7 kun)" icon="wallet-outline" soni={`${royxat.length} ta`} />
      {royxat.length === 0 ? (
        <BoshHolat icon="wallet-outline" sarlavha="Hali chiqim yo'q" matn="Novvoyxonadan olingan non va restoran xarajatlari shu yerda ko'rinadi." />
      ) : (
        <Guruh alohida>{royxat.map((x) => (
          <ExpandableCard key={`${x.tur}-${x.id}`} ichki header={
            <View style={u.elQ}>
              <View style={u.flex1}><Text style={u.elNom} numberOfLines={2}>{x.nom}</Text><Text style={u.elIzoh}>{x.manba} · {x.sana} · {x.soat}</Text></View>
              <Text style={[u.elSum, { color: C.red }]} numberOfLines={1}>− {formatSom(x.summa)}</Text>
            </View>
          }>
            {(x.savat || []).map((s) => <View key={s.nonNomi} style={u.qatorQ}><Text style={u.qatorNom}>{s.nonNomi} · {s.soni} × {formatSom(s.narx)}</Text><Text style={u.qatorSum}>{formatSom(s.soni * s.narx)}</Text></View>)}
            <View style={u.tugmalar}><Amal nom="O'chirish" icon="trash-outline" xavfli onPress={() => ochir(x)} /></View>
          </ExpandableCard>
        ))}</Guruh>
      )}
    </View>
  );
}

const sarlavha = { borderWidth: 0, backgroundColor: "transparent", paddingVertical: 0, fontSize: 11 };
