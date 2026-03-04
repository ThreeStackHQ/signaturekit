"use client";

import { useEffect, useState } from "react";

interface BillingData {
  plan: string;
  requestsThisMonth: number;
  requestLimit: number;
}

const plans = [
  {
    name: "Free",
    price: "$0/mo",
    requests: "3/month",
    features: ["Draw/Type/Upload signatures", "PDF stamping", "Email notifications"],
  },
  {
    name: "Indie",
    price: "$9/mo",
    requests: "50/month",
    features: ["Everything in Free", "Webhooks", "Priority support"],
  },
  {
    name: "Pro",
    price: "$29/mo",
    requests: "Unlimited",
    features: ["Everything in Indie", "Multi-signer", "Custom branding"],
  },
];

export default function BillingPage() {
  const [billing, setBilling] = useState<BillingData | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then((d) =>
        setBilling({
          plan: d.data.plan,
          requestsThisMonth: d.data.requestsThisMonth,
          requestLimit: d.data.requestLimit,
        }),
      )
      .catch(console.error);
  }, []);

  async function handleUpgrade(plan: string) {
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: plan.toLowerCase() }),
    });
    const data = await res.json();
    if (data.data?.url) {
      window.location.href = data.data.url;
    }
  }

  if (!billing) {
    return <div className="text-gray-400">Loading...</div>;
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-100">Billing</h1>

      <div className="mb-8 rounded-lg border border-gray-800 bg-gray-900 p-5">
        <p className="text-sm text-gray-400">Current plan</p>
        <p className="text-lg font-bold capitalize text-teal-400">
          {billing.plan}
        </p>
        <p className="mt-1 text-sm text-gray-400">
          {billing.requestsThisMonth} / {billing.requestLimit} requests this
          month
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent =
            plan.name.toLowerCase() === billing.plan;
          return (
            <div
              key={plan.name}
              className={`rounded-lg border p-5 ${
                isCurrent
                  ? "border-teal-600 bg-teal-600/10"
                  : "border-gray-800 bg-gray-900"
              }`}
            >
              <h3 className="text-lg font-bold text-gray-100">{plan.name}</h3>
              <p className="text-2xl font-bold text-teal-400">{plan.price}</p>
              <p className="mt-1 text-sm text-gray-400">{plan.requests}</p>
              <ul className="mt-4 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="text-sm text-gray-300">
                    {f}
                  </li>
                ))}
              </ul>
              {isCurrent ? (
                <p className="mt-4 text-center text-sm text-teal-400">
                  Current plan
                </p>
              ) : (
                <button
                  onClick={() => handleUpgrade(plan.name)}
                  className="mt-4 w-full rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
                >
                  {plan.name === "Free" ? "Downgrade" : "Upgrade"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
