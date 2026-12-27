// Product titles start with the brand ("Rhode Peptide Lip Tint", "The Body Shop Aloe...").
// Google asks for the brand of each product; it is read from the title using this list.
// Add a brand here when the shop starts selling it.
const BRANDS = [
  "Anastasia Beverly Hills",
  "Bath & Body Works",
  "Beauty of Joseon",
  "Benefit",
  "Byoma",
  "CeraVe",
  "Chanel",
  "Charlotte Tilbury",
  "Clinique",
  "COSRX",
  "Dior",
  "Drunk Elephant",
  "Ecrinal",
  "ELF",
  "e.l.f.",
  "Estée Lauder",
  "Face Facts",
  "Fenty Beauty",
  "Gisou",
  "Givenchy",
  "Glow Recipe",
  "Gucci",
  "Hourglass",
  "Huda Beauty",
  "Kayali",
  "Kiko Milano",
  "Kylie Cosmetics",
  "L'Oréal",
  "La Roche-Posay",
  "Lancôme",
  "Laneige",
  "Lattafa",
  "Lexy",
  "MAC",
  "Makeup by Mario",
  "Manicare",
  "Mavala",
  "Maybelline",
  "Medicube",
  "NARS",
  "NYX",
  "OFRA Cosmetics",
  "Patrick Ta",
  "Payot",
  "Provoc",
  "Rare Beauty",
  "Rhode",
  "Saie",
  "Sephora",
  "SHEGLAM",
  "Sol de Janeiro",
  "Soskin",
  "Summer Fridays",
  "The Body Shop",
  "The Ordinary",
  "Tom Ford",
  "Too Faced",
  "Tower 28",
  "Victoria's Secret",
  "YSL",
  "Yves Morel",
  "Yves Saint Laurent",
];

const simplify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`]/g, "'")
    .toLowerCase();

// longest names first, so "The Body Shop" wins over a shorter name
const SORTED = [...BRANDS].sort((a, b) => b.length - a.length).map((name) => ({ name, key: simplify(name) }));

/** The brand a product title starts with, or null when it is not a known brand. */
export function brandFromTitle(title: string): string | null {
  const t = simplify(title.trim());
  for (const b of SORTED) {
    if (t.startsWith(b.key) && !/[a-z0-9]/.test(t.charAt(b.key.length))) return b.name;
  }
  return null;
}
