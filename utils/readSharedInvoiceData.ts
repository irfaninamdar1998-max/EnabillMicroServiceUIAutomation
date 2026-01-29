// utils/readAllSharedInvoices.ts
import * as fs from 'fs';
import * as path from 'path';

export interface SharedInvoiceData {
    InvoiceNo: string;
    Amount: string;
    customer_name: string;
}

export function readAllSharedInvoices(fileName: string): SharedInvoiceData[] {
    const filePath = path.resolve(
        process.cwd(),
        'CommonData',
        fileName
    );

    if (!fs.existsSync(filePath)) {
        throw new Error(`Invoice data file not found: ${filePath}`);
    }

    const fileContent = fs.readFileSync(filePath, 'utf-8');

    const invoices: SharedInvoiceData[] = [];
    let current: Partial<SharedInvoiceData> = {};

    fileContent.split('\n').forEach(line => {
        const trimmed = line.trim();

        if (!trimmed) {
            if (current.InvoiceNo) {
                invoices.push(current as SharedInvoiceData);
                current = {};
            }
            return;
        }

        const [key, value] = trimmed.split('=');

        if (key === 'InvoiceNo') current.InvoiceNo = value?.trim();
        if (key === 'Amount') current.Amount = value?.trim();
        if (key === 'Customer') current.customer_name = value?.trim();
    });

    if (current.InvoiceNo) {
        invoices.push(current as SharedInvoiceData);
    }

    return invoices;
}
