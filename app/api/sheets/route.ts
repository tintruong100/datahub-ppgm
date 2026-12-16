import { google } from 'googleapis';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isEmailAllowed, resolveTargetSheet } from '@/lib/system-sheet';


export interface SheetItem {
  name: string;
  url: string;
}

export interface SheetGroup {
  title: string;
  items: SheetItem[];
}

export interface SheetTab {
  title: string;
  groups: SheetGroup[];
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !(await isEmailAllowed(session.user?.email))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }


  try {
    const { searchParams } = new URL(req.url);
    const requestedYear = searchParams.get('year');

    const { activeConfig, years } = await resolveTargetSheet(requestedYear);
    if (!activeConfig) {
      return NextResponse.json({ activeYear: '', years: [], tabs: [] });
    }

    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_CLIENT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    const spreadsheetId = activeConfig.sheetId;

    // 1. Lấy danh sách tên các Tab (Mục cha tổng)
    const meta = await sheets.spreadsheets.get({
      spreadsheetId,
      fields: 'sheets.properties.title',
    });

    const tabTitles =
      meta.data.sheets?.map((s) => s.properties?.title).filter((t): t is string => Boolean(t)) || [];

    if (tabTitles.length === 0) {
      return NextResponse.json({ activeYear: activeConfig.year, years, tabs: [] });
    }

    // 2. Lấy dữ liệu từ hàng 2 trở xuống (A2:AZ) cho toàn bộ các Tab
    const ranges = tabTitles.map((title) => `'${title}'!A2:AZ1000`);
    const batchRes = await sheets.spreadsheets.values.batchGet({
      spreadsheetId,
      ranges,
    });

    const valueRanges = batchRes.data.valueRanges || [];

    // 3. Parse theo cặp 2 cột (Cột chẵn = Tên hiển thị, Cột lẻ = Link)
    const tabs: SheetTab[] = tabTitles.map((title, tabIndex) => {
      const rows = valueRanges[tabIndex]?.values || [];
      if (rows.length === 0) return { title, groups: [] };

      const headerRow = rows[0] || [];
      const groups: SheetGroup[] = [];

      for (let col = 0; col < headerRow.length; col += 2) {
        const groupTitle = headerRow[col]?.trim();
        if (!groupTitle) continue;

        const items: SheetItem[] = [];
        for (let r = 1; r < rows.length; r++) {
          const name = rows[r]?.[col]?.trim();
          const url = rows[r]?.[col + 1]?.trim();

          if (name && url) {
            items.push({ name, url });
          }
        }

        groups.push({ title: groupTitle, items });
      }

      return { title, groups };
    });

    return NextResponse.json({
      activeYear: activeConfig.year,
      years,
      tabs,
    });
  } catch (error) {
    console.error('Lỗi đọc Google Sheet:', error);
    return NextResponse.json({ error: 'Không thể tải dữ liệu từ Sheet tổng' }, { status: 500 });
  }
}