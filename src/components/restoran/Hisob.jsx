// Restoran hisobi: joriy kun natijasi, ko'p sotilgan taomlar, xodimlar va oxirgi yakunlangan kunlar
import { View, Text } from "react-native";
import { router } from "expo-router";

import { useApp } from "../../store/AppData";
import { Btn } from "../Btn";
import { Card } from "../Card";
import { Guruh, GuruhQator, GuruhSarlavha } from "../Guruh";
import { RestoranXulosa } from "../RestoranXulosa";
import { bugunSana, formatSom } from "../../logic/hisob";
import { restoranXodimi } from "../../logic/konstantalar";
import { sanaChiroyli } from "../../logic/davr";
import { C } from "../../theme";
import { umumiy as u } from "./uslub";

export function Hisob({ r, novvoyxona }) {
  const { hisobotlarTarixi, ishchilarHaq, kunYakunlangan, yozuvSanasi } = useApp();
  const bugunmi = yozuvSanasi() === bugunSana();
  const xodim = (ishchilarHaq || []).filter(restoranXodimi);
  const kunlar = [...(hisobotlarTarixi || [])].filter((h) => h.restoran).sort((a, b) => (a.sana < b.sana ? 1 : -1)).slice(0, 7);
  return (
    <View>
      <RestoranXulosa r={r} novvoyxona={bugunmi && r.faol ? novvoyxona : undefined} sarlavha={bugunmi ? "Bugungi natija" : "Ertangi kun hisobi"} style={u.forma} />

      {r.taomlar.length > 0 && (
        <>
          <GuruhSarlavha nom="KO'P SOTILGAN TAOMLAR" icon="trending-up-outline" />
          <Card style={u.forma}>
            {r.taomlar.slice(0, 8).map((x) => (
              <View key={x.nom} style={u.qatorQ}><Text style={u.qatorNom}>{x.nom} · {x.soni} ta</Text><Text style={u.qatorSum}>{formatSom(x.summa)}</Text></View>
            ))}
          </Card>
        </>
      )}

      <Guruh sarlavha="BOG'LANGAN BO'LIMLAR" icon="git-network-outline">
        <GuruhQator icon="people-outline" nom="Restoran xodimlari" izoh={xodim.length ? xodim.map((w) => w.ism).join(", ") : "Oshpaz yoki ofitsiant lavozimida xodim yo'q"} qiymat={xodim.length || null} onPress={() => router.navigate("/xodimlar")} />
        <GuruhQator icon="cube-outline" nom="Ombor" izoh="Masalliq sarfi shu yerdan ayriladi" onPress={() => router.navigate("/ombor")} />
        <GuruhQator icon="receipt-outline" nom="Qarzlar" izoh="Qarzga yopilgan cheklar" qiymat={r.qarz ? formatSom(r.qarz) : null} onPress={() => router.push("/qarzlar")} />
      </Guruh>

      {!kunYakunlangan && (
        <View style={u.forma}>
          <Btn secondary icon="checkmark-done-outline" onPress={() => router.push("/qop")}>Kunni yakunlash sahifasi</Btn>
          <Text style={[u.izoh, { textAlign: "center" }]}>Restoran va novvoyxona kuni birga yakunlanadi.</Text>
        </View>
      )}

      {kunlar.length > 0 && (
        <>
          <GuruhSarlavha nom="OXIRGI KUNLAR" icon="calendar-outline" />
          <Card>
            {kunlar.map((h) => (
              <View key={h.id} style={[u.qatorQ, { alignItems: "center" }]}>
                <View style={u.flex1}><Text style={u.elNom}>{sanaChiroyli(h.sana)}</Text><Text style={u.elIzoh}>{h.restoran.chekSoni} chek · tushum {formatSom(h.restoran.tushum)}</Text></View>
                <Text style={[u.elSum, { color: h.restoran.sofFoyda >= 0 ? C.green : C.red }]}>{formatSom(h.restoran.sofFoyda)}</Text>
              </View>
            ))}
            <Text style={u.izoh}>O'ngdagi raqam — restoran sof foydasi.</Text>
          </Card>
        </>
      )}
    </View>
  );
}
