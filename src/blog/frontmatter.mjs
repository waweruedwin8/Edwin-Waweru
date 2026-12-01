import { JSON_SCHEMA, load } from "js-yaml";

export function splitFrontmatter(markdown) {
  const start = /^\uFEFF?---[^\S\r\n]*(?:\r?\n|$)/.exec(markdown);
  if (!start) return { data: {}, content: markdown };

  const contents = markdown.slice(start[0].length);
  const end = /^---[^\S\r\n]*(?:\r?\n|$)/m.exec(contents);
  if (!end)
    throw new Error(
      "Close the YAML frontmatter with a line containing three hyphens.",
    );

  const data = load(contents.slice(0, end.index), { schema: JSON_SCHEMA });
  if (data != null && (typeof data !== "object" || Array.isArray(data))) {
    throw new Error("Frontmatter must contain YAML field names and values.");
  }

  return {
    data: data ?? {},
    content: contents.slice(end.index + end[0].length),
  };
}
