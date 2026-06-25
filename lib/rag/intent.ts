import { PRODUCT_CATALOG } from "@/lib/kb/config";

const AGGREGATION_PATTERNS = [
  /which products/i,
  /what products/i,
  /all (?:five )?products/i,
  /across (?:our )?products/i,
  /do any (?:of our )?products/i,
  /list (?:all )?products/i,
];

const COMPARISON_PATTERNS = [
  /\bcompare\b/i,
  /\bvs\.?\b/i,
  /\bversus\b/i,
  /difference/i,
  /key differences/i,
  /pro and enterprise/i,
  /pro vs\.? enterprise/i,
  /enterprise vs\.? pro/i,
];

export function isAggregationQuery(query: string): boolean {
  return AGGREGATION_PATTERNS.some((pattern) => pattern.test(query));
}

export function isComparisonQuery(query: string): boolean {
  return COMPARISON_PATTERNS.some((pattern) => pattern.test(query));
}

export function detectProductFilter(query: string): string | null {
  const normalized = query.toLowerCase();

  for (const product of PRODUCT_CATALOG) {
    const names = [product.name, ...product.aliases];
    if (names.some((name) => normalized.includes(name.toLowerCase()))) {
      return product.name;
    }
  }

  return null;
}

export function routeRetrieval(
  query: string,
  productFilter: string | null,
): "matrix" | "vector" {
  if (isAggregationQuery(query)) {
    return "matrix";
  }

  if (isComparisonQuery(query) && !productFilter) {
    return "matrix";
  }

  // Single-product structured attribute lookups (uptime SLA, support SLA, SSO, etc.)
  if (productFilter && detectMatrixAttribute(query)) {
    return "matrix";
  }

  return "vector";
}

export function detectMatrixAttribute(query: string): string | null {
  const normalized = query.toLowerCase();

  if (/saml|sso/.test(normalized)) {
    return "sso_saml2";
  }

  if (/priority\s*1|\bp1\b|support ticket|response target|sla matrix/.test(normalized)) {
    return "support_sla";
  }

  if (/pricing|price|tier|pro.*enterprise|enterprise.*pro/.test(normalized)) {
    return "pricing_tiers";
  }

  if (/uptime|availability sla|uptime sla/.test(normalized)) {
    return "uptime_sla";
  }

  if (/\bscim\b/.test(normalized)) {
    return "scim";
  }

  if (/integrat/.test(normalized) && isAggregationQuery(query)) {
    return "integrations";
  }

  if (/403|401|authentication|authorized|api auth/.test(normalized)) {
    return "api_auth";
  }

  return null;
}
