// Web-only in-memory implementation of the SQLite API used in /src/db/index.ts
// Native (Android/iOS/Expo Go) uses the real SQLite implementation in index.ts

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

const uid = () => 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

const store = {
  customers: [] as Customer[], loans: [] as Loan[], payments: [] as Payment[],
  investors: [] as Investor[], investorTx: [] as InvestorTx[],
  templates: [] as Template[], settings: {} as Record<string, string>,
};

const STORAGE_KEY = 'amanah_finance_web_v3';
const persist = () => { try { if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch {} };
const restore = () => {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) Object.assign(store, JSON.parse(raw));
  } catch {}
};
let restored = false;

export const getDb = async () => { if (!restored) { restore(); restored = true; } return {} as any; };

export const resetStore = () => {
  store.customers = [];
  store.loans = [];
  store.payments = [];
  store.investors = [];
  store.investorTx = [];
  // keep templates & settings
  persist();
};

export const listCustomers = async (search = ''): Promise<Customer[]> => {
  const q = search.toLowerCase();
  const list = search ? store.customers.filter(c => c.name.toLowerCase().includes(q) || (c.phone || '').toLowerCase().includes(q) || c.customerCode.toLowerCase().includes(q)) : [...store.customers];
  return list.sort((a, b) => a.name.localeCompare(b.name));
};
export const getCustomer = async (id: string) => store.customers.find(c => c.id === id) || null;
export const upsertCustomer = async (c: Partial<Customer>): Promise<Customer> => {
  if (c.id) {
    const idx = store.customers.findIndex(x => x.id === c.id);
    if (idx >= 0) { store.customers[idx] = { ...store.customers[idx], ...c } as Customer; persist(); return store.customers[idx]; }
  }
  const code = 'C' + String(store.customers.length + 1).padStart(4, '0');
  const cust: Customer = {
    id: uid(), customerCode: code, name: c.name || '', phone: c.phone,
    whatsappNumber: c.whatsappNumber || c.phone, address: c.address, occupation: c.occupation,
    idProof: c.idProof, notes: c.notes, photo: c.photo, createdDate: new Date().toISOString(),
  };
  store.customers.push(cust); persist(); return cust;
};
export const deleteCustomer = async (id: string) => { const arr = store.customers.filter(c => c.id !== id); store.customers.length = 0; store.customers.push(...arr); persist(); };

export const listLoans = async (status?: string): Promise<Loan[]> => {
  const list = status && status !== 'all' ? store.loans.filter(l => l.status === status) : [...store.loans];
  return list.sort((a, b) => b.createdDate.localeCompare(a.createdDate));
};
export const getLoan = async (id: string) => store.loans.find(l => l.id === id) || null;
export const getLoansByCustomer = async (customerId: string) =>
  store.loans.filter(l => l.customerId === customerId).sort((a, b) => b.createdDate.localeCompare(a.createdDate));
export const createLoan = async (data: Partial<Loan>): Promise<Loan> => {
  const loanNumber = 'L' + String(store.loans.length + 1).padStart(5, '0');
  const loan: Loan = {
    id: uid(), loanNumber, customerId: data.customerId!, principalAmount: data.principalAmount || 0,
    balanceAmount: data.principalAmount || 0, issueDate: data.issueDate || new Date().toISOString(),
    dueDate: data.dueDate || new Date().toISOString(), status: 'active',
    purpose: data.purpose, guarantor: data.guarantor, guarantorPhone: data.guarantorPhone,
    agreementLanguage: data.agreementLanguage || 'en', renewalCount: 0, createdDate: new Date().toISOString(),
  };
  store.loans.push(loan); persist(); return loan;
};
export const updateLoanStatus = async (id: string, status: Loan['status']) => {
  const l = store.loans.find(x => x.id === id); if (l) { l.status = status; persist(); }
};

