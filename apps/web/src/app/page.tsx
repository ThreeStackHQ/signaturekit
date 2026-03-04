import Link from "next/link";

function PenIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const features = [
  {
    title: "Draw, Type or Upload",
    description: "Signers can draw their signature, type it with font selection, or upload an image. Mobile-friendly with touch support.",
    icon: (
      <svg className="h-8 w-8 text-teal-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
  },
  {
    title: "PDF Stamped Automatically",
    description: "Signatures are embedded directly into the PDF using pdf-lib. Download the final signed document instantly.",
    icon: (
      <svg className="h-8 w-8 text-teal-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
  {
    title: "HMAC Webhooks",
    description: "Receive instant, verified webhook notifications when documents are signed, declined, or expired.",
    icon: (
      <svg className="h-8 w-8 text-teal-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2" />
        <path d="m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06" />
        <path d="m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8H12" />
      </svg>
    ),
  },
];

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    features: ["3 requests/month", "Draw & type signatures", "PDF stamping", "7-day expiry"],
    cta: "Start Free",
    highlighted: false,
  },
  {
    name: "Indie",
    price: "$9",
    period: "/mo",
    features: ["100 requests/month", "All signature methods", "PDF stamping", "Custom expiry", "HMAC webhooks", "Email notifications", "Priority support"],
    cta: "Get Indie",
    highlighted: true,
  },
  {
    name: "Pro",
    price: "$29",
    period: "/mo",
    features: ["Unlimited requests", "All Indie features", "Custom branding", "Audit trail API", "Multiple API keys", "99.9% SLA", "Dedicated support"],
    cta: "Get Pro",
    highlighted: false,
  },
];

const integrations = [
  { name: "PDFKit", href: "#" },
  { name: "InvoiceKit", href: "#" },
  { name: "BookingKit", href: "#" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Nav */}
      <nav className="border-b border-slate-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <PenIcon className="h-6 w-6 text-teal-600" />
            <span className="text-lg font-semibold">SignatureKit</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-slate-400 hover:text-white transition-colors">
              Dashboard
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-500 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-24 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
          eSign Documents in Your SaaS
          <br />
          <span className="text-teal-500">Without DocuSign Prices</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
          One API call. Hosted sign page. PDF stamped and delivered. <span className="text-teal-400 font-semibold">$9/mo.</span>
        </p>

        {/* Code snippet */}
        <div className="mx-auto mt-10 max-w-2xl overflow-hidden rounded-xl border border-slate-800 text-left">
          <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
            <div className="h-3 w-3 rounded-full bg-red-500/60" />
            <div className="h-3 w-3 rounded-full bg-yellow-500/60" />
            <div className="h-3 w-3 rounded-full bg-green-500/60" />
            <span className="ml-2 text-xs text-slate-500">app.ts</span>
          </div>
          <pre className="overflow-x-auto bg-slate-900/50 p-6 text-sm leading-relaxed">
            <code>
              <span className="text-purple-400">const</span>
              <span className="text-white">{" { signingUrl } = "}</span>
              <span className="text-purple-400">await</span>
              <span className="text-teal-400">{" sk"}</span>
              <span className="text-white">.createRequest({"{"}</span>
              {"\n"}
              <span className="text-slate-400">{"  documentUrl: "}</span>
              <span className="text-teal-400">invoice.pdfUrl</span>
              <span className="text-white">,</span>
              {"\n"}
              <span className="text-slate-400">{"  signerEmail: "}</span>
              <span className="text-teal-400">client.email</span>
              <span className="text-white">,</span>
              {"\n"}
              <span className="text-slate-400">{"  fields: "}</span>
              <span className="text-white">[{"{"}</span>
              {"\n"}
              <span className="text-slate-400">{"    type: "}</span>
              <span className="text-green-400">{`'signature'`}</span>
              <span className="text-white">,</span>
              {"\n"}
              <span className="text-slate-400">{"    page: "}</span>
              <span className="text-orange-400">1</span>
              <span className="text-white">,</span>
              <span className="text-slate-400">{" x: "}</span>
              <span className="text-orange-400">100</span>
              <span className="text-white">,</span>
              <span className="text-slate-400">{" y: "}</span>
              <span className="text-orange-400">680</span>
              <span className="text-white">,</span>
              <span className="text-slate-400">{" w: "}</span>
              <span className="text-orange-400">200</span>
              <span className="text-white">,</span>
              <span className="text-slate-400">{" h: "}</span>
              <span className="text-orange-400">60</span>
              {"\n"}
              <span className="text-white">{"  }]"}</span>
              {"\n"}
              <span className="text-white">{"});"}</span>
            </code>
          </pre>
        </div>

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link
            href="/dashboard"
            className="rounded-lg bg-teal-600 px-8 py-3 text-sm font-semibold text-white hover:bg-teal-500 transition-colors"
          >
            Start Free — 3 requests/mo
          </Link>
          <p className="text-sm text-slate-500">No credit card required</p>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-800 bg-slate-900/30">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="text-center text-3xl font-bold">Everything You Need</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-slate-400">
            Drop-in eSignature for your SaaS. No complex SDKs, no iframe headaches.
          </p>
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-600/10">
                  {f.icon}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section className="border-t border-slate-800">
        <div className="mx-auto max-w-6xl px-6 py-16 text-center">
          <h2 className="text-xl font-semibold text-slate-300">Works Great With</h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-8">
            {integrations.map((i) => (
              <a
                key={i.name}
                href={i.href}
                className="rounded-lg border border-slate-800 bg-slate-900 px-6 py-3 text-sm font-medium text-slate-300 hover:border-teal-600/50 hover:text-white transition-colors"
              >
                {i.name}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-t border-slate-800 bg-slate-900/30" id="pricing">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="text-center text-3xl font-bold">Simple Pricing</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-slate-400">
            Start free. Upgrade when you grow.
          </p>
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-xl border p-6 ${
                  plan.highlighted
                    ? "border-teal-600 bg-slate-900 ring-1 ring-teal-600"
                    : "border-slate-800 bg-slate-900"
                }`}
              >
                {plan.highlighted && (
                  <span className="inline-block rounded-full bg-teal-600/10 px-3 py-1 text-xs font-medium text-teal-400">
                    Most Popular
                  </span>
                )}
                <h3 className="mt-4 text-xl font-semibold text-white">{plan.name}</h3>
                <div className="mt-2">
                  <span className="text-4xl font-bold text-white">{plan.price}</span>
                  <span className="text-slate-400">{plan.period}</span>
                </div>
                <ul className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-slate-300">
                      <CheckIcon className="h-4 w-4 text-teal-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/dashboard"
                  className={`mt-8 block rounded-lg py-2.5 text-center text-sm font-semibold transition-colors ${
                    plan.highlighted
                      ? "bg-teal-600 text-white hover:bg-teal-500"
                      : "bg-slate-800 text-white hover:bg-slate-700"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-slate-800">
        <div className="mx-auto max-w-6xl px-6 py-24 text-center">
          <h2 className="text-3xl font-bold">Ready to Add eSignatures?</h2>
          <p className="mx-auto mt-4 max-w-lg text-slate-400">
            Start free — 3 requests per month, no credit card required. Upgrade as you grow.
          </p>
          <Link
            href="/dashboard"
            className="mt-8 inline-block rounded-lg bg-teal-600 px-8 py-3 text-sm font-semibold text-white hover:bg-teal-500 transition-colors"
          >
            Start Free — No Card Required
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PenIcon className="h-5 w-5 text-teal-600" />
              <span className="text-sm font-semibold text-slate-400">SignatureKit</span>
            </div>
            <p className="text-sm text-slate-600">&copy; 2026 SignatureKit</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
