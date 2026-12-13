import { NextResponse } from "next/server";
import { harnessPack, novemberPack } from "@/lib/graphs/verifyPack";

export const dynamic = "force-dynamic";

/** The claim packs a verifier needs: the digest preimage, the digest, the onchain digest it must equal, and the per-hour trail. */
export async function GET(_: Request, { params }: { params: Promise<{ voyageId: string }> }) {
  const { voyageId } = await params;
  if (voyageId !== "orla-jansen") return NextResponse.json({ error: "unknown voyage" }, { status: 404 });
  return NextResponse.json({ voyageId, packs: [novemberPack(), await harnessPack()] }, { headers: { "cache-control": "no-store" } });
}
