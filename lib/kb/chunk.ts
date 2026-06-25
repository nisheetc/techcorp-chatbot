import { KNOWLEDGE_BASE_ID, PRODUCT_CATALOG } from "@/lib/kb/config";

export type ParsedChunk = {
  id: string;
  product: string;
  section: string;
  content: string;
  isTable: boolean;
  knowledgeBaseId: string;
};

const TABLE_LINE = /^\|.+\|$/;

function parseSectionHeading(
  section: string,
): { title: string; body: string } | null {
  const lines = section.split("\n");
  const firstLine = lines[0]?.trim() ?? "";
  const match = firstLine.match(/^## (.+)$/);
  if (!match) {
    return null;
  }

  return {
    title: match[1].trim(),
    body: lines.slice(1).join("\n").trim(),
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function extractProductName(markdown: string): string {
  const match = markdown.match(/^#\s+(.+?)\s+—/m);
  if (!match) {
    throw new Error("Markdown file missing product title line");
  }
  return match[1].trim();
}

type Block =
  | { kind: "prose"; lines: string[] }
  | { kind: "table"; lines: string[] };

function splitSectionBlocks(sectionBody: string): Block[] {
  const lines = sectionBody.split("\n");
  const blocks: Block[] = [];
  let current: Block | null = null;

  for (const line of lines) {
    const trimmed = line.trimEnd();

    if (TABLE_LINE.test(trimmed)) {
      if (current?.kind !== "table") {
        if (current && current.lines.length > 0) {
          blocks.push(current);
        }
        current = { kind: "table", lines: [trimmed] };
      } else {
        current.lines.push(trimmed);
      }
      continue;
    }

    if (current?.kind === "table") {
      blocks.push(current);
      current = null;
    }

    if (trimmed.length === 0) {
      if (current?.kind === "prose" && current.lines.length > 0) {
        blocks.push(current);
        current = null;
      }
      continue;
    }

    if (current?.kind === "prose") {
      current.lines.push(trimmed);
    } else {
      if (current !== null) {
        blocks.push(current);
      }
      current = { kind: "prose", lines: [trimmed] };
    }
  }

  if (current && current.lines.length > 0) {
    blocks.push(current);
  }

  return blocks;
}

function chunkId(
  fileSlug: string,
  sectionSlug: string,
  suffix?: string,
): string {
  return suffix ? `${fileSlug}#${sectionSlug}-${suffix}` : `${fileSlug}#${sectionSlug}`;
}

export function parseProductMarkdown(
  fileSlug: string,
  markdown: string,
): ParsedChunk[] {
  const product = extractProductName(markdown);
  const catalogEntry = PRODUCT_CATALOG.find((entry) => entry.slug === fileSlug);
  if (catalogEntry && catalogEntry.name !== product) {
    throw new Error(
      `Product name mismatch in ${fileSlug}: expected ${catalogEntry.name}, got ${product}`,
    );
  }

  const chunks: ParsedChunk[] = [];
  const sections = markdown.split(/\n(?=## )/);

  for (const section of sections) {
    const parsedHeading = parseSectionHeading(section);
    if (!parsedHeading) {
      continue;
    }

    const sectionSlug = slugify(parsedHeading.title);
    const body = parsedHeading.body;
    if (!body) {
      continue;
    }

    const blocks = splitSectionBlocks(body);
    const tableBlocks = blocks.filter((block) => block.kind === "table");
    const proseBlocks = blocks.filter((block) => block.kind === "prose");

    if (tableBlocks.length === 1 && proseBlocks.length === 0) {
      chunks.push({
        id: chunkId(fileSlug, sectionSlug),
        product,
        section: sectionSlug,
        content: tableBlocks[0].lines.join("\n"),
        isTable: true,
        knowledgeBaseId: KNOWLEDGE_BASE_ID,
      });
      continue;
    }

    if (proseBlocks.length === 1 && tableBlocks.length === 0) {
      chunks.push({
        id: chunkId(fileSlug, sectionSlug),
        product,
        section: sectionSlug,
        content: proseBlocks[0].lines.join("\n"),
        isTable: false,
        knowledgeBaseId: KNOWLEDGE_BASE_ID,
      });
      continue;
    }

    for (const [index, block] of tableBlocks.entries()) {
      const suffix = tableBlocks.length > 1 ? `table-${index + 1}` : "table";
      chunks.push({
        id: chunkId(fileSlug, sectionSlug, suffix),
        product,
        section: sectionSlug,
        content: block.lines.join("\n"),
        isTable: true,
        knowledgeBaseId: KNOWLEDGE_BASE_ID,
      });
    }

    const proseContent = proseBlocks.map((block) => block.lines.join("\n")).join("\n\n");
    if (proseContent.trim().length > 0) {
      chunks.push({
        id: chunkId(
          fileSlug,
          sectionSlug,
          tableBlocks.length > 0 ? "prose" : undefined,
        ),
        product,
        section: sectionSlug,
        content: proseContent,
        isTable: false,
        knowledgeBaseId: KNOWLEDGE_BASE_ID,
      });
    }
  }

  return chunks;
}

export function parseAllProductMarkdown(
  files: Array<{ slug: string; content: string }>,
): ParsedChunk[] {
  return files.flatMap(({ slug, content }) => parseProductMarkdown(slug, content));
}
