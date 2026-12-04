import React, { useState } from 'react';
import { Search, Bell, ChevronDown, LogOut, ShieldCheck, Shield, Menu } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';

interface AdminHeaderProps {
  onSearchChange?: (val: string) => void;
  onLogout?: () => void;
  onToggleSidebar?: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({ onSearchChange, onLogout, onToggleSidebar }) => {
  const { admin, isSuperAdmin, logout } = useAdmin();
  const [searchTerm, setSearchTerm] = useState('');
  const [timeRange, setTimeRange] = useState('Last 30 days');
  const [showTimeDropdown, setShowTimeDropdown] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    onSearchChange?.(e.target.value);
  };

  const handleSignOut = () => {
    setShowProfileMenu(false);
    if (onLogout) {
      onLogout();
    } else {
      logout();
    }
  };

  const adminInitials = admin?.name
    ? admin.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'A';

  return (
    <header className="h-20 w-full px-4 sm:px-8 flex items-center justify-between border-b border-[#F2ECE3] bg-white/80 backdrop-blur-md shrink-0 gap-3">
      {/* Left: Mobile Sidebar Toggle + Search Bar */}
      <div className="flex items-center gap-3 flex-1 max-w-lg">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="relative flex-1 max-w-sm sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[1.8]" />
          <input
            type="text"
            value={searchTerm}
            onChange={handleSearch}
            placeholder="Search platform..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/80 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:ring-2 focus:ring-[#B83806]/10 transition-all font-medium"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-5">
        {/* Time range dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowTimeDropdown(!showTimeDropdown)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-xs font-semibold text-slate-700 cursor-pointer shadow-2xs"
          >
            <span>{timeRange}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 stroke-[2.2]" />
          </button>

          {showTimeDropdown && (
            <div className="absolute right-0 mt-1.5 w-36 bg-white rounded-xl border border-slate-100 shadow-lg py-1.5 z-40 text-xs font-medium text-slate-700">
              {['Last 7 days', 'Last 30 days', 'Last 90 days', 'All time'].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setTimeRange(item);
                    setShowTimeDropdown(false);
                  }}
                  className={`w-full text-left px-3.5 py-1.5 hover:bg-slate-50 cursor-pointer ${
                    timeRange === item ? 'font-bold text-[#B83806] bg-orange-50/60' : ''
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notification Bell */}
        <button
          type="button"
          className="relative w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 transition-colors cursor-pointer"
          aria-label="Notifications"
        >
          <Bell className="w-4.5 h-4.5 stroke-[1.8]" />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
        </button>

        {/* Admin profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-full bg-[#B83806] text-white font-bold flex items-center justify-center text-xs shadow-2xs group-hover:opacity-90">
              {adminInitials}
            </div>
            <div className="flex flex-col text-left leading-tight hidden sm:flex">
              <span className="text-xs font-bold text-slate-900 truncate max-w-[120px]">
                {admin?.name || 'Admin'}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                {isSuperAdmin ? 'Super Admin' : 'Content Manager'}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl border border-slate-100 shadow-xl py-2 z-50 text-xs animate-scaleIn">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <p className="font-bold text-slate-900 truncate">{admin?.name || 'Administrator'}</p>
                </div>
                <p className="text-[11px] text-slate-400 truncate">{admin?.email || 'admin@imole.ng'}</p>
                <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold">
                  {isSuperAdmin ? (
                    <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-amber-600" />
                      Super Admin
                    </span>
                  ) : (
                    <span className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                      <Shield className="w-3 h-3 text-blue-600" />
                      Content Manager
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full text-left px-4 py-2.5 text-rose-600 hover:bg-rose-50 font-bold cursor-pointer transition-colors flex items-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
