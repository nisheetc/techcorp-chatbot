import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const CLIENT_MARKERS = ['"use client"', "'use client'"];
const FORBIDDEN_IN_CLIENT = [
  "@/lib/env",
  "lib/env",
  "@/lib/providers",
  "lib/providers",
  "ANTHROPIC_API_KEY",
  "OPENAI_API_KEY",
];
const FORBIDDEN_PUBLIC_ENV = /NEXT_PUBLIC_(?:ANTHROPIC|OPENAI|GOOGLE|SUPABASE).*KEY/i;

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      if (entry === "node_modules" || entry === ".next") {
        continue;
      }
      collectSourceFiles(path, acc);
      continue;
    }
    if (/\.(tsx?|jsx?)$/.test(entry)) {
      acc.push(path);
    }
  }
  return acc;
}

function isClientFile(source: string): boolean {
  return CLIENT_MARKERS.some((marker) => source.includes(marker));
}

function main() {
  const failures: string[] = [];
  const serverModule = readFileSync(join(ROOT, "lib/supabase/server.ts"), "utf8");
  if (!serverModule.includes('import "server-only"')) {
    failures.push("lib/supabase/server.ts must import server-only");
  }

  const scanRoots = ["app", "components"]
    .map((dir) => join(ROOT, dir))
    .filter((dir) => {
      try {
        return statSync(dir).isDirectory();
      } catch {
        return false;
      }
    });

  for (const root of scanRoots) {
    for (const file of collectSourceFiles(root)) {
      const rel = relative(ROOT, file);
      const source = readFileSync(file, "utf8");

      if (FORBIDDEN_PUBLIC_ENV.test(source)) {
        failures.push(`${rel}: public env var exposes a secret key pattern`);
      }

      if (!isClientFile(source)) {
        continue;
      }

      for (const needle of FORBIDDEN_IN_CLIENT) {
        if (source.includes(needle)) {
          failures.push(`${rel}: client component references ${needle}`);
        }
      }
    }
  }

  if (failures.length > 0) {
    console.error("verify:env failed:\n");
    for (const failure of failures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }

  console.log("verify:env passed — no provider keys wired into client components");
}

main();
