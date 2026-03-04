"use client";

import { useEffect, useState } from "react";

interface Webhook {
  id: string;
  url: string;
  events: string[];
  isActive: boolean;
  createdAt: string;
}

const allEvents = [
  "document.signed",
  "document.declined",
  "document.expired",
  "document.voided",
];

export default function WebhooksPage() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const [secret, setSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/dashboard/webhooks")
      .then((r) => r.json())
      .then((d) => setWebhooks(d.data))
      .catch(console.error);
  }, []);

  function toggleEvent(event: string) {
    setEvents((prev) =>
      prev.includes(event)
        ? prev.filter((e) => e !== event)
        : [...prev, event],
    );
  }

  async function handleCreate() {
    if (!url.trim() || events.length === 0) return;
    setLoading(true);

    const res = await fetch("/api/dashboard/webhooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, events }),
    });
    const data = await res.json();
    setLoading(false);

    if (res.ok) {
      setSecret(data.data.secret);
      setWebhooks((prev) => [data.data, ...prev]);
      setUrl("");
      setEvents([]);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this webhook?")) return;

    const res = await fetch(`/api/dashboard/webhooks/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setWebhooks((prev) => prev.filter((w) => w.id !== id));
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-100">Webhooks</h1>
        <button
          onClick={() => {
            setShowCreate(true);
            setSecret(null);
          }}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Add Webhook
        </button>
      </div>

      {showCreate && (
        <div className="mb-6 rounded-lg border border-gray-800 bg-gray-900 p-4 space-y-4">
          {secret ? (
            <div>
              <p className="mb-2 text-sm text-yellow-300">
                Webhook secret — copy it now:
              </p>
              <code className="block rounded bg-gray-800 px-3 py-2 text-sm text-gray-200">
                {secret}
              </code>
              <button
                onClick={() => {
                  setShowCreate(false);
                  setSecret(null);
                }}
                className="mt-3 text-sm text-gray-400 hover:text-gray-300"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-app.com/webhook"
                className="w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-teal-500 focus:outline-none"
              />
              <div className="flex flex-wrap gap-2">
                {allEvents.map((event) => (
                  <label
                    key={event}
                    className="flex items-center gap-2 text-sm text-gray-300"
                  >
                    <input
                      type="checkbox"
                      checked={events.includes(event)}
                      onChange={() => toggleEvent(event)}
                      className="rounded border-gray-600 bg-gray-800 text-teal-600 focus:ring-teal-500"
                    />
                    {event}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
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
            </>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-800 bg-gray-900">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-400">URL</th>
              <th className="px-4 py-3 font-medium text-gray-400">Events</th>
              <th className="px-4 py-3 font-medium text-gray-400">Status</th>
              <th className="px-4 py-3 font-medium text-gray-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {webhooks.map((w) => (
              <tr key={w.id} className="bg-gray-950 hover:bg-gray-900">
                <td className="px-4 py-3 text-gray-200 max-w-xs truncate">
                  {w.url}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {w.events.map((e) => (
                      <span
                        key={e}
                        className="rounded bg-gray-800 px-2 py-0.5 text-xs text-gray-400"
                      >
                        {e}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {w.isActive ? (
                    <span className="text-xs text-green-400">Active</span>
                  ) : (
                    <span className="text-xs text-gray-500">Inactive</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => handleDelete(w.id)}
                    className="text-xs text-red-400 hover:text-red-300"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {webhooks.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  No webhooks configured
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
