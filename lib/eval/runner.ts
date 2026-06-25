import { evalCases } from "@/lib/eval/cases";
import { runEvalPipeline } from "@/lib/eval/pipeline";
import { scoreEvalCase } from "@/lib/eval/scorer";
import type { EvalCase, EvalResult } from "@/lib/eval/types";

async function runCase(evalCase: EvalCase): Promise<EvalResult> {
  const history =
    evalCase.turns && evalCase.turns.length > 1
      ? evalCase.turns.slice(0, -1)
      : undefined;
  const question =
    evalCase.question ??
    evalCase.turns?.[evalCase.turns.length - 1]?.content ??
    "";

  const result = await runEvalPipeline({ question, history });
  return scoreEvalCase(evalCase, result);
}

export async function runAllEvals(): Promise<EvalResult[]> {
  const results: EvalResult[] = [];
  for (const evalCase of evalCases) {
    results.push(await runCase(evalCase));
  }
  return results;
}

export function formatResultsTable(results: EvalResult[]): string {
  const header = ["ID", "Category", "Status", "Notes"].join("\t");
  const rows = results.map((result) => {
    const status = result.passed ? "PASS" : "FAIL";
    const notes = result.passed ? "" : result.failures.join("; ");
    return [result.id, result.category, status, notes].join("\t");
  });

  const passed = results.filter((result) => result.passed).length;
  const summary = `\nSummary: ${passed}/${results.length} passed`;

  return [header, ...rows, summary].join("\n");
}
