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
  return session?.user?.email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase();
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
  await upsertYearConfig(year, url, Boolean(isDefault));
  return NextResponse.json({ ok: true });
}