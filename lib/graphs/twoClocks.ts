import { computeStatement } from "../laytime/clock";
import type { ClockInput, Statement } from "../laytime/types";

export interface GraphClockOut {
  laytime_used_minutes: number; expired_at: number | null; demurrage_minutes: number; demurrage_cents: number;
  despatch_minutes: number; despatch_cents: number; refused: string | null;
}

export interface TwoClocks {
  agree: boolean;
  appCents: bigint;
  graphCents: bigint;
  differences: string[];
  app: Statement;
}

/**
 * The second clock. The graph's clock script and Laydays' own clock compute the money independently from the same
 * rulings. A claim is presentable only when they agree to the cent, to the minute and on the minute laytime ended.
 */
export function compareClocks(input: ClockInput, graph: GraphClockOut): TwoClocks {
  const app = computeStatement(input);
  const differences: string[] = [];
  if (graph.refused) differences.push(`the graph clock refused: ${graph.refused}`);
  if (BigInt(graph.demurrage_cents) !== app.demurrageCents) differences.push(`demurrage cents differ: app ${app.demurrageCents}, graph ${graph.demurrage_cents}`);
  if (BigInt(graph.despatch_cents) !== app.despatchCents) differences.push(`despatch cents differ: app ${app.despatchCents}, graph ${graph.despatch_cents}`);
  if (graph.demurrage_minutes !== app.demurrageMinutes) differences.push(`demurrage minutes differ: app ${app.demurrageMinutes}, graph ${graph.demurrage_minutes}`);
  if (graph.laytime_used_minutes !== app.laytimeUsedMinutes) differences.push(`laytime used differs: app ${app.laytimeUsedMinutes}, graph ${graph.laytime_used_minutes}`);
  if (graph.expired_at !== app.expiredAt) differences.push(`the minute laytime ended differs: app ${app.expiredAt}, graph ${graph.expired_at}`);
  return { agree: differences.length === 0, appCents: app.demurrageCents, graphCents: BigInt(graph.demurrage_cents), differences, app };
}
