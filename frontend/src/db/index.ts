import * as SQLite from 'expo-sqlite';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export const getDb = async (): Promise<SQLite.SQLiteDatabase> => {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabaseAsync('amanah_finance.db');
  await migrate(dbInstance);
  return dbInstance;
};

const migrate = async (db: SQLite.SQLiteDatabase) => {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      customerCode TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      whatsappNumber TEXT,
      address TEXT,
      occupation TEXT,
      idProof TEXT,
      notes TEXT,
      photo TEXT,
      createdDate TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
    CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);

    CREATE TABLE IF NOT EXISTS loans (
      id TEXT PRIMARY KEY,
      loanNumber TEXT NOT NULL,
      customerId TEXT NOT NULL,
      principalAmount REAL NOT NULL,
      balanceAmount REAL NOT NULL,
      issueDate TEXT NOT NULL,
      dueDate TEXT NOT NULL,
      status TEXT NOT NULL,
      purpose TEXT,
      guarantor TEXT,
      guarantorPhone TEXT,
      agreementLanguage TEXT DEFAULT 'en',
      renewalCount INTEGER DEFAULT 0,
      createdDate TEXT NOT NULL,
      FOREIGN KEY(customerId) REFERENCES customers(id)
    );
    CREATE INDEX IF NOT EXISTS idx_loans_customer ON loans(customerId);
    CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      loanId TEXT NOT NULL,
      paymentDate TEXT NOT NULL,
      amount REAL NOT NULL,
      paymentMethod TEXT,
      remarks TEXT,
      receiptNumber TEXT NOT NULL,
      FOREIGN KEY(loanId) REFERENCES loans(id)
    );
    CREATE INDEX IF NOT EXISTS idx_payments_loan ON payments(loanId);
    CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(paymentDate);

    CREATE TABLE IF NOT EXISTS investors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      contribution REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS investor_transactions (
      id TEXT PRIMARY KEY,
      investorId TEXT NOT NULL,
      amount REAL NOT NULL,
      transactionType TEXT NOT NULL,
      transactionDate TEXT NOT NULL,
      remarks TEXT,
      FOREIGN KEY(investorId) REFERENCES investors(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      body TEXT NOT NULL,
      isDefault INTEGER DEFAULT 0
    );
  `);
};

// ID helpers
const uid = () => 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

export type Customer = {
  id: string; customerCode: string; name: string; phone?: string; whatsappNumber?: string;
  address?: string; occupation?: string; idProof?: string; notes?: string; photo?: string; createdDate: string;
};
export type Loan = {
  id: string; loanNumber: string; customerId: string; principalAmount: number; balanceAmount: number;
  issueDate: string; dueDate: string; status: 'active' | 'completed' | 'cancelled' | 'renewed';
  purpose?: string; guarantor?: string; guarantorPhone?: string; agreementLanguage?: string;
  renewalCount?: number; createdDate: string;
};
export type Payment = {
  id: string; loanId: string; paymentDate: string; amount: number; paymentMethod?: string;
  remarks?: string; receiptNumber: string;
};
export type Investor = { id: string; name: string; phone?: string; address?: string; contribution: number; };
export type InvestorTx = { id: string; investorId: string; amount: number; transactionType: 'investment' | 'withdrawal'; transactionDate: string; remarks?: string; };
export type Template = { id: string; title: string; category: string; body: string; isDefault: number; };

// Customers
export const listCustomers = async (search = ''): Promise<Customer[]> => {
  const db = await getDb();
  if (search) {
    const q = `%${search}%`;
    return db.getAllAsync<Customer>('SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ? OR customerCode LIKE ? ORDER BY name', [q, q, q]);
  }
  return db.getAllAsync<Customer>('SELECT * FROM customers ORDER BY name');
};
export const getCustomer = async (id: string): Promise<Customer | null> => {
  const db = await getDb();
  return db.getFirstAsync<Customer>('SELECT * FROM customers WHERE id = ?', [id]);
};
export const upsertCustomer = async (c: Partial<Customer>): Promise<Customer> => {
  const db = await getDb();
  const existing = c.id ? await getCustomer(c.id) : null;
  if (existing) {
    await db.runAsync(
      `UPDATE customers SET name=?, phone=?, whatsappNumber=?, address=?, occupation=?, idProof=?, notes=?, photo=? WHERE id=?`,
      [c.name || '', c.phone || '', c.whatsappNumber || '', c.address || '', c.occupation || '', c.idProof || '', c.notes || '', c.photo || '', c.id!]
    );
    return { ...existing, ...c } as Customer;
  }
  const countRow = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) as n FROM customers');
  const code = 'C' + String((countRow?.n || 0) + 1).padStart(4, '0');
  const cust: Customer = {
    id: uid(), customerCode: code, name: c.name || '', phone: c.phone, whatsappNumber: c.whatsappNumber || c.phone,
    address: c.address, occupation: c.occupation, idProof: c.idProof, notes: c.notes, photo: c.photo,
    createdDate: new Date().toISOString(),
  };
  await db.runAsync(
    `INSERT INTO customers (id, customerCode, name, phone, whatsappNumber, address, occupation, idProof, notes, photo, createdDate) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [cust.id, cust.customerCode, cust.name, cust.phone || '', cust.whatsappNumber || '', cust.address || '', cust.occupation || '', cust.idProof || '', cust.notes || '', cust.photo || '', cust.createdDate]
  );
  return cust;
};
export const deleteCustomer = async (id: string) => {
  const db = await getDb();
  await db.runAsync('DELETE FROM customers WHERE id = ?', [id]);
};

