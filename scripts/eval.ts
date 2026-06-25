import "./load-env";

import { formatResultsTable, runAllEvals } from "@/lib/eval/runner";

async function main() {
  const results = await runAllEvals();
  console.log(formatResultsTable(results));

  const failed = results.filter((result) => !result.passed);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
