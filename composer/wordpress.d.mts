export const layouts: string[];
export function blogTemplate(
  layout?: string,
  language?: string,
): {
  title: string;
  posts: { date: string; title: string; excerpt: string; slug: string }[];
  guide: string;
  css: string;
  files: Record<string, string>;
};
