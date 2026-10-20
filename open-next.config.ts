import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * Cloudflare Workers (free plan) setup — zero KV usage.
 *
 * Pages are pre-built at deploy time and served from Workers static assets
 * (free, no daily write limit). Freshness doesn't depend on the server cache:
 * every storefront tab loads the live catalog from Supabase and stays in sync
 * over Realtime, so price/stock/photo changes show within about a second.
 * New products that weren't in the last build are rendered on demand.
 *
 * (The previous KV cache hit the free tier's 1,000 writes/day: ~61 writes per
 * deploy plus ISR re-writes every 5 minutes.)
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
