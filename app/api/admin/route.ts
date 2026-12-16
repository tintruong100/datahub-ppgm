import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  addAllowedUser,
  getAdminDashboardData,
  removeAllowedUser,
  upsertYearConfig,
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
  const data = await getAdminDashboardData();
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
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

  // Mặc định là lưu cấu hình năm
  const { year, url, isDefault } = body;
  if (!year || !url) {
    return NextResponse.json({ error: 'Thiếu năm hoặc link' }, { status: 400 });
  }
  if (!/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+/.test(String(url).trim())) {
    return NextResponse.json({ error: 'Link phải là đường dẫn Google Sheets hợp lệ' }, { status: 400 });
  }
  
  await upsertYearConfig(year, url, Boolean(isDefault));
  return NextResponse.json({ ok: true });
}