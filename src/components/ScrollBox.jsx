// Scroll konteyneri — scroll chizig'i ko'rinmaydi (toza ko'rinish).
// Sahifa ochilganda va pastki paneldan bo'lim tanlanganda kontent silliq paydo bo'ladi
// (shaffoflik + biroz ko'tarilish) — sahifalar sakrab emas, yumshoq almashadi.
// Shaffoflik o'zgarayotganda kontent bitta qatlam bo'lib chiziladi (Android'da tugma chetlari qorayib ko'rinmasin).
// `sarlavha` — sahifaning rangli tepa qismi (SahifaSarlavha): chetdan chetgacha, animatsiyadan tashqarida turadi
// (bo'lim almashganda za'faron fon o'chib-yonmasin). scrollTo va onScroll'ning ikkinchi qiymati — sarlavhadan keyingi
// kontentga nisbatan. Orqasida qimirlamaydigan och anor-gul naqshi, kontent oxirida kichik bezak turadi.
import { createContext, forwardRef, useContext, useEffect, useImperativeHandle, useRef } from "react";
import { View, ScrollView, Animated, Easing, StyleSheet } from "react-native";
import { NavigationContext } from "@react-navigation/native";
import { useTiklash } from "./useTiklash";
import { NaqshFon, NaqshYakun } from "./Naqsh";
import { C } from "../theme";

// Pastki paneldagi bo'lim bosilgan vaqt (surib o'tishda kontent allaqachon ko'rinib turadi)
let oxirgiTabBosish = 0;
export const tabBosildi = () => { oxirgiTabBosish = Date.now(); };

// Pastki panel kontent ustida "suzib" turadi — bo'lim sahifalari oxirida shuncha bo'sh joy
// qoldiriladi (oxirgi kartalar panel tagida qolib ketmasin). Boshqa sahifalarda 0.
export const PastkiJoy = createContext(0);
// Yuqori bar ham kontent ustida turadi — bo'lim sahifalari boshida (yoki sarlavha ichida) shuncha joy qoldiriladi
export const TepaJoy = createContext(0);

export const ScrollBox = forwardRef(function ScrollBox(
  { children, sarlavha, contentContainerStyle, keyboardShouldPersistTaps, style, onScroll },
  outerRef
) {
  const ref = useRef(null);
  const boshH = useRef(0); // sarlavha balandligi
  useImperativeHandle(outerRef, () => ({
    scrollTo: (opts) => ref.current?.scrollTo({ ...opts, y: opts?.y > 0 ? opts.y + boshH.current : 0 }),
    scrollToTop: (animated = true) => ref.current?.scrollTo({ y: 0, animated }),
  }), []);

  // Paydo bo'lish animatsiyasi
  const pastkiJoyBor = useContext(PastkiJoy) > 0; // bo'lim (tab) sahifasimi
  const kir = useRef(new Animated.Value(pastkiJoyBor ? 0 : 1)).current;
  const korsat = () => {
    kir.setValue(0);
    Animated.timing(kir, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  // Stack sahifalari (Qop, Qarzlar...) — o'tishning o'zi fade; ustiga yana kontent animatsiyasi miltillatardi
  useEffect(() => { if (pastkiJoyBor) korsat(); }, []);
  const navigation = useContext(NavigationContext);
  const pastkiJoy = useContext(PastkiJoy);
  const tepaJoy = useContext(TepaJoy);
  // Sahifadan chiqilganda scroll boshiga qaytadi (qaytib kelinganda sahifa sukut holatida)
  useTiklash(() => ref.current?.scrollTo({ y: 0, animated: false }));
  useEffect(() => {
    if (!navigation?.addListener) return undefined;
    return navigation.addListener("focus", () => { if (Date.now() - oxirgiTabBosish < 600) korsat(); });
  }, [navigation]);
  const kirish = { opacity: kir, transform: [{ translateY: kir.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] };

  return (
    <View style={[styles.wrap, { backgroundColor: C.bg }]}>
    <NaqshFon />
    <ScrollView
      ref={ref}
      style={[styles.wrap, style]}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      onScroll={onScroll ? (e) => onScroll(e, e.nativeEvent.contentOffset.y - boshH.current) : undefined}
      scrollEventThrottle={onScroll ? 16 : undefined}
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
    >
      {sarlavha
        ? <View onLayout={(e) => { boshH.current = e.nativeEvent.layout.height; }}>{sarlavha}</View>
        : tepaJoy > 0 ? <View style={{ height: tepaJoy }} /> : null}
      <Animated.View style={[contentContainerStyle, kirish]} needsOffscreenAlphaCompositing>
        {children}
        <NaqshYakun />
        {pastkiJoy > 0 && <View style={{ height: pastkiJoy }} />}
      </Animated.View>
    </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { flex: 1 },
});
