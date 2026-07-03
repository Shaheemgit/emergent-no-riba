import { Linking, Platform } from 'react-native';
import { Customer, Loan, Payment } from '../db';

export type TemplateVars = {
  customer_name?: string;
  loan_number?: string;
  loan_amount?: string | number;
  balance?: string | number;
  payment_amount?: string | number;
  payment_date?: string;
  due_date?: string;
  organization?: string;
  collector_name?: string;
  phone?: string;
};

export const interpolate = (body: string, vars: TemplateVars): string => {
  return body.replace(/\{(\w+)\}/g, (_, k) => {
    const v = (vars as any)[k];
    return v !== undefined && v !== null ? String(v) : '';
  });
};

const cleanPhone = (phone: string): string => phone.replace(/[^\d+]/g, '').replace(/^\+/, '');

export const openWhatsApp = async (phone: string, message: string) => {
  const p = cleanPhone(phone);
  const encoded = encodeURIComponent(message);
  const url = `whatsapp://send?phone=${p}&text=${encoded}`;
  const fallback = `https://wa.me/${p}?text=${encoded}`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported && Platform.OS !== 'web') {
      await Linking.openURL(url);
    } else {
      await Linking.openURL(fallback);
    }
  } catch {
    await Linking.openURL(fallback);
  }
};

export const buildVarsFromLoan = (customer: Customer, loan?: Loan, payment?: Payment, org?: string): TemplateVars => ({
  customer_name: customer.name,
  loan_number: loan?.loanNumber,
  loan_amount: loan ? loan.principalAmount.toLocaleString('en-IN') : undefined,
  balance: loan ? loan.balanceAmount.toLocaleString('en-IN') : undefined,
  payment_amount: payment ? payment.amount.toLocaleString('en-IN') : undefined,
  payment_date: payment ? new Date(payment.paymentDate).toLocaleDateString('en-IN') : undefined,
  due_date: loan ? new Date(loan.dueDate).toLocaleDateString('en-IN') : undefined,
  organization: org || 'Amanah Finance',
  phone: customer.phone,
});

export const openTel = (phone: string) => {
  Linking.openURL(`tel:${cleanPhone(phone)}`);
};
