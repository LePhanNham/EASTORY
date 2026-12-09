export type EditorialPaletteId = "washi" | "ryokucha" | "sumi" | "aizome";

export interface EditorialPaletteMeta {
  id: EditorialPaletteId;
  labelVi: string;
  kanji: string;
  polarity: "light" | "dark";
  swatchBg: string;
  swatchAccent: string;
  threeWire: number;
  threeNodeJa: number;
  threeNodeZh: number;
  threeGold: number;
}

export const EDITORIAL_PALETTES: EditorialPaletteMeta[] = [
  {
    id: "washi",
    labelVi: "Giấy Washi",
    kanji: "和紙",
    polarity: "light",
    swatchBg: "#F4F0E8",
    swatchAccent: "#C93B2B",
    threeWire: 0x223b68,
    threeNodeJa: 0x223b68,
    threeNodeZh: 0xc93b2b,
    threeGold: 0xb87b1e,
  },
  {
    id: "ryokucha",
    labelVi: "Trà Uji",
    kanji: "抹茶",
    polarity: "light",
    swatchBg: "#EDF2EA",
    swatchAccent: "#23533A",
    threeWire: 0x23533a,
    threeNodeJa: 0x23533a,
    threeNodeZh: 0x9c6a21,
    threeGold: 0x9c6a21,
  },
  {
    id: "sumi",
    labelVi: "Mực Sumi",
    kanji: "墨絵",
    polarity: "dark",
    swatchBg: "#0C0C0B",
    swatchAccent: "#E05A47",
    threeWire: 0x6e6960,
    threeNodeJa: 0x7394d0,
    threeNodeZh: 0xe05a47,
    threeGold: 0xd89e42,
  },
  {
    id: "aizome",
    labelVi: "Chàm Aizome",
    kanji: "藍染",
    polarity: "dark",
    swatchBg: "#090F1A",
    swatchAccent: "#5B8DEF",
    threeWire: 0x3b598a,
    threeNodeJa: 0x5b8def,
    threeNodeZh: 0xe06c53,
    threeGold: 0xd8a24a,
  },
];

export function getPaletteMeta(id: EditorialPaletteId): EditorialPaletteMeta {
  return (
    EDITORIAL_PALETTES.find((p) => p.id === id) ?? EDITORIAL_PALETTES[0]
  );
}
