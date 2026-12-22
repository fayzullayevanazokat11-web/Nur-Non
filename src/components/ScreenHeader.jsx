// Bo'lim (tab) sarlavhasi — ichki sahifalar bilan bir xil ko'rinish uchun
// yagona SahifaSarlavha'dan foydalanadi (orqaga tugmasisiz).
import { SahifaSarlavha } from "./SahifaSarlavha";

export function ScreenHeader(props) {
  return <SahifaSarlavha {...props} orqaga={false} />;
}
