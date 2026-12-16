'use client';

import { useEffect, useState, useMemo } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import Link from 'next/link';
import {
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileSpreadsheet,
  Folder,
  FolderOpen,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { SheetTab, SheetItem } from './api/sheets/route';

interface YearOption {
  year: string;
  isDefault: boolean;
}

function formatEmbedUrl(rawUrl: string, minimal: boolean): string {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'https:') return 'about:blank';
    if (minimal) {
      url.searchParams.set('rm', 'minimal');
    } else {
      url.searchParams.delete('rm');
    }
    return url.toString();
  } catch {
    return 'about:blank';
  }
}

export default function SheetPortalPage() {
  const { data: session, status } = useSession();
  const user = session?.user as
    | { name?: string | null; email?: string | null; isAdmin?: boolean }
    | undefined;

  const [accessDenied, setAccessDenied] = useState(false);
  const [tabs, setTabs] = useState<SheetTab[]>([]);
  const [years, setYears] = useState<YearOption[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [minimalMode, setMinimalMode] = useState(true);

  const [openTabs, setOpenTabs] = useState<Record<string, boolean>>({});
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<{
    tab: string;
    group: string;
    item: SheetItem;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('AccessDenied')) {
      setAccessDenied(true);
    }
  }, []);

  const fetchSheets = async (yearParam?: string) => {
    setLoading(true);
    try {
      const endpoint = yearParam
        ? `/api/sheets?year=${encodeURIComponent(yearParam)}`
        : '/api/sheets';
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (res.status === 401) {
        await signOut({ callbackUrl: '/?error=AccessDenied' });
        return;
      }
      const data = await res.json();

      const loadedTabs: SheetTab[] = data.tabs || [];
      setTabs(loadedTabs);
      setYears(data.years || []);
      if (data.activeYear) setSelectedYear(data.activeYear);

      if (loadedTabs.length > 0 && loadedTabs.length <= 5) {
        setOpenTabs({ [loadedTabs[0].title]: true });
      } else {
        setOpenTabs({});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'authenticated') {
      if (window.location.search.includes('error=')) {
        window.history.replaceState({}, '', '/');
      }
      fetchSheets();
    }
  }, [status]);

  const checkPermissionOrSignOut = async () => {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      const data = await res.json();
      if (!data?.user || data.user.isRevoked) {
        await signOut({ callbackUrl: '/?error=AccessDenied' });
        return false;
      }
      return true;
    } catch {
      return true;
    }
  };

  useEffect(() => {
    if (status !== 'authenticated') return;
    const onFocus = () => {
      checkPermissionOrSignOut();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [status]);

  const handleYearChange = (newYear: string) => {
    setSelectedYear(newYear);
    setSelected(null);
    setOpenGroups({});
    fetchSheets(newYear);
  };

  const handleSelectSheet = async (tab: string, group: string, item: SheetItem) => {
    const ok = await checkPermissionOrSignOut();
    if (!ok) return;
    setSelected({ tab, group, item });
  };

  const filteredTabs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tabs;
    return tabs
      .map((tab) => ({
        ...tab,
        groups: tab.groups
          .map((group) => ({
            ...group,
            items: group.items.filter(
              (item) =>
                item.name.toLowerCase().includes(q) ||
                group.title.toLowerCase().includes(q) ||
                tab.title.toLowerCase().includes(q)
            ),
          }))
          .filter((group) => group.items.length > 0),
      }))
      .filter((tab) => tab.groups.length > 0);
  }, [tabs, search]);

  const userInitial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  if (status === 'loading') {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-sm text-slate-500">
        <RefreshCw className="h-6 w-6 animate-spin text-[#0b3366]" />
        <span>Đang tải DataHub PPGM...</span>
      </div>
    );
  }

  // MÀN HÌNH ĐĂNG NHẬP
  if (status === 'unauthenticated') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50/50 to-slate-200 p-4">
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl">
          <div className="h-2 w-full bg-gradient-to-r from-[#0b3366] via-[#0b3366] to-[#b91c1c]" />

          <div className="p-8 text-center">
            <img
              src="/logo.png"
              alt="PPJ Group"
              className="mx-auto mb-5 h-14 w-auto object-contain"
            />

            <h1 className="text-xl font-bold tracking-tight text-slate-900">DataHub PPGM</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Cổng Dữ Liệu & Bảng Tính Tập Trung
            </p>

            <div className="my-6 border-t border-slate-100" />

            {accessDenied && (
              <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-left text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>
                  Tài khoản Google của bạn chưa được cấp quyền truy cập. Vui lòng liên hệ Admin để
                  được thêm vào danh sách.
                </span>
              </div>
            )}

            <button
              onClick={() => signIn('google', { callbackUrl: '/' })}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 active:scale-[0.99]"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Đăng nhập bằng Google</span>
            </button>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Hệ thống nội bộ — Yêu cầu tài khoản được cấp quyền</span>
            </div>

            <div className="mt-2">
              <Link href="/privacy" className="text-xs text-slate-400 underline hover:text-slate-600">
                Chính sách bảo mật
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // GIAO DIỆN CHÍNH 2 CỘT
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 text-slate-800">
      {sidebarOpen && (
        <aside className="flex w-72 shrink-0 flex-col border-r border-slate-200 border-t-2 border-t-[#0b3366] bg-white shadow-sm">
          {/* Header Sidebar */}
          <div className="flex h-12 items-center justify-between border-b border-slate-100 px-3">
            <button
              onClick={() => window.location.reload()}
              title="Tải lại trang"
              className="flex items-center gap-2 overflow-hidden text-left transition hover:opacity-80"
            >
              <img src="/logo.png" alt="Logo" className="h-6 w-auto shrink-0 object-contain" />
              <span className="truncate text-sm font-bold tracking-tight text-[#0b3366]">
                DataHub PPGM
              </span>
            </button>
            <div className="flex items-center gap-0.5">
              <button
                onClick={() => fetchSheets(selectedYear)}
                title="Làm mới dữ liệu"
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#0b3366]"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-[#0b3366]' : ''}`} />
              </button>
              <button
                onClick={() => setSidebarOpen(false)}
                title="Thu gọn menu"
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Bộ lọc Năm & Tìm kiếm */}
          <div className="space-y-2 border-b border-slate-100 bg-slate-50/50 p-2.5">
            {years.length > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs transition focus-within:border-[#0b3366]">
                <Calendar className="h-4 w-4 shrink-0 text-[#0b3366]" />
                <select
                  value={selectedYear}
                  onChange={(e) => handleYearChange(e.target.value)}
                  className="w-full cursor-pointer bg-transparent text-xs font-semibold text-slate-700 outline-none"
                >
                  {years.map((y) => (
                    <option key={y.year} value={y.year}>
                      Năm {y.year} {y.isDefault ? '(Mặc định)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm nhanh bảng tính..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs outline-none transition placeholder:text-slate-400 focus:border-[#0b3366]"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  title="Xóa tìm kiếm"
                  className="absolute right-2 top-1.5 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Cây thư mục 3 cấp */}
          <nav className="flex-1 overflow-y-auto p-2 text-[13px]">
            {loading && tabs.length === 0 ? (
              <div className="space-y-2 p-2">
                <div className="h-7 animate-pulse rounded-md bg-slate-100" />
                <div className="h-7 animate-pulse rounded-md bg-slate-100" />
                <div className="h-7 animate-pulse rounded-md bg-slate-100" />
              </div>
            ) : filteredTabs.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-400">Không tìm thấy mục phù hợp.</p>
            ) : (
              filteredTabs.map((tab) => {
                const isTabOpen = search ? true : Boolean(openTabs[tab.title]);
                return (
                  <div key={tab.title} className="mb-1">
                    <button
                      onClick={() =>
                        setOpenTabs((prev) => ({ ...prev, [tab.title]: !prev[tab.title] }))
                      }
                      className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left font-semibold text-slate-800 transition hover:bg-slate-100"
                    >
                      {isTabOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-[#0b3366]" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate">{tab.title}</span>
                    </button>

                    {isTabOpen && (
                      <div className="ml-3 mt-0.5 border-l border-slate-200 pl-2">
                        {tab.groups.map((group) => {
                          const groupKey = `${tab.title}::${group.title}`;
                          const isGroupOpen = search ? true : Boolean(openGroups[groupKey]);
                          return (
                            <div key={groupKey} className="mt-0.5">
                              <button
                                onClick={() =>
                                  setOpenGroups((prev) => ({
                                    ...prev,
                                    [groupKey]: !prev[groupKey],
                                  }))
                                }
                                className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left font-medium text-slate-700 transition hover:bg-slate-100"
                              >
                                {isGroupOpen ? (
                                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                                ) : (
                                  <Folder className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                                )}
                                <span className="truncate">{group.title}</span>
                              </button>

                              {isGroupOpen && (
                                <div className="ml-2.5 mt-0.5 space-y-0.5 border-l border-slate-200 pl-2">
                                  {group.items.map((item, idx) => {
                                    const isActive =
                                      selected?.item.url === item.url &&
                                      selected?.group === group.title;
                                    return (
                                      <button
                                        key={`${item.name}-${idx}`}
                                        onClick={() =>
                                          handleSelectSheet(tab.title, group.title, item)
                                        }
                                        className={`flex w-full items-center gap-2 rounded-r-md border-l-2 px-2 py-1.5 text-left text-xs transition ${
                                          isActive
                                            ? 'border-[#0b3366] bg-blue-50/80 font-semibold text-[#0b3366]'
                                            : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                      >
                                        <FileSpreadsheet
                                          className={`h-3.5 w-3.5 shrink-0 ${
                                            isActive ? 'text-[#0b3366]' : 'text-emerald-600'
                                          }`}
                                        />
                                        <span className="truncate">{item.name}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </nav>

          {/* Footer User */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/60 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0b3366] text-xs font-bold text-white">
                {userInitial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-800">
                  {user?.name || 'Người dùng'}
                </p>
                <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={() => signOut()}
              title="Đăng xuất"
              className="shrink-0 rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </aside>
      )}

      {/* KHUNG BÊN PHẢI */}
      <main className="flex flex-1 flex-col overflow-hidden border-t-2 border-t-[#0b3366]">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 text-sm shadow-2xs">
          <div className="flex items-center gap-2 overflow-hidden">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                title="Mở menu"
                className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#0b3366]"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
            {selected ? (
              <div className="flex items-center gap-1.5 truncate text-xs text-slate-500 sm:text-sm">
                <span className="rounded-md bg-[#0b3366] px-2 py-0.5 text-xs font-semibold text-white">
                  {selectedYear}
                </span>
                <span className="hidden truncate sm:inline">{selected.tab}</span>
                <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 sm:inline" />
                <span className="hidden truncate md:inline">{selected.group}</span>
                <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 md:inline" />
                <span className="truncate font-semibold text-slate-900">{selected.item.name}</span>
              </div>
            ) : (
              <span className="text-xs text-slate-400 sm:text-sm">
                Chọn một trang tính ở thanh bên trái để bắt đầu
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {selected && (
              <>
                <button
                  onClick={() => setMinimalMode((v) => !v)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  {minimalMode ? 'Hiện đầy đủ công cụ' : 'Thu gọn Sheet'}
                </button>
                <a
                  href={formatEmbedUrl(selected.item.url, false)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-lg bg-[#0b3366] px-3 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:bg-[#092952]"
                >
                  <span>Mở tab mới</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            )}

            {user?.isAdmin && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Quản trị</span>
              </Link>
            )}
          </div>
        </header>

        <div className="relative flex-1 bg-slate-100">
          {selected ? (
            <iframe
              key={`${selected.item.url}-${minimalMode}`}
              src={formatEmbedUrl(selected.item.url, minimalMode)}
              className="h-full w-full border-0 bg-white"
              title={selected.item.name}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6">
              <div className="max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
                <img
                  src="/logo.png"
                  alt="PPJ Group"
                  className="mx-auto mb-4 h-12 w-auto object-contain"
                />
                <h2 className="text-base font-bold text-slate-900">
                  Xin chào{user?.name ? `, ${user.name}` : ''}!
                </h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  Chọn một bảng tính từ danh mục bên trái để xem và thao tác trực tiếp tại đây.
                </p>
                {selectedYear && (
                  <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#0b3366]">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Đang mở dữ liệu Năm {selectedYear}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}