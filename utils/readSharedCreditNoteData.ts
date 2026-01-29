// utils/readSharedDebitNoteData.ts
import * as fs from 'fs';
import * as path from 'path';

export interface SharedInvoiceData {
    CreditNote: string;
    Amount: string;
    customer_name: string;
}

export function readAllCreditNote(fileName: string): SharedInvoiceData[] {

    const filePath = path.resolve(process.cwd(), 'CommonData', fileName);

    if (!fs.existsSync(filePath)) {
        throw new Error(`Debit Note data file not found: ${filePath}`);
    }

    const fileContent = fs.readFileSync(filePath, 'utf-8').trim();

    if (!fileContent) {
        throw new Error('Debit Note data file is empty');
    }

    const invoices: SharedInvoiceData[] = [];
    let current: Partial<SharedInvoiceData> = {};

    for (const line of fileContent.split('\n')) {
        const trimmed = line.trim();

        if (!trimmed) {
            if (current.CreditNote && current.customer_name) {
                invoices.push(current as SharedInvoiceData);
            }
            current = {};
            continue;
        }

        const [rawKey, ...rest] = trimmed.split('=');
        const value = rest.join('=').trim();
        const key = rawKey.trim();

        if (key === 'CreditNote') current.CreditNote = value;
        else if (key === 'Amount') current.Amount = value;
        else if (key === 'Customer') current.customer_name = value;
    }

    if (current.CreditNote && current.customer_name) {
        invoices.push(current as SharedInvoiceData);
    }

    return invoices;
}
