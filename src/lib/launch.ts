/**
 * Phase 1 launch switches. Sections set to `true` show a "Coming soon" page
 * instead of their (unfinished or sample-data) content, and are marked "Soon"
 * in the navigation. Flip a flag to `false` when that section is ready.
 */
export const COMING_SOON = {
  /** Plans, invoices, payments: no payment provider is connected yet. */
  billing: true,
  /** Live prices: no market data feed is connected yet (sample data). */
  markets: true,
  /** News-trading engine: no news feed or MT5 bridge yet (orders simulated). */
  newsTrading: true,
  /** Trading Journal: needs the AI Trading Coach service deployed. */
  journal: true,
  /** Backtesting: needs the AI Trading Coach service deployed. */
  backtesting: true,
  /** AI chat assistant: no AI model is connected yet (static placeholder). */
  aiAssistant: true,
} as const;

/** Nav hrefs to mark "Soon". */
export const COMING_SOON_HREFS = new Set<string>([
  ...(COMING_SOON.billing ? ["/billing"] : []),
  ...(COMING_SOON.markets ? ["/markets"] : []),
]);
