import blackbeard from "./blackbeard.png";
import cracker from "./cracker.png";
import doll from "./doll.png";
import kaido from "./kaido.png";
import katakuriAttacker from "./katakuri-attacker.png";
import katakuriDefender from "./katakuri-defender.png";
import luffy2Years from "./luffy-2-years.png";
import luffyBoundman from "./luffy-boundman.png";
import luffyFtLaw from "./luffy-ft-law.png";
import luffyOnigashima from "./luffy-onigashima.png";
import luffyWano from "./luffy-wano.png";
import robLucci from "./rob-lucci.png";

export interface MedalLibraryItem {
  key: string;
  label: string;
  src: string;
}

/**
 * Daftar gambar medal yang bisa dipakai ulang pada karakter mana pun
 * (baik karakter bawaan maupun karakter baru yang ditambah pengguna).
 */
export const MEDAL_LIBRARY: MedalLibraryItem[] = [
  { key: "doll", label: "Doll", src: doll },
  { key: "blackbeard", label: "Blackbeard", src: blackbeard },
  { key: "luffy-wano", label: "Luffy (Wano)", src: luffyWano },
  { key: "luffy-onigashima", label: "Luffy (Onigashima)", src: luffyOnigashima },
  { key: "luffy-ft-law", label: "Luffy ft Law", src: luffyFtLaw },
  { key: "luffy-2-years", label: "Luffy 2 Years", src: luffy2Years },
  { key: "luffy-boundman", label: "Luffy Boundman", src: luffyBoundman },
  { key: "rob-lucci", label: "Rob Lucci", src: robLucci },
  { key: "kaido", label: "Kaido", src: kaido },
  { key: "katakuri-attacker", label: "Katakuri (Attacker)", src: katakuriAttacker },
  { key: "katakuri-defender", label: "Katakuri (Defender)", src: katakuriDefender },
  { key: "cracker", label: "Cracker", src: cracker },
];

const MEDAL_MAP = new Map<string, MedalLibraryItem>(
  MEDAL_LIBRARY.map((item) => [item.key, item]),
);

export function getMedalSrc(key: string | null | undefined): string | null {
  if (!key) return null;
  const local = MEDAL_MAP.get(key);
  if (local) return local.src;
  if (key.startsWith("img_icon_medal_")) {
    return `/medal-assets/medals/${key}.webp`;
  }
  return null;
}

export const DEFAULT_MEDAL_KEY_BY_ID: Record<number, string> = {
  1: "doll",
  2: "blackbeard",
  3: "luffy-wano",
  4: "luffy-2-years",
  5: "rob-lucci",
  6: "kaido",
  21: "katakuri-defender",
  22: "katakuri-attacker",
  23: "luffy-boundman",
  33: "cracker",
  34: "luffy-onigashima",
  35: "luffy-ft-law",
};
