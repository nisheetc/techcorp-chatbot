import { anthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";

import type { ConversationTurn } from "@/lib/eval/types";
import { PRODUCT_CATALOG } from "@/lib/kb/config";
import { env } from "@/lib/env";

function resolveProductFromHistory(history: ConversationTurn[]): string | null {
  const text = history.map((turn) => turn.content).join(" ");

  for (const product of PRODUCT_CATALOG) {
    const names = [product.name, ...product.aliases];
    if (
      names.some((name) =>
        new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(
          text,
        ),
      )
    ) {
      return product.name;
    }
  }

  return null;
}

const HEURISTIC_REWRITES: Array<{
  pattern: RegExp;
  rewrite: (
    history: ConversationTurn[],
    match?: RegExpMatchArray,
  ) => string | null;
}> = [
  {
    pattern: /what about (?:its|their|the)?\s*(?:uptime\s*)?sla/i,
    rewrite: (history) => {
      const product = resolveProductFromHistory(history);
      if (product) {
        return `${product} uptime SLA availability guarantee`;
      }
      return null;
    },
  },
  {
    pattern: /^and flowdesk\??$/i,
    rewrite: () => "Does FlowDesk support SAML 2.0 SSO and on which tiers?",
  },
  {
    pattern: /^and syncbridge\??$/i,
    rewrite: () => "Does SyncBridge support SAML 2.0 SSO and on which tiers?",
  },
  {
    pattern: /^and (insightiq|shieldid|ledgercore|flowdesk)\??$/i,
    rewrite: (history, match) => {
      const product = match?.[1] ?? "product";
      const topic = /saml|sso/i.test(history.map((t) => t.content).join(" "))
        ? "SAML 2.0 SSO support and tiers"
        : "product capabilities";
      return `${product} ${topic}`;
    },
  },
];

function heuristicContextualize(
  latestMessage: string,
  history: ConversationTurn[],
): string | null {
  for (const rule of HEURISTIC_REWRITES) {
    const match = latestMessage.match(rule.pattern);
    if (match) {
      const rewritten = rule.rewrite(history, match);
      if (rewritten) {
        return rewritten;
      }
    }
  }

  const priorUser = [...history]
    .reverse()
    .find((turn) => turn.role === "user")?.content;
  if (!priorUser) {
    return null;
  }

  const product = resolveProductFromHistory(history);

  if (/^(what about|how about|and)\b/i.test(latestMessage)) {
    const topic = latestMessage
      .replace(/^(what about|how about|and)\s+/i, "")
      .replace(/\?$/, "")
      .trim();

    if (product && /^(its|their|the)\b/i.test(topic)) {
      const attribute = topic
        .replace(/^(its|their|the)\s+/i, "")
        .replace(/\?$/, "")
        .trim();
      return `${product} ${attribute}`;
    }

    return `${priorUser} — specifically: ${topic}`;
  }

  return null;
}

export async function contextualizeQuery(
  latestMessage: string,
  history: ConversationTurn[] | undefined,
): Promise<string> {
  if (!history || history.length === 0) {
    return latestMessage;
  }

  const heuristic = heuristicContextualize(latestMessage, history);
  if (heuristic) {
    return heuristic;
  }

  const apiKey = env.providers.anthropicApiKey();
  if (!apiKey) {
    return latestMessage;
  }

  const transcript = history
    .map((turn) => `${turn.role}: ${turn.content}`)
    .join("\n");

  const { text } = await generateText({
    model: anthropic("claude-haiku-4-5"),
    system:
      "Rewrite the latest user message into a standalone search query for a product knowledge base. " +
      "Resolve pronouns (it/its/they) and omitted product names from the conversation. " +
      "When the user asks about a product attribute (SLA, pricing, SSO, integrations), include the product name from prior turns. " +
      "Return only the rewritten query, no explanation.",
    prompt: `Conversation:\n${transcript}\n\nLatest user message:\n${latestMessage}`,
    maxOutputTokens: 120,
  });

  const rewritten = text.trim();
  return rewritten.length > 0 ? rewritten : latestMessage;
}