export const listPayments = async (loanId?: string): Promise<Payment[]> => {
  const list = loanId ? store.payments.filter(p => p.loanId === loanId) : [...store.payments];
  return list.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)).slice(0, 500);
};
export const createPayment = async (data: Partial<Payment>): Promise<Payment> => {
  const receiptNumber = 'R' + String(store.payments.length + 1).padStart(6, '0');
  const pay: Payment = {
    id: uid(), loanId: data.loanId!, paymentDate: data.paymentDate || new Date().toISOString(),
    amount: data.amount || 0, paymentMethod: data.paymentMethod || 'Cash', remarks: data.remarks, receiptNumber,
  };
  store.payments.push(pay);
  const loan = store.loans.find(l => l.id === pay.loanId);
  if (loan) {
    loan.balanceAmount = Math.max(0, loan.balanceAmount - pay.amount);
    if (loan.balanceAmount <= 0) loan.status = 'completed';
  }
  persist(); return pay;
};

export const listInvestors = async () => [...store.investors].sort((a, b) => a.name.localeCompare(b.name));
export const getInvestor = async (id: string) => store.investors.find(i => i.id === id) || null;
export const upsertInvestor = async (i: Partial<Investor>): Promise<Investor> => {
  if (i.id) {
    const existing = store.investors.find(x => x.id === i.id);
    if (existing) { Object.assign(existing, i); persist(); return existing; }
  }
  const inv: Investor = { id: uid(), name: i.name || '', phone: i.phone, address: i.address, contribution: 0 };
  store.investors.push(inv); persist(); return inv;
};
export const listInvestorTx = async (investorId: string) =>
  store.investorTx.filter(t => t.investorId === investorId).sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
export const createInvestorTx = async (data: Partial<InvestorTx>): Promise<InvestorTx> => {
  const tx: InvestorTx = {
    id: uid(), investorId: data.investorId!, amount: data.amount || 0,
    transactionType: data.transactionType || 'investment',
    transactionDate: data.transactionDate || new Date().toISOString(), remarks: data.remarks,
  };
  store.investorTx.push(tx);
  const delta = tx.transactionType === 'investment' ? tx.amount : -tx.amount;
  const inv = store.investors.find(i => i.id === tx.investorId);
  if (inv) inv.contribution += delta;
  persist(); return tx;
};

export const getSetting = async (key: string) => store.settings[key] ?? null;
export const setSetting = async (key: string, value: string) => { store.settings[key] = value; persist(); };
export const getAllSettings = async () => ({ ...store.settings });

export const listTemplates = async () => [...store.templates].sort((a, b) => (a.category + a.title).localeCompare(b.category + b.title));
export const getTemplate = async (id: string) => store.templates.find(t => t.id === id) || null;
export const upsertTemplate = async (t: Partial<Template>): Promise<Template> => {
  if (t.id) {
    const existing = store.templates.find(x => x.id === t.id);
    if (existing) { Object.assign(existing, t); persist(); return existing; }
  }
  const tpl: Template = { id: uid(), title: t.title || '', category: t.category || 'Custom', body: t.body || '', isDefault: t.isDefault ? 1 : 0 };
  store.templates.push(tpl); persist(); return tpl;
};
export const deleteTemplate = async (id: string) => { const arr = store.templates.filter(t => t.id !== id); store.templates.length = 0; store.templates.push(...arr); persist(); };

export type DashboardStats = {
  totalFund: number; totalLoanAmount: number; collectedAmount: number; outstandingAmount: number;
  cashAvailable: number; todaysCollection: number; monthlyCollection: number;
  totalCustomers: number; activeLoans: number; closedLoans: number; overdueLoans: number; investorFund: number;
};
export const getDashboardStats = async (): Promise<DashboardStats> => {
  const investorFund = store.investors.reduce((s, i) => s + i.contribution, 0);
  const totalLoanAmount = store.loans.reduce((s, l) => s + l.principalAmount, 0);
  const outstandingAmount = store.loans.filter(l => l.status === 'active' || l.status === 'renewed').reduce((s, l) => s + l.balanceAmount, 0);
  const collectedAmount = store.payments.reduce((s, p) => s + p.amount, 0);
  const today = new Date().toISOString().slice(0, 10);
  const todaysCollection = store.payments.filter(p => p.paymentDate.slice(0, 10) === today).reduce((s, p) => s + p.amount, 0);
  const monthStart = today.slice(0, 7);
  const monthlyCollection = store.payments.filter(p => p.paymentDate.slice(0, 7) === monthStart).reduce((s, p) => s + p.amount, 0);
  const activeLoans = store.loans.filter(l => l.status === 'active').length;
  const closedLoans = store.loans.filter(l => l.status === 'completed').length;
  const nowIso = new Date().toISOString();
  const overdueLoans = store.loans.filter(l => l.status === 'active' && l.dueDate < nowIso).length;
  return {
    totalFund: investorFund, totalLoanAmount, collectedAmount, outstandingAmount,
    cashAvailable: investorFund - outstandingAmount, todaysCollection, monthlyCollection,
    totalCustomers: store.customers.length, activeLoans, closedLoans, overdueLoans, investorFund,
  };
};

