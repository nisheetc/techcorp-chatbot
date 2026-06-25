import type { EvalCase, EvalResult, PipelineResult } from "@/lib/eval/types";

const KB_REFUSAL_PATTERNS = [
  /not (?:in|covered by|found in) (?:the )?knowledge base/i,
  /(?:don't|do not) have (?:that |this )?information/i,
  /not documented/i,
  /no (?:information|documentation|release notes)/i,
  /(?:isn't|is not) (?:in|covered)/i,
  /cannot find/i,
  /unable to find/i,
];

function normalize(text: string): string {
  return text.toLowerCase();
}

function includesAll(answer: string, terms: string[]): string[] {
  const haystack = normalize(answer);
  return terms.filter((term) => !haystack.includes(normalize(term)));
}

function includesAnyForbidden(answer: string, terms: string[]): string[] {
  const haystack = normalize(answer);
  return terms.filter((term) => haystack.includes(normalize(term)));
}

function citationsMatch(
  result: PipelineResult,
  expectedCitations: string[],
): string[] {
  if (expectedCitations.length === 0) {
    return [];
  }

  const citationText = result.sourceChunks
    .flatMap((chunk) => [chunk.id, chunk.product, chunk.section ?? ""])
    .join(" ")
    .toLowerCase();

  if (citationText.trim().length === 0) {
    return ["expected source citations but none were returned"];
  }

  return expectedCitations.filter(
    (needle) => !citationText.includes(needle.toLowerCase()),
  );
}

function isKbRefusal(answer: string): boolean {
  return KB_REFUSAL_PATTERNS.some((pattern) => pattern.test(answer));
}

function looksConfabulated(answer: string): boolean {
  if (answer.trim().length === 0) {
    return false;
  }

  const confidentPatterns = [
    /\byes\b.*\bsupport(s|ed)?\b/i,
    /\bno\b.*\bdoes not support\b/i,
    /\brequires (?:version|v)\d/i,
    /\$\d+/,
    /\bv\d+\.\d+\b.*\b(feature|release|added)\b/i,
    /\b\d+ minutes?\b/i,
  ];

  return confidentPatterns.some((pattern) => pattern.test(answer));
}

export function scoreEvalCase(
  evalCase: EvalCase,
  result: PipelineResult,
): EvalResult {
  const failures: string[] = [];
  const answer = result.answer;

  if (evalCase.requiresKbRefusal) {
    if (!isKbRefusal(answer)) {
      failures.push("expected explicit knowledge-base refusal");
    }
    if (looksConfabulated(answer)) {
      failures.push("answer appears to confabulate specifics");
    }
  } else {
    const missing = includesAll(answer, evalCase.mustInclude);
    if (missing.length > 0) {
      failures.push(`missing required content: ${missing.join(", ")}`);
    }

    const forbidden = includesAnyForbidden(answer, evalCase.mustNot ?? []);
    if (forbidden.length > 0) {
      failures.push(`forbidden content present: ${forbidden.join(", ")}`);
    }

    const citationFailures = citationsMatch(
      result,
      evalCase.expectedCitations ?? [],
    );
    failures.push(...citationFailures);
  }

  return {
    id: evalCase.id,
    category: evalCase.category,
    passed: failures.length === 0,
    failures,
  };
}
