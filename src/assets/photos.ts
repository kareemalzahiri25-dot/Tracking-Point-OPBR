import { DEFAULT_MEDAL_KEY_BY_ID, getMedalSrc } from "./medals/library";
import p7 from "./07-vivi.jpg";
import p8 from "./08-tashigi.jpg";
import p9 from "./09-sanji.jpg";
import p10 from "./10-brook.jpg";
import p11 from "./11-nico-robin.jpg";
import p12 from "./12-usopp.jpg";
import p13 from "./13-chopper.jpg";
import p14 from "./14-kin-emon.jpg";
import p15 from "./15-nami.jpg";
import p16 from "./16-helmeppo.jpg";
import p17 from "./17-law.jpg";
import p18 from "./18-luffy-topi-jerami.jpg";
import p19 from "./19-cavendish.jpg";
import p20 from "./20-luffy-law.jpg";
import p24 from "./24-franky.jpg";
import p25 from "./25-smoker.jpg";
import p26 from "./26-alvida.jpg";
import p27 from "./27-gin.jpg";
import p28 from "./28-jango.jpg";
import p29 from "./29-buchi.jpg";
import p30 from "./30-johnny.jpg";
import p31 from "./31-yosaku.jpg";
import p32 from "./32-koby.jpg";

export const DEFAULT_PHOTOS: Record<number, string> = {
  1: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[1])!,
  2: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[2])!,
  3: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[3])!,
  4: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[4])!,
  5: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[5])!,
  6: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[6])!,
  7: p7,
  8: p8,
  9: p9,
  10: p10,
  11: p11,
  12: p12,
  13: p13,
  14: p14,
  15: p15,
  16: p16,
  17: p17,
  18: p18,
  19: p19,
  20: p20,
  21: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[21])!,
  22: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[22])!,
  23: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[23])!,
  24: p24,
  25: p25,
  26: p26,
  27: p27,
  28: p28,
  29: p29,
  30: p30,
  31: p31,
  32: p32,
  33: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[33])!,
  34: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[34])!,
  35: getMedalSrc(DEFAULT_MEDAL_KEY_BY_ID[35])!,
};

export function isDefaultMedalId(id: number): boolean {
  return id in DEFAULT_MEDAL_KEY_BY_ID;
}