export const globalSearch = async (query: string) => {
  const q = query.toLowerCase();
  return {
    customers: store.customers.filter(c => c.name.toLowerCase().includes(q) || (c.phone || '').toLowerCase().includes(q) || c.customerCode.toLowerCase().includes(q)).slice(0, 20),
    loans: store.loans.filter(l => l.loanNumber.toLowerCase().includes(q)).slice(0, 20),
    payments: store.payments.filter(p => p.receiptNumber.toLowerCase().includes(q)).slice(0, 20),
  };
};

export const seedIfEmpty = async () => {
  await getDb();

  // Migration: wipe old fake seed if seedVersion is not v2
  if (store.settings.seedVersion !== '2') {
    const hasFake = store.customers.some(c => ['Abdul Rahman', 'Fatima Beevi', 'Yusuf Ali'].includes(c.name));
    if (hasFake) {
      store.customers = []; store.loans = []; store.payments = [];
      store.investors = []; store.investorTx = [];
    }
    store.settings.seedVersion = '2';
    persist();
  }

  if (store.templates.length === 0) {
    const defaults: Omit<Template, 'id'>[] = [
      { title: 'Loan Approved', category: 'Loan Approved', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nYour interest-free loan application has been approved.\n\nLoan Number: {loan_number}\nAmount: ₹{loan_amount}\n\nMay Allah place barakah in this assistance.\n\nRegards,\n{organization}` },
      { title: 'Payment Received', category: 'Payment Received', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nWe have received your payment of ₹{payment_amount} on {payment_date}.\n\nOutstanding Balance: ₹{balance}\n\nJazakAllahu Khairan.\n{organization}` },
      { title: 'Due Reminder', category: 'Due Reminder', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nThis is a gentle reminder that your loan payment is due on {due_date}.\n\nOutstanding Balance: ₹{balance}\n\nKindly contact us if you need any assistance.\n\nJazakAllahu Khairan.\n{organization}` },
      { title: 'Overdue Reminder', category: 'Overdue Reminder', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nOur records indicate that your loan payment is overdue.\n\nOutstanding Balance: ₹{balance}\n\nPlease contact us at your earliest convenience.\n\nRegards,\n{organization}` },
      { title: 'Thank You', category: 'Thank You', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nThank you for completing your loan repayment.\n\nMay Allah reward you abundantly and place barakah in your wealth.\n\nJazakAllahu Khairan.\n{organization}` },
      { title: 'Agreement Ready', category: 'Agreement Ready', isDefault: 1, body: `Assalamu Alaikum {customer_name}\n\nYour loan agreement (Loan #{loan_number}) is ready. Please visit us to complete the formalities.\n\nRegards,\n{organization}` },
    ];
    for (const t of defaults) await upsertTemplate(t);
  }
  if (!store.settings.organizationName) {
    await setSetting('organizationName', 'Amanah Finance');
    await setSetting('phone', '+91 98765 43210');
    await setSetting('whatsapp', '+91 98765 43210');
    await setSetting('address', 'Community Center, Kerala, India');
    await setSetting('receiptFooter', 'JazakAllahu Khairan for your trust.');
    await setSetting('theme', 'system');
    await setSetting('language', 'en');
  }
  if (store.customers.length === 0) {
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
