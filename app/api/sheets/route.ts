import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  getSheetsClient,
  isEmailAllowed,
  resolveTargetFactory,
} from '@/lib/system-sheet';

export interface TreeNode {
  id: string;
  name: string;
  url?: string; // Có url => file bảng tính; không có url => thư mục
  note?: string;
  children?: TreeNode[];
}

function buildTreeFromRows(rows: string[][]): TreeNode[] {
  const root: TreeNode[] = [];
  const folderMap = new Map<string, TreeNode>();

  rows.forEach((row, rowIndex) => {
    const c1 = String(row[0] || '').trim();
    const c2 = String(row[1] || '').trim();
    const c3 = String(row[2] || '').trim();
    const name = String(row[3] || '').trim();
    const url = String(row[4] || '').trim();
    const note = String(row[5] || '').trim();
    const visibleRaw = String(row[6] ?? 'TRUE').trim().toUpperCase();

    // Bỏ qua dòng thiếu tên/link hoặc link không phải https
    if (!name || !url || !url.startsWith('https://')) return;
    // Bỏ qua dòng đã bỏ tích cột G (Hiển thị)
    if (visibleRaw === 'FALSE' || visibleRaw === '0' || visibleRaw === 'NO') return;

    const folderParts = [c1, c2, c3].filter(Boolean);
    let currentList = root;
    let currentPath = '';

    for (const part of folderParts) {
      currentPath = currentPath ? `${currentPath}::${part}` : part;
      let folderNode = folderMap.get(currentPath);
      if (!folderNode) {
        folderNode = {
          id: `folder:${currentPath}`,
          name: part,
          children: [],
        };
        folderMap.set(currentPath, folderNode);
        currentList.push(folderNode);
      }
      currentList = folderNode.children!;
    }

    currentList.push({
      id: `file:${currentPath}:${name}:${rowIndex}`,
      name,
      url,
      note: note || undefined,
    });
  });

  return root;
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !(await isEmailAllowed(session.user?.email))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const requestedFactory = searchParams.get('factory');
    const requestedYear = searchParams.get('year');

    const { activeFactory, factories } = await resolveTargetFactory(requestedFactory);
    if (!activeFactory) {
      return NextResponse.json({
        factories: [],
        activeFactory: '',
        activeFactoryName: '',
        years: [],
        activeYear: '',
        tree: [],
      });
    }

    const sheets = getSheetsClient(true);
    const spreadsheetId = activeFactory.sheetId;

    // 1. Lấy danh sách tên các tab (mỗi tab là 1 năm)
    const meta = await sheets.spreadsheets.get({
      spreadsheetId,
      fields: 'sheets.properties.title',
    });

    const years = (meta.data.sheets || [])
      .map((s) => s.properties?.title?.trim())
      .filter((t): t is string => Boolean(t))
      .sort((a, b) => b.localeCompare(a, 'vi', { numeric: true }));

    if (years.length === 0) {
      return NextResponse.json({
        factories,
        activeFactory: activeFactory.sheetId,
        activeFactoryName: activeFactory.name,
        years: [],
        activeYear: '',
        tree: [],
      });
    }

    const currentYear = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
    }).format(new Date());

    const activeYear =
      (requestedYear && years.includes(requestedYear) ? requestedYear : null) ||
      years.find((y) => y === currentYear) ||
      years.find((y) => y.includes(currentYear)) ||
      years[0];

    // 2. Đọc dữ liệu từ hàng 3 (bỏ qua A1 chứa link folder và hàng 2 là tiêu đề)
    const escapedTab = activeYear.replace(/'/g, "''");
    const valuesRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${escapedTab}'!A3:G1000`,
    });

    const rows = (valuesRes.data.values || []) as string[][];
    const tree = buildTreeFromRows(rows);

    return NextResponse.json({
      factories,
      activeFactory: activeFactory.sheetId,
      activeFactoryName: activeFactory.name,
      years,
      activeYear,
      tree,
    });
  } catch (error) {
    console.error('Lỗi đọc Google Sheet nhà máy:', error);
    return NextResponse.json(
      { error: 'Không thể tải dữ liệu từ file Sheet nhà máy' },
      { status: 500 }
    );
  }
}