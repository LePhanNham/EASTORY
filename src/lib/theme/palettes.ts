export type EditorialPaletteId = "studio" | "ryokucha" | "sumi" | "aizome";

export interface EditorialPaletteMeta {
  id: EditorialPaletteId;
  labelVi: string;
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
    id: "studio",
    labelVi: "Studio Sáng",
    polarity: "light",
    swatchBg: "#F7F8FA",
    swatchAccent: "#1E40AF",
    threeWire: 0x3b82f6,
    threeNodeJa: 0x1e40af,
    threeNodeZh: 0xb91c1c,
    threeGold: 0xd97706,
  },
  {
    id: "ryokucha",
    labelVi: "Trà Uji",
    polarity: "light",
    swatchBg: "#F1F5F0",
    swatchAccent: "#1F513B",
    threeWire: 0x2d6a4f,
    threeNodeJa: 0x1f513b,
    threeNodeZh: 0xb45309,
    threeGold: 0xd97706,
  },
  {
    id: "sumi",
    labelVi: "Đêm Sumi",
    polarity: "dark",
    swatchBg: "#101214",
    swatchAccent: "#60A5FA",
    threeWire: 0x64748b,
    threeNodeJa: 0x60a5fa,
    threeNodeZh: 0xf87171,
    threeGold: 0xfbbf24,
  },
  {
    id: "aizome",
    labelVi: "Chàm Aizome",
    polarity: "dark",
    swatchBg: "#0B1220",
    swatchAccent: "#38BDF8",
    threeWire: 0x38bdf8,
    threeNodeJa: 0x38bdf8,
    threeNodeZh: 0xfb7185,
    threeGold: 0xfacc15,
  },
];

export function getPaletteMeta(id: EditorialPaletteId): EditorialPaletteMeta {
  return (
    EDITORIAL_PALETTES.find((p) => p.id === id) ?? EDITORIAL_PALETTES[0]
  );
}
