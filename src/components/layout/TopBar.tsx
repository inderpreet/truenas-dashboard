"use client";

import { Menu, Search, Server } from "lucide-react";

type TopBarProps = {
  username?: string;
  onMenuClick: () => void;
  onLogout: () => void;
};

export function TopBar({ username, onMenuClick, onLogout }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-800 bg-slate-950/90 px-4 backdrop-blur">
      <button
        type="button"
        onClick={onMenuClick}
        className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2 text-slate-100">
        <Server className="h-5 w-5 text-teal-400" />
        <span className="font-semibold tracking-tight">TrueNAS Console</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-500 md:flex">
          <Search className="h-4 w-4" />
          <span>Search coming soon</span>
        </div>

        {username ? (
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <span className="hidden sm:inline">{username}</span>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-slate-700 px-3 py-1.5 hover:bg-slate-800"
            >
              Sign out
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
