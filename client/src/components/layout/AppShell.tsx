import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bot,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const handleLogout = async () => {
    setConfirmLogout(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
      isActive
        ? 'bg-teal-50 text-teal-800'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-slate-900">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to={user ? '/dashboard' : '/'}
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-lg"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Bot size={20} />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-slate-900">
                PROMPT QUEST
              </span>
              <span className="block text-[11px] font-medium text-slate-500 -mt-0.5">
                The AI Rescue Protocol
              </span>
            </div>
          </Link>

          {user && (
            <>
              <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
                <NavLink to="/dashboard" className={navLinkClass}>
                  <LayoutDashboard size={16} />
                  Research Facility
                </NavLink>
                <NavLink to="/leaderboard" className={navLinkClass}>
                  <Trophy size={16} />
                  Leaderboard
                </NavLink>
                <NavLink to="/certificate" className={navLinkClass}>
                  <Award size={16} />
                  Certificate
                </NavLink>
                {user.role === 'admin' && (
                  <NavLink to="/admin" className={navLinkClass}>
                    <BarChart3 size={16} />
                    Admin Lab
                  </NavLink>
                )}
              </nav>

              <div className="hidden md:flex items-center gap-3">
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                  {user.role === 'admin' && (
                    <Shield size={14} className="text-teal-700" aria-label="Admin" />
                  )}
                  <span className="text-xs font-medium text-slate-700">{user.displayName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </>
          )}
        </div>

        {user && mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <LayoutDashboard size={16} />
              Dashboard
            </NavLink>
            <NavLink to="/leaderboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <Trophy size={16} />
              Leaderboard
            </NavLink>
            <NavLink to="/certificate" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <Award size={16} />
              Certificate
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <BarChart3 size={16} />
                Admin Lab
              </NavLink>
            )}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">{user.displayName}</span>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setConfirmLogout(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out of PROMPT QUEST?"
        message="Your mission progress and XP are saved automatically. You can sign back in anytime to continue."
        confirmLabel="Sign out"
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
