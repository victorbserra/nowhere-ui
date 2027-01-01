import { expect, test } from "vitest";
import { blogTemplate, layouts } from "../composer/wordpress.mjs";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
test.each([...layouts])(
  "WordPress %s builds a safe preview and paginated posts",
  (layout) => {
    const root = mkdtempSync(join(tmpdir(), "wp-template-"));
    try {
      const files = blogTemplate(layout, "pt").files;
      for (const [name, body] of Object.entries(files))
        writeFileSync(join(root, name), body);
      execFileSync(process.execPath, ["blog.mjs", "--demo"], { cwd: root });
      expect(readFileSync(join(root, "preview/index.html"), "utf8")).toContain(
        "noindex",
      );
      writeFileSync(
        join(root, "fixture.mjs"),
        `global.fetch=async(url,init)=>{
 const after=JSON.parse(init.body).variables.after;
 return Response.json({data:{posts:{nodes:[{status:"publish",title:"Article",slug:after?"next":"first",content:"<script>alert(1)</script><p>Text</p>",categories:{nodes:[{slug:"lang-pt"}]}}],pageInfo:{hasNextPage:!after,endCursor:"a"}}}})
}`,
      );
      execFileSync(
        process.execPath,
        ["--import", "./fixture.mjs", "blog.mjs"],
        {
          cwd: root,
          env: {
            ...process.env,
            WP_CATEGORY: "",
            WP_LANGUAGE_PREFIX: "lang-",
            WP_GRAPHQL_URL: "https://cms.example.org/graphql",
            BLOG_URL: "https://example.org/blog/",
          },
        },
      );
      const post = readFileSync(join(root, "dist/next/index.html"), "utf8");
      expect(post).toContain("https://example.org/blog/next/");
      expect(post).not.toContain("alert(1)");
      expect(readFileSync(join(root, "dist/sitemap.xml"), "utf8")).toContain(
        "/first/",
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  },
);
