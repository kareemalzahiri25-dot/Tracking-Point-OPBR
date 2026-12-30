import { useEffect, type CSSProperties, type ComponentType } from "react";
import { Award, Layers, Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from "lucide-react";
import type { ThemeMode } from "../../models/theme.model";

export type AppPage = "tracking" | "sets";

interface NavItem {
  id: AppPage;
  label: string;
  title: string;
  icon: ComponentType<{ className?: string; style?: CSSProperties }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "tracking",
    label: "Tracking Medal Warna",
    title: "Tracking Medal Warna",
    icon: Award,
  },
  {
    id: "sets",
    label: "Set Medal",
    title: "Set Medal",
    icon: Layers,
  },
];

interface SidebarViewProps {
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  totalCount: number;
  setCount: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function SidebarView({
  activePage,
  onSelectPage,
  totalCount,
  setCount,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  theme,
  onToggleTheme,
}: SidebarViewProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const handleSelectPage = (page: AppPage) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const renderNavAndBrand = (isMobileDrawer: boolean) => {
    const showText = isMobileDrawer || !collapsed;

    return (
      <>
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Brand / App Identity */}
          <div
            className={`shrink-0 border-b border-white/10 pb-4 ${
              isMobileDrawer
                ? "flex items-center gap-3 px-4"
                : "px-3 text-center"
            }`}
          >
            <div
              className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-blue-300/40 bg-[var(--sidebar-avatar)] shadow-xs ${
                isMobileDrawer
                  ? "h-12 w-12"
                  : collapsed
                    ? "mx-auto mb-2 h-11 w-11"
                    : "mx-auto mb-2 h-14 w-14"
              }`}
            >
              <img
                src="/icon.webp"
                alt="Logo Tracking Medal Warna OPBR"
                width={56}
                height={56}
                className="h-full w-full object-contain p-1"
              />
            </div>

            {showText && (
              <div className={isMobileDrawer ? "min-w-0 flex-1" : "block"}>
                <div className="truncate text-sm font-bold leading-tight text-white">
                  Tracking OPBR
                </div>
                <div className="num mt-0.5 truncate font-mono text-[11px] text-[var(--sidebar-muted)]">
                  {totalCount} medal · {setCount} set
                </div>
              </div>
            )}

            {isMobileDrawer && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Tutup menu"
                className="-mr-1 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-blue-200 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            )}
          </div>

          {/* Navigasi Utama (1 menu = 1 fitur) */}
          <nav
            aria-label={isMobileDrawer ? "Navigasi mobile" : "Navigasi utama"}
            className={`no-scrollbar flex flex-1 flex-col gap-1.5 overflow-y-auto pt-4 ${
              isMobileDrawer ? "pl-3" : collapsed ? "pl-2" : "pl-3"
            }`}
          >
            {NAV_ITEMS.map(({ id, label, title, icon: Icon }) => {
              const isActive = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => handleSelectPage(id)}
                  title={title}
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-l-full py-2.5 text-left text-sm transition-all ${
                    showText ? "justify-start px-4" : "justify-center px-3"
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
                  {showText && <span className="truncate">{label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Sidebar */}
        <div
          className={`shrink-0 space-y-1 border-t border-white/10 pt-3 ${
            isMobileDrawer ? "pl-3" : collapsed ? "pl-2" : "pl-3"
          }`}
        >
          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-expanded={!collapsed}
              title={collapsed ? "Lebarkan Menu" : "Ciutkan Menu"}
              className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-l-full py-2 text-sm font-medium text-blue-200 transition-colors hover:bg-white/10 hover:text-white ${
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
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"
            }
            title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
            className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-l-full py-2 text-sm font-medium text-blue-200 transition-colors hover:bg-white/10 hover:text-white ${
              showText ? "justify-start px-4" : "justify-center px-3"
            }`}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <Moon className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {showText && (
              <span className="truncate">
                {theme === "dark" ? "Mode Terang" : "Mode Gelap"}
              </span>
            )}
          </button>
        </div>
      </>
    );
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Navigasi samping"
        className={`hidden shrink-0 select-none flex-col justify-between overflow-hidden rounded-[24px] border border-[var(--sidebar-border)] bg-[var(--sidebar)] py-5 text-white shadow-lg shadow-[#03204C]/15 transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[68px]" : "w-[238px]"
        }`}
      >
        {renderNavAndBrand(false)}
      </aside>

      {/* Mobile slide-in drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <div
            aria-hidden
            className="absolute inset-0 bg-[#03122c]/55 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative flex h-full w-[min(280px,82vw)] select-none flex-col justify-between overflow-hidden border-r border-[var(--sidebar-border)] bg-[var(--sidebar)] pt-[calc(env(safe-area-inset-top,0px)+1.25rem)] pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] text-white shadow-2xl">
            {renderNavAndBrand(true)}
          </aside>
        </div>
      )}
    </>
  );
}
