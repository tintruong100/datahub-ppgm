'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Building2,
  CheckCircle2,
  History,
  Menu,
  Save,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

interface FactoryItem {
  name: string;
  url: string;
  sheetId: string;
  isDefault: boolean;
}

interface AllowedUserItem {
  email: string;
  note: string;
}

type AdminTab = 'factories' | 'users' | 'logs';

export default function AdminPage() {
  const { data: session, status } = useSession();
  const [activeTab, setActiveTab] = useState<AdminTab>('factories');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // State nhà máy
  const [factoryName, setFactoryName] = useState('');
  const [factoryUrl, setFactoryUrl] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [factories, setFactories] = useState<FactoryItem[]>([]);

  // State người được xem
  const [newEmail, setNewEmail] = useState('');
  const [newNote, setNewNote] = useState('');
  const [users, setUsers] = useState<AllowedUserItem[]>([]);

  // State logs & thông báo
  const [logs, setLogs] = useState<string[][]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    const res = await fetch('/api/admin', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setFactories(data.factories || []);
      setUsers(data.users || []);
      setLogs(data.logs || []);
    }
  };

  useEffect(() => {
    if (status === 'authenticated') loadData();
  }, [status]);

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMsg('');
    setMobileMenuOpen(false);
  };

  const handleSaveFactory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'upsert_factory',
        name: factoryName,
        url: factoryUrl,
        isDefault,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg(`Đã lưu nhà máy "${factoryName}"!`);
      setFactoryName('');
      setFactoryUrl('');
      setIsDefault(false);
      loadData();
    } else {
      const err = await res.json().catch(() => ({}));
      setMsg(err.error || 'Lỗi lưu nhà máy.');
    }
  };

  const handleDeleteFactory = async (name: string) => {
    if (!confirm(`Xóa nhà máy "${name}" khỏi danh sách?`)) return;
    setSaving(true);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_factory', name }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg(`Đã xóa nhà máy "${name}".`);
      loadData();
    }
  };

  const handleMoveFactory = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= factories.length) return;

    const next = [...factories];
    [next[index], next[target]] = [next[target], next[index]];
    setFactories(next);

    setSaving(true);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reorder_factories',
        names: next.map((f) => f.name),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg('Đã cập nhật thứ tự nhà máy!');
      loadData();
    } else {
      setMsg('Lỗi lưu thứ tự nhà máy.');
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
        <Link href="/" className="text-[#0b3366] underline">
          Quay lại trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="relative flex h-dvh w-screen flex-col overflow-hidden bg-slate-50 text-slate-800 md:flex-row">
      {/* HEADER TRÊN ĐIỆN THOẠI */}
      <header className="relative z-40 flex h-12 shrink-0 items-center justify-between border-b border-slate-200 border-t-2 border-t-[#0b3366] bg-white px-4 md:hidden">
        <span className="text-sm font-bold text-[#0b3366]">Quản trị DataHub</span>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          title="Menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Nền mờ khi mở menu trên điện thoại */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 top-12 z-30 bg-slate-900/40 backdrop-blur-[1px] md:hidden"
        />
      )}

      {/* MENU: Xổ từ trên xuống ở mobile, nằm bên trái ở desktop */}
      <aside
        className={`${
          mobileMenuOpen ? 'flex' : 'hidden'
        } fixed inset-x-0 top-12 z-40 flex-col rounded-b-2xl border-b border-slate-200 bg-white shadow-xl md:static md:flex md:w-60 md:shrink-0 md:rounded-none md:border-b-0 md:border-r md:shadow-none`}
      >
        <div className="hidden border-b border-slate-200 px-4 py-3.5 md:block">
          <h1 className="font-bold text-[#0b3366]">Quản trị DataHub</h1>
          <p className="text-xs text-slate-400">Cài đặt hệ thống</p>
        </div>

        <nav className="flex-1 space-y-1 p-3 text-sm">
          <button
            onClick={() => handleSelectTab('factories')}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium transition md:py-2 ${
              activeTab === 'factories'
                ? 'bg-blue-50 text-[#0b3366]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Nhà máy</span>
          </button>

          <button
            onClick={() => handleSelectTab('users')}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium transition md:py-2 ${
              activeTab === 'users'
                ? 'bg-blue-50 text-[#0b3366]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Người được xem</span>
          </button>

          <button
            onClick={() => handleSelectTab('logs')}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium transition md:py-2 ${
              activeTab === 'logs'
                ? 'bg-blue-50 text-[#0b3366]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Nhật ký đăng nhập</span>
          </button>
        </nav>

        <div className="border-t border-slate-200 p-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-[#0b3366]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về trang chủ</span>
          </Link>
        </div>
      </aside>

      {/* NỘI DUNG CHÍNH */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="mx-auto max-w-4xl space-y-5">
          {msg && (
            <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-[#0b3366]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          {activeTab === 'factories' && (
            <>
              <form
                onSubmit={handleSaveFactory}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs md:p-5"
              >
                <h2 className="text-base font-bold text-slate-900">Thêm / Cập nhật nhà máy</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Tên nhà máy
                    </label>
                    <input
                      type="text"
                      required
                      value={factoryName}
                      onChange={(e) => setFactoryName(e.target.value)}
                      placeholder="VD: Nhà máy A"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b3366]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Link Google Sheets của nhà máy
                    </label>
                    <input
                      type="url"
                      required
                      value={factoryUrl}
                      onChange={(e) => setFactoryUrl(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b3366]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-1.5 rounded-lg bg-[#0b3366] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#092952] disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>Lưu nhà máy</span>
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-3">Nhà máy</th>
                      <th className="px-4 py-3">Link Sheet</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {factories.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center text-xs text-slate-400">
                          Chưa có nhà máy nào.
                        </td>
                      </tr>
                    ) : (
                      factories.map((item, idx) => (
                        <tr key={item.sheetId} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                            {item.name}
                            {idx === 0 && (
                              <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0b3366]">
                                Mặc định
                              </span>
                            )}
                          </td>
                          <td className="max-w-[200px] truncate px-4 py-3 text-xs text-slate-500 sm:max-w-xs">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-[#0b3366] hover:underline"
                            >
                              {item.url}
                            </a>
                          </td>
                          <td className="space-x-1.5 whitespace-nowrap px-4 py-3 text-right">
                            <button
                              onClick={() => handleMoveFactory(idx, -1)}
                              disabled={saving || idx === 0}
                              title="Đưa lên trên"
                              className="inline-flex rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleMoveFactory(idx, 1)}
                              disabled={saving || idx === factories.length - 1}
                              title="Đưa xuống dưới"
                              className="inline-flex rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteFactory(item.name)}
                              disabled={saving}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Xóa</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'users' && (
            <>
              <form
                onSubmit={handleAddUser}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs md:p-5"
              >
                <h2 className="text-base font-bold text-slate-900">Thêm tài khoản được xem</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="Email Google được cấp quyền"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b3366]"
                    />
                  </div>
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Ghi chú (VD: Giám đốc)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b3366]"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-1.5 rounded-lg bg-[#0b3366] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#092952] disabled:opacity-50"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Thêm người dùng</span>
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Ghi chú</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center text-xs text-slate-400">
                          Chưa có tài khoản nào trong danh sách.
                        </td>
                      </tr>
                    ) : (
                      users.map((u) => (
                        <tr key={u.email} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                            {u.email}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                            {u.note}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <button
                              onClick={() => handleDeleteUser(u.email)}
                              disabled={saving}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Thu hồi</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'logs' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3">Thời gian</th>
                    <th className="whitespace-nowrap px-4 py-3">Email</th>
                    <th className="whitespace-nowrap px-4 py-3">Tên</th>
                    <th className="whitespace-nowrap px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-400">
                        Chưa có nhật ký đăng nhập.
                      </td>
                    </tr>
                  ) : (
                    logs.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">
                          {row[0]}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-xs font-medium text-slate-800">
                          {row[1]}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">
                          {row[2]}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">
                          {row[3]}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}