import puppeteer from "puppeteer";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import { sanitizeFileNameSegment } from "@/lib/utils";

const PDF_DIR = process.env.PDF_STORAGE_DIR || "./data/pdfs";

// A4 dimensions at 96 DPI
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

function ensurePdfDir() {
  const abs = path.resolve(PDF_DIR);
  if (!fs.existsSync(abs)) {
    fs.mkdirSync(abs, { recursive: true });
  }
  return abs;
}

function getPdfBaseUrl() {
  const configured = process.env.PDF_BASE_URL || process.env.NEXTAUTH_URL;
  if (!configured) {
    throw new Error(
      "PDF_BASE_URL or NEXTAUTH_URL must be set in production. " +
      "Example: NEXTAUTH_URL=http://your-server-ip:3000"
    );
  }
  try {
    const url = new URL(configured);
    if (url.hostname === "localhost") {
      url.hostname = "127.0.0.1";
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    throw new Error(`Invalid PDF_BASE_URL or NEXTAUTH_URL: "${configured}"`);
  }
}

export interface PdfGenerationResult {
  filePath: string;
  hash: string;
  fileName: string;
}

/**
 * Shared Puppeteer helper: launch browser, set cookie, navigate,
 * wait for selector, then generate A4 PDF with matching viewport.
 */
async function renderPageToPdf(
  printUrl: string,
  baseUrl: string,
  sessionCookie: string,
  waitSelector: string,
  filePath: string
): Promise<Buffer> {
  let page;
  try {
    console.log("[PDF] Navigating to:", printUrl);
    const browser = await getSharedBrowser();
    page = await browser.newPage();

    await page.setViewport({
      width: A4_WIDTH_PX,
      height: A4_HEIGHT_PX,
      deviceScaleFactor: 1,
    });

    const cookieParts = sessionCookie.split("=");
    const cookieName = cookieParts[0];
    const cookieValue = cookieParts.slice(1).join("=");
    const urlObj = new URL(baseUrl);

    try {
      await page.setCookie({
        name: cookieName,
        value: cookieValue,
        url: baseUrl,
        path: "/",
        httpOnly: true,
        secure: urlObj.protocol === "https:",
      });
      console.log(`[PDF] Set cookie ${cookieName} for origin ${baseUrl}`);
    } catch (e) {
      console.warn("[PDF] Failed to set cookie:", e);
    }

    const errors: string[] = [];
    page.on("console", (msg: any) => {
      const txt = msg.text();
      console.log(`[PDF][console:${msg.type()}] ${txt}`);
      if (msg.type() === "error") {
        errors.push(txt);
      }
    });
    page.on("pageerror", (err: any) => {
      console.error("[PDF][pageerror]", err);
      errors.push(err.message);
    });

    console.log("[PDF] Going to URL:", printUrl);
    // Retry navigation with progressively more permissive wait strategies.
    // This avoids false failures on slow first compiles or long-lived dev requests.
    const navigationAttempts: Array<{ waitUntil: "domcontentloaded" | "load"; timeout: number }> = [
      { waitUntil: "domcontentloaded", timeout: 45000 },
      { waitUntil: "load", timeout: 90000 },
    ];

    let response: Awaited<ReturnType<typeof page.goto>> | null = null;
    let lastNavigationError: unknown;
    for (const attempt of navigationAttempts) {
      try {
        console.log(`[PDF] Navigation attempt waitUntil=${attempt.waitUntil} timeout=${attempt.timeout}`);
        response = await page.goto(printUrl, { waitUntil: attempt.waitUntil, timeout: attempt.timeout });
        break;
      } catch (navErr) {
        lastNavigationError = navErr;
        console.warn(`[PDF] Navigation attempt failed (waitUntil=${attempt.waitUntil}):`, navErr);
      }
    }

    if (!response && lastNavigationError) {
      const message = lastNavigationError instanceof Error ? lastNavigationError.message : String(lastNavigationError);
      throw new Error(`Could not open print page at ${printUrl}. ${message}`);
    }

    console.log("[PDF] Navigation response:", response ? response.status() : "no response", "url:", response ? response.url() : "-");
    if (!response) {
      throw new Error("Failed to load page: no response");
    }
    const status = response.status();
    if (status >= 400) {
      throw new Error(`Page returned HTTP ${status}`);
    }

    try {
      const finalUrl = page.url();
      console.log("[PDF] Final page URL:", finalUrl);
    } catch (e) {
      console.warn("[PDF] Could not read final page URL", e);
    }

    const finalUrl = page.url().toLowerCase();
    if (finalUrl.includes("/login") || finalUrl.includes("/signin")) {
      throw new Error("Redirected to login - session may be invalid");
    }

    if (errors.length > 0) {
      console.error("Page errors:", errors);
    }

    try {
      await page.waitForSelector(waitSelector, { timeout: 45000 });
    } catch {
      const pageContent = await page.content();
      throw new Error(`Selector ${waitSelector} not found. Page has ${pageContent.length} chars. Errors: ${errors.join(", ")}`);
    }

    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 300)))));

    const pdfBuffer = Buffer.from(await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    }));

    fs.writeFileSync(filePath, pdfBuffer);

    return pdfBuffer;
  } catch (err) {
    console.error("PDF render error:", err);
    throw err;
  } finally {
    try {
      if (page && !page.isClosed()) await page.close();
    } catch (e) {
      console.warn("[PDF] Failed to close page:", e);
    }
  }
}

