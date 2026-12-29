/** Characters a pattern can ask for. Anything else in it is written by itself. */
const SLOTS: Record<string, RegExp> = { "#": /\d/, "@": /\p{L}/u, "*": /[\p{L}\d]/u };

/**
 * Shapes what is typed: `mask("(##) #####-####")`. `#` is a digit, `@` a letter and `*` either.
 * With several patterns, the shortest that fits is used.
 */
export function mask(...patterns: string[]) {
  const size = (pattern: string) => [...pattern].filter((char) => char in SLOTS).length;
  const sorted = [...patterns].sort((a, b) => size(a) - size(b));
  return (text: string) => {
    const typed = [...text].filter((char) => SLOTS["*"].test(char));
    const pattern = sorted.find((one) => size(one) >= typed.length) ?? sorted[sorted.length - 1];
    let result = "";
    let pending = "";
    for (const char of pattern) {
      if (!(char in SLOTS)) { pending += char; continue; }
      while (typed.length && !SLOTS[char].test(typed[0])) typed.shift();
      if (!typed.length) break;
      result += pending + typed.shift();
      pending = "";
    }
    return result;
  };
}
