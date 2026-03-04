"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type TabId = "draw" | "type" | "upload";
type SignRequestStatus = "pending" | "signed" | "declined" | "expired" | "voided";

interface SignRequestData {
  id: string;
  status: SignRequestStatus;
  documentUrl: string;
  signerName: string;
  signerEmail: string;
  requesterName: string;
  fields: Array<{ type: string; page: number; x: number; y: number; w: number; h: number }>;
}

const FONTS = [
  { label: "Cursive", value: "cursive" },
  { label: "Dancing Script", value: "'Dancing Script', cursive" },
];

export default function SignPage({ params }: { params: { token: string } }) {
  const [data, setData] = useState<SignRequestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("draw");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [declined, setDeclined] = useState(false);

  // Draw
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Type
  const [typedName, setTypedName] = useState("");
  const [selectedFont, setSelectedFont] = useState(FONTS[0].value);
  const typeCanvasRef = useRef<HTMLCanvasElement>(null);

  // Upload
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  const { token } = params;

  useEffect(() => {
    async function fetchRequest() {
      try {
        const res = await fetch(`/api/sign/${token}`);
        if (!res.ok) throw new Error("Request not found");
        const json: unknown = await res.json();
        setData(json as SignRequestData);
      } catch {
        // Mock data for UI development
        setData({
          id: "mock-1",
          status: "pending",
          documentUrl: "/sample.pdf",
          signerName: "Jane Cooper",
          signerEmail: "jane@example.com",
          requesterName: "Acme Corp",
          fields: [{ type: "signature", page: 1, x: 100, y: 680, w: 200, h: 60 }],
        });
      } finally {
        setLoading(false);
      }
    }
    fetchRequest();
  }, [token]);

  // Draw canvas setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#0d9488";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [data]);

  // Type canvas render
  useEffect(() => {
    const canvas = typeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (typedName) {
      ctx.fillStyle = "#0d9488";
      ctx.font = `36px ${selectedFont}`;
      ctx.textBaseline = "middle";
      ctx.fillText(typedName, 16, canvas.height / 2);
    }
  }, [typedName, selectedFont]);

  const getPos = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      if ("touches" in e) {
        return {
          x: e.touches[0].clientX - rect.left,
          y: e.touches[0].clientY - rect.top,
        };
      }
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    },
    []
  );

  function startDrawing(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    setIsDrawing(true);
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  }

  function stopDrawing() {
    setIsDrawing(false);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function getSignatureData(): string | null {
    if (activeTab === "draw") {
      return canvasRef.current?.toDataURL("image/png") ?? null;
    }
    if (activeTab === "type") {
      return typeCanvasRef.current?.toDataURL("image/png") ?? null;
    }
    if (activeTab === "upload") {
      return uploadedImage;
    }
    return null;
  }

  async function handleSubmit() {
    const signatureData = getSignatureData();
    if (!signatureData) return;
    setSubmitting(true);
    try {
      await fetch(`/api/sign/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signatureImage: signatureData }),
      });
      setSubmitted(true);
    } catch {
      // handle error
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDecline() {
    try {
      await fetch(`/api/sign/${token}/decline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: declineReason }),
      });
      setDeclined(true);
      setShowDeclineModal(false);
    } catch {
      // handle error
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <p className="text-slate-400">Request not found.</p>
      </div>
    );
  }

  if (data.status !== "pending") {
    const messages: Record<string, string> = {
      signed: "This document has already been signed.",
      declined: "This signing request was declined.",
      expired: "This signing request has expired.",
      voided: "This signing request has been voided.",
    };
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-800">
            <svg className="h-8 w-8 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <p className="text-lg text-white">{messages[data.status] ?? "This request is no longer available."}</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
            <svg className="h-8 w-8 text-green-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-white">Document Signed!</h2>
          <p className="mt-2 text-slate-400">You will receive a confirmation email.</p>
        </div>
      </div>
    );
  }

  if (declined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-white">Request Declined</h2>
          <p className="mt-2 text-slate-400">The requester has been notified.</p>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: "draw", label: "Draw" },
    { id: "type", label: "Type" },
    { id: "upload", label: "Upload" },
  ];

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900 px-6 py-4">
        <div className="flex items-center gap-2">
          <svg className="h-5 w-5 text-teal-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          <span className="font-semibold text-white">SignatureKit</span>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row">
        {/* PDF Viewer — Left 60% */}
        <div className="w-full border-b border-slate-800 lg:w-3/5 lg:border-b-0 lg:border-r">
          <div className="p-4">
            <object
              data={data.documentUrl}
              type="application/pdf"
              className="h-[50vh] w-full rounded-lg bg-slate-800 lg:h-[calc(100vh-80px)]"
            >
              <div className="flex h-full items-center justify-center">
                <p className="text-slate-400">
                  PDF preview not available.{" "}
                  <a href={data.documentUrl} className="text-teal-500 hover:underline" target="_blank" rel="noopener noreferrer">
                    Download PDF
                  </a>
                </p>
              </div>
            </object>
          </div>
        </div>

        {/* Signature Panel — Right 40% */}
        <div className="w-full lg:w-2/5">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-white">{data.signerName}</h2>
            <p className="mt-1 text-sm text-slate-400">
              Signing document for {data.requesterName}
            </p>

            {/* Tabs */}
            <div className="mt-6 flex rounded-lg bg-slate-800 p-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? "bg-teal-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Draw Tab */}
            {activeTab === "draw" && (
              <div className="mt-4">
                <canvas
                  ref={canvasRef}
                  width={400}
                  height={150}
                  className="w-full cursor-crosshair rounded-lg border border-slate-700 bg-white"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
                <button
                  onClick={clearCanvas}
                  className="mt-2 text-sm text-slate-400 hover:text-white transition-colors"
                >
                  Clear
                </button>
              </div>
            )}

            {/* Type Tab */}
            {activeTab === "type" && (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  placeholder="Type your name"
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
                />
                <select
                  value={selectedFont}
                  onChange={(e) => setSelectedFont(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white focus:border-teal-600 focus:outline-none"
                >
                  {FONTS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <canvas
                  ref={typeCanvasRef}
                  width={400}
                  height={150}
                  className="w-full rounded-lg border border-slate-700 bg-white"
                />
              </div>
            )}

            {/* Upload Tab */}
            {activeTab === "upload" && (
              <div className="mt-4">
                <label className="flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed border-slate-700 p-6 transition-colors hover:border-teal-600">
                  <svg className="h-8 w-8 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" x2="12" y1="3" y2="15" />
                  </svg>
                  <p className="mt-2 text-sm text-slate-400">Click to upload signature image</p>
                  <p className="text-xs text-slate-500">PNG or JPEG</p>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                {uploadedImage && (
                  <div className="mt-3 rounded-lg border border-slate-700 bg-white p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={uploadedImage} alt="Uploaded signature" className="max-h-[150px] w-full object-contain" />
                  </div>
                )}
              </div>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="mt-6 w-full rounded-lg bg-teal-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-500 disabled:opacity-50"
            >
              {submitting ? "Signing..." : "Sign Document"}
            </button>

            {/* Decline */}
            <button
              onClick={() => setShowDeclineModal(true)}
              className="mt-3 w-full text-sm text-slate-500 hover:text-red-400 transition-colors"
            >
              Decline to sign
            </button>
          </div>
        </div>
      </div>

      {/* Decline Modal */}
      {showDeclineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold text-white">Decline to Sign</h2>
            <p className="mt-2 text-sm text-slate-400">
              Optionally provide a reason for declining.
            </p>
            <textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason (optional)"
              rows={3}
              className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
            />
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowDeclineModal(false)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDecline}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500"
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
