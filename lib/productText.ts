// Splits a product description into the parts shown on the product page. The text typed in the
// admin stays one single text: a line such as "How to use" or "Ingredients:" starts a new part.
export type ProductText = { description: string; howTo: string; ingredients: string };

const HOW_TO = /^(how to (use|apply)( it)?|directions( for use)?|usage)$/i;
const INGREDIENTS = /^((key |full |main )?ingredients( list)?)$/i;

export function splitDescription(text: string | null | undefined): ProductText {
  const parts: Record<keyof ProductText, string[]> = { description: [], howTo: [], ingredients: [] };
  let current: keyof ProductText = "description";
  for (const line of (text ?? "").replace(/\r/g, "").split("\n")) {
    const t = line.trim();
    // "How to use: apply a thin layer" on one line works too
    const m = /^([^:]{3,24}):\s*(.*)$/.exec(t);
    const title = (m ? m[1] : t).trim();
    const next = HOW_TO.test(title) ? "howTo" : INGREDIENTS.test(title) ? "ingredients" : null;
    if (next) {
      current = next;
      if (m?.[2]) parts[current].push(m[2]);
      continue;
    }
    // Another title in the middle ("Good to know", "Benefits:") goes back to the description
    if (current !== "description" && /^(good to know|(key )?(benefits|features)|why |what|size|note)/i.test(t) && t.length < 45) current = "description";
    parts[current].push(line);
  }
  const clean = (l: string[]) => l.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { description: clean(parts.description), howTo: clean(parts.howTo), ingredients: clean(parts.ingredients) };
}
