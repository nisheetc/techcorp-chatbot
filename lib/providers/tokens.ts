/** Best-effort token estimate (~4 chars per token). Used when providers omit usage. */
export function estimateTokenCount(text: string): number {
  if (text.length === 0) {
    return 0;
  }
  return Math.max(1, Math.ceil(text.length / 4));
}

export function estimateRequestTokens(input: {
  systemPrompt: string;
  messages: Array<{ role: string; content: string }>;
}): number {
  return countRequestTokens(estimateTokenCount, input);
}

export function countRequestTokens(
  countTokens: (text: string) => number,
  input: {
    systemPrompt: string;
    messages: Array<{ role: string; content: string }>;
  },
): number {
  const messageText = input.messages
    .map((message) => `${message.role}: ${message.content}`)
    .join("\n");
  return countTokens(`${input.systemPrompt}\n\n${messageText}`);
}
