export default function SettingsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Settings</h1>
      <p className="mt-1 text-slate-400">Manage your account settings</p>

      <div className="mt-6 space-y-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold text-white">Profile</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-sm text-slate-400">Email</label>
              <input
                type="email"
                defaultValue="user@example.com"
                disabled
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-slate-400"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-400">Company Name</label>
              <input
                type="text"
                placeholder="Your company"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>
          <button className="mt-6 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-500 transition-colors">
            Save Changes
          </button>
        </div>

        <div className="rounded-xl border border-red-900/30 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold text-red-400">Danger Zone</h2>
          <p className="mt-2 text-sm text-slate-400">
            Permanently delete your account and all associated data.
          </p>
          <button className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500 transition-colors">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
