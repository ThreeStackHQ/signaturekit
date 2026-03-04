"use client";

import { useEffect, useState } from "react";

interface Stats {
  plan: string;
  requestLimit: number;
  requestsThisMonth: number;
  pending: number;
  signed: number;
  declined: number;
}

export default function DashboardOverview() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then((d) => setStats(d.data))
      .catch(console.error);
  }, []);

  if (!stats) {
    return (
      <div className="text-gray-400">Loading...</div>
    );
  }

  const cards = [
    { label: "Requests this month", value: `${stats.requestsThisMonth}/${stats.requestLimit}` },
    { label: "Signed", value: stats.signed },
    { label: "Pending", value: stats.pending },
    { label: "Declined", value: stats.declined },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-100">Overview</h1>
      <p className="mb-6 text-sm text-gray-400">
        Plan: <span className="font-medium text-teal-400 capitalize">{stats.plan}</span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-gray-800 bg-gray-900 p-5"
          >
            <p className="text-sm text-gray-400">{card.label}</p>
            <p className="mt-1 text-2xl font-bold text-gray-100">
              {card.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
