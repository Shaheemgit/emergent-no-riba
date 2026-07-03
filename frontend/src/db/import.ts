import originalData from '../data/original.json';
import {
  upsertCustomer, upsertInvestor, createInvestorTx, createLoan, createPayment,
  getDb, Customer, Loan,
} from './index';

/**
 * Wipe all app data and reload the original ledger from the bundled Excel snapshot.
 * Idempotent — clears everything first, so calling again just re-imports.
 */
export const importOriginalData = async (): Promise<{ customers: number; investors: number; loans: number; payments: number }> => {
  // Reset all tables
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM payments;
    DELETE FROM loans;
    DELETE FROM investor_transactions;
    DELETE FROM investors;
    DELETE FROM customers;
  `);

  return importIntoStore(originalData as any);
};

// Shared insert logic used by both native and web implementations.
export const importIntoStore = async (data: {
  investors: { name: string; amount: number }[];
  loans: {
    sl: number; name: string; phone?: string | null;
    principal: number; balance: number; total_paid: number;
    issue_date?: string | null; due_date?: string | null;
    payments: { year: number; month: number; amount: number }[];
  }[];
}) => {
  // Investors
  for (const inv of data.investors) {
    const record = await upsertInvestor({ name: inv.name });
    await createInvestorTx({ investorId: record.id, amount: inv.amount, transactionType: 'investment', remarks: 'Imported from original ledger' });
  }

  // Customers de-duped by (name, phone) — keep same "customer" for repeat borrowers
  const customerCache = new Map<string, Customer>();
  const keyOf = (name: string, phone?: string | null) => `${name.trim().toUpperCase()}|${(phone || '').trim()}`;

  let customersCreated = 0;
  let loansCreated = 0;
  let paymentsCreated = 0;

  for (const l of data.loans) {
    const key = keyOf(l.name, l.phone);
    let cust = customerCache.get(key);
    if (!cust) {
      cust = await upsertCustomer({
        name: l.name.trim(),
        phone: l.phone || undefined,
        whatsappNumber: l.phone || undefined,
      });
      customerCache.set(key, cust);
      customersCreated++;
    }

    const issue = l.issue_date ? new Date(l.issue_date).toISOString() : new Date().toISOString();
    // If due date missing, default to +12 months from issue
    let due: string;
    if (l.due_date) {
      due = new Date(l.due_date).toISOString();
    } else {
      const d = new Date(issue);
      d.setFullYear(d.getFullYear() + 1);
      due = d.toISOString();
    }

    const loan = await createLoan({
      customerId: cust.id,
      principalAmount: l.principal,
      issueDate: issue,
      dueDate: due,
      purpose: 'Interest-free loan (imported)',
      agreementLanguage: 'ml',
    });
    loansCreated++;

    // Payments: schedule each on the 5th of the given month
    for (const p of l.payments) {
      const payDate = new Date(p.year, p.month - 1, 5).toISOString();
      await createPayment({
        loanId: loan.id, amount: p.amount, paymentMethod: 'Cash',
        paymentDate: payDate, remarks: 'Imported from ledger',
      });
      paymentsCreated++;
    }
  }

  return { customers: customersCreated, investors: data.investors.length, loans: loansCreated, payments: paymentsCreated };
};
