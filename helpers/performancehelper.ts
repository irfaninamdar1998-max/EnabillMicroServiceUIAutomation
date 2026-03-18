import { Page } from '@playwright/test';
import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Save performance data into ONE consolidated Excel file
 */
function savePerformanceToExcel(
  data: { TestName: string; Action: string; Duration: number }[]
) {
  const reportsDir = path.resolve('Performance_Reports');

  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const filePath = path.join(reportsDir, 'PerformanceReport_Consolidated.xlsx');

  let workbook: XLSX.WorkBook;
  let worksheet: XLSX.WorkSheet;

  if (fs.existsSync(filePath)) {
    workbook = XLSX.readFile(filePath);
    worksheet = workbook.Sheets[workbook.SheetNames[0]];

    const existingData =
      XLSX.utils.sheet_to_json<{ TestName: string; Action: string; Duration: number }>(worksheet);

    const updatedData = [...existingData, ...data];
    worksheet = XLSX.utils.json_to_sheet(updatedData);
    workbook.Sheets[workbook.SheetNames[0]] = worksheet;
  } else {
    worksheet = XLSX.utils.json_to_sheet(data);
    workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Performance');
  }

  XLSX.writeFile(workbook, filePath);
  console.log(`📊 Performance data appended to ${filePath}`);
}

/**
 * Measure action execution time
 */
export async function measureActionTime(
  page: Page,
  firstElement: () => Promise<void>,
  secondElement: () => Promise<void>,
  keywordName: string,
): Promise<number> {
  const startTime = Date.now();
  console.log(`⏱️ Started: ${keywordName}`);

  try {
    await firstElement();

    // Wait for page/network stability
    await page.waitForLoadState('networkidle').catch(() => { });

    // Optional loaders (safe)
    await page.waitForSelector('text=Loading...', { state: 'hidden', timeout: 30000 }).catch(() => { });
    await page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 30000 }).catch(() => { });
    await page.getByRole('heading', { name: 'Authorization in Progress...' }).waitFor({ state: 'hidden', timeout: 40000 });

    await secondElement();
  } catch (error) {
    console.error(`❌ Error in ${keywordName}`, error);
    throw error;
  }

  const endTime = Date.now();
  const duration = endTime - startTime;

  console.log(`✅ ${keywordName} completed in ${duration} ms`);

  savePerformanceToExcel([
    {
      TestName: keywordName,
      Action: 'Click to Expected Condition',
      Duration: duration,
    },
  ]);

  return duration;

}


