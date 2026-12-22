import {
  DollarSign, FileText, FileCheck, Users, BookOpen, Package,
  AlertTriangle, TrendingUp, Wallet, ReceiptText, CreditCard,
  Boxes, BarChart3,
} from "lucide-react";
import { getDashboardData } from "@/lib/dashboard-queries";
import { formatCurrency } from "@/lib/utils-invoice";
import { formatDecimalDisplay } from "@/lib/utils-invoice";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { MonthlyChart } from "@/components/dashboard/MonthlyChart";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { SmartAlerts } from "@/components/dashboard/SmartAlerts";
import { CustomerInsights } from "@/components/dashboard/CustomerInsights";
import { StockInsights } from "@/components/dashboard/StockInsights";
import { LedgerInsights } from "@/components/dashboard/LedgerInsights";

export default async function DashboardPage() {
  const data = await getDashboardData();

  const revenueTrend = data.revenueChange !== null
    ? { value: data.revenueChange.toFixed(1), positive: data.revenueChange.gte(0) }
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Business overview across invoices, challans, customers, ledger, and stock.
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <QuickActions />

      {/* Business Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <StatsCard
          title="Total Revenue"
          value={formatCurrency(data.totalRevenue)}
          subtitle={data.finalizedInvoices + " finalized invoices"}
          icon={DollarSign}
          iconColor="text-emerald-500"
          trend={revenueTrend}
        />
        <StatsCard
          title="Pending Payments"
          value={formatCurrency(data.pendingPayments)}
          subtitle="Outstanding balance"
          icon={Wallet}
          iconColor="text-amber-500"
        />
        <StatsCard
          title="Total Invoices"
          value={data.totalInvoices}
          subtitle={`${data.draftInvoices} drafts, ${data.voidedInvoices} voided`}
          icon={FileText}
          iconColor="text-blue-500"
        />
        <StatsCard
          title="Total Challans"
          value={data.totalChallans}
          subtitle={`${data.finalizedChallans} finalized`}
          icon={FileCheck}
          iconColor="text-emerald-500"
        />
        <StatsCard
          title="Total Customers"
          value={data.totalCustomers}
          subtitle={`${data.customersWithBalance} with balance`}
          icon={Users}
          iconColor="text-violet-500"
        />
        <StatsCard
          title="Total Receivable"
          value={formatCurrency(data.totalReceivable)}
          subtitle={`${data.customersWithBalance} customers`}
          icon={ReceiptText}
          iconColor="text-blue-600"
        />
        <StatsCard
          title="Inventory Value"
          value={formatCurrency(data.inventoryValue)}
          subtitle={`${data.totalStockItems} stock items`}
          icon={Package}
          iconColor="text-emerald-600"
        />
        <StatsCard
          title="Low Stock Items"
          value={data.lowStockCount + data.outOfStockCount}
          subtitle={`${data.outOfStockCount} out of stock`}
          icon={AlertTriangle}
          iconColor="text-amber-600"
        />
      </div>

      {/* Charts + Activity Row */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <DashboardSection title="Monthly Sales Trend" icon={BarChart3} iconColor="text-blue-600">
          <div className="p-4">
            <MonthlyChart data={data.monthlySalesChart} formatValue={formatCurrency} />
          </div>
        </DashboardSection>

        <DashboardSection title="Recent Activity" icon={TrendingUp} iconColor="text-emerald-600">
          <RecentActivity activities={data.activities} formatCurrency={formatCurrency} />
        </DashboardSection>
      </div>

      {/* Smart Alerts + Insights Row */}
      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardSection
          title="Smart Alerts"
          icon={AlertTriangle}
          iconColor="text-red-600"
          className="border-red-100"
        >
          <SmartAlerts
            outOfStockItems={data.outOfStockItems}
            lowStockItems={data.lowStockItems}
            pendingPayments={data.pendingPayments}
            topDueLedgers={data.topDueLedgers}
            formatCurrency={formatCurrency}
          />
        </DashboardSection>

        <DashboardSection title="Stock Insights" icon={Boxes} iconColor="text-emerald-600">
          <StockInsights
            lowStockItems={data.lowStockItems}
            outOfStockItems={data.outOfStockItems}
            categoryDistribution={data.categoryDistribution}
            formatCurrency={formatCurrency}
          />
        </DashboardSection>

        <DashboardSection title="Ledger Overview" icon={BookOpen} iconColor="text-blue-600">
          <LedgerInsights
            recentEntries={data.recentLedgerEntries}
            topDueLedgers={data.topDueLedgers}
            formatCurrency={formatCurrency}
          />
        </DashboardSection>
      </div>

      {/* Customer Insights + Ledger Summary Row */}
      <div className="grid gap-6 xl:grid-cols-2">
        <DashboardSection title="Customer Insights" icon={Users} iconColor="text-violet-600">
          <CustomerInsights
            topCustomers={data.topCustomersByRevenue}
            recentCustomers={data.recentCustomers}
            formatCurrency={formatCurrency}
          />
        </DashboardSection>

        <DashboardSection title="Financial Summary" icon={CreditCard} iconColor="text-emerald-600">
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <div className="text-sm font-medium text-slate-500">Total Debit</div>
              <div className="mt-1 text-xl font-bold text-slate-900">{formatCurrency(data.totalDebit)}</div>
              <div className="text-xs text-slate-500">All charges & invoices</div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <div className="text-sm font-medium text-slate-500">Total Credit</div>
              <div className="mt-1 text-xl font-bold text-slate-900">{formatCurrency(data.totalCredit)}</div>
              <div className="text-xs text-slate-500">All payments received</div>
            </div>
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
              <div className="text-sm font-medium text-blue-700">Monthly Revenue</div>
              <div className="mt-1 text-xl font-bold text-blue-900">{formatCurrency(data.totalRevenue)}</div>
              <div className="text-xs text-blue-600">Finalized invoices total</div>
            </div>
            <div className="rounded-lg border border-amber-100 bg-amber-50 p-4">
              <div className="text-sm font-medium text-amber-700">Advance Collected</div>
              <div className="mt-1 text-xl font-bold text-amber-900">{formatCurrency(data.totalAdvance)}</div>
              <div className="text-xs text-amber-600">From all invoices</div>
            </div>
            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4">
              <div className="text-sm font-medium text-emerald-700">Stock In (Month)</div>
              <div className="mt-1 text-xl font-bold text-emerald-900">{formatDecimalDisplay(data.stockInMonth, 3)}</div>
              <div className="text-xs text-emerald-600">Received this month</div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <div className="text-sm font-medium text-slate-700">Stock Out (Month)</div>
              <div className="mt-1 text-xl font-bold text-slate-900">{formatDecimalDisplay(data.stockOutMonth, 3)}</div>
              <div className="text-xs text-slate-600">Consumed this month</div>
            </div>
          </div>
        </DashboardSection>
      </div>
    </div>
  );
}
