import "./load-env";

import { ingestKnowledgeBase } from "@/lib/kb/ingest";

async function main() {
  const result = await ingestKnowledgeBase();
  console.log(
    `Ingestion complete: ${result.chunksInserted} chunks, ${result.capabilitiesInserted} capability rows`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
