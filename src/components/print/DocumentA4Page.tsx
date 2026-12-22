import type { ReactNode } from "react";

interface DocumentA4PageProps {
  variantClassName: string;
  header: ReactNode;
  customerInfo: ReactNode;
  content: ReactNode;
  footer: ReactNode;
}

export function DocumentA4Page({
  variantClassName,
  header,
  customerInfo,
  content,
  footer,
}: DocumentA4PageProps) {
  return (
    <div className={`page ${variantClassName}`.trim()}>
      <div className="header">{header}</div>
      <div className="customer-info">{customerInfo}</div>
      <div className="content">{content}</div>
      <div className="footer">{footer}</div>
    </div>
  );
}