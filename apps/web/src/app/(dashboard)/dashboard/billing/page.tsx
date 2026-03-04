export default function BillingPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Billing</h1>
      <p className="mt-1 text-slate-400">Manage your subscription and payment</p>

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">Current Plan</p>
            <p className="mt-1 text-xl font-semibold text-white">Free</p>
            <p className="mt-1 text-sm text-slate-500">3 requests/month</p>
          </div>
          <button className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-500 transition-colors">
            Upgrade
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-lg font-semibold text-white">Usage This Month</h2>
        <div className="mt-4">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Requests used</span>
            <span className="text-white">1 / 3</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-slate-800">
            <div className="h-2 w-1/3 rounded-full bg-teal-600" />
          </div>
        </div>
      </div>
    </div>
  );
}
