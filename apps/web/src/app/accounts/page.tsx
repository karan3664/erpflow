"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api-client";
import { StatList, formatCurrency } from "@/components/data-table";

export default function AccountsPage() {
  const [trialBalance, setTrialBalance] = useState<unknown[]>([]);
  const [reports, setReports] = useState<Record<string, unknown> | null>(null);
  const [arap, setArap] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    Promise.all([
      apiClient.get("/accounts/trial-balance"),
      apiClient.get<Record<string, unknown>>("/accounts/reports"),
      apiClient.get<Record<string, number>>("/accounts/ar-ap"),
    ])
      .then(([tb, r, a]) => {
        setTrialBalance(tb as unknown[]);
        setReports(r);
        setArap(a);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Accounts</h1>
        {arap && (
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">
                  Accounts Receivable
                </p>
                <p className="text-2xl font-bold">
                  ₹{Math.round(arap.accountsReceivable).toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">
                  Accounts Payable
                </p>
                <p className="text-2xl font-bold">
                  ₹{Math.round(arap.accountsPayable).toLocaleString()}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
        {reports && (
          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>P&L</CardTitle>
              </CardHeader>
              <CardContent>
                <StatList
                  rows={[
                    {
                      label: "Income",
                      value: formatCurrency(
                        (reports.profitAndLoss as { income?: number })?.income,
                      ),
                    },
                    {
                      label: "Expenses",
                      value: formatCurrency(
                        (reports.profitAndLoss as { expenses?: number })
                          ?.expenses,
                      ),
                    },
                    {
                      label: "Net Income",
                      value: formatCurrency(
                        (reports.profitAndLoss as { netIncome?: number })
                          ?.netIncome,
                      ),
                    },
                  ]}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Balance Sheet</CardTitle>
              </CardHeader>
              <CardContent>
                <StatList
                  rows={[
                    {
                      label: "Assets",
                      value: formatCurrency(
                        (reports.balanceSheet as { assets?: number })?.assets,
                      ),
                    },
                    {
                      label: "Liabilities",
                      value: formatCurrency(
                        (reports.balanceSheet as { liabilities?: number })
                          ?.liabilities,
                      ),
                    },
                    {
                      label: "Equity",
                      value: formatCurrency(
                        (reports.balanceSheet as { equity?: number })?.equity,
                      ),
                    },
                  ]}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Cash Flow</CardTitle>
              </CardHeader>
              <CardContent>
                <StatList
                  rows={[
                    {
                      label: "Operating",
                      value: formatCurrency(
                        (reports.cashFlow as { operating?: number })?.operating,
                      ),
                    },
                    {
                      label: "Investing",
                      value: formatCurrency(
                        (reports.cashFlow as { investing?: number })?.investing,
                      ),
                    },
                    {
                      label: "Net Cash",
                      value: formatCurrency(
                        (reports.cashFlow as { net?: number })?.net,
                      ),
                    },
                  ]}
                />
              </CardContent>
            </Card>
          </div>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Trial Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2">Code</th>
                  <th>Name</th>
                  <th>Debit</th>
                  <th>Credit</th>
                  <th>Balance</th>
                </tr>
              </thead>
              <tbody>
                {(
                  trialBalance as {
                    code: string;
                    name: string;
                    debit: number;
                    credit: number;
                    balance: number;
                  }[]
                ).map((a) => (
                  <tr key={a.code} className="border-b">
                    <td className="py-1">{a.code}</td>
                    <td>{a.name}</td>
                    <td>{a.debit}</td>
                    <td>{a.credit}</td>
                    <td>{a.balance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
