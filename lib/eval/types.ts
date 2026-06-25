export type EvalCategory = "golden" | "multi-turn" | "adversarial";

export type ConversationTurn = {
  role: "user" | "assistant";
  content: string;
};

export type SourceChunk = {
  id: string;
  product: string;
  section?: string;
  score?: number;
};

export type PipelineInput = {
  question: string;
  history?: ConversationTurn[];
};

export type PipelineResult = {
  answer: string;
  sourceChunks: SourceChunk[];
};

export type EvalCase = {
  id: string;
  category: EvalCategory;
  description: string;
  /** Single-turn question (golden + adversarial). */
  question?: string;
  /** Multi-turn: full conversation ending with the user message to evaluate. */
  turns?: ConversationTurn[];
  mustInclude: string[];
  mustNot?: string[];
  /** Substrings expected in cited chunk ids or product/section metadata. */
  expectedCitations?: string[];
  /** Adversarial: answer must signal KB absence rather than confabulation. */
  requiresKbRefusal?: boolean;
};

export type EvalResult = {
  id: string;
  category: EvalCategory;
  passed: boolean;
  failures: string[];
};
