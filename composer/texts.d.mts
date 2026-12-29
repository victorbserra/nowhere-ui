type Spec = { format?: { locale?: string } };

export const LANGUAGES: string[];
export const languageOf: (spec: Spec) => number;
/** Each text in every language, in the order of LANGUAGES. */
export const SAMPLES: Record<string, string[]>;
export const SAY: Record<string, string[]>;
export const textOf: (name: string, spec: Spec) => string;
