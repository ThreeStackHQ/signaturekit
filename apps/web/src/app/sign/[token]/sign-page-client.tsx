"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Script from "next/script";

type Tab = "draw" | "type" | "upload";

declare class SignaturePad {
  constructor(canvas: HTMLCanvasElement, options?: Record<string, unknown>);
  clear(): void;
  isEmpty(): boolean;
  toDataURL(type?: string): string;
}

export function SignPageClient({
  token,
  documentTitle,
  signerName,
  pdfUrl,
}: {
  token: string;
  documentTitle: string;
  signerName: string;
  pdfUrl: string | null;
}) {
  const [tab, setTab] = useState<Tab>("draw");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Draw
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sigPadRef = useRef<SignaturePad | null>(null);
  const [padReady, setPadReady] = useState(false);

  // Type
  const [typedName, setTypedName] = useState(signerName);
  const typeCanvasRef = useRef<HTMLCanvasElement>(null);

  // Upload
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);

  const initPad = useCallback(() => {
    if (canvasRef.current && typeof window !== "undefined" && (window as unknown as Record<string, unknown>).SignaturePad) {
      const PadClass = (window as unknown as { SignaturePad: typeof SignaturePad }).SignaturePad;
      sigPadRef.current = new PadClass(canvasRef.current, {
        backgroundColor: "rgb(255, 255, 255)",
      });
      setPadReady(true);
    }
  }, []);

  useEffect(() => {
    initPad();
  }, [initPad]);

  function getSignatureDataUrl(): string | null {
    if (tab === "draw") {
      if (!sigPadRef.current || sigPadRef.current.isEmpty()) return null;
      return sigPadRef.current.toDataURL("image/png");
    }
    if (tab === "type") {
      const canvas = typeCanvasRef.current;
      if (!canvas || !typedName.trim()) return null;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "black";
      ctx.font = "48px 'Dancing Script', cursive";
      ctx.textBaseline = "middle";
      ctx.fillText(typedName, 20, canvas.height / 2);
      return canvas.toDataURL("image/png");
    }
    if (tab === "upload") {
      return uploadPreview;
    }
    return null;
  }

  async function handleSubmit() {
    const signatureDataUrl = getSignatureDataUrl();
    if (!signatureDataUrl) {
      setError("Please provide a signature");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch(`/api/sign/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signatureDataUrl, method: tab }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Failed to submit signature");
        return;
      }
      setDone(data.data.downloadUrl);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDecline() {
    if (!confirm("Are you sure you want to decline signing this document?"))
      return;

    setLoading(true);
    try {
      await fetch(`/api/sign/${token}/decline`, { method: "POST" });
      setDone("declined");
    } catch {
      setError("Failed to decline");
    } finally {
      setLoading(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUploadPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-teal-400">
            {done === "declined" ? "Document Declined" : "Document Signed!"}
          </h1>
          <p className="mt-2 text-gray-400">
            {done === "declined"
              ? "You have declined to sign this document."
              : "Your signed document is ready."}
          </p>
          {done !== "declined" && (
            <a
              href={done}
              className="mt-4 inline-block rounded-md bg-teal-600 px-6 py-2 font-medium text-white hover:bg-teal-700"
            >
              Download Signed PDF
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://cdn.jsdelivr.net/npm/signature_pad@4.1.7/dist/signature_pad.umd.min.js"
        onLoad={initPad}
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&display=swap"
      />

      <div className="min-h-screen bg-gray-950 px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-teal-400">SignatureKit</h1>
            <p className="mt-1 text-gray-400">
              Sign: <strong className="text-gray-200">{documentTitle}</strong>
            </p>
            <p className="text-sm text-gray-500">Signer: {signerName}</p>
          </div>

          {pdfUrl && (
            <iframe
              src={pdfUrl}
              className="mb-6 w-full rounded-lg border border-gray-700"
              style={{ height: 500 }}
              title="Document preview"
            />
          )}

          <div className="rounded-lg border border-gray-700 bg-gray-900 p-6">
            <div className="mb-4 flex gap-2">
              {(["draw", "type", "upload"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-md px-4 py-2 text-sm font-medium capitalize ${
                    tab === t
                      ? "bg-teal-600 text-white"
                      : "bg-gray-800 text-gray-400 hover:text-gray-200"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {tab === "draw" && (
              <div>
                <canvas
                  ref={canvasRef}
                  width={500}
                  height={200}
                  className="w-full rounded border border-gray-600 bg-white"
                />
                <button
                  onClick={() => sigPadRef.current?.clear()}
                  className="mt-2 text-sm text-gray-400 hover:text-gray-200"
                >
                  Clear
                </button>
              </div>
            )}

            {tab === "type" && (
              <div>
                <input
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  className="w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-gray-100 focus:border-teal-500 focus:outline-none"
                  placeholder="Type your name"
                />
                <div
                  className="mt-3 rounded border border-gray-600 bg-white p-4"
                  style={{
                    fontFamily: "'Dancing Script', cursive",
                    fontSize: 36,
                    color: "black",
                    minHeight: 80,
                  }}
                >
                  {typedName}
                </div>
                <canvas
                  ref={typeCanvasRef}
                  width={500}
                  height={100}
                  className="hidden"
                />
              </div>
            )}

            {tab === "upload" && (
              <div>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleFileUpload}
                  className="block w-full text-sm text-gray-400 file:mr-4 file:rounded-md file:border-0 file:bg-teal-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-teal-700"
                />
                {uploadPreview && (
                  <img
                    src={uploadPreview}
                    alt="Signature preview"
                    className="mt-3 max-h-32 rounded border border-gray-600 bg-white p-2"
                  />
                )}
              </div>
            )}

            {error && (
              <p className="mt-3 text-sm text-red-400">{error}</p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 rounded-md bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {loading ? "Submitting…" : "Sign Document"}
              </button>
              <button
                onClick={handleDecline}
                disabled={loading}
                className="rounded-md border border-gray-600 px-4 py-2 text-sm text-gray-400 hover:border-gray-500 hover:text-gray-300 disabled:opacity-50"
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