// Loans
export const listLoans = async (status?: string): Promise<Loan[]> => {
  const db = await getDb();
  if (status && status !== 'all') return db.getAllAsync<Loan>('SELECT * FROM loans WHERE status = ? ORDER BY createdDate DESC', [status]);
  return db.getAllAsync<Loan>('SELECT * FROM loans ORDER BY createdDate DESC');
};
export const getLoan = async (id: string): Promise<Loan | null> => {
  const db = await getDb();
  return db.getFirstAsync<Loan>('SELECT * FROM loans WHERE id = ?', [id]);
};
export const getLoansByCustomer = async (customerId: string): Promise<Loan[]> => {
  const db = await getDb();
  return db.getAllAsync<Loan>('SELECT * FROM loans WHERE customerId = ? ORDER BY createdDate DESC', [customerId]);
};
export const createLoan = async (data: Partial<Loan>): Promise<Loan> => {
  const db = await getDb();
  const countRow = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) as n FROM loans');
  const loanNumber = 'L' + String((countRow?.n || 0) + 1).padStart(5, '0');
  const loan: Loan = {
    id: uid(), loanNumber, customerId: data.customerId!, principalAmount: data.principalAmount || 0,
    balanceAmount: data.principalAmount || 0, issueDate: data.issueDate || new Date().toISOString(),
    dueDate: data.dueDate || new Date().toISOString(), status: 'active',
    purpose: data.purpose, guarantor: data.guarantor, guarantorPhone: data.guarantorPhone,
    agreementLanguage: data.agreementLanguage || 'en', renewalCount: 0,
    createdDate: new Date().toISOString(),
  };
  await db.runAsync(
    `INSERT INTO loans (id, loanNumber, customerId, principalAmount, balanceAmount, issueDate, dueDate, status, purpose, guarantor, guarantorPhone, agreementLanguage, renewalCount, createdDate) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [loan.id, loan.loanNumber, loan.customerId, loan.principalAmount, loan.balanceAmount, loan.issueDate, loan.dueDate, loan.status, loan.purpose || '', loan.guarantor || '', loan.guarantorPhone || '', loan.agreementLanguage || 'en', loan.renewalCount || 0, loan.createdDate]
  );
  return loan;
};
export const updateLoanStatus = async (id: string, status: Loan['status']) => {
  const db = await getDb();
  await db.runAsync('UPDATE loans SET status = ? WHERE id = ?', [status, id]);
};

// Payments
export const listPayments = async (loanId?: string): Promise<Payment[]> => {
  const db = await getDb();
  if (loanId) return db.getAllAsync<Payment>('SELECT * FROM payments WHERE loanId = ? ORDER BY paymentDate DESC', [loanId]);
  return db.getAllAsync<Payment>('SELECT * FROM payments ORDER BY paymentDate DESC LIMIT 500');
};
export const createPayment = async (data: Partial<Payment>): Promise<Payment> => {
  const db = await getDb();
  const countRow = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) as n FROM payments');
  const receiptNumber = 'R' + String((countRow?.n || 0) + 1).padStart(6, '0');
  const pay: Payment = {
    id: uid(), loanId: data.loanId!, paymentDate: data.paymentDate || new Date().toISOString(),
    amount: data.amount || 0, paymentMethod: data.paymentMethod || 'Cash', remarks: data.remarks, receiptNumber,
  };
  await db.runAsync(
    `INSERT INTO payments (id, loanId, paymentDate, amount, paymentMethod, remarks, receiptNumber) VALUES (?,?,?,?,?,?,?)`,
    [pay.id, pay.loanId, pay.paymentDate, pay.amount, pay.paymentMethod || '', pay.remarks || '', pay.receiptNumber]
  );
  // Update loan balance
  const loan = await getLoan(pay.loanId);
  if (loan) {
    const newBalance = Math.max(0, loan.balanceAmount - pay.amount);
    const newStatus = newBalance <= 0 ? 'completed' : loan.status;
    await db.runAsync('UPDATE loans SET balanceAmount = ?, status = ? WHERE id = ?', [newBalance, newStatus, loan.id]);
  }
  return pay;
};

// Investors
export const listInvestors = async (): Promise<Investor[]> => {
  const db = await getDb();
  return db.getAllAsync<Investor>('SELECT * FROM investors ORDER BY name');
};
export const getInvestor = async (id: string): Promise<Investor | null> => {
  const db = await getDb();
  return db.getFirstAsync<Investor>('SELECT * FROM investors WHERE id = ?', [id]);
};
export const upsertInvestor = async (i: Partial<Investor>): Promise<Investor> => {
  const db = await getDb();
  if (i.id) {
    const existing = await getInvestor(i.id);
    if (existing) {
      await db.runAsync('UPDATE investors SET name=?, phone=?, address=? WHERE id=?', [i.name || '', i.phone || '', i.address || '', i.id]);
      return { ...existing, ...i } as Investor;
    }
  }
  const inv: Investor = { id: uid(), name: i.name || '', phone: i.phone, address: i.address, contribution: 0 };
  await db.runAsync('INSERT INTO investors (id, name, phone, address, contribution) VALUES (?,?,?,?,?)', [inv.id, inv.name, inv.phone || '', inv.address || '', 0]);
  return inv;
};
export const listInvestorTx = async (investorId: string): Promise<InvestorTx[]> => {
  const db = await getDb();
  return db.getAllAsync<InvestorTx>('SELECT * FROM investor_transactions WHERE investorId = ? ORDER BY transactionDate DESC', [investorId]);
};
export const createInvestorTx = async (data: Partial<InvestorTx>): Promise<InvestorTx> => {
  const db = await getDb();
  const tx: InvestorTx = {
    id: uid(), investorId: data.investorId!, amount: data.amount || 0,
    transactionType: data.transactionType || 'investment',
    transactionDate: data.transactionDate || new Date().toISOString(),
    remarks: data.remarks,
  };
  await db.runAsync(
    'INSERT INTO investor_transactions (id, investorId, amount, transactionType, transactionDate, remarks) VALUES (?,?,?,?,?,?)',
    [tx.id, tx.investorId, tx.amount, tx.transactionType, tx.transactionDate, tx.remarks || '']
  );
  const delta = tx.transactionType === 'investment' ? tx.amount : -tx.amount;
  await db.runAsync('UPDATE investors SET contribution = contribution + ? WHERE id = ?', [delta, tx.investorId]);
  return tx;
};

// Settings
export const getSetting = async (key: string): Promise<string | null> => {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  return row?.value ?? null;
};
export const setSetting = async (key: string, value: string) => {
  const db = await getDb();
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
};
export const getAllSettings = async (): Promise<Record<string, string>> => {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT * FROM settings');
  const map: Record<string, string> = {};
  rows.forEach(r => (map[r.key] = r.value));
  return map;
};

// Templates
export const listTemplates = async (): Promise<Template[]> => {
  const db = await getDb();
  return db.getAllAsync<Template>('SELECT * FROM templates ORDER BY category, title');
};
export const getTemplate = async (id: string): Promise<Template | null> => {
  const db = await getDb();
  return db.getFirstAsync<Template>('SELECT * FROM templates WHERE id = ?', [id]);
};
export const upsertTemplate = async (t: Partial<Template>): Promise<Template> => {
  const db = await getDb();
  if (t.id) {
    const existing = await getTemplate(t.id);
    if (existing) {
      await db.runAsync('UPDATE templates SET title=?, category=?, body=?, isDefault=? WHERE id=?', [t.title || '', t.category || '', t.body || '', t.isDefault ? 1 : 0, t.id]);
      return { ...existing, ...t } as Template;
    }
  }
  const tpl: Template = { id: uid(), title: t.title || '', category: t.category || 'Custom', body: t.body || '', isDefault: t.isDefault ? 1 : 0 };
  await db.runAsync('INSERT INTO templates (id, title, category, body, isDefault) VALUES (?,?,?,?,?)', [tpl.id, tpl.title, tpl.category, tpl.body, tpl.isDefault]);
  return tpl;
};
export const deleteTemplate = async (id: string) => {
  const db = await getDb();
  await db.runAsync('DELETE FROM templates WHERE id = ?', [id]);
};

// Dashboard
export type DashboardStats = {
  totalFund: number;
  totalLoanAmount: number;
  collectedAmount: number;
  outstandingAmount: number;
  cashAvailable: number;
  todaysCollection: number;
  monthlyCollection: number;
  totalCustomers: number;
  activeLoans: number;
  closedLoans: number;
  overdueLoans: number;
  investorFund: number;
};
export const getDashboardStats = async (): Promise<DashboardStats> => {
  const db = await getDb();
  const investorFund = (await db.getFirstAsync<{ v: number }>('SELECT COALESCE(SUM(contribution),0) as v FROM investors'))?.v || 0;
  const totalLoanAmount = (await db.getFirstAsync<{ v: number }>('SELECT COALESCE(SUM(principalAmount),0) as v FROM loans'))?.v || 0;
  const outstandingAmount = (await db.getFirstAsync<{ v: number }>(`SELECT COALESCE(SUM(balanceAmount),0) as v FROM loans WHERE status='active' OR status='renewed'`))?.v || 0;
  const collectedAmount = (await db.getFirstAsync<{ v: number }>('SELECT COALESCE(SUM(amount),0) as v FROM payments'))?.v || 0;
  const today = new Date().toISOString().slice(0, 10);
  const todaysCollection = (await db.getFirstAsync<{ v: number }>(`SELECT COALESCE(SUM(amount),0) as v FROM payments WHERE substr(paymentDate,1,10) = ?`, [today]))?.v || 0;
  const monthStart = today.slice(0, 7);
  const monthlyCollection = (await db.getFirstAsync<{ v: number }>(`SELECT COALESCE(SUM(amount),0) as v FROM payments WHERE substr(paymentDate,1,7) = ?`, [monthStart]))?.v || 0;
  const totalCustomers = (await db.getFirstAsync<{ v: number }>('SELECT COUNT(*) as v FROM customers'))?.v || 0;
  const activeLoans = (await db.getFirstAsync<{ v: number }>(`SELECT COUNT(*) as v FROM loans WHERE status='active'`))?.v || 0;
  const closedLoans = (await db.getFirstAsync<{ v: number }>(`SELECT COUNT(*) as v FROM loans WHERE status='completed'`))?.v || 0;
  const overdueLoans = (await db.getFirstAsync<{ v: number }>(`SELECT COUNT(*) as v FROM loans WHERE status='active' AND dueDate < ?`, [new Date().toISOString()]))?.v || 0;
  const cashAvailable = investorFund - outstandingAmount;
  return {
    totalFund: investorFund, totalLoanAmount, collectedAmount, outstandingAmount, cashAvailable,
    todaysCollection, monthlyCollection, totalCustomers, activeLoans, closedLoans, overdueLoans, investorFund,
  };
};

// Global search
export const globalSearch = async (query: string) => {
  const db = await getDb();
  const q = `%${query}%`;
  const customers = await db.getAllAsync<Customer>('SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ? OR customerCode LIKE ? LIMIT 20', [q, q, q]);
  const loans = await db.getAllAsync<Loan>('SELECT * FROM loans WHERE loanNumber LIKE ? LIMIT 20', [q]);
  const payments = await db.getAllAsync<Payment>('SELECT * FROM payments WHERE receiptNumber LIKE ? LIMIT 20', [q]);
  return { customers, loans, payments };
};

// Seed default data
export const seedIfEmpty = async () => {
  const db = await getDb();

  // --- Migration: wipe stale fake seed data from earlier versions ---
  const seedVersion = await getSetting('seedVersion');
  if (seedVersion !== '2') {
    const fake = await db.getFirstAsync<{ v: number }>(
      `SELECT COUNT(*) as v FROM customers WHERE name IN ('Abdul Rahman','Fatima Beevi','Yusuf Ali')`
    );
    if ((fake?.v || 0) > 0) {
      await db.execAsync(`
        DELETE FROM payments;
        DELETE FROM loans;
        DELETE FROM investor_transactions;
        DELETE FROM investors;
        DELETE FROM customers;
      `);
    }
    await setSetting('seedVersion', '2');
  }

  const custCount = (await db.getFirstAsync<{ v: number }>('SELECT COUNT(*) as v FROM customers'))?.v || 0;
  const tplCount = (await db.getFirstAsync<{ v: number }>('SELECT COUNT(*) as v FROM templates'))?.v || 0;

  if (tplCount === 0) {
    const defaultTemplates: Omit<Template, 'id'>[] = [
      { title: 'Loan Approved', category: 'Loan Approved', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nYour interest-free loan application has been approved.\n\nLoan Number: {loan_number}\nAmount: ₹{loan_amount}\n\nMay Allah place barakah in this assistance.\n\nRegards,\n{organization}` },
      { title: 'Payment Received', category: 'Payment Received', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nWe have received your payment of ₹{payment_amount} on {payment_date}.\n\nOutstanding Balance: ₹{balance}\n\nJazakAllahu Khairan.\n{organization}` },
      { title: 'Due Reminder', category: 'Due Reminder', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nThis is a gentle reminder that your loan payment is due on {due_date}.\n\nOutstanding Balance: ₹{balance}\n\nKindly contact us if you need any assistance.\n\nJazakAllahu Khairan.\n{organization}` },
      { title: 'Overdue Reminder', category: 'Overdue Reminder', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nOur records indicate that your loan payment is overdue.\n\nOutstanding Balance: ₹{balance}\n\nPlease contact us at your earliest convenience.\n\nRegards,\n{organization}` },
      { title: 'Thank You', category: 'Thank You', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nThank you for completing your loan repayment.\n\nMay Allah reward you abundantly and place barakah in your wealth.\n\nJazakAllahu Khairan.\n{organization}` },
      { title: 'Agreement Ready', category: 'Agreement Ready', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nYour loan agreement (Loan #{loan_number}) is ready. Please visit us to complete the formalities.\n\nRegards,\n{organization}` },
    ];
    for (const t of defaultTemplates) await upsertTemplate(t);
  }

  const orgName = await getSetting('organizationName');
  if (!orgName) {
    await setSetting('organizationName', 'Amanah Finance');
    await setSetting('phone', '+91 98765 43210');
    await setSetting('whatsapp', '+91 98765 43210');
    await setSetting('address', 'Community Center, Kerala, India');
    await setSetting('receiptFooter', 'JazakAllahu Khairan for your trust.');
    await setSetting('theme', 'system');
    await setSetting('language', 'en');
  }

  if (custCount === 0) {
    // Auto-seed with the original Excel ledger (bundled at build time).
    const originalData = require('../data/original.json') as { investors: { name: string; amount: number }[]; loans: { name: string; phone?: string | null; principal: number; balance: number; total_paid: number; issue_date?: string | null; due_date?: string | null; payments: { year: number; month: number; amount: number }[]; }[]; };

    for (const inv of originalData.investors) {
      const record = await upsertInvestor({ name: inv.name });
      await createInvestorTx({ investorId: record.id, amount: inv.amount, transactionType: 'investment', remarks: 'Original ledger' });
    }

    const customerCache = new Map<string, Customer>();
    const keyOf = (name: string, phone?: string | null) => `${name.trim().toUpperCase()}|${(phone || '').trim()}`;
    for (const l of originalData.loans) {
      const key = keyOf(l.name, l.phone);
      let cust = customerCache.get(key);
      if (!cust) {
        cust = await upsertCustomer({ name: l.name.trim(), phone: l.phone || undefined, whatsappNumber: l.phone || undefined });
        customerCache.set(key, cust);
      }
      const issue = l.issue_date ? new Date(l.issue_date).toISOString() : new Date().toISOString();
      let due: string;
      if (l.due_date) { due = new Date(l.due_date).toISOString(); }
      else { const d = new Date(issue); d.setFullYear(d.getFullYear() + 1); due = d.toISOString(); }
      const loan = await createLoan({ customerId: cust.id, principalAmount: l.principal, issueDate: issue, dueDate: due, purpose: 'Interest-free loan (original ledger)', agreementLanguage: 'ml' });
      for (const p of l.payments) {
        const payDate = new Date(p.year, p.month - 1, 5).toISOString();
        await createPayment({ loanId: loan.id, amount: p.amount, paymentMethod: 'Cash', paymentDate: payDate, remarks: 'Original ledger entry' });
      }
    }
  }
};
