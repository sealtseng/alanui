// Part 6 維護總覽 Dashboard（圓餅／環圈版）— Assign Site (TM32) / Assign Matching Result (PQ)
//
// 用 donut(環圈)呈現各 Part6「完成 vs 未完成」佔比,中心顯示完成比 %,下方列實際數量。
// 比例呈現用 pie 最直觀;絕對量體差異(TMTH31 vs others)以數字補充。
//
// SSOT：只 import DS public exports；Chart = DS ChartContainer 包 recharts PieChart（recharts 公開套件）。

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
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@qijenchen/design-system'
import { PieChart, Pie } from 'recharts'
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

const DONE_COLOR = 'var(--chart-1)'
const TODO_COLOR = 'var(--chart-5)'

// ── 環圈圖：完成 vs 未完成,中心顯示完成比 % ───────────────────────────────────
function RatioDonut({ done, todo, size = 'md' }: { done: number; todo: number; size?: 'md' | 'lg' }) {
  const p = pct(done, todo)
  const data = [
    { status: 'done', value: done, fill: DONE_COLOR },
    { status: 'todo', value: todo, fill: TODO_COLOR },
  ]
  const h = size === 'lg' ? 'h-[180px]' : 'h-[140px]'
  const inner = size === 'lg' ? 56 : 42
  const num = size === 'lg' ? 'text-h3' : 'text-h4'
  return (
    <div className="relative">
      <ChartContainer config={chartConfig} className={`${h} w-full`}>
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent nameKey="status" hideLabel />} />
          <Pie data={data} dataKey="value" nameKey="status" innerRadius={inner} strokeWidth={2} />
        </PieChart>
      </ChartContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className={`${num} font-medium text-foreground leading-none`}>{p}%</span>
        <span className="text-caption text-fg-secondary mt-0.5">完成比</span>
      </div>
    </div>
  )
}

function Legend({ done, todo }: { done: number; todo: number }) {
  return (
    <div className="flex items-center justify-center gap-4 text-caption mt-1">
      <span className="inline-flex items-center gap-1.5 text-fg-secondary">
        <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: DONE_COLOR }} />
        完成 <span className="text-foreground">{nf(done)}</span>
      </span>
      <span className="inline-flex items-center gap-1.5 text-fg-secondary">
        <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: TODO_COLOR }} />
        未完成 <span className="text-foreground">{nf(todo)}</span>
      </span>
    </div>
  )
}

function MetricDonut({ label, done, todo }: { label: string; done: number; todo: number }) {
  return (
    <div>
      <div className="text-caption text-fg-secondary text-center mb-1 truncate">{label}</div>
      <RatioDonut done={done} todo={todo} />
      <Legend done={done} todo={todo} />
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
      {/* 總覽：兩個大環圈 */}
      <section>
        <h2 className="text-h5 text-foreground mb-3">總覽（全部 Part 6）</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-divider bg-surface p-5">
            <div className="text-body font-medium text-foreground mb-2">Assign Site (TM32)</div>
            <RatioDonut done={siteDoneT} todo={siteTodoT} size="lg" />
            <Legend done={siteDoneT} todo={siteTodoT} />
          </div>
          <div className="rounded-lg border border-divider bg-surface p-5">
            <div className="text-body font-medium text-foreground mb-2">Assign Matching Result (PQ)</div>
            <RatioDonut done={matchDoneT} todo={matchTodoT} size="lg" />
            <Legend done={matchDoneT} todo={matchTodoT} />
          </div>
        </div>
      </section>

      {/* by Part 6：每個 Part6 兩個小環圈 */}
      <section>
        <h2 className="text-h5 text-foreground mb-3">完成比 by Part 6</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {ROWS.map((r) => (
            <div key={r.part} className="rounded-lg border border-divider bg-surface p-4">
              <div className="flex items-baseline justify-between mb-3">
                <span className="text-body font-medium text-foreground">{r.part}</span>
                <span className="text-caption text-fg-secondary">Cust {r.cust}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <MetricDonut label="Assign Site (TM32)" done={r.siteDone} todo={r.siteTodo} />
                <MetricDonut label="Assign Matching (PQ)" done={r.matchDone} todo={r.matchTodo} />
              </div>
            </div>
          ))}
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
