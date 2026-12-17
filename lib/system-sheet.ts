import { google } from 'googleapis';

export function normalizePrivateKey(raw?: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/,$/, '')
    .replace(/^["']|["']$/g, '')
    .replace(/\\\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n');
}

export function getSheetsClient(readonly = false) {
  const scope = readonly
    ? 'https://www.googleapis.com/auth/spreadsheets.readonly'
    : 'https://www.googleapis.com/auth/spreadsheets';

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL?.trim(),
      private_key: normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY),
    },
    scopes: [scope],
  });
  return google.sheets({ version: 'v4', auth });
}

export function extractSheetId(urlOrId: string): string {
  const match = urlOrId.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : urlOrId.trim();
}

export interface FactoryConfig {
  name: string;
  url: string;
  sheetId: string;
  isDefault: boolean;
}

export interface AllowedUser {
  email: string;
  note: string;
}

// Ghi đè trước, chỉ xóa các dòng thừa phía dưới
async function writeTableSafely(
  sheetName: string,
  newRows: string[][],
  oldRowCount: number,
  endColLetter: string
) {
  const sysId = process.env.SYSTEM_SHEET_ID!;
  const sheets = getSheetsClient();

  if (newRows.length > 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: sysId,
      range: `${sheetName}!A2`,
      valueInputOption: 'RAW',
      requestBody: { values: newRows },
    });
  }

  if (oldRowCount > newRows.length) {
    const startClearRow = 2 + newRows.length;
    const endClearRow = 1 + oldRowCount;
    await sheets.spreadsheets.values.clear({
      spreadsheetId: sysId,
      range: `${sheetName}!A${startClearRow}:${endColLetter}${endClearRow}`,
    });
  }
}

// --- QUẢN LÝ NHÀ MÁY (TAB FACTORIES) ---
export async function getFactories(): Promise<FactoryConfig[]> {
  const sysId = process.env.SYSTEM_SHEET_ID;
  if (!sysId) return [];
  const sheets = getSheetsClient(true);
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: sysId,
    range: 'Factories!A2:C100',
  });
  const rows = res.data.values || [];
  return rows
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      name: String(r[0]).trim(),
      url: String(r[1]).trim(),
      sheetId: extractSheetId(String(r[1])),
      isDefault: ['true', 'x', '1', 'yes'].includes(String(r[2] || '').trim().toLowerCase()),
    }));
}

export async function resolveTargetFactory(requestedFactory?: string | null) {
  const factories = await getFactories();
  if (factories.length === 0) return { activeFactory: null, factories: [] };

  const key = requestedFactory?.trim().toLowerCase();
  const activeFactory =
    (key
      ? factories.find((f) => f.sheetId.toLowerCase() === key || f.name.toLowerCase() === key)
      : null) || factories[0];

  return {
    activeFactory,
    factories: factories.map((f) => ({
      name: f.name,
      sheetId: f.sheetId,
      isDefault: f.isDefault,
    })),
  };
}

export async function upsertFactory(name: string, url: string, setAsDefault: boolean) {
  const factories = await getFactories();
  const cleanName = name.trim();
  const cleanUrl = url.trim();
  const existingIdx = factories.findIndex(
    (f) => f.name.toLowerCase() === cleanName.toLowerCase()
  );

  const updated = factories.map((f) => ({
    name: f.name,
    url: f.url,
    isDefault: setAsDefault ? false : f.isDefault,
  }));

  if (existingIdx >= 0) {
    updated[existingIdx] = {
      name: cleanName,
      url: cleanUrl,
      isDefault: setAsDefault ? true : updated[existingIdx].isDefault,
    };
  } else {
    updated.push({
      name: cleanName,
      url: cleanUrl,
      isDefault: setAsDefault || updated.length === 0,
    });
  }

  await writeTableSafely(
    'Factories',
    updated.map((f) => [f.name, f.url, f.isDefault ? 'TRUE' : '']),
    factories.length,
    'C'
  );
}

