import { useQuery } from "@tanstack/react-query"
import { BarChart3, Clock3, Wallet } from "lucide-react"
import { useState } from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { fetchDashboardStats } from "@/features/profile/api"
import { formatPrice } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"

export function StatsCharts() {
  const role = useAuthStore((state) => state.user?.role ?? "student")
  const [chart, setChart] = useState<"money" | "minutes">("money")

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: fetchDashboardStats,
  })

  const isMentor = role === "mentor"
  const moneyLabel = isMentor ? "Earnings" : "Spending"
  const hasData = (data?.totals.completed_sessions ?? 0) > 0

  return (
    <Card className="mt-6 gap-0 overflow-hidden py-0 sm:mt-8">
      <div className="h-1 bg-primary" aria-hidden />
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 border-b border-border/70 px-4 py-5 sm:px-6">
        <div>
          <CardTitle className="flex items-center gap-2">
            {chart === "money" ? (
              <Wallet className="size-5 text-primary" aria-hidden />
            ) : (
              <Clock3 className="size-5 text-primary" aria-hidden />
            )}
            {chart === "money" ? `${moneyLabel} & session history` : "Session duration history"}
          </CardTitle>
          <CardDescription>
            {chart === "money"
              ? `Last 6 months · total ${moneyLabel.toLowerCase()}: ${formatPrice(data?.totals.money ?? 0)}`
              : `Last 6 months · ${data?.totals.minutes ?? 0} minutes across ${data?.totals.completed_sessions ?? 0} completed sessions`}
          </CardDescription>
        </div>
        <Tabs value={chart} onValueChange={(v) => setChart(v as "money" | "minutes")}>
          <TabsList aria-label="Chart type">
            <TabsTrigger value="money">{moneyLabel} (৳)</TabsTrigger>
            <TabsTrigger value="minutes">Minutes</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="px-4 py-5 sm:px-6">
        {isLoading ? (
          <div className="space-y-3" aria-label="Loading charts">
            <Skeleton className="h-64 w-full" />
          </div>
        ) : !hasData ? (
          <div className="flex h-64 flex-col items-center justify-center text-center">
            <BarChart3 className="size-10 text-muted-foreground" aria-hidden />
            <p className="mt-3 font-medium">No completed sessions yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Once sessions are completed, your {moneyLabel.toLowerCase()} and learning time will chart here.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full" role="img" aria-label={`${moneyLabel} and session duration chart`}>
            <ResponsiveContainer width="100%" height="100%">
              {chart === "money" ? (
                <AreaChart data={data?.series ?? []} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
                  <defs>
                    <linearGradient id="moneyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) => `৳${value}`}
                    width={56}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [formatPrice(Number(value ?? 0)), moneyLabel]}
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      color: "var(--foreground)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="money"
                    stroke="var(--chart-2)"
                    strokeWidth={2.5}
                    fill="url(#moneyFill)"
                    dot={{ r: 3, fill: "var(--chart-2)" }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              ) : (
                <BarChart data={data?.series ?? []} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) => `${value}m`}
                    width={48}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [`${Number(value ?? 0)} min`, "Session time"]}
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      color: "var(--foreground)",
                    }}
                  />
                  <Bar dataKey="minutes" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
