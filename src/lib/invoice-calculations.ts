import Decimal from "decimal.js";

export type DecimalInput = string | bigint | Decimal | { toString(): string } | null | undefined;

export interface InvoiceLineInput {
  description: string;
  quantity: DecimalInput;
  unit?: string;
  price: DecimalInput;
}

export interface InvoiceLineCalculation {
  description: string;
  quantity: Decimal;
  unit: string;
  price: Decimal;
  amount: Decimal;
}

export interface InvoiceSummary {
  items: InvoiceLineCalculation[];
  subtotal: Decimal;
  total: Decimal;
  advance: Decimal;
  balance: Decimal;
}

const MONEY_SCALE = 2;
const MONEY_ROUNDING = Decimal.ROUND_HALF_UP;

const ones = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function normalizeDecimal(value: DecimalInput, fallback = "0"): Decimal {
  if (value === null || value === undefined || value === "") {
    return new Decimal(fallback);
  }

  if (value instanceof Decimal) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return new Decimal(fallback);
    }

    try {
      return new Decimal(trimmed);
    } catch {
      return new Decimal(fallback);
    }
  }

  if (typeof value === "bigint") {
    try {
      return new Decimal(value);
    } catch {
      return new Decimal(fallback);
    }
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return new Decimal(fallback);
    }

    return new Decimal(value.toString());
  }

  try {
    return new Decimal(value.toString());
  } catch {
    return new Decimal(fallback);
  }
}

function twoDigitWords(value: number): string {
  if (value < 20) {
    return ones[value];
  }

  const tensDigit = Math.floor(value / 10);
  const onesDigit = value % 10;
  return tens[tensDigit] + (onesDigit ? ` ${ones[onesDigit]}` : "");
}

function threeDigitWords(value: number): string {
  if (value === 0) {
    return "";
  }

  const hundredsDigit = Math.floor(value / 100);
  const remainder = value % 100;
  let result = "";

  if (hundredsDigit > 0) {
    result += `${ones[hundredsDigit]} Hundred`;
  }

  if (remainder > 0) {
    result += `${hundredsDigit > 0 ? " " : ""}${twoDigitWords(remainder)}`;
  }

  return result;
}

function integerToWords(value: Decimal): string {
  const integerPart = value.trunc();
  if (integerPart.isZero()) {
    return "Zero";
  }

  let remaining = integerPart.toFixed(0);
  const parts: string[] = [];
  const groupLabels = ["", "Thousand", "Lakh", "Crore", "Arab", "Kharab"];
  let groupIndex = 0;

  while (remaining.length > 0) {
    const groupSize = groupIndex === 0 ? 3 : 2;
    const group = remaining.slice(-groupSize);
    remaining = remaining.slice(0, -groupSize);
    const numericGroup = Number(group);

    if (numericGroup > 0) {
      const words = groupIndex === 0 ? threeDigitWords(numericGroup) : twoDigitWords(numericGroup);
      const label = groupLabels[groupIndex] || "";
      parts.unshift(label ? `${words} ${label}` : words);
    }

    groupIndex += 1;
  }

  return parts.join(" ").trim();
}

export function toDecimal(value: DecimalInput, fallback = "0"): Decimal {
  return normalizeDecimal(value, fallback);
}

function toMoneyDecimal(value: DecimalInput): Decimal {
  return normalizeDecimal(value).toDecimalPlaces(MONEY_SCALE, MONEY_ROUNDING);
}

export function formatDecimalDisplay(value: DecimalInput, maxFractionDigits = MONEY_SCALE): string {
  const decimal = normalizeDecimal(value);
  const fixed = decimal.toFixed(maxFractionDigits);
  return fixed.replace(/\.0+$/, "").replace(/\.$/, "");
}

export function isPositiveDecimal(value: DecimalInput): boolean {
  return normalizeDecimal(value).gt(0);
}

export function isNonNegativeDecimal(value: DecimalInput): boolean {
  return normalizeDecimal(value).gte(0);
}