export async function deleteFactory(name: string) {
  const factories = await getFactories();
  const cleanName = name.trim().toLowerCase();
  const filtered = factories.filter((f) => f.name.toLowerCase() !== cleanName);

  // Nếu xóa nhầm nhà máy mặc định thì tự gán dòng đầu tiên làm mặc định
  if (filtered.length > 0 && !filtered.some((f) => f.isDefault)) {
    filtered[0].isDefault = true;
  }

  await writeTableSafely(
    'Factories',
    filtered.map((f) => [f.name, f.url, f.isDefault ? 'TRUE' : '']),
    factories.length,
    'C'
  );
}

export async function saveFactoriesOrder(orderedNames: string[]) {
  const factories = await getFactories();
  const byName = new Map(factories.map((f) => [f.name.toLowerCase(), f]));

  const reordered: FactoryConfig[] = [];
  for (const name of orderedNames) {
    const found = byName.get(String(name).trim().toLowerCase());
    if (found) {
      reordered.push(found);
      byName.delete(found.name.toLowerCase());
    }
  }
  for (const rest of byName.values()) {
    reordered.push(rest);
  }

  await writeTableSafely(
    'Factories',
    reordered.map((f, idx) => [f.name, f.url, idx === 0 ? 'TRUE' : '']),
    factories.length,
    'C'
  );
}

// --- QUẢN LÝ NGƯỜI ĐƯỢC XEM (TAB USERS) ---
export async function getAllowedUsers(): Promise<AllowedUser[]> {
  const sysId = process.env.SYSTEM_SHEET_ID;
  if (!sysId) return [];
  try {
    const sheets = getSheetsClient(true);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: sysId,
      range: 'Users!A2:B1000',
    });
    return (res.data.values || [])
      .filter((r) => r[0])
      .map((r) => ({
        email: String(r[0]).trim().toLowerCase(),
        note: String(r[1] || '').trim(),
      }));
  } catch {
    return [];
  }
}

export async function isEmailAllowed(email?: string | null): Promise<boolean> {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (clean && adminEmail && clean === adminEmail) return true;
  const users = await getAllowedUsers();
  return users.some((u) => u.email === clean);
}

export async function addAllowedUser(email: string, note: string) {
  const users = await getAllowedUsers();
  const cleanEmail = email.trim().toLowerCase();

  const filtered = users.filter((u) => u.email !== cleanEmail);
  filtered.push({ email: cleanEmail, note: note.trim() });

  await writeTableSafely(
    'Users',
    filtered.map((u) => [u.email, u.note]),
    users.length,
    'B'
  );
}

export async function removeAllowedUser(email: string) {
  const users = await getAllowedUsers();
  const cleanEmail = email.trim().toLowerCase();
  const filtered = users.filter((u) => u.email !== cleanEmail);

  await writeTableSafely(
    'Users',
    filtered.map((u) => [u.email, u.note]),
    users.length,
    'B'
  );
}

// --- NHẬT KÝ ĐĂNG NHẬP (TAB LOGS) ---
export async function appendLoginLog(email: string, name: string, role: string) {
  const sysId = process.env.SYSTEM_SHEET_ID;
  if (!sysId) return;
  try {
    const sheets = getSheetsClient();
    const now = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    await sheets.spreadsheets.values.append({
      spreadsheetId: sysId,
      range: 'Logs!A:D',
      valueInputOption: 'RAW',
      requestBody: { values: [[now, email, name, role]] },
    });
  } catch (err) {
    console.error('Lỗi ghi log:', err);
  }
}

export async function getAdminDashboardData() {
  const sysId = process.env.SYSTEM_SHEET_ID;
  if (!sysId) throw new Error('Thiếu biến môi trường SYSTEM_SHEET_ID');
  const sheets = getSheetsClient(true);
  const [factories, users, logsRes] = await Promise.all([
    getFactories().catch((err) => {
      console.error('Lỗi đọc tab Factories:', err);
      return [];
    }),
    getAllowedUsers(),
    sheets.spreadsheets.values
      .get({ spreadsheetId: sysId, range: 'Logs!A2:D100' })
      .catch((err) => {
        console.error('Lỗi đọc tab Logs:', err);
        return { data: { values: [] } };
      }),
  ]);
  const logs = (logsRes.data.values || []).reverse();
  return { factories, users, logs };
}