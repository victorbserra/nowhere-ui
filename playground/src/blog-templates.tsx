import { useState } from "react";
import { blogTemplate, layouts } from "../../composer/wordpress.mjs";
import { useWords } from "./i18n";
import { download } from "./project";
import { Button } from "@/ui/button/button";

export default function BlogTemplates() {
  const { language, t } = useWords();
  const [layout, choose] = useState("magazine");
  const blog = blogTemplate(layout, language);
  return (
    <details className="mt-6 rounded-lg border border-border p-4">
      <summary className="cursor-pointer font-semibold">
        WordPress headless · WPGraphQL
      </summary>
      <div className="my-4 flex flex-wrap gap-2">
        {layouts.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={layout === id}
            className="min-h-11 rounded border border-border px-4 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            onClick={() => choose(id)}
          >
            {blogTemplate(id, language).title}
          </button>
        ))}
      </div>
      <iframe
        title={blog.title}
        sandbox=""
        className="h-80 w-full rounded border"
        srcDoc={
          "<style>" +
          blog.css +
          '</style><body class="' +
          layout +
          '"><main><header><h1>' +
          blog.title +
          "</h1></header><section>" +
          blog.posts
            .map(
              (p) =>
                '<div class="entry"><time>' +
                p.date +
                "</time><h2>" +
                p.title +
                "</h2><p>" +
                p.excerpt +
                "</p></div>",
            )
            .join("") +
          "</section></main></body>"
        }
      />
      <p className="my-4 max-w-prose">{blog.guide}</p>
      <Button onClick={() => download(blog.files)}>
        {t("Download ZIP")} · {blog.title}
      </Button>
    </details>
  );
}