export function calculateLineAmount(quantity: DecimalInput, price: DecimalInput): Decimal {
  return normalizeDecimal(quantity).mul(toMoneyDecimal(price)).toDecimalPlaces(MONEY_SCALE, MONEY_ROUNDING);
}

export function calculateInvoiceSummary(items: InvoiceLineInput[], advanceAmount: DecimalInput = "0"): InvoiceSummary {
  let subtotal = new Decimal(0);

  const calculations = items.map((item) => {
    const quantity = normalizeDecimal(item.quantity);
    const price = toMoneyDecimal(item.price);
    const amount = calculateLineAmount(quantity, price);
    subtotal = subtotal.add(amount);

    return {
      description: item.description,
      quantity,
      unit: item.unit || "pcs",
      price,
      amount,
    };
  });

  const roundedSubtotal = subtotal.toDecimalPlaces(MONEY_SCALE, MONEY_ROUNDING);
  const advance = toMoneyDecimal(advanceAmount);
  const rawBalance = roundedSubtotal.sub(advance).toDecimalPlaces(MONEY_SCALE, MONEY_ROUNDING);
  const balance = rawBalance.isNegative() ? new Decimal(0) : rawBalance;

  return {
    items: calculations,
    subtotal: roundedSubtotal,
    total: roundedSubtotal,
    advance,
    balance,
  };
}

export function formatCurrency(value: DecimalInput): string {
  const decimal = toMoneyDecimal(value);
  const sign = decimal.isNegative() ? "-" : "";
  const [wholePart, fractionPart] = formatDecimalDisplay(decimal.abs(), MONEY_SCALE).split(".");
  const formattedWhole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fractionPart ? `${sign}${formattedWhole}.${fractionPart}/=` : `${sign}${formattedWhole}/=`;
}

export function formatQuantity(value: DecimalInput): string {
  return formatDecimalDisplay(value, 2);
}

export function numberToWords(amount: DecimalInput): string {
  const decimal = toMoneyDecimal(amount);
  if (!decimal.isFinite() || decimal.isNegative()) {
    return "";
  }

  const [wholePart, fractionPart = "00"] = decimal.toFixed(MONEY_SCALE).split(".");
  const integerWords = integerToWords(new Decimal(wholePart));
  const paisaValue = Number(fractionPart);

  let result = `${integerWords} Taka`;
  if (paisaValue > 0) {
    result += ` and ${twoDigitWords(paisaValue)} Paisa`;
  }

  return `${result} Only`;
}

export function toDecimalString(value: DecimalInput): string {
  return toMoneyDecimal(value).toFixed(MONEY_SCALE);
}

export function validateInvoiceSubmission(input: {
  customerName: string;
  items: InvoiceLineInput[];
  advanceAmount: DecimalInput;
}): Record<string, string[]> {
  const errors: Record<string, string[]> = {
    ...(input.customerName.trim() ? {} : { customerName: ["Customer name is required"] }),
  };

  if (input.items.length === 0) {
    errors.items = ["At least one item is required"];
    return errors;
  }

  input.items.forEach((item, index) => {
    const itemLabel = `Item ${index + 1}`;

    if (!item.description.trim()) {
      errors.items = [...(errors.items || []), `${itemLabel} description is required`];
    }

    if (!isPositiveDecimal(item.quantity)) {
      errors.items = [...(errors.items || []), `${itemLabel} quantity must be greater than 0`];
    }

    if (!isPositiveDecimal(item.price)) {
      errors.items = [...(errors.items || []), `${itemLabel} price must be greater than 0`];
    }
  });

  const summary = calculateInvoiceSummary(input.items, input.advanceAmount);

  if (summary.total.lte(0)) {
    errors._form = [...(errors._form || []), "Invoice total must be greater than 0"];
  }

  if (summary.advance.gt(summary.total)) {
    errors._form = [...(errors._form || []), "Advance cannot exceed the invoice total"];
  }

  return errors;
}
