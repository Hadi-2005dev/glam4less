// Splits a product description into the parts shown on the product page. The admin
// has one box for each part, saved as one single text (joinDescription): a line such as "How to use"
// or "Ingredients:" starts a new part.
export type ProductText = { description: string; howTo: string; ingredients: string };

const HOW_TO = /^(how to (use|apply)( it)?|directions( for use)?|usage)$/i;
const INGREDIENTS = /^((key |full |main )?ingredients( list)?)$/i;

// A title that ends the "how to use" or the ingredients when it comes after an empty line
const OTHER_TITLE = /^(good to know|(key )?(benefits|features)|why |what|size|note)/i;
const isOtherTitle = (line: string) => OTHER_TITLE.test(line) && line.length < 45;

export function splitDescription(text: string | null | undefined): ProductText {
  const parts: Record<keyof ProductText, string[]> = { description: [], howTo: [], ingredients: [] };
  let current: keyof ProductText = "description";
  let afterEmptyLine = false;
  for (const line of (text ?? "").replace(/\r/g, "").split("\n")) {
    const t = line.trim();
    const newBlock = afterEmptyLine;
    afterEmptyLine = !t;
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
    if (current !== "description" && newBlock && isOtherTitle(t)) current = "description";
    parts[current].push(line);
  }
  const clean = (l: string[]) => l.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { description: clean(parts.description), howTo: clean(parts.howTo), ingredients: clean(parts.ingredients) };
}

/** The opposite of splitDescription: each part comes back in its own box. */
export function joinDescription({ description, howTo, ingredients }: ProductText): string {
  const part = (title: string, text: string) => {
    const lines = text.replace(/\r/g, "").trim().split("\n");
    // no empty line before "Note: …", or it would leave this part
    const kept = lines.filter((l, i) => l.trim() || !isOtherTitle(lines.slice(i).find((x) => x.trim())?.trim() ?? ""));
    return text.trim() ? `${title}\n${kept.join("\n")}` : "";
  };
  return [description.trim(), part("How to use", howTo), part("Ingredients", ingredients)].filter(Boolean).join("\n\n");
}