// Shared browser instance to avoid repeated expensive launches.
let _sharedBrowser: any = null;
async function getSharedBrowser() {
  if (_sharedBrowser && _sharedBrowser.isConnected()) return _sharedBrowser;

  // If the browser exists but is disconnected, clean up before recreating
  if (_sharedBrowser) {
    try {
      await _sharedBrowser.close();
    } catch {
      /* ignore */
    }
    _sharedBrowser = null;
  }

  _sharedBrowser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
  });

  // Ensure browser closes when the Node process exits
  const shutdown = async () => {
    try {
      if (_sharedBrowser) await _sharedBrowser.close();
    } catch (e) {
      /* ignore */
    }
  };
  process.on("exit", shutdown);
  process.on("SIGINT", () => {
    shutdown().then(() => process.exit(0));
  });
  process.on("SIGTERM", () => {
    shutdown().then(() => process.exit(0));
  });

  return _sharedBrowser;
}

/**
 * Generate a PDF from the clean print route.
 * Uses Puppeteer to navigate to /print/invoices/[id] and generate A4 PDF.
 */
export async function generateInvoicePdf(
  invoiceId: string,
  invoiceNumber: number,
  sessionCookie: string,
  baseUrlOverride?: string
): Promise<PdfGenerationResult> {
  const pdfDir = ensurePdfDir();
  const fileName = `invoice-${invoiceNumber}.pdf`;
  const filePath = path.join(pdfDir, fileName);

  const baseUrl = baseUrlOverride?.trim() || getPdfBaseUrl();
  const printUrl = `${baseUrl}/print/invoices/${invoiceId}`;

  const pdfBuffer = await renderPageToPdf(
    printUrl,
    baseUrl,
    sessionCookie,
    ".page--invoice",
    filePath
  );

  const hash = crypto.createHash("sha256").update(pdfBuffer).digest("hex");
  return { filePath, hash, fileName };
}

/**
 * Generate a Challan PDF from the clean print route.
 * Keeps the same Puppeteer/A4 settings used for invoice PDFs.
 */
export async function generateChallanPdf(
  challanId: string,
  challanNumber: number,
  customerName: string,
  sessionCookie: string,
  baseUrlOverride?: string
): Promise<PdfGenerationResult> {
  const pdfDir = ensurePdfDir();
  const customerSlug = sanitizeFileNameSegment(customerName || "");
  const fileName = customerSlug
    ? `challan-${challanNumber}-${customerSlug}.pdf`
    : `challan-${challanNumber}.pdf`;
  const filePath = path.join(pdfDir, fileName);

  const baseUrl = baseUrlOverride?.trim() || getPdfBaseUrl();
  const printUrl = `${baseUrl}/print/challans/${challanId}`;

  const pdfBuffer = await renderPageToPdf(
    printUrl,
    baseUrl,
    sessionCookie,
    ".page--challan",
    filePath
  );

  const hash = crypto.createHash("sha256").update(pdfBuffer).digest("hex");
  return { filePath, hash, fileName };
}

/**
 * Delete a PDF file if it exists (for cleanup on transaction failure).
 */
export function deletePdfFile(filePath: string) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    console.error(`Failed to delete PDF file: ${filePath}`);
  }
}

/**
 * Read a PDF file for download. Returns null if not found.
 */
export function readPdfFile(filePath: string): Buffer | null {
  try {
    const abs = path.resolve(filePath);
    const allowedDir = path.resolve(PDF_DIR);
    if (!abs.startsWith(allowedDir + path.sep) && abs !== allowedDir) {
      console.error(`Path traversal attempt blocked: ${filePath}`);
      return null;
    }
    if (!fs.existsSync(abs)) return null;
    return fs.readFileSync(abs);
  } catch {
    return null;
  }
}
