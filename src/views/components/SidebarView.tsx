import { Award, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import type { ComponentType } from "react";
import type { ThemeMode } from "../../models/theme.model";

export type AppPage = "tracking";

interface NavItem {
  id: AppPage;
  label: string;
  title: string;
  icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "tracking",
    label: "Tracking Medal Warna",
    title: "Tracking Medal Warna",
    icon: Award,
  },
];

interface SidebarViewProps {
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  totalCount: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function SidebarView({
  activePage,
  onSelectPage,
  totalCount,
  collapsed,
  onToggleCollapse,
  theme,
  onToggleTheme,
}: SidebarViewProps) {
  const showText = !collapsed;

  return (
    <aside
      aria-label="Navigasi samping"
      className={`flex shrink-0 select-none flex-col justify-between overflow-hidden rounded-[18px] border border-[var(--sidebar-border)] bg-[var(--sidebar)] py-5 text-white shadow-lg shadow-[#03204C]/15 transition-[width] duration-200 lg:rounded-[24px] ${
        collapsed ? "w-[66px] lg:w-[68px]" : "w-[66px] lg:w-[238px]"
      }`}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Brand / App Identity */}
        <div className="shrink-0 border-b border-white/10 px-2 pb-4 text-center lg:px-3">
          <div
            className={`mx-auto mb-2 flex items-center justify-center overflow-hidden rounded-full border-2 border-blue-300/40 bg-[var(--sidebar-avatar)] shadow-xs ${
              collapsed ? "h-11 w-11" : "h-11 w-11 lg:h-14 lg:w-14"
            }`}
          >
            <img
              src="/icon.webp"
              alt="Logo Tracking Medal Warna OPBR"
              width={56}
              height={56}
              className="h-full w-full object-cover"
            />
          </div>

          {showText && (
            <div className="hidden lg:block">
              <div className="truncate text-sm font-bold leading-tight text-white">
                Tracking OPBR
              </div>
              <div className="num mt-0.5 truncate font-mono text-[11px] text-[var(--sidebar-muted)]">
                {totalCount} medal · lokal
              </div>
            </div>
          )}
        </div>

        {/* Navigasi Utama (1 menu = 1 fitur) */}
        <nav
          aria-label="Navigasi utama"
          className={`flex flex-1 flex-col gap-1.5 overflow-y-auto pt-4 no-scrollbar ${
            collapsed ? "pl-2" : "pl-2 lg:pl-3"
          }`}
        >
          {NAV_ITEMS.map(({ id, label, title, icon: Icon }) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectPage(id)}
                title={title}
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-l-full py-2.5 text-left text-xs transition-all sm:text-sm ${
                  collapsed
                    ? "justify-center px-3"
                    : "justify-center px-3 lg:justify-start lg:px-4"
                } ${
                  isActive
                    ? "bg-[var(--sidebar-active-bg)] font-bold text-[var(--sidebar-active-text)] shadow-xs"
                    : "font-semibold text-blue-100/90 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon
                  className="h-5 w-5 shrink-0"
                  style={{
                    color: isActive
                      ? "var(--accent)"
                      : "rgba(191, 219, 254, 0.9)",
                  }}
                />
                {showText && (
                  <span className="hidden truncate lg:inline">{label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Sidebar */}
      <div
        className={`shrink-0 space-y-1 border-t border-white/10 pt-3 ${
          collapsed ? "pl-2" : "pl-2 lg:pl-3"
        }`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          title={collapsed ? "Lebarkan Menu" : "Ciutkan Menu"}
          className={`hidden min-h-11 w-full cursor-pointer items-center gap-3 rounded-l-full py-2 text-xs font-medium text-blue-200 transition-colors hover:bg-white/10 hover:text-white sm:text-sm lg:flex ${
            collapsed ? "justify-center px-3" : "justify-start px-4"
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden />
          )}
          {showText && <span className="truncate">Ciutkan Menu</span>}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"
          }
          title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
          className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-l-full py-2 text-xs font-medium text-blue-200 transition-colors hover:bg-white/10 hover:text-white sm:text-sm ${
            collapsed
              ? "justify-center px-3"
              : "justify-center px-3 lg:justify-start lg:px-4"
          }`}
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <Moon className="h-4 w-4 shrink-0" aria-hidden />
          )}
          {showText && (
            <span className="hidden truncate lg:inline">
              {theme === "dark" ? "Mode Terang" : "Mode Gelap"}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
