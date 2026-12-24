// Menyu: taom nomi, narxi, turkumi va tannarxi (umumiy xomashyodan retsept yoki qo'lda yozilgan summa)
import { useState } from "react";
import { View, Text, TextInput, Pressable, Alert, LayoutAnimation } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useApp } from "../../store/AppData";
import { Btn } from "../Btn";
import { BoshHolat } from "../BoshHolat";
import { ExpandableCard, yopKartalar } from "../ExpandableCard";
import { Guruh, GuruhSarlavha } from "../Guruh";
import { Qidiruv, qidiruvMos } from "../Qidiruv";
import { XomashyoIkon } from "../XomashyoIkon";
import { saqlandiXabar } from "../Xabarcha";
import { formatSom, sonOl } from "../../logic/hisob";
import { omborRoyxati } from "../../logic/konstantalar";
import { TURKUMLAR, narxsizlar, taomTannarxi } from "../../logic/restoran";
import { C } from "../../theme";
import { Amal } from "./Amal";
import { umumiy as u } from "./uslub";

const BOSH = { nom: "", narx: "", turkum: TURKUMLAR[0], usul: "retsept", tannarx: "", ing: {} };
const gml = (birlik) => (birlik === "litr" || birlik === "ml" ? "ml" : "g");

export function Menyu({ tepaga }) {
  const { restoranTaomlar, setRestoranTaomlar, restoranBuyurtmalar, customMahsulotlar, mahsulotNarxlari, ochirArxivga } = useApp();
  const taomlar = restoranTaomlar || [];
  const xomashyo = omborRoyxati(customMahsulotlar);
  const [forma, setForma] = useState(BOSH);
  const [tahrirId, setTahrirId] = useState(null);
  const [formaOch, setFormaOch] = useState(0);
  const [qidiruv, setQidiruv] = useState("");
  const yangila = (k, v) => setForma((p) => ({ ...p, [k]: v }));
  const tozala = () => { setForma(BOSH); setTahrirId(null); yopKartalar(); };

  const retsept = forma.usul === "retsept"
    ? xomashyo.map((m) => ({ id: m.id, nom: m.nom, birlik: gml(m.birlik), miqdor: sonOl(forma.ing[m.id]) })).filter((m) => m.miqdor > 0)
    : [];
  const tannarx = Math.round(taomTannarxi({ retsept, tannarx: forma.usul === "qolda" ? forma.tannarx : 0 }, mahsulotNarxlari));
  const narxsiz = narxsizlar(retsept, mahsulotNarxlari);
  const foyda = sonOl(forma.narx) - tannarx;

  const saqla = () => {
    const nom = forma.nom.trim();
    if (!nom || sonOl(forma.narx) <= 0) { Alert.alert("Maydonlar to'liq emas", "Taom nomi va narxini kiriting."); return; }
    if (taomlar.some((t) => t.id !== tahrirId && t.nom.trim().toLowerCase() === nom.toLowerCase())) { Alert.alert("Bunday taom bor", "Bu nomdagi taom menyuda bor. Boshqa nom yozing."); return; }
    const taom = { nom, narx: sonOl(forma.narx), turkum: forma.turkum, retsept, tannarx: forma.usul === "qolda" ? sonOl(forma.tannarx) : 0 };
    if (tahrirId) setRestoranTaomlar((p) => p.map((t) => (t.id === tahrirId ? { ...t, ...taom } : t)));
    else setRestoranTaomlar((p) => [...(p || []), { id: Date.now(), ...taom }]);
    saqlandiXabar("Taom saqlandi");
    tozala();
  };
  const tahrirla = (t) => {
    const qolda = !(t.retsept || []).length && t.tannarx > 0;
    setForma({ nom: t.nom, narx: String(t.narx || ""), turkum: TURKUMLAR.includes(t.turkum) ? t.turkum : "Boshqa", usul: qolda ? "qolda" : "retsept", tannarx: qolda ? String(t.tannarx) : "", ing: Object.fromEntries((t.retsept || []).map((m) => [m.id, String(m.miqdor)])) });
    yopKartalar({ qoldir: "taom-forma" });
    setTahrirId(t.id);
    setTimeout(tepaga, 50);
  };
  const ochir = (t) => {
    // Ochiq chekdagi taom o'chsa, chek yopilganda tannarxi va masallig'i yo'qolardi
    if (Object.values(restoranBuyurtmalar || {}).some((b) => (b.savat || []).some((x) => x.taomId === t.id))) {
      Alert.alert("Ochiq buyurtmada bor", `«${t.nom}» hozir stolga yozilgan. Avval chekni yoping.`); return;
    }
    Alert.alert("O'chirish", `«${t.nom}» menyudan o'chirilsinmi? Yopilgan cheklar o'zgarmaydi.`, [
      { text: "Bekor", style: "cancel" },
      { text: "Ha", style: "destructive", onPress: () => { ochirArxivga("taom", t.id); if (tahrirId === t.id) tozala(); else yopKartalar({ qoldir: "taom-forma" }); } },
    ]);
  };

  const bolimlar = TURKUMLAR
    .map((x) => ({ x, list: taomlar.filter((t) => (TURKUMLAR.includes(t.turkum) ? t.turkum : "Boshqa") === x && qidiruvMos(t.nom, qidiruv)) }))
    .filter((b) => b.list.length);

  return (
    <View>
      <Guruh>
        <ExpandableCard
          id="taom-forma"
          ichki
          ochKaliti={tahrirId || formaOch || null}
          header={<View style={u.boshQ}><Ionicons name={tahrirId ? "create-outline" : "add-circle-outline"} size={18} color={C.sub} /><Text style={u.boshTxt}>{tahrirId ? "Taomni tahrirlash" : "Yangi taom qo'shish"}</Text></View>}
        >
          <Text style={u.lbl}>Taom nomi *</Text>
          <TextInput accessibilityLabel="Taom nomi" value={forma.nom} onChangeText={(v) => yangila("nom", v)} placeholder="Masalan: Osh" placeholderTextColor={C.muted} style={u.input} />
          <Text style={u.lbl}>Narxi (1 porsiya, so'm) *</Text>
          <TextInput accessibilityLabel="Taom narxi" value={forma.narx} onChangeText={(v) => yangila("narx", v)} placeholder="0" placeholderTextColor={C.muted} keyboardType="numeric" style={u.input} />

          <Text style={u.lbl}>Turkum</Text>
          <Tanlov variantlar={TURKUMLAR.map((x) => [x, x])} qiymat={forma.turkum} onTanla={(v) => yangila("turkum", v)} />

          <Text style={u.lbl}>Tannarxi qanday hisoblansin</Text>
          <Tanlov variantlar={[["retsept", "Retsept bo'yicha"], ["qolda", "O'zim yozaman"]]} qiymat={forma.usul} onTanla={(v) => { LayoutAnimation.configureNext(LayoutAnimation.create(200, "easeInEaseOut", "opacity")); yangila("usul", v); }} />

          {forma.usul === "retsept" ? (
            <>
              <Text style={u.lbl}>1 porsiyaga ketadigan masalliq</Text>
              {xomashyo.map((m) => (
                <View key={m.id} style={u.savatQ}>
                  <XomashyoIkon m={m} size={16} color={C.sub} />
                  <Text style={u.savatNom} numberOfLines={1}>{m.nom}</Text>
                  <TextInput accessibilityLabel={`${m.nom} miqdori`} value={forma.ing[m.id] ?? ""} onChangeText={(v) => setForma((p) => ({ ...p, ing: { ...p.ing, [m.id]: v } }))} placeholder="0" placeholderTextColor={C.muted} keyboardType="numeric" style={u.kichikInput} />
                  <Text style={u.birlik}>{gml(m.birlik)}</Text>
                </View>
              ))}
              <Text style={u.izoh}>Go'sht, guruch kabi masalliqni Ishlab chiqarish → Xomashyo bo'limida qo'shing. Sarfi kun yakunida ombordan ayriladi.</Text>
            </>
          ) : (
            <>
              <Text style={u.lbl}>1 porsiya tannarxi (so'm)</Text>
              <TextInput accessibilityLabel="Taom tannarxi" value={forma.tannarx} onChangeText={(v) => yangila("tannarx", v)} placeholder="Masalan: 4000" placeholderTextColor={C.muted} keyboardType="numeric" style={u.input} />
              <Text style={u.izoh}>Tayyor olib sotiladigan ichimlik kabi narsalar uchun qulay. Ombordan hech narsa ayrilmaydi.</Text>
            </>
          )}

          <View style={u.quti}>
            <View style={u.qutiQ}><Text style={u.qutiNom}>Tannarx</Text><Text style={u.qutiSum}>{formatSom(tannarx)} so'm</Text></View>
            <View style={u.qutiQ}><Text style={u.qutiNom}>1 porsiyadan foyda</Text><Text style={[u.qutiSum, { color: foyda >= 0 ? C.accent : C.red }]}>{formatSom(foyda)} so'm</Text></View>
            {narxsiz.length > 0 && <Text style={u.ogoh}>Narxi kiritilmagan: {narxsiz.map((m) => m.nom).join(", ")}. Tannarx kam chiqyapti.</Text>}
          </View>
          <View style={u.amallar}>
            <Btn onPress={saqla}>{tahrirId ? "Yangilash" : "Saqlash"}</Btn>
            {tahrirId && <Btn secondary onPress={tozala}>Bekor</Btn>}
          </View>
        </ExpandableCard>
      </Guruh>

      {taomlar.length > 5 && <Qidiruv value={qidiruv} onChange={setQidiruv} placeholder="Taomni qidirish" />}
      {taomlar.length === 0 ? (
        <BoshHolat icon="fast-food-outline" sarlavha="Menyu bo'sh" matn="Birinchi taomni qo'shing — narxi, tannarxi va foydasi shu yerda ko'rinadi." tugma="Taom qo'shish" onPress={() => { setFormaOch((x) => x + 1); setTimeout(tepaga, 50); }} />
      ) : bolimlar.length === 0 ? <Text style={u.izoh}>Topilmadi</Text> : bolimlar.map(({ x, list }) => (
        <View key={x}>
          <GuruhSarlavha nom={x.toUpperCase()} icon="restaurant-outline" soni={`${list.length} ta`} />
          <Guruh alohida>{list.map((t) => {
            const tn = Math.round(taomTannarxi(t, mahsulotNarxlari));
            const yoq = narxsizlar(t.retsept, mahsulotNarxlari);
            return (
              <ExpandableCard key={t.id} ichki header={
                <View style={u.elQ}>
                  <View style={u.flex1}>
                    <Text style={u.elNom} numberOfLines={2}>{t.nom}</Text>
                    <Text style={u.elIzoh}>{tn > 0 ? `Foyda ${formatSom(t.narx - tn)} so'm` : "Tannarx kiritilmagan"}</Text>
                  </View>
                  <Text style={u.elSum}>{formatSom(t.narx)}</Text>
                </View>
              }>
                {(t.retsept || []).map((m) => (
                  <View key={m.id} style={u.qatorQ}><Text style={u.qatorNom}>{xomashyo.find((z) => z.id === m.id)?.nom || m.nom}</Text><Text style={u.qatorSum}>{formatSom(m.miqdor)} {m.birlik}</Text></View>
                ))}
                <View style={u.qatorQ}><Text style={u.qatorNom}>Tannarx</Text><Text style={u.qatorSum}>{formatSom(tn)} so'm</Text></View>
                {yoq.length > 0 && <Text style={u.ogoh}>Narxi kiritilmagan: {yoq.map((m) => m.nom).join(", ")}</Text>}
                <View style={u.tugmalar}>
                  <Amal nom="Tahrirlash" icon="create-outline" onPress={() => tahrirla(t)} label={`${t.nom}: tahrirlash`} />
                  <Amal nom="O'chirish" icon="trash-outline" xavfli onPress={() => ochir(t)} label={`${t.nom}: o'chirish`} />
                </View>
              </ExpandableCard>
            );
          })}</Guruh>
        </View>
      ))}
    </View>
  );
}

function Tanlov({ variantlar, qiymat, onTanla }) {
  return (
    <View style={u.turlar}>
      {variantlar.map(([k, nom]) => (
        <Pressable key={k} accessibilityState={{ selected: qiymat === k }} onPress={() => onTanla(k)} style={[u.tur, qiymat === k && u.turFaol]}>
          <Text style={[u.turTxt, qiymat === k && u.turTxtFaol]}>{nom}</Text>
        </Pressable>
      ))}
    </View>
  );
}
