import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { signRequests } from "@signaturekit/db";
import { getPresignedUrl } from "@/lib/r2";
import { SignPageClient } from "./sign-page-client";

export default async function SignPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const [sr] = await db()
    .select()
    .from(signRequests)
    .where(eq(signRequests.token, token))
    .limit(1);

  if (!sr) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-400">Not Found</h1>
          <p className="mt-2 text-gray-400">This signing link is invalid.</p>
        </div>
      </div>
    );
  }

  const isExpired = new Date() > sr.expiresAt && sr.status === "pending";

  if (sr.status !== "pending" || isExpired) {
    const statusMessages: Record<string, { title: string; desc: string }> = {
      signed: {
        title: "Already Signed",
        desc: "This document has already been signed.",
      },
      declined: {
        title: "Declined",
        desc: "This document was declined.",
      },
      voided: {
        title: "Voided",
        desc: "This document has been voided by the sender.",
      },
      expired: {
        title: "Expired",
        desc: "This signing link has expired.",
      },
    };

    const status = isExpired ? "expired" : sr.status;
    const msg = statusMessages[status] ?? {
      title: "Unavailable",
      desc: "This document is no longer available for signing.",
    };

    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-yellow-400">{msg.title}</h1>
          <p className="mt-2 text-gray-400">{msg.desc}</p>
        </div>
      </div>
    );
  }

  let pdfUrl: string | null = null;
  if (sr.r2KeyOriginal) {
    pdfUrl = await getPresignedUrl(sr.r2KeyOriginal, 900);
  }

  return (
    <SignPageClient
      token={token}
      documentTitle={sr.documentTitle}
      signerName={sr.signerName}
      pdfUrl={pdfUrl}
    />
  );
}
