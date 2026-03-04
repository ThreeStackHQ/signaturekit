"use client";

import { useEffect, useState } from "react";

interface SignRequest {
  id: string;
  documentTitle: string;
  signerEmail: string;
  signerName: string;
  status: string;
  createdAt: string;
  expiresAt: string;
  signedAt: string | null;
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-900/50 text-yellow-300",
  signed: "bg-green-900/50 text-green-300",
  declined: "bg-red-900/50 text-red-300",
  expired: "bg-gray-800 text-gray-400",
  voided: "bg-gray-800 text-gray-400",
};

export default function RequestsPage() {
  const [requests, setRequests] = useState<SignRequest[]>([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/dashboard/requests")
      .then((r) => r.json())
      .then((d) => setRequests(d.data))
      .catch(console.error);
  }, []);

  const filtered =
    filter === "all"
      ? requests
      : requests.filter((r) => r.status === filter);

  async function handleVoid(id: string) {
    if (!confirm("Void this request? The signer will no longer be able to sign."))
      return;

    const res = await fetch(`/api/dashboard/requests/${id}/void`, {
      method: "PATCH",
    });
    if (res.ok) {
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "voided" } : r)),
      );
    }
  }

  async function handleDownload(id: string) {
    const res = await fetch(`/api/v1/requests/${id}`);
    const data = await res.json();
    if (data.data?.downloadUrl) {
      window.open(data.data.downloadUrl, "_blank");
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-100">Requests</h1>

      <div className="mb-4 flex gap-2">
        {["all", "pending", "signed", "declined", "expired", "voided"].map(
          (s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-md px-3 py-1 text-sm capitalize ${
                filter === s
                  ? "bg-teal-600 text-white"
                  : "bg-gray-800 text-gray-400 hover:text-gray-200"
              }`}
            >
              {s}
            </button>
          ),
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-800 bg-gray-900">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-400">Signer</th>
              <th className="px-4 py-3 font-medium text-gray-400">Email</th>
              <th className="px-4 py-3 font-medium text-gray-400">Status</th>
              <th className="px-4 py-3 font-medium text-gray-400">Created</th>
              <th className="px-4 py-3 font-medium text-gray-400">Expires</th>
              <th className="px-4 py-3 font-medium text-gray-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filtered.map((r) => (
              <tr key={r.id} className="bg-gray-950 hover:bg-gray-900">
                <td className="px-4 py-3 text-gray-200">{r.signerName}</td>
                <td className="px-4 py-3 text-gray-400">{r.signerEmail}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusColors[r.status] ?? ""}`}
                  >
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-400">
                  {new Date(r.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-gray-400">
                  {new Date(r.expiresAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {r.status === "signed" && (
                      <button
                        onClick={() => handleDownload(r.id)}
                        className="text-xs text-teal-400 hover:text-teal-300"
                      >
                        Download
                      </button>
                    )}
                    {r.status === "pending" && (
                      <button
                        onClick={() => handleVoid(r.id)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Void
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No requests found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
