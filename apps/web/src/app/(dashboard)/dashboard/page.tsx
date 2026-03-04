"use client";

import { useState } from "react";

type RequestStatus = "pending" | "signed" | "declined" | "expired" | "voided";

interface SignRequest {
  id: string;
  signerName: string;
  signerEmail: string;
  status: RequestStatus;
  createdAt: string;
  expiresAt: string;
  signedAt: string | null;
  signedPdfUrl: string | null;
}

const statusColors: Record<RequestStatus, string> = {
  pending: "bg-yellow-500/10 text-yellow-500",
  signed: "bg-green-500/10 text-green-500",
  declined: "bg-red-500/10 text-red-500",
  expired: "bg-gray-500/10 text-gray-400",
  voided: "bg-slate-500/10 text-slate-400",
};

const filterOptions: Array<{ label: string; value: RequestStatus | "all" }> = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Signed", value: "signed" },
  { label: "Declined", value: "declined" },
  { label: "Expired", value: "expired" },
];

// Mock data — replace with API fetch
const mockStats = {
  total: 42,
  signed: 28,
  pending: 8,
  declined: 6,
};

const mockRequests: SignRequest[] = [
  { id: "1", signerName: "Jane Cooper", signerEmail: "jane@example.com", status: "signed", createdAt: "2026-03-01", expiresAt: "2026-03-15", signedAt: "2026-03-02", signedPdfUrl: "#" },
  { id: "2", signerName: "Alex Johnson", signerEmail: "alex@example.com", status: "pending", createdAt: "2026-03-02", expiresAt: "2026-03-16", signedAt: null, signedPdfUrl: null },
  { id: "3", signerName: "Maria Garcia", signerEmail: "maria@example.com", status: "declined", createdAt: "2026-02-28", expiresAt: "2026-03-14", signedAt: null, signedPdfUrl: null },
  { id: "4", signerName: "Tom Wilson", signerEmail: "tom@example.com", status: "expired", createdAt: "2026-02-15", expiresAt: "2026-03-01", signedAt: null, signedPdfUrl: null },
  { id: "5", signerName: "Sara Chen", signerEmail: "sara@example.com", status: "signed", createdAt: "2026-03-03", expiresAt: "2026-03-17", signedAt: "2026-03-03", signedPdfUrl: "#" },
];

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [filter, setFilter] = useState<RequestStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [voidModalId, setVoidModalId] = useState<string | null>(null);
  const perPage = 20;

  const filtered =
    filter === "all"
      ? mockRequests
      : mockRequests.filter((r) => r.status === filter);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  function handleVoid(id: string) {
    // TODO: DELETE /api/dashboard/requests/[id]
    console.log("Voiding request", id);
    setVoidModalId(null);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Requests</h1>
      <p className="mt-1 text-slate-400">Manage your signature requests</p>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Requests" value={mockStats.total} color="text-white" />
        <StatCard label="Signed" value={mockStats.signed} color="text-green-500" />
        <StatCard label="Pending" value={mockStats.pending} color="text-yellow-500" />
        <StatCard label="Declined" value={mockStats.declined} color="text-red-500" />
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-wrap gap-2">
        {filterOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => { setFilter(opt.value); setPage(1); }}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
              filter === opt.value
                ? "bg-teal-600 text-white"
                : "bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/50">
              <th className="px-4 py-3 text-left font-medium text-slate-400">Signer</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Email</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Status</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Created</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Expires</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Signed</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((req) => (
              <tr key={req.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                <td className="px-4 py-3 text-white">{req.signerName}</td>
                <td className="px-4 py-3 text-slate-400">{req.signerEmail}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusColors[req.status]}`}>
                    {req.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-400">{req.createdAt}</td>
                <td className="px-4 py-3 text-slate-400">{req.expiresAt}</td>
                <td className="px-4 py-3 text-slate-400">{req.signedAt ?? "—"}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {req.status === "signed" && req.signedPdfUrl && (
                      <a
                        href={req.signedPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded bg-slate-700 px-2.5 py-1 text-xs text-white hover:bg-slate-600 transition-colors"
                      >
                        Download
                      </a>
                    )}
                    {req.status === "pending" && (
                      <button
                        onClick={() => setVoidModalId(req.id)}
                        className="rounded bg-red-900/30 px-2.5 py-1 text-xs text-red-400 hover:bg-red-900/50 transition-colors"
                      >
                        Void
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No requests found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-slate-400 hover:text-white disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-slate-400 hover:text-white disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Void confirmation modal */}
      {voidModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold text-white">Void Request</h2>
            <p className="mt-2 text-sm text-slate-400">
              Are you sure you want to void this signature request? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setVoidModalId(null)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => handleVoid(voidModalId)}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500"
              >
                Void Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
