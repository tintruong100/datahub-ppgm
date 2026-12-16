import { google } from 'googleapis';

function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth });
}

export function extractSheetId(urlOrId: string): string {
  const match = urlOrId.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : urlOrId.trim();
}

export interface YearConfig {
  year: string;
  url: string;
  sheetId: string;
  isDefault: boolean;
}

export interface AllowedUser {
  email: string;
  note: string;
}

// Ghi đè trước, chỉ xóa các dòng thừa phía dưới (không xóa trắng cả bảng trước khi ghi)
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

export async function getYearConfigs(): Promise<YearConfig[]> {
  const sysId = process.env.SYSTEM_SHEET_ID;
  if (!sysId) return [];
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: sysId,
    range: 'Config!A2:C100',
  });
  const rows = res.data.values || [];
  return rows
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      year: String(r[0]).trim(),
      url: String(r[1]).trim(),
      sheetId: extractSheetId(String(r[1])),
      isDefault: ['true', 'x', '1', 'yes'].includes(String(r[2] || '').trim().toLowerCase()),
    }));
}

export async function resolveTargetSheet(requestedYear?: string | null) {
  const configs = await getYearConfigs();
  if (configs.length === 0) return { activeConfig: null, years: [] };
  const currentYear = new Date().getFullYear().toString();
  const activeConfig =
    (requestedYear ? configs.find((c) => c.year === requestedYear) : null) ||
    configs.find((c) => c.isDefault) ||
    configs.find((c) => c.year === currentYear) ||
    configs[0];
  return {
    activeConfig,
    years: configs.map((c) => ({ year: c.year, isDefault: c.isDefault })),
  };
}

export async function upsertYearConfig(year: string, url: string, setAsDefault: boolean) {
  const configs = await getYearConfigs();
  const cleanYear = year.trim();
  const cleanUrl = url.trim();
  const existingIdx = configs.findIndex((c) => c.year === cleanYear);

  const updated = configs.map((c) => ({
    year: c.year,
    url: c.url,
    isDefault: setAsDefault ? false : c.isDefault,
  }));

  if (existingIdx >= 0) {
    updated[existingIdx] = {
      year: cleanYear,
      url: cleanUrl,
      isDefault: setAsDefault ? true : updated[existingIdx].isDefault,
    };
  } else {
    updated.push({
      year: cleanYear,
      url: cleanUrl,
      isDefault: setAsDefault || updated.length === 0,
    });
  }

  updated.sort((a, b) => b.year.localeCompare(a.year));
  await writeTableSafely(
    'Config',
    updated.map((c) => [c.year, c.url, c.isDefault ? 'TRUE' : '']),
    configs.length,
    'C'
  );
}

// --- QUẢN LÝ NGƯỜI ĐƯỢC XEM (TAB USERS) ---
export async function getAllowedUsers(): Promise<AllowedUser[]> {
  const sysId = process.env.SYSTEM_SHEET_ID;
  if (!sysId) return [];
  try {
    const sheets = getSheetsClient();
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
  const sysId = process.env.SYSTEM_SHEET_ID!;
  const sheets = getSheetsClient();
  const [configs, users, logsRes] = await Promise.all([
    getYearConfigs(),
    getAllowedUsers(),
    sheets.spreadsheets.values.get({ spreadsheetId: sysId, range: 'Logs!A2:D100' }),
  ]);
  const logs = (logsRes.data.values || []).reverse();
  return { configs, users, logs };
}