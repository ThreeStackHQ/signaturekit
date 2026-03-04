import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Nav */}
      <nav className="border-b border-gray-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-xl font-bold text-teal-400">SignatureKit</span>
          <div className="flex gap-4">
            <Link
              href="/login"
              className="text-sm text-gray-400 hover:text-gray-200"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-24 text-center">
        <h1 className="text-5xl font-bold leading-tight">
          Add eSign to your SaaS
          <br />
          <span className="text-teal-400">in 10 minutes</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-400">
          DocuSign costs $15/mo. SignatureKit is $9/mo. Simple API, beautiful
          signing experience, HMAC webhooks. Built for indie developers.
        </p>

        <div className="mt-10 overflow-hidden rounded-lg border border-gray-800 bg-gray-900 text-left">
          <div className="border-b border-gray-800 px-4 py-2 text-xs text-gray-500">
            example.ts
          </div>
          <pre className="overflow-x-auto p-4 text-sm text-gray-300">
            <code>{`const response = await fetch('https://signaturekit.threestack.io/api/v1/requests', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': 'sk_your_api_key_here'
  },
  body: JSON.stringify({
    documentUrl: 'https://your-app.com/invoice.pdf',
    signerEmail: 'client@example.com',
    signerName: 'Jane Doe',
    fields: [{ type: 'signature', page: 1, x: 100, y: 500, w: 200, h: 60 }]
  })
});

const { data } = await response.json();
// data.signingUrl → send to your customer`}</code>
          </pre>
        </div>

        <div className="mt-8 flex justify-center gap-4">
          <Link
            href="/signup"
            className="rounded-md bg-teal-600 px-8 py-3 font-medium text-white hover:bg-teal-700"
          >
            Start Free
          </Link>
          <a
            href="#pricing"
            className="rounded-md border border-gray-700 px-8 py-3 font-medium text-gray-300 hover:border-gray-600"
          >
            View Pricing
          </a>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-gray-800 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="mb-12 text-center text-3xl font-bold">
            Everything you need
          </h2>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Draw / Type / Upload",
                desc: "Three signature methods. Mobile-friendly signing page with dark theme.",
              },
              {
                title: "PDF Stamping",
                desc: "Signatures embedded directly into PDF with a full audit trail page.",
              },
              {
                title: "HMAC Webhooks",
                desc: "Get notified when documents are signed, declined, or expired. SHA-256 verified.",
              },
              {
                title: "Automatic Emails",
                desc: "Signing invitations sent automatically. No email setup required.",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="rounded-lg border border-gray-800 bg-gray-900 p-6"
              >
                <h3 className="mb-2 font-bold text-teal-400">{f.title}</h3>
                <p className="text-sm text-gray-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-gray-800 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="mb-12 text-center text-3xl font-bold">
            Simple pricing
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Free",
                price: "$0",
                requests: "3 requests/month",
                features: [
                  "Draw/Type/Upload signatures",
                  "PDF stamping + audit trail",
                  "Email notifications",
                ],
              },
              {
                name: "Indie",
                price: "$9",
                requests: "50 requests/month",
                highlight: true,
                features: [
                  "Everything in Free",
                  "HMAC Webhooks",
                  "Priority support",
                ],
              },
              {
                name: "Pro",
                price: "$29",
                requests: "Unlimited requests",
                features: [
                  "Everything in Indie",
                  "Multi-signer support",
                  "Custom branding",
                ],
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-lg border p-8 ${
                  plan.highlight
                    ? "border-teal-600 bg-teal-600/10"
                    : "border-gray-800 bg-gray-900"
                }`}
              >
                <h3 className="text-lg font-bold">{plan.name}</h3>
                <p className="mt-2 text-4xl font-bold text-teal-400">
                  {plan.price}
                  <span className="text-base font-normal text-gray-400">
                    /mo
                  </span>
                </p>
                <p className="mt-1 text-sm text-gray-400">{plan.requests}</p>
                <ul className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="text-sm text-gray-300">
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={`mt-6 block rounded-md px-4 py-2 text-center text-sm font-medium ${
                    plan.highlight
                      ? "bg-teal-600 text-white hover:bg-teal-700"
                      : "border border-gray-700 text-gray-300 hover:border-gray-600"
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section className="border-t border-gray-800 py-16">
        <div className="mx-auto max-w-6xl px-6 text-center">
          <p className="text-sm text-gray-500">
            Works with PDFKit, InvoiceKit, BookingKit, and any app that
            generates PDFs
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <div className="mx-auto max-w-6xl px-6 text-center text-sm text-gray-500">
          &copy; {new Date().getFullYear()} SignatureKit. Built for indie
          developers.
        </div>
      </footer>
    </div>
  );
}
