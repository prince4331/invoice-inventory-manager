import { formatQuantity, type DecimalInput } from "@/lib/utils-invoice";
import { DocumentA4Page } from "@/components/print/DocumentA4Page";

interface ChallanA4TemplateProps {
  companyName: string;
  companySubtitle: string;
  companyAddress: string;
  recipientSignature: string;
  authorizedSignature: string;
  challanNumber: number | null;
  date: string;
  customerName: string;
  customerAddress: string;
  phone: string | null;
  items: Array<{
    description: string;
    quantity: DecimalInput;
    unit: string;
  }>;
}

export function ChallanA4Template({
  companyName,
  companySubtitle,
  companyAddress,
  recipientSignature,
  authorizedSignature,
  challanNumber,
  date,
  customerName,
  customerAddress,
  phone,
  items,
}: ChallanA4TemplateProps) {
  const shouldRenderFillerRow = items.length < 18;

  return (
    <DocumentA4Page
      variantClassName="page--challan"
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
              No. <span>{challanNumber ?? ""}</span>
            </div>
            <div className="document-badge">Challan</div>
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
            <span className="customer-value">{customerAddress}</span>
          </div>
          <div className="customer-row">
            <span className="customer-label">Phone :</span>
            <span className="customer-value">{phone || ""}</span>
          </div>
        </>
      }
      content={
        <>
          <div className="challan-watermark">
            <div className="challan-watermark-orbit">
              <span>INVOICE</span>
            </div>
          </div>

          <div className="items-table-wrapper">
            <table className="items-table">
              <colgroup>
                <col style={{ width: "9%" }} />
                <col style={{ width: "72%" }} />
                <col style={{ width: "19%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th>Sl. No.</th>
                  <th>Description of Goods</th>
                  <th>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index} className="item-row">
                    <td>{index + 1}</td>
                    <td>{item.description}</td>
                    <td>{`${formatQuantity(item.quantity)} ${item.unit || "pcs"}`}</td>
                  </tr>
                ))}
                {shouldRenderFillerRow && (
                  <tr className="item-row filler-row">
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                    <td>&nbsp;</td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="challan-total-row">
                  <td>&nbsp;</td>
                  <td>Total</td>
                  <td>&nbsp;</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      }
      footer={
        <>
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

          <div className="bottom-bar challan-bottom-bar" />
        </>
      }
    />
  );
}
