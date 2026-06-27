// Part 6 維護總覽 Dashboard — Assign Site (TM32) / Assign Matching Result (PQ) 完成度視覺化
//
// 目標：讓 user 快速確認各 Part6「未維護(未完成)」的數量與比例。
//   - 總覽 stat 卡：兩指標總完成 / 未完成 / 完成比
//   - 完成比 by Part6：每個 Part6 兩指標 ProgressBar（status 色:success/inProgress/error）
//   - 數量 by Part6：堆疊長條圖（完成 + 未完成），看出未維護量體
//
// SSOT 鐵律：只 import DS public exports；Chart = DS ChartContainer 包 recharts primitives
// （recharts 公開 npm 套件,非 DS internal）。

import { useState, type ReactElement } from 'react'
import {
  AppShell,
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  ChromeHeader,
  TooltipProvider,
  Avatar,
  ItemAvatar,
  Button,
  ProgressBar,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from '@qijenchen/design-system'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { LayoutDashboard, ListChecks, Settings, Download } from 'lucide-react'

// ── Sidebar 導覽 ──────────────────────────────────────────────────────────────
const NAV = [
  { id: 'overview', label: '總覽', icon: LayoutDashboard },
  { id: 'part6', label: 'Part 6 維護', icon: ListChecks },
  { id: 'settings', label: '設定', icon: Settings },
] as const

// ── 資料（附檔表格）──────────────────────────────────────────────────────────
interface Row {
  part: string
  cust: string
  siteDone: number
  siteTodo: number
  matchDone: number
  matchTodo: number
}

const ROWS: Row[] = [
  { part: 'TMVX72', cust: '0B92', siteDone: 25, siteTodo: 14, matchDone: 7, matchTodo: 1 },
  { part: 'TM03B4', cust: '0J27', siteDone: 1, siteTodo: 0, matchDone: 1, matchTodo: 0 },
  { part: 'TMTH31', cust: 'U337', siteDone: 4851, siteTodo: 1571, matchDone: 184, matchTodo: 133 },
]

const pct = (done: number, todo: number) => {
  const total = done + todo
  return total ? Math.round((done / total) * 100) : 0
}
const statusOf = (p: number): 'success' | 'inProgress' | 'error' =>
  p >= 80 ? 'success' : p >= 60 ? 'inProgress' : 'error'
const sum = (sel: (r: Row) => number) => ROWS.reduce((a, r) => a + sel(r), 0)
const nf = (n: number) => n.toLocaleString()

const siteDoneT = sum((r) => r.siteDone)
const siteTodoT = sum((r) => r.siteTodo)
const matchDoneT = sum((r) => r.matchDone)
const matchTodoT = sum((r) => r.matchTodo)

const chartConfig = {
  done: { label: '完成', color: 'var(--chart-1)' },
  todo: { label: '未完成', color: 'var(--chart-5)' },
} satisfies ChartConfig

const siteChart = ROWS.map((r) => ({ part: r.part, done: r.siteDone, todo: r.siteTodo }))
const matchChart = ROWS.map((r) => ({ part: r.part, done: r.matchDone, todo: r.matchTodo }))

// ── 小元件 ────────────────────────────────────────────────────────────────────
function StatCard({ title, done, todo }: { title: string; done: number; todo: number }) {
  const p = pct(done, todo)
  return (
    <div className="rounded-lg border border-divider bg-surface p-5">
      <div className="text-body font-medium text-foreground mb-3">{title}</div>
      <div className="flex items-end gap-6 mb-4">
        <div>
          <div className="text-caption text-fg-secondary">完成</div>
          <div className="text-h3 text-foreground">{nf(done)}</div>
        </div>
        <div>
          <div className="text-caption text-fg-secondary">未完成</div>
          <div className="text-h3 text-foreground">{nf(todo)}</div>
        </div>
        <div className="ml-auto text-right">
          <div className="text-caption text-fg-secondary">完成比</div>
          <div className="text-h3 text-foreground">{p}%</div>
        </div>
      </div>
      <ProgressBar value={p} status={statusOf(p)} affix="value" />
    </div>
  )
}

function MetricRow({ label, done, todo }: { label: string; done: number; todo: number }) {
  const p = pct(done, todo)
  return (
    <div>
      <div className="flex items-center justify-between text-caption mb-1">
        <span className="text-fg-secondary">{label}</span>
        <span className="text-foreground">
          完成 {nf(done)}／未完成 {nf(todo)}（{p}%）
        </span>
      </div>
      <ProgressBar value={p} status={statusOf(p)} affix="value" />
    </div>
  )
}

function CountChart({ title, data }: { title: string; data: { part: string; done: number; todo: number }[] }) {
  return (
    <div className="rounded-lg border border-divider bg-surface p-5">
      <div className="text-body font-medium text-foreground mb-4">{title} — 完成／未完成 數量</div>
      <ChartContainer config={chartConfig} className="h-[260px] w-full">
        <BarChart accessibilityLayer data={data}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="part" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis tickLine={false} axisLine={false} width={48} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="done" stackId="a" fill="var(--color-done)" radius={[0, 0, 4, 4]} />
          <Bar dataKey="todo" stackId="a" fill="var(--color-todo)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>
    </div>
  )
}

// ── Shell ─────────────────────────────────────────────────────────────────────
function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 min-w-0 group-data-[collapsible=icon]:justify-center">
          <Avatar alt="維護儀表板" size={24} shape="square" color="turquoise" solid />
          <span className="text-body-lg font-medium truncate group-data-[collapsible=icon]:hidden">維護儀表板</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map(({ id, label, icon }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton id={id} startIcon={icon} tooltip={label}>
                    {label}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <div role="group" aria-label="當前使用者">
                <ItemAvatar alt="維運人員" color="turquoise" />
                <span data-sidebar="menu-label" className="min-w-0 flex-1 truncate">維運人員</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

function PageHeader({ title, rightSlot }: { title: string; rightSlot?: ReactElement<any, any> }) {
  return (
    <ChromeHeader className="bg-surface">
      <SidebarTrigger />
      <h1 className="text-body-lg font-medium flex-1 truncate">{title}</h1>
      {rightSlot}
    </ChromeHeader>
  )
}

function DashboardPage() {
  return (
    <div className="h-full overflow-auto px-[var(--layout-space-loose)] py-[var(--layout-space-loose)] space-y-8 bg-canvas">
      {/* 總覽 */}
      <section>
        <h2 className="text-h5 text-foreground mb-3">總覽</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <StatCard title="Assign Site (TM32)" done={siteDoneT} todo={siteTodoT} />
          <StatCard title="Assign Matching Result (PQ)" done={matchDoneT} todo={matchTodoT} />
        </div>
      </section>

      {/* 完成比 by Part 6 */}
      <section>
        <h2 className="text-h5 text-foreground mb-3">完成比 by Part 6</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {ROWS.map((r) => (
            <div key={r.part} className="rounded-lg border border-divider bg-surface p-4">
              <div className="flex items-baseline justify-between mb-3">
                <span className="text-body font-medium text-foreground">{r.part}</span>
                <span className="text-caption text-fg-secondary">Cust {r.cust}</span>
              </div>
              <div className="space-y-4">
                <MetricRow label="Assign Site (TM32)" done={r.siteDone} todo={r.siteTodo} />
                <MetricRow label="Assign Matching Result (PQ)" done={r.matchDone} todo={r.matchTodo} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 數量 by Part 6 */}
      <section>
        <h2 className="text-h5 text-foreground mb-3">未維護數量 by Part 6</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CountChart title="Assign Site (TM32)" data={siteChart} />
          <CountChart title="Assign Matching Result (PQ)" data={matchChart} />
        </div>
      </section>
    </div>
  )
}

export default function App() {
  const [activeId, setActiveId] = useState<string>('overview')
  return (
    <TooltipProvider delayDuration={500} skipDelayDuration={300}>
      <SidebarProvider activeId={activeId} onActiveChange={setActiveId}>
        <AppShell
          layout="primary-sidebar"
          sidebar={<AppSidebar />}
          header={
            <PageHeader
              title="Part 6 維護總覽"
              rightSlot={<Button variant="tertiary" size="md" startIcon={Download}>匯出</Button>}
            />
          }
        >
          <DashboardPage />
        </AppShell>
      </SidebarProvider>
    </TooltipProvider>
  )
}
