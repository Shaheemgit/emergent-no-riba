import originalData from '../data/original.json';
import {
  upsertCustomer, upsertInvestor, createInvestorTx, createLoan, createPayment,
  Customer, resetStore,
} from './index';

// Web wipes the store by clearing localStorage before importing
export const importOriginalData = async () => {
  resetStore();
  return importIntoStore(originalData as any);
};

export const importIntoStore = async (data: any) => {
  // We need to make sure the in-memory store is fresh. Since the web module keeps state in a
  // module-level `store`, we can't easily reset it without a reload. Callers should reload
  // the page immediately after import to see a clean state — but the writes below still work.

  for (const inv of data.investors) {
    const record = await upsertInvestor({ name: inv.name });
    await createInvestorTx({ investorId: record.id, amount: inv.amount, transactionType: 'investment', remarks: 'Imported from original ledger' });
  }

  const customerCache = new Map<string, Customer>();
  const keyOf = (name: string, phone?: string | null) => `${name.trim().toUpperCase()}|${(phone || '').trim()}`;

  let customersCreated = 0, loansCreated = 0, paymentsCreated = 0;

  for (const l of data.loans) {
    const key = keyOf(l.name, l.phone);
    let cust = customerCache.get(key);
    if (!cust) {
      cust = await upsertCustomer({ name: l.name.trim(), phone: l.phone || undefined, whatsappNumber: l.phone || undefined });
      customerCache.set(key, cust);
      customersCreated++;
    }
    const issue = l.issue_date ? new Date(l.issue_date).toISOString() : new Date().toISOString();
    let due: string;
    if (l.due_date) { due = new Date(l.due_date).toISOString(); }
    else { const d = new Date(issue); d.setFullYear(d.getFullYear() + 1); due = d.toISOString(); }
    const loan = await createLoan({
      customerId: cust.id, principalAmount: l.principal, issueDate: issue, dueDate: due,
      purpose: 'Interest-free loan (imported)', agreementLanguage: 'ml',
    });
    loansCreated++;
    for (const p of l.payments) {
      const payDate = new Date(p.year, p.month - 1, 5).toISOString();
      await createPayment({ loanId: loan.id, amount: p.amount, paymentMethod: 'Cash', paymentDate: payDate, remarks: 'Imported from ledger' });
      paymentsCreated++;
    }
  }

  return { customers: customersCreated, investors: data.investors.length, loans: loansCreated, payments: paymentsCreated };
};
