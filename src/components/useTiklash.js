// Sahifa fokusni yo'qotganda (boshqa bo'lim yoki sahifa ochilganda) UI holatini sukutga
// qaytarish: ochiq tanlovlar, raqamlar qatori, kattalashtirilgan rasm va h.k. yopiladi.
// Faqat ko'rinish tiklanadi — kiritilgan ma'lumot (son, forma qiymatlari) saqlanadi.
// Tiklash o'tish animatsiyasi tugagach bajariladi: darhol qilinsa, hali ko'rinib turgan sahifa tepaga sakrab,
// kartalari yopilib ketardi va o'tish turtinardi. Shu orada sahifaga qaytilsa — tiklash bekor bo'ladi.
import { useContext, useEffect, useRef } from "react";
import { NavigationContext } from "@react-navigation/native";

const OTISH_MS = 400; // sahifa o'tishi (Android fade 150 ms, iOS ~350 ms) tugagan bo'ladi

export function useTiklash(fn) {
  const navigation = useContext(NavigationContext); // navigatordan tashqarida — undefined
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!navigation?.addListener) return undefined;
    let t = null;
    const chiqdi = navigation.addListener("blur", () => { clearTimeout(t); t = setTimeout(() => ref.current?.(), OTISH_MS); });
    const qaytdi = navigation.addListener("focus", () => clearTimeout(t));
    return () => { clearTimeout(t); chiqdi(); qaytdi(); };
  }, [navigation]);
}
