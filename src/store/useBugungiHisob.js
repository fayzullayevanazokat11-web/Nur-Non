// Bugungi (joriy ish kuni) jonli hisob: novvoyxona va restoran — Markaz va Restoran sahifasi uchun bitta joyda.
import { useMemo } from "react";
import { useApp } from "./AppData";
import { hisoblaKunlik, sutLitri, bugunSana } from "../logic/hisob";
import { restoranKunlik } from "../logic/restoran";

export function useNovvoyxonaHisobi() {
  const {
    nonlar, ishchilarHaq: ishchilar, qarzlar, optomlar, ozIshlabQoplar, tashqariSonlar, sotilmaganNon, mahsulotNarxlari, braklar,
    boshlangichQoldiq, qoldaYaroqsiz, kunlikXarajatlar, oxirgiYakunlashVaqti, sutKirimi, restoranNon,
  } = useApp();
  const bugun = bugunSana();
  return useMemo(
    () => hisoblaKunlik({ nonlar, ishchilar, ozIshlabQoplar, tashqariSonlar, sotilmaganNon, optomlar, qarzlar, mahsulotNarxlari, braklar, boshlangichQoldiq, qoldaYaroqsiz, kunlikXarajatlar, oxirgiYakunlashVaqti, restoranNon, sana: bugun, sutLitr: sutLitri((sutKirimi || {})[bugun]) }),
    [nonlar, ishchilar, ozIshlabQoplar, tashqariSonlar, sotilmaganNon, optomlar, qarzlar, mahsulotNarxlari, braklar, boshlangichQoldiq, qoldaYaroqsiz, kunlikXarajatlar, oxirgiYakunlashVaqti, sutKirimi, restoranNon, bugun]
  );
}

// sana — sukut: yangi yozuv tushadigan ish kuni (bugun yakunlangan bo'lsa — ertangi)
export function useRestoranHisobi() {
  const { nonlar, ishchilarHaq, ozIshlabQoplar, restoranSavdolar, restoranNon, restoranXarajatlar, braklar, oxirgiYakunlashVaqti, yozuvSanasi } = useApp();
  const sana = yozuvSanasi();
  const bugunmi = sana === bugunSana();
  return useMemo(
    () => restoranKunlik({
      savdolar: restoranSavdolar, nonOlish: restoranNon, xarajatlar: restoranXarajatlar, nonlar, ozIshlabQoplar, braklar, sana, oxirgiYakunlashVaqti,
      ishchilar: bugunmi ? ishchilarHaq : [], // ertangi kun davomati hali yo'q
    }),
    [nonlar, ishchilarHaq, ozIshlabQoplar, restoranSavdolar, restoranNon, restoranXarajatlar, braklar, oxirgiYakunlashVaqti, sana, bugunmi]
  );
}
