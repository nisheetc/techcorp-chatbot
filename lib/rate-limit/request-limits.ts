import { getRequestLimits } from "./config";

type ChatLikeMessage = {
  role: "user" | "assistant";
  content: string;
};

export function validateChatRequestLimits(
  messages: ChatLikeMessage[],
): string | null {
  const limits = getRequestLimits();

  if (limits.maxHistoryMessages > 0 && messages.length > limits.maxHistoryMessages) {
    return `Conversation is too long (max ${limits.maxHistoryMessages} messages). Start a new conversation.`;
  }

  if (limits.maxMessageChars <= 0) {
    return null;
  }

  for (const message of messages) {
    if (message.content.length > limits.maxMessageChars) {
      return `Messages must be ${limits.maxMessageChars.toLocaleString()} characters or fewer.`;
    }
  }

  return null;
}
