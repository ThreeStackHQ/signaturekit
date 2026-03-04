"use client";

import { useState } from "react";

interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  status: "active" | "revoked";
}

// Mock data
const mockKeys: ApiKey[] = [
  { id: "1", name: "Production", prefix: "sk_live_abc1", createdAt: "2026-02-15", status: "active" },
  { id: "2", name: "Development", prefix: "sk_test_xyz9", createdAt: "2026-01-20", status: "active" },
  { id: "3", name: "Old key", prefix: "sk_live_old1", createdAt: "2025-12-01", status: "revoked" },
];

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>(mockKeys);
  const [showCreate, setShowCreate] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [revokeId, setRevokeId] = useState<string | null>(null);

  function handleCreate() {
    if (!newKeyName.trim()) return;
    // TODO: POST /api/dashboard/api-keys
    const fullKey = `sk_live_${Math.random().toString(36).slice(2, 34)}`;
    setCreatedKey(fullKey);
    setKeys((prev) => [
      {
        id: Math.random().toString(),
        name: newKeyName,
        prefix: fullKey.slice(0, 14),
        createdAt: new Date().toISOString().split("T")[0],
        status: "active",
      },
      ...prev,
    ]);
    setNewKeyName("");
  }

  function handleRevoke(id: string) {
    // TODO: DELETE /api/dashboard/api-keys/[id]
    setKeys((prev) =>
      prev.map((k) => (k.id === id ? { ...k, status: "revoked" as const } : k))
    );
    setRevokeId(null);
  }

  async function copyToClipboard(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">API Keys</h1>
          <p className="mt-1 text-slate-400">Manage your API keys for programmatic access</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setCreatedKey(null); }}
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-500 transition-colors"
        >
          Create Key
        </button>
      </div>

      {/* Keys table */}
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/50">
              <th className="px-4 py-3 text-left font-medium text-slate-400">Name</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Key</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Created</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Status</th>
              <th className="px-4 py-3 text-left font-medium text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((key) => (
              <tr key={key.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                <td className="px-4 py-3 text-white">{key.name}</td>
                <td className="px-4 py-3">
                  <code className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                    {key.prefix}...
                  </code>
                </td>
                <td className="px-4 py-3 text-slate-400">{key.createdAt}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      key.status === "active"
                        ? "bg-green-500/10 text-green-500"
                        : "bg-slate-500/10 text-slate-400"
                    }`}
                  >
                    {key.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {key.status === "active" && (
                    <button
                      onClick={() => setRevokeId(key.id)}
                      className="rounded bg-red-900/30 px-2.5 py-1 text-xs text-red-400 hover:bg-red-900/50 transition-colors"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {keys.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No API keys yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create Key Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
            {createdKey ? (
              <>
                <h2 className="text-lg font-semibold text-white">API Key Created</h2>
                <div className="mt-4 rounded-lg border border-red-800/50 bg-red-900/10 p-3">
                  <p className="text-sm font-medium text-red-400">
                    Save this key — it will never be shown again
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-800 p-3">
                  <code className="flex-1 break-all text-sm text-teal-400">{createdKey}</code>
                  <button
                    onClick={() => copyToClipboard(createdKey)}
                    className="shrink-0 rounded bg-slate-700 px-3 py-1 text-xs text-white hover:bg-slate-600"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
                <button
                  onClick={() => { setShowCreate(false); setCreatedKey(null); }}
                  className="mt-6 w-full rounded-lg bg-slate-800 py-2 text-sm text-slate-300 hover:bg-slate-700"
                >
                  Done
                </button>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-white">Create API Key</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Give your key a name to identify it later.
                </p>
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g. Production"
                  className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
                />
                <div className="mt-6 flex justify-end gap-3">
                  <button
                    onClick={() => setShowCreate(false)}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreate}
                    disabled={!newKeyName.trim()}
                    className="rounded-lg bg-teal-600 px-4 py-2 text-sm text-white hover:bg-teal-500 disabled:opacity-50"
                  >
                    Create
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Revoke Modal */}
      {revokeId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold text-white">Revoke API Key</h2>
            <p className="mt-2 text-sm text-slate-400">
              This key will immediately stop working. This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setRevokeId(null)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRevoke(revokeId)}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500"
              >
                Revoke Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
