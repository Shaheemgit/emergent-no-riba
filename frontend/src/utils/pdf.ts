import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Customer, Loan, Payment } from '../db';

const style = `
<style>
  * { font-family: -apple-system, Roboto, sans-serif; color: #111; }
  body { padding: 32px; }
  h1 { font-size: 22px; margin: 0; color: #047857; }
  h2 { font-size: 16px; margin: 24px 0 8px; color: #065F46; }
  .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #E5E7EB; }
  .label { color: #6B7280; font-size: 12px; }
  .value { font-size: 14px; }
  .center { text-align: center; }
  .brand { text-align: center; margin-bottom: 24px; }
  .amount { font-size: 28px; font-weight: 600; color: #047857; text-align: center; padding: 16px; background: #D1FAE5; border-radius: 12px; margin: 16px 0; }
  .sig { margin-top: 48px; border-top: 1px solid #333; width: 200px; padding-top: 4px; font-size: 12px; }
  .footer { margin-top: 32px; text-align: center; font-size: 11px; color: #6B7280; }
  .sig-container { display: flex; justify-content: space-between; margin-top: 64px; }
  p { line-height: 1.6; font-size: 13px; }
</style>
`;

export const generateAgreementHtml = (
  loan: Loan,
  customer: Customer,
  org: { name: string; address?: string; phone?: string; },
  lang: 'en' | 'ml' = 'en'
): string => {
  const dateStr = new Date(loan.issueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const dueStr = new Date(loan.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const amountStr = '₹' + loan.principalAmount.toLocaleString('en-IN');

  if (lang === 'ml') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"/>${style}</head><body>
      <div class="brand"><h1>${org.name}</h1><p>${org.address || ''}</p></div>
      <h1 class="center">പലിശരഹിത വായ്പ കരാര്‍ (Qard Hasan)</h1>
      <div class="row"><span class="label">വായ്പ നമ്പര്‍</span><span class="value">${loan.loanNumber}</span></div>
      <div class="row"><span class="label">തിയതി</span><span class="value">${dateStr}</span></div>
      <h2>കടം വാങ്ങുന്നയാൾ</h2>
      <div class="row"><span class="label">പേര്</span><span class="value">${customer.name}</span></div>
      <div class="row"><span class="label">ഫോൺ</span><span class="value">${customer.phone || '-'}</span></div>
      <div class="row"><span class="label">വിലാസം</span><span class="value">${customer.address || '-'}</span></div>
      <div class="amount">തുക: ${amountStr}</div>
      <p><b>ഉദ്ദേശ്യം:</b> ${loan.purpose || 'വ്യക്തിഗതം'}</p>
      <p><b>തിരിച്ചടവ് തീയതി:</b> ${dueStr}</p>
      <p>ഈ വായ്പ പലിശയില്ലാത്തതാണ്. അല്ലാഹുവിന്റെ പേരില്‍ ഇത് സഹായമായി നല്‍കുന്നു. കടം വാങ്ങുന്നയാൾ നിശ്ചിത തീയതിക്കകം തിരിച്ചടക്കാൻ സമ്മതിക്കുന്നു.</p>
      <div class="sig-container">
        <div class="sig">കടം വാങ്ങുന്നയാൾ</div>
        <div class="sig">${org.name}</div>
      </div>
      <div class="footer">${org.name} • ${org.phone || ''}</div>
    </body></html>`;
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>${style}</head><body>
    <div class="brand"><h1>${org.name}</h1><p>${org.address || ''}</p></div>
    <h1 class="center">Interest-Free Loan Agreement (Qard Hasan)</h1>
    <div class="row"><span class="label">Loan Number</span><span class="value">${loan.loanNumber}</span></div>
    <div class="row"><span class="label">Date of Issue</span><span class="value">${dateStr}</span></div>
    <h2>Borrower Details</h2>
    <div class="row"><span class="label">Name</span><span class="value">${customer.name}</span></div>
    <div class="row"><span class="label">Phone</span><span class="value">${customer.phone || '-'}</span></div>
    <div class="row"><span class="label">Address</span><span class="value">${customer.address || '-'}</span></div>
    <div class="row"><span class="label">Occupation</span><span class="value">${customer.occupation || '-'}</span></div>
    <div class="amount">Principal Amount: ${amountStr}</div>
    <h2>Terms</h2>
    <p><b>Purpose:</b> ${loan.purpose || 'Personal'}</p>
    <p><b>Repayment Due Date:</b> ${dueStr}</p>
    ${loan.guarantor ? `<p><b>Guarantor:</b> ${loan.guarantor} (${loan.guarantorPhone || ''})</p>` : ''}
    <p>This is an interest-free loan (Qard Hasan) extended in the spirit of mutual assistance. The borrower agrees to repay the full principal amount by the stated due date. No interest, fee, or additional charges will be levied. In the name of Allah, the Most Gracious, the Most Merciful.</p>
    <div class="sig-container">
      <div class="sig">Borrower Signature</div>
      <div class="sig">Authorised Signatory<br/>${org.name}</div>
    </div>
    <div class="footer">${org.name} • ${org.phone || ''}</div>
  </body></html>`;
};

export const generateReceiptHtml = (
  payment: Payment,
  loan: Loan,
  customer: Customer,
  org: { name: string; address?: string; phone?: string; receiptFooter?: string; }
): string => {
  const dateStr = new Date(payment.paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>${style}</head><body>
    <div class="brand"><h1>${org.name}</h1><p>${org.address || ''} • ${org.phone || ''}</p></div>
    <h1 class="center">Payment Receipt</h1>
    <div class="row"><span class="label">Receipt No.</span><span class="value">${payment.receiptNumber}</span></div>
    <div class="row"><span class="label">Date</span><span class="value">${dateStr}</span></div>
    <div class="row"><span class="label">Loan Number</span><span class="value">${loan.loanNumber}</span></div>
    <div class="row"><span class="label">Customer</span><span class="value">${customer.name}</span></div>
    <div class="row"><span class="label">Phone</span><span class="value">${customer.phone || '-'}</span></div>
    <div class="row"><span class="label">Payment Method</span><span class="value">${payment.paymentMethod || 'Cash'}</span></div>
    <div class="amount">Amount Received: ₹${payment.amount.toLocaleString('en-IN')}</div>
    <div class="row"><span class="label">Remaining Balance</span><span class="value">₹${loan.balanceAmount.toLocaleString('en-IN')}</span></div>
    ${payment.remarks ? `<p><b>Remarks:</b> ${payment.remarks}</p>` : ''}
    <div class="sig-container">
      <div class="sig">Customer Signature</div>
      <div class="sig">Collector<br/>${org.name}</div>
    </div>
    <div class="footer">${org.receiptFooter || 'JazakAllahu Khairan.'}</div>
  </body></html>`;
};

export const printOrShareHtml = async (html: string, fileName: string) => {
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: fileName });
  }
  return uri;
};
