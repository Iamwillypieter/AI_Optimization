import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  ChartLineUp,
  Stack,
  UploadSimple,
  SparkleIcon,
  SignOut,
  PlusCircle,
} from "@phosphor-icons/react";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: ChartLineUp, testid: "nav-dashboard" },
  { to: "/campaigns", label: "Campaigns", icon: Stack, testid: "nav-campaigns" },
  { to: "/campaigns/upload", label: "Bulk Upload", icon: UploadSimple, testid: "nav-upload" },
  { to: "/analyses", label: "AI Analyses", icon: SparkleIcon, testid: "nav-analyses" },
];

const AppShell = ({ children }) => {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const onLogout = () => {
    logout();
    nav("/login");
  };

  return (
    <div className="min-h-screen flex bg-[#050505] text-white">
      <aside className="hidden md:flex flex-col w-60 border-r border-[#1F1F22] bg-[#0A0A0C] px-4 py-6 sticky top-0 h-screen">
        <Link to="/dashboard" className="flex items-center gap-2 mb-10 px-2" data-testid="brand-link">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-[#3377FF] to-[#8855FF] grid place-items-center">
            <SparkleIcon size={16} weight="fill" className="text-white" />
          </div>
          <span className="font-display font-bold tracking-tight text-lg">AdScope</span>
        </Link>

        <nav className="flex flex-col gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              data-testid={item.testid}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all duration-200 ${
                  isActive
                    ? "bg-[#1A1A1D] text-white border border-[#1F1F22]"
                    : "text-[#8B8B93] hover:text-white hover:bg-[#0F0F11] border border-transparent"
                }`
              }
            >
              <item.icon size={18} weight="regular" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-6">
          <Link
            to="/analyses/new"
            data-testid="cta-new-analysis"
            className="flex items-center justify-center gap-2 w-full bg-[#3377FF] hover:bg-[#5588FF] text-white text-sm font-medium px-3 py-2 rounded-md transition-colors duration-200 shadow-[0_0_24px_-8px_rgba(51,119,255,0.7)]"
          >
            <PlusCircle size={16} weight="fill" />
            New AI Analysis
          </Link>
        </div>

        <div className="mt-auto border-t border-[#1F1F22] pt-4">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3377FF] to-[#8855FF] grid place-items-center text-xs font-bold">
              {(user?.name || "U").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate" data-testid="user-name">
                {user?.name}
              </div>
              <div className="text-xs text-[#8B8B93] truncate">{user?.email}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              data-testid="logout-btn"
              className="text-[#8B8B93] hover:text-[#FF3B30] transition-colors"
              title="Logout"
            >
              <SignOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-[#1F1F22] bg-[#0A0A0C] sticky top-0 z-10">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#3377FF] to-[#8855FF] grid place-items-center">
              <SparkleIcon size={14} weight="fill" className="text-white" />
            </div>
            <span className="font-display font-bold">AdScope</span>
          </Link>
          <button
            onClick={onLogout}
            data-testid="logout-btn-mobile"
            className="text-[#8B8B93] hover:text-white"
          >
            <SignOut size={18} />
          </button>
        </div>
        <div className="md:hidden flex overflow-x-auto gap-2 px-3 py-2 border-b border-[#1F1F22] bg-[#0A0A0C]">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              data-testid={`${item.testid}-mobile`}
              className={({ isActive }) =>
                `whitespace-nowrap px-3 py-1.5 rounded-md text-xs ${
                  isActive
                    ? "bg-[#1A1A1D] text-white border border-[#1F1F22]"
                    : "text-[#8B8B93] border border-transparent"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="px-4 md:px-10 py-8 max-w-[1400px] mx-auto">{children}</div>
      </main>
    </div>
  );
};

export default AppShell;
