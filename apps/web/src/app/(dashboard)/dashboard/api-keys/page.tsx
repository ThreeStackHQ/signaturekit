"use client";

import { useEffect, useState } from "react";

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  createdAt: string;
  revokedAt: string | null;
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/dashboard/api-keys")
      .then((r) => r.json())
      .then((d) => setKeys(d.data))
      .catch(console.error);
  }, []);

  async function handleCreate() {
    if (!name.trim()) return;
    setLoading(true);

    const res = await fetch("/api/dashboard/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    setLoading(false);

    if (res.ok) {
      setNewKey(data.data.key);
      setKeys((prev) => [
        { id: data.data.id, name: data.data.name, keyPrefix: data.data.keyPrefix, createdAt: data.data.createdAt, revokedAt: null },
        ...prev,
      ]);
      setName("");
    }
  }

  async function handleRevoke(id: string) {
    if (!confirm("Revoke this API key? This cannot be undone.")) return;

    const res = await fetch(`/api/dashboard/api-keys/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setKeys((prev) =>
        prev.map((k) =>
          k.id === id ? { ...k, revokedAt: new Date().toISOString() } : k,
        ),
      );
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-100">API Keys</h1>
        <button
          onClick={() => {
            setShowCreate(true);
            setNewKey(null);
          }}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Create Key
        </button>
      </div>

      {showCreate && (
        <div className="mb-6 rounded-lg border border-gray-800 bg-gray-900 p-4">
          {newKey ? (
            <div>
              <p className="mb-2 text-sm text-yellow-300">
                Copy this key now — you won&apos;t see it again!
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded bg-gray-800 px-3 py-2 text-sm text-gray-200">
                  {newKey}
                </code>
                <button
                  onClick={() => copyToClipboard(newKey)}
                  className="rounded-md bg-teal-600 px-3 py-2 text-sm text-white hover:bg-teal-700"
                >
                  Copy
                </button>
              </div>
              <button
                onClick={() => {
                  setShowCreate(false);
                  setNewKey(null);
                }}
                className="mt-3 text-sm text-gray-400 hover:text-gray-300"
              >
                Done
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Key name (e.g. Production)"
                className="flex-1 rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-teal-500 focus:outline-none"
              />
              <button
                onClick={handleCreate}
                disabled={loading}
                className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {loading ? "Creating…" : "Create"}
              </button>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-md px-3 py-2 text-sm text-gray-400 hover:text-gray-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-800 bg-gray-900">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-400">Name</th>
              <th className="px-4 py-3 font-medium text-gray-400">Key Prefix</th>
              <th className="px-4 py-3 font-medium text-gray-400">Created</th>
              <th className="px-4 py-3 font-medium text-gray-400">Status</th>
              <th className="px-4 py-3 font-medium text-gray-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {keys.map((k) => (
              <tr key={k.id} className="bg-gray-950 hover:bg-gray-900">
                <td className="px-4 py-3 text-gray-200">{k.name}</td>
                <td className="px-4 py-3">
                  <code className="text-gray-400">{k.keyPrefix}…</code>
                </td>
                <td className="px-4 py-3 text-gray-400">
                  {new Date(k.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  {k.revokedAt ? (
                    <span className="text-xs text-red-400">Revoked</span>
                  ) : (
                    <span className="text-xs text-green-400">Active</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {!k.revokedAt && (
                    <button
                      onClick={() => handleRevoke(k.id)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {keys.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  No API keys yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
