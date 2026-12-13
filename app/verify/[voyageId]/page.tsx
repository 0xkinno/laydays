import { notFound } from "next/navigation";
import { Page } from "@/components/shell/Page";
import { VerifyPanel } from "@/components/verify/VerifyPanel";
import { harnessPack, novemberPack } from "@/lib/graphs/verifyPack";

export const dynamic = "force-dynamic";

export default async function Verify({ params }: { params: Promise<{ voyageId: string }> }) {
  const { voyageId } = await params;
  if (voyageId !== "orla-jansen") notFound();
  const packs = [novemberPack(), await harnessPack()];
  return (
    <Page tag="Verify a claim" title="Check the claim yourself" wide intro="A claim carries the statement a person signed on Base. This page rebuilds its digest in your browser from the pack below and compares it with the digest recorded onchain. Change one hour and the digest no longer matches.">
      <VerifyPanel packs={packs} />
    </Page>
  );
}
