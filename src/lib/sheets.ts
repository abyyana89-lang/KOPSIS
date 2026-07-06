import { getAccessToken } from './firebase';

const SPREADSHEET_ID = '18py-CCszUoT7r2E0YNcsYfeal6GD-8Q3yTEMf3NgyzA';

export interface SheetData {
  headers: string[];
  rows: any[][];
}

async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const token = await getAccessToken();
  if (!token) throw new Error('No access token available');
  
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const errorBody = await response.text();
    console.error('API Error:', errorBody);
    let message = `API Error: ${response.status}`;
    try {
      const parsed = JSON.parse(errorBody);
      if (parsed.error && parsed.error.message) {
        message += ` - ${parsed.error.message}`;
      } else {
        message += ` - ${errorBody}`;
      }
    } catch (e) {
      message += ` - ${errorBody}`;
    }
    throw new Error(message);
  }
  return response.json();
}

export async function getSheetTitle(): Promise<string> {
  const data = await fetchWithAuth(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}`);
  if (data.sheets && data.sheets.length > 0) {
    return data.sheets[0].properties.title;
  }
  return 'PEMBAYARAN';
}

export async function getSheetData(sheetTitle: string): Promise<SheetData> {
  const data = await fetchWithAuth(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(sheetTitle)}!A:ZZ`);
  const values = data.values || [];
  if (values.length === 0) {
    return { headers: [], rows: [] };
  }
  return { headers: values[0], rows: values.slice(1) };
}

export async function updateSheetRow(sheetTitle: string, rowIndex: number, values: any[]) {
  // rowIndex is 0-based index of the data row (so row 2 in Excel if header is 1)
  const range = `${sheetTitle}!A${rowIndex + 2}`; 
  await fetchWithAuth(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      values: [values]
    })
  });
}

export async function appendSheetRow(sheetTitle: string, values: any[]) {
  const range = `${sheetTitle}!A:A`;
  await fetchWithAuth(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      values: [values]
    })
  });
}

export async function updateHeaders(sheetTitle: string, headers: string[]) {
  const range = `${sheetTitle}!A1`;
  await fetchWithAuth(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      values: [headers]
    })
  });
}

export async function updateAllSheetRows(sheetTitle: string, rows: any[][]) {
  const range = `${sheetTitle}!A2`;
  await fetchWithAuth(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      values: rows
    })
  });
}

export async function ensureLaporanSheet(): Promise<string> {
  const data = await fetchWithAuth(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}`);
  const sheets = data.sheets || [];
  
  // Look case-insensitively for the 'laporan' sheet
  const existingSheet = sheets.find((s: any) => s.properties.title.toLowerCase().trim() === 'laporan');
  
  if (existingSheet) {
    const actualTitle = existingSheet.properties.title;
    // If it exists, let's make sure it has headers
    try {
      const sheetData = await getSheetData(actualTitle);
      if (sheetData.headers.length === 0) {
        await updateHeaders(actualTitle, ['No', 'Tanggal', 'Jumlah_setor', 'Penyetor', 'Penerima']);
      }
    } catch (e) {
      console.error('Error verifying headers for Laporan, trying to create:', e);
      await updateHeaders(actualTitle, ['No', 'Tanggal', 'Jumlah_setor', 'Penyetor', 'Penerima']);
    }
    return actualTitle;
  } else {
    // Add the sheet
    await fetchWithAuth(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}:batchUpdate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: 'Laporan'
              }
            }
          }
        ]
      })
    });
    
    // Add headers to the new sheet
    await updateHeaders('Laporan', ['No', 'Tanggal', 'Jumlah_setor', 'Penyetor', 'Penerima']);
    return 'Laporan';
  }
}

