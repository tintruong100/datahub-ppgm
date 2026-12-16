'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  History,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

interface YearConfigItem {
  year: string;
  url: string;
  sheetId: string;
  isDefault: boolean;
}

interface AllowedUserItem {
  email: string;
  note: string;
}

type AdminTab = 'years' | 'users' | 'logs';

export default function AdminPage() {
  const { data: session, status } = useSession();
  const [activeTab, setActiveTab] = useState<AdminTab>('years');

  const [year, setYear] = useState('');
  const [url, setUrl] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [configs, setConfigs] = useState<YearConfigItem[]>([]);

  const [newEmail, setNewEmail] = useState('');
  const [newNote, setNewNote] = useState('');
  const [users, setUsers] = useState<AllowedUserItem[]>([]);

  const [logs, setLogs] = useState<string[][]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setYear(new Date().getFullYear().toString());
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setConfigs(data.configs || []);
        setUsers(data.users || []);
        setLogs(data.logs || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'authenticated') loadData();
  }, [status]);

  const handleSaveYear = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upsert_year', year, url, isDefault }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (res.ok) {
      setNotice({ type: 'ok', text: `Đã lưu cấu hình năm ${year} thành công!` });
      setUrl('');
      loadData();
    } else {
      setNotice({ type: 'err', text: data.error || 'Lỗi lưu cấu hình năm.' });
    }
  };

  const handleSetDefault = async (item: YearConfigItem) => {
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'upsert_year',
        year: item.year,
        url: item.url,
        isDefault: true,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice({ type: 'ok', text: `Đã đặt năm ${item.year} làm mặc định!` });
      loadData();
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_user', email: newEmail, note: newNote }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice({ type: 'ok', text: `Đã cấp quyền truy cập cho ${newEmail}!` });
      setNewEmail('');
      setNewNote('');
      loadData();
    } else {
      setNotice({ type: 'err', text: 'Không thể thêm email, vui lòng kiểm tra lại.' });
    }
  };

  const handleDeleteUser = async (email: string) => {
    if (!confirm(`Xóa quyền truy cập của ${email}?`)) return;
    setSaving(true);
    setNotice(null);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_user', email }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice({ type: 'ok', text: `Đã thu hồi quyền của ${email}.` });
      loadData();
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-sm text-slate-500">
        <RefreshCw className="h-6 w-6 animate-spin text-[#0b3366]" />
        <span>Đang kiểm tra quyền quản trị...</span>
      </div>
    );
  }

  if (!(session?.user as { isAdmin?: boolean })?.isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-base font-bold text-slate-900">Không có quyền truy cập</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Trang này chỉ dành riêng cho tài khoản Quản trị viên.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0b3366] px-4 py-2 text-sm font-medium text-white hover:bg-[#092952]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại trang chủ</span>
          </Link>
        </div>
      </div>
    );
  }

  const tabTitles: Record<AdminTab, string> = {
    years: 'Cấu hình Link Sheet Tổng theo năm',
    users: 'Quản lý tài khoản được phép xem',
    logs: 'Nhật ký đăng nhập hệ thống',
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 text-slate-800">
      {/* THANH NAV BÊN TRÁI */}
      <aside className="flex w-68 shrink-0 flex-col border-r border-slate-200 border-t-2 border-t-[#0b3366] bg-white shadow-sm">
        <div className="flex h-12 items-center justify-between border-b border-slate-100 px-3.5">
          <div className="flex items-center gap-2 overflow-hidden">
            <img src="/logo.png" alt="Logo" className="h-6 w-auto shrink-0 object-contain" />
            <span className="truncate text-sm font-bold text-[#0b3366]">Quản trị</span>
          </div>
          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            Admin
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-2.5 text-[13px]">
          <button
            onClick={() => {
              setActiveTab('years');
              setNotice(null);
            }}
            className={`flex w-full items-center justify-between rounded-r-lg border-l-2 px-3 py-2 text-left transition ${
              activeTab === 'years'
                ? 'border-[#0b3366] bg-blue-50/80 font-semibold text-[#0b3366]'
                : 'border-transparent font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4" />
              <span>Link Sheet theo năm</span>
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
              {configs.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('users');
              setNotice(null);
            }}
            className={`flex w-full items-center justify-between rounded-r-lg border-l-2 px-3 py-2 text-left transition ${
              activeTab === 'users'
                ? 'border-[#0b3366] bg-blue-50/80 font-semibold text-[#0b3366]'
                : 'border-transparent font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Users className="h-4 w-4" />
              <span>Người được xem</span>
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
              {users.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('logs');
              setNotice(null);
            }}
            className={`flex w-full items-center justify-between rounded-r-lg border-l-2 px-3 py-2 text-left transition ${
              activeTab === 'logs'
                ? 'border-[#0b3366] bg-blue-50/80 font-semibold text-[#0b3366]'
                : 'border-transparent font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <History className="h-4 w-4" />
              <span>Lịch sử đăng nhập</span>
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
              {logs.length}
            </span>
          </button>
        </nav>

        <div className="border-t border-slate-200 bg-slate-50/60 p-3">
          <Link
            href="/"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#0b3366] hover:text-[#0b3366]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Về trang xem Sheet</span>
          </Link>
        </div>
      </aside>

      {/* NỘI DUNG BÊN PHẢI */}
      <main className="flex flex-1 flex-col overflow-hidden border-t-2 border-t-[#0b3366]">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-2xs">
          <h1 className="text-sm font-bold text-slate-900">{tabTitles[activeTab]}</h1>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#0b3366]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#0b3366]' : ''}`} />
            <span>Làm mới</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-4xl">
            {notice && (
              <div
                className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                  notice.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                <span>{notice.text}</span>
                <button
                  onClick={() => setNotice(null)}
                  className="rounded p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* TAB 1: CẤU HÌNH NĂM */}
            {activeTab === 'years' && (
              <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <h2 className="mb-1 text-base font-bold text-slate-900">
                  Thêm hoặc cập nhật Link Sheet Tổng
                </h2>
                <p className="mb-4 text-xs text-slate-500">
                  Dán đường dẫn Google Sheet tổng tương ứng với từng năm để người dùng chuyển đổi
                  nhanh trên Sidebar.
                </p>

                <form onSubmit={handleSaveYear} className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="text"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      placeholder="Năm (vd: 2026)"
                      className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0b3366]"
                      required
                    />
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0b3366]"
                      required
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-[#0b3366] px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-[#092952] disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình'}</span>
                    </button>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={(e) => setIsDefault(e.target.checked)}
                      className="rounded border-slate-300 text-[#0b3366]"
                    />
                    Đặt năm này làm mặc định khi vừa mở trang chủ
                  </label>
                </form>

                {configs.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Danh sách các năm đã cấu hình
                    </h3>
                    <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                      {configs.map((c) => (
                        <div
                          key={c.year}
                          className="flex items-center justify-between gap-3 bg-white p-3.5 text-sm transition hover:bg-slate-50/70"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                              Năm {c.year}
                            </span>
                            {c.isDefault && (
                              <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" /> Mặc định
                              </span>
                            )}
                            <span className="truncate text-xs text-slate-400">{c.url}</span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              onClick={() => {
                                setYear(c.year);
                                setUrl(c.url);
                                setIsDefault(c.isDefault);
                              }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                            >
                              Sửa
                            </button>
                            {!c.isDefault && (
                              <button
                                onClick={() => handleSetDefault(c)}
                                disabled={saving}
                                className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0b3366] hover:bg-blue-100"
                              >
                                Đặt mặc định
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: NGƯỜI ĐƯỢC XEM */}
            {activeTab === 'users' && (
              <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <h2 className="mb-1 text-base font-bold text-slate-900">
                  Danh sách tài khoản được phép truy cập
                </h2>
                <p className="mb-4 text-xs text-slate-500">
                  Chỉ các email dưới đây (và email Admin) mới đăng nhập được vào DataHub PPGM.
                </p>

                <form onSubmit={handleAddUser} className="mb-6 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Nhập email Google (vd: sep@gmail.com)"
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0b3366]"
                    required
                  />
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Tên / Ghi chú (vd: Sếp Tổng)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#0b3366] sm:w-56"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-[#0b3366] px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-[#092952] disabled:opacity-60"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Thêm</span>
                  </button>
                </form>

                <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                  {users.length === 0 ? (
                    <p className="p-6 text-center text-sm text-slate-400">
                      Chưa có tài khoản nào được thêm vào danh sách.
                    </p>
                  ) : (
                    users.map((u) => (
                      <div
                        key={u.email}
                        className="flex items-center justify-between p-3.5 text-sm transition hover:bg-slate-50/70"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-[#0b3366]">
                            {(u.note || u.email).charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{u.email}</p>
                            {u.note && <p className="text-xs text-slate-500">{u.note}</p>}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteUser(u.email)}
                          disabled={saving}
                          className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Thu hồi</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {/* TAB 3: LỊCH SỬ ĐĂNG NHẬP */}
            {activeTab === 'logs' && (
              <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-6 py-4">
                  <h2 className="text-base font-bold text-slate-900">
                    100 lượt đăng nhập gần nhất
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Thời gian</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Tên hiển thị</th>
                        <th className="px-4 py-3">Trạng thái / Vai trò</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {logs.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-6 text-center text-sm text-slate-400">
                            Chưa có dữ liệu đăng nhập.
                          </td>
                        </tr>
                      ) : (
                        logs.map((row, idx) => (
                          <tr key={idx} className="transition hover:bg-slate-50/70">
                            <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                              {row[0]}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-800">{row[1]}</td>
                            <td className="px-4 py-3 text-slate-600">{row[2]}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                  row[3]?.includes('Từ chối')
                                    ? 'bg-red-100 text-red-700'
                                    : row[3] === 'Admin'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-blue-50 text-[#0b3366]'
                                }`}
                              >
                                {row[3]}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}