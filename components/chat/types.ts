import type { SourceChunk } from "@/lib/usage/types";

export type MessageRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  streaming?: boolean;
  model?: string;
  sourceChunks?: SourceChunk[];
}
