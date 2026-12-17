import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  addAllowedUser,
  deleteFactory,
  getAdminDashboardData,
  removeAllowedUser,
  saveFactoriesOrder,
  upsertFactory,
} from '@/lib/system-sheet';

async function isAdmin() {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email?.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(userEmail && adminEmail && userEmail === adminEmail);
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  try {
    const data = await getAdminDashboardData();
    return NextResponse.json(data);
  } catch (err) {
    console.error('Lỗi GET /api/admin:', err);
    return NextResponse.json({ error: 'Không thể tải dữ liệu quản trị' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();

    if (body.action === 'add_user') {
      if (!body.email) return NextResponse.json({ error: 'Thiếu email' }, { status: 400 });
      await addAllowedUser(body.email, body.note || '');
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'delete_user') {
      if (!body.email) return NextResponse.json({ error: 'Thiếu email' }, { status: 400 });
      await removeAllowedUser(body.email);
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'delete_factory') {
      if (!body.name) return NextResponse.json({ error: 'Thiếu tên nhà máy' }, { status: 400 });
      await deleteFactory(body.name);
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'reorder_factories') {
      if (!Array.isArray(body.names)) {
        return NextResponse.json({ error: 'Danh sách thứ tự không hợp lệ' }, { status: 400 });
      }
      await saveFactoriesOrder(body.names);
      return NextResponse.json({ ok: true });
    }

    // Mặc định hoặc action === 'upsert_factory': Lưu cấu hình nhà máy
    const { name, url, isDefault } = body;
    if (!name || !url) {
      return NextResponse.json({ error: 'Thiếu tên nhà máy hoặc link Sheet' }, { status: 400 });
    }
    if (!/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+/.test(String(url).trim())) {
      return NextResponse.json(
        { error: 'Link phải là đường dẫn Google Sheets hợp lệ' },
        { status: 400 }
      );
    }

    await upsertFactory(name, url, Boolean(isDefault));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Lỗi POST /api/admin:', err);
    return NextResponse.json({ error: 'Không thể lưu thay đổi' }, { status: 500 });
  }
}