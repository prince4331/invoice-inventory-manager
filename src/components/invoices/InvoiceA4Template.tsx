import {
  formatCurrency,
  formatQuantity,
  numberToWords,
  toDecimal,
  type DecimalInput,
} from "@/lib/utils-invoice";
import { DocumentA4Page } from "@/components/print/DocumentA4Page";

interface InvoiceA4TemplateProps {
  companyName: string;
  companySubtitle: string;
  companyAddress: string;
  recipientSignature: string;
  authorizedSignature: string;
  invoiceNumber: number | null;
  date: string;
  customerName: string;
  customerAddress: string | null;
  phone: string | null;
  items: Array<{
    description: string;
    quantity: DecimalInput;
    unit: string;
    price: DecimalInput;
    amount: DecimalInput;
  }>;
  totalAmount: DecimalInput;
  advanceAmount: DecimalInput;
  balanceAmount: DecimalInput;
}

export function InvoiceA4Template({
  companyName,
  companySubtitle,
  companyAddress,
  recipientSignature,
  authorizedSignature,
  invoiceNumber,
  date,
  customerName,
  customerAddress,
  phone,
  items,
  totalAmount,
  advanceAmount,
  balanceAmount,
}: InvoiceA4TemplateProps) {
  const total = toDecimal(totalAmount);
  const advance = toDecimal(advanceAmount);
  const balance = toDecimal(balanceAmount);

  const amountWords = numberToWords(total);

  const awParts = amountWords.split(" ");
  const splitAt = Math.min(7, awParts.length);
  const amountWordsLine1 = awParts.slice(0, splitAt).join(" ");
  const amountWordsLine2 =
    awParts.length > splitAt ? awParts.slice(splitAt).join(" ") : "\u00A0";
  const shouldRenderFillerRow = items.length < 18;

  return (
    <DocumentA4Page
      variantClassName="page--invoice"
      header={
        <>
          <div className="document-header-top">
            <div className="document-logo">
              <img src="/branding/logo.png" alt="Logo" />
            </div>
            <div className="document-company-block">
              <div className="document-company-name">{companyName}</div>
              <div className="document-subtitle">{companySubtitle}</div>
              <div className="document-address">{companyAddress}</div>
            </div>
          </div>

          <div className="document-badge-row">
            <div className="document-number-left">
              No. <span>{invoiceNumber ?? "—"}</span>
            </div>
            <div className="document-badge">Invoice</div>
            <div className="document-date-right">
              Date:<span>{date}</span>
            </div>
          </div>
        </>
      }
      customerInfo={
        <>
          <div className="customer-row">
            <span className="customer-label">Name :</span>
            <span className="customer-value">{customerName}</span>
          </div>
          <div className="customer-row">
            <span className="customer-label">Address :</span>
            <span className="customer-value">{customerAddress || ""}</span>
          </div>
          <div className="customer-row">
            <span className="customer-label">Phone :</span>
            <span className="customer-value">{phone || ""}</span>
          </div>
        </>
      }
      content={
        <>
          <div className="invoice-watermark-container">
            <div className="invoice-watermark-circle">
              <span className="invoice-watermark-text">INVOICE</span>
            </div>
          </div>

          <div className="items-table-wrapper">
            <table className="items-table">
              <colgroup>
                <col style={{ width: "8%" }} />
                <col style={{ width: "40%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "21%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th>Sl. No.</th>
                  <th>Description of Goods</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="item-row">
                    <td>{idx + 1}</td>
                    <td>{item.description}</td>
                    <td>{`${formatQuantity(item.quantity)} ${item.unit || "pcs"}`}</td>
                    <td>{formatCurrency(item.price)}</td>
                    <td>{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
                {shouldRenderFillerRow && (
                  <tr className="item-row filler-row">
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      }
      footer={
        <>
          <div className="total-section">
            <table className="summary-box">
              <colgroup>
                <col style={{ width: "62%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "21%" }} />
              </colgroup>
              <tbody>
                <tr>
                  <td rowSpan={3} className="amount-words-panel">
                    <div className="aw-container">
                      <div className="aw-label">Amount in Word :</div>
                      <div className="aw-values">
                        <div className="aw-dots-1">{amountWordsLine1}</div>
                        <div className="aw-dots-2">{amountWordsLine2}</div>
                      </div>
                    </div>
                  </td>
                  <td className="tg-label">Total</td>
                  <td className="tg-value">{formatCurrency(total)}</td>
                </tr>
                <tr>
                  <td className="tg-label">Advance</td>
                  <td className="tg-value">{formatCurrency(advance)}</td>
                </tr>
                <tr>
                  <td className="tg-label tg-bottom">Balance</td>
                  <td className="tg-value tg-bottom">{formatCurrency(balance)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="signature-section">
            <div className="sig-box">
              <div className="sig-line" />
              <div className="sig-text">{recipientSignature}</div>
            </div>
            <div className="sig-box">
              <div className="sig-line" />
              <div className="sig-text">{authorizedSignature}</div>
            </div>
          </div>

          <div className="bottom-bar invoice-bottom-bar" />
        </>
      }
    />
  );
}
