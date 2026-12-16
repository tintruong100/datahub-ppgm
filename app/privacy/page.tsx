import Link from 'next/link';
import { ArrowLeft, Database, Lock, ShieldCheck } from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/50 to-slate-200 px-4 py-10 text-slate-800">
      <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl">
        {/* Thanh nhấn màu thương hiệu PPJ Group */}
        <div className="h-2 w-full bg-gradient-to-r from-[#0b3366] via-[#0b3366] to-[#b91c1c]" />

        <div className="p-8 sm:p-10">
          {/* Header */}
          <div className="mb-6 flex flex-col items-start justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
            <div>
              <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0b3366]">
                DataHub PPGM
              </span>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                Chính sách Bảo mật
              </h1>
              <p className="mt-1 text-xs text-slate-400">Cập nhật lần cuối: 2026</p>
            </div>
            <img src="/logo.png" alt="PPJ Group" className="h-10 w-auto object-contain" />
          </div>

          {/* Nội dung chính */}
          <div className="space-y-4 text-sm leading-relaxed text-slate-600">
            <div className="flex gap-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[#0b3366]">
                <Database className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">1. Thông tin tiếp nhận</h2>
                <p className="mt-1">
                  Khi đăng nhập bằng Google vào DataHub PPGM, hệ thống chỉ tiếp nhận{' '}
                  <strong className="text-slate-800">họ tên</strong> và{' '}
                  <strong className="text-slate-800">địa chỉ email Google</strong> của bạn để nhận
                  diện tài khoản.
                </p>
              </div>
            </div>

            <div className="flex gap-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">2. Mục đích sử dụng</h2>
                <p className="mt-1">
                  Thông tin chỉ được dùng để đối chiếu danh sách tài khoản được cấp quyền truy cập
                  bảng tính nội bộ và lưu nhật ký đăng nhập phục vụ công tác quản trị.
                </p>
              </div>
            </div>

            <div className="flex gap-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">3. Cam kết bảo mật dữ liệu</h2>
                <p className="mt-1">
                  Ứng dụng không đọc Google Drive cá nhân, Gmail hay bất kỳ dữ liệu riêng tư nào
                  khác của người dùng, và cam kết không chia sẻ thông tin cho bên thứ ba.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0b3366] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#092952]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại DataHub PPGM</span>
            </Link>
            <span className="text-xs text-slate-400">PPGM — Nội bộ</span>
          </div>
        </div>
      </div>
    </div>
  );
}