"use client";

import { useState } from "react";

interface Webhook {
  id: string;
  url: string;
  secret: string;
  events: string[];
  active: boolean;
  createdAt: string;
}

interface Delivery {
  id: string;
  webhookId: string;
  event: string;
  statusCode: number;
  timestamp: string;
}

const ALL_EVENTS = [
  "document.signed",
  "document.declined",
  "document.expired",
  "document.voided",
];

const mockWebhooks: Webhook[] = [
  {
    id: "1",
    url: "https://myapp.com/webhooks/signatures",
    secret: "whsec_abc123...",
    events: ["document.signed", "document.declined"],
    active: true,
    createdAt: "2026-02-20",
  },
];

const mockDeliveries: Delivery[] = [
  { id: "d1", webhookId: "1", event: "document.signed", statusCode: 200, timestamp: "2026-03-03 14:30" },
  { id: "d2", webhookId: "1", event: "document.declined", statusCode: 200, timestamp: "2026-03-02 09:15" },
  { id: "d3", webhookId: "1", event: "document.signed", statusCode: 500, timestamp: "2026-03-01 16:45" },
];

function generateSecret(): string {
  return `whsec_${Math.random().toString(36).slice(2, 18)}`;
}

export default function WebhooksPage() {
  const [webhooks, setWebhooks] = useState<Webhook[]>(mockWebhooks);
  const [deliveries] = useState<Delivery[]>(mockDeliveries);
  const [showCreate, setShowCreate] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newSecret, setNewSecret] = useState(generateSecret());
  const [newEvents, setNewEvents] = useState<string[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  function toggleEvent(event: string) {
    setNewEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
  }

  function handleCreate() {
    if (!newUrl.trim() || newEvents.length === 0) return;
    setWebhooks((prev) => [
      {
        id: Math.random().toString(),
        url: newUrl,
        secret: newSecret,
        events: newEvents,
        active: true,
        createdAt: new Date().toISOString().split("T")[0],
      },
      ...prev,
    ]);
    setShowCreate(false);
    setNewUrl("");
    setNewSecret(generateSecret());
    setNewEvents([]);
  }

  function toggleActive(id: string) {
    setWebhooks((prev) =>
      prev.map((w) => (w.id === id ? { ...w, active: !w.active } : w))
    );
  }

  function handleDelete(id: string) {
    setWebhooks((prev) => prev.filter((w) => w.id !== id));
    setDeleteId(null);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Webhooks</h1>
          <p className="mt-1 text-slate-400">Get notified when events happen</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-500 transition-colors"
        >
          Add Webhook
        </button>
      </div>

      {/* Webhooks list */}
      <div className="mt-6 space-y-4">
        {webhooks.map((wh) => (
          <div key={wh.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <code className="block truncate text-sm text-teal-400">{wh.url}</code>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {wh.events.map((ev) => (
                    <span key={ev} className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      {ev}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">Created {wh.createdAt}</p>
              </div>
              <div className="flex items-center gap-3">
                {/* Active toggle */}
                <button
                  onClick={() => toggleActive(wh.id)}
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    wh.active ? "bg-teal-600" : "bg-slate-700"
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                      wh.active ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
                <button
                  onClick={() => setDeleteId(wh.id)}
                  className="rounded bg-red-900/30 px-2.5 py-1 text-xs text-red-400 hover:bg-red-900/50 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {webhooks.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-500">
            No webhooks configured
          </div>
        )}
      </div>

      {/* Recent Deliveries */}
      <div className="mt-10">
        <h2 className="text-lg font-semibold text-white">Recent Deliveries</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/50">
                <th className="px-4 py-3 text-left font-medium text-slate-400">Event</th>
                <th className="px-4 py-3 text-left font-medium text-slate-400">Status</th>
                <th className="px-4 py-3 text-left font-medium text-slate-400">Time</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((d) => (
                <tr key={d.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <code className="text-xs text-slate-300">{d.event}</code>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        d.statusCode >= 200 && d.statusCode < 300
                          ? "bg-green-500/10 text-green-500"
                          : "bg-red-500/10 text-red-500"
                      }`}
                    >
                      {d.statusCode}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400">{d.timestamp}</td>
                </tr>
              ))}
              {deliveries.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                    No deliveries yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Webhook Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold text-white">Add Webhook</h2>

            <label className="mt-4 block text-sm text-slate-400">Endpoint URL</label>
            <input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://yourapp.com/webhooks"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
            />

            <label className="mt-4 block text-sm text-slate-400">Signing Secret</label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="text"
                value={newSecret}
                onChange={(e) => setNewSecret(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white focus:border-teal-600 focus:outline-none"
              />
              <button
                onClick={() => setNewSecret(generateSecret())}
                className="shrink-0 rounded-lg bg-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-600"
              >
                Regenerate
              </button>
            </div>

            <label className="mt-4 block text-sm text-slate-400">Events</label>
            <div className="mt-2 space-y-2">
              {ALL_EVENTS.map((ev) => (
                <label key={ev} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newEvents.includes(ev)}
                    onChange={() => toggleEvent(ev)}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-teal-600 focus:ring-teal-600"
                  />
                  <code className="text-sm text-slate-300">{ev}</code>
                </label>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!newUrl.trim() || newEvents.length === 0}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm text-white hover:bg-teal-500 disabled:opacity-50"
              >
                Create Webhook
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold text-white">Delete Webhook</h2>
            <p className="mt-2 text-sm text-slate-400">
              This webhook will stop receiving events. This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteId)}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
