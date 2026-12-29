import { calculateCostBreakdown, TokenUsage } from '../../pricing';

export function calculateCostFromTokens(tokens: TokenUsage, modelName: string | undefined, usageTimestamp?: string): number {
  const parts = calculateCostBreakdown(tokens, modelName, usageTimestamp);
  return parts.input + parts.output + parts.cacheWrite + parts.cacheRead;
}
