'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  History,
  Save,
  Trash2,
  UserPlus,
  Users,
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

  // State cấu hình năm
  const [year, setYear] = useState('');
  const [url, setUrl] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [configs, setConfigs] = useState<YearConfigItem[]>([]);

  // State người được xem
  const [newEmail, setNewEmail] = useState('');
  const [newNote, setNewNote] = useState('');
  const [users, setUsers] = useState<AllowedUserItem[]>([]);

  // State logs & thông báo
  const [logs, setLogs] = useState<string[][]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setYear(new Date().getFullYear().toString());
  }, []);

  const loadData = async () => {
    const res = await fetch('/api/admin', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setConfigs(data.configs || []);
      setUsers(data.users || []);
      setLogs(data.logs || []);
    }
  };

  useEffect(() => {
    if (status === 'authenticated') loadData();
  }, [status]);

  const handleSaveYear = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upsert_year', year, url, isDefault }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg(`Đã lưu cấu hình năm ${year}!`);
      setUrl('');
      loadData();
    } else {
      setMsg('Lỗi lưu cấu hình năm.');
    }
  };

  const handleSetDefault = async (item: YearConfigItem) => {
    setSaving(true);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upsert_year', year: item.year, url: item.url, isDefault: true }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg(`Đã đặt năm ${item.year} làm mặc định!`);
      loadData();
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_user', email: newEmail, note: newNote }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg(`Đã thêm ${newEmail} vào danh sách được xem!`);
      setNewEmail('');
      setNewNote('');
      loadData();
    }
  };

  const handleDeleteUser = async (email: string) => {
    if (!confirm(`Xóa quyền truy cập của ${email}?`)) return;
    setSaving(true);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_user', email }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg(`Đã xóa ${email}.`);
      loadData();
    }
  };

  if (status === 'loading') return <div className="p-8 text-sm">Đang kiểm tra quyền...</div>;
  if (!(session?.user as { isAdmin?: boolean })?.isAdmin) {
    return (
      <div className="p-8 text-sm">
        Bạn không có quyền truy cập trang này.{' '}
        <Link href="/" className="text-emerald-600 underline">
          Quay lại trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-800">
      {/* THANH NAV BÊN TRÁI */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3.5">
          <h1 className="font-bold text-slate-900">Quản trị DataHub</h1>
          <p className="text-xs text-slate-400">Cài đặt hệ thống</p>
        </div>

        <nav className="flex-1 space-y-1 p-3 text-sm">
          <button
            onClick={() => { setActiveTab('years'); setMsg(''); }}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium transition ${
              activeTab === 'years'
                ? 'bg-emerald-50 text-emerald-700'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Link Sheet theo năm</span>
          </button>

          <button
            onClick={() => { setActiveTab('users'); setMsg(''); }}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium transition ${
              activeTab === 'users'
                ? 'bg-emerald-50 text-emerald-700'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Người được xem ({users.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('logs'); setMsg(''); }}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium transition ${
              activeTab === 'logs'
                ? 'bg-emerald-50 text-emerald-700'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Lịch sử đăng nhập</span>
          </button>
        </nav>

        <div className="border-t border-slate-200 p-3">
          <Link
            href="/"
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về trang xem Sheet</span>
          </Link>
        </div>
      </aside>

      {/* NỘI DUNG BÊN PHẢI */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-4xl">
          {msg && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
              {msg}
            </div>
          )}

          {/* TAB 1: CẤU HÌNH NĂM */}
          {activeTab === 'years' && (
            <section className="rounded-lg border bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-semibold">Thêm / Cập nhật Link Sheet Tổng theo năm</h2>
              <form onSubmit={handleSaveYear} className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="Năm (vd: 2026)"
                    className="w-28 rounded border px-3 py-2 text-sm"
                    required
                  />
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Dán link Google Sheet tổng vào đây..."
                    className="flex-1 rounded border px-3 py-2 text-sm"
                    required
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center justify-center gap-1.5 rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    <Save className="h-4 w-4" /> {saving ? 'Đang lưu...' : 'Lưu'}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="rounded"
                  />
                  Đặt năm này làm mặc định khi mở trang chủ
                </label>
              </form>

              {configs.length > 0 && (
                <div className="mt-5 border-t pt-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Danh sách các năm hiện có
                  </h3>
                  <div className="divide-y rounded border">
                    {configs.map((c) => (
                      <div key={c.year} className="flex items-center justify-between gap-3 p-2.5 text-sm">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="font-semibold text-slate-900">Năm {c.year}</span>
                          {c.isDefault && (
                            <span className="flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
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
                            className="rounded border px-2 py-1 text-xs hover:bg-slate-50"
                          >
                            Sửa
                          </button>
                          {!c.isDefault && (
                            <button
                              onClick={() => handleSetDefault(c)}
                              disabled={saving}
                              className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-100"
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
            <section className="rounded-lg border bg-white p-5 shadow-sm">
              <h2 className="mb-1 font-semibold">Danh sách tài khoản Google được phép xem</h2>
              <p className="mb-4 text-xs text-slate-500">
                Chỉ các email dưới đây (và email Admin) mới đăng nhập được vào trang chủ.
              </p>

              <form onSubmit={handleAddUser} className="mb-5 flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Nhập email Google (vd: sep@gmail.com)"
                  className="flex-1 rounded border px-3 py-2 text-sm"
                  required
                />
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Tên / Ghi chú (vd: Sếp Tổng)"
                  className="w-56 rounded border px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-1.5 rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  <UserPlus className="h-4 w-4" /> Thêm
                </button>
              </form>

              <div className="divide-y rounded border">
                {users.length === 0 ? (
                  <p className="p-4 text-center text-sm text-slate-400">
                    Chưa có email nào được thêm.
                  </p>
                ) : (
                  users.map((u) => (
                    <div key={u.email} className="flex items-center justify-between p-3 text-sm">
                      <div>
                        <span className="font-medium text-slate-900">{u.email}</span>
                        {u.note && <span className="ml-2 text-xs text-slate-500">({u.note})</span>}
                      </div>
                      <button
                        onClick={() => handleDeleteUser(u.email)}
                        disabled={saving}
                        className="flex items-center gap-1 rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Xóa
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* TAB 3: LỊCH SỬ ĐĂNG NHẬP */}
          {activeTab === 'logs' && (
            <section className="rounded-lg border bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-semibold">Lịch sử đăng nhập (100 lượt gần nhất)</h2>
              <div className="overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="p-2">Thời gian</th>
                      <th className="p-2">Email</th>
                      <th className="p-2">Tên</th>
                      <th className="p-2">Trạng thái / Vai trò</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {logs.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2 text-xs text-slate-500">{row[0]}</td>
                        <td className="p-2">{row[1]}</td>
                        <td className="p-2">{row[2]}</td>
                        <td className="p-2">
                          <span
                            className={`rounded px-2 py-0.5 text-xs ${
                              row[3]?.includes('Từ chối')
                                ? 'bg-red-100 text-red-700'
                                : row[3] === 'Admin'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {row[3]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}