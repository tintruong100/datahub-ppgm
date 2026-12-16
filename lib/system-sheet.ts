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

export async function getYearConfigs(): Promise<YearConfig[]> {
  const sysId = process.env.SYSTEM_SHEET_ID;
  if (!sysId) return [];

  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: sysId,
    range: 'Config!A2:C50',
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
  if (configs.length === 0) {
    return { activeConfig: null, years: [] };
  }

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
  const sysId = process.env.SYSTEM_SHEET_ID!;
  const sheets = getSheetsClient();
  const configs = await getYearConfigs();

  const cleanYear = year.trim();
  const cleanUrl = url.trim();
  const existingIdx = configs.findIndex((c) => c.year === cleanYear);

  let updated = configs.map((c) => ({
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

  // Sắp xếp năm mới nhất lên trên hoặc tăng dần tùy ý (ở đây xếp giảm dần)
  updated.sort((a, b) => b.year.localeCompare(a.year));

  await sheets.spreadsheets.values.clear({
    spreadsheetId: sysId,
    range: 'Config!A2:C50',
  });

  await sheets.spreadsheets.values.update({
    spreadsheetId: sysId,
    range: 'Config!A2',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: updated.map((c) => [c.year, c.url, c.isDefault ? 'TRUE' : '']),
    },
  });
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
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [[now, email, name, role]] },
    });
  } catch (err) {
    console.error('Lỗi ghi log:', err);
  }
}

export async function getAdminDashboardData() {
  const sysId = process.env.SYSTEM_SHEET_ID!;
  const sheets = getSheetsClient();

  const [configs, logsRes] = await Promise.all([
    getYearConfigs(),
    sheets.spreadsheets.values.get({
      spreadsheetId: sysId,
      range: 'Logs!A2:D100',
    }),
  ]);

  const logs = (logsRes.data.values || []).reverse();
  return { configs, logs };
}