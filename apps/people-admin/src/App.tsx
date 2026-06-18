// 成員管理 — 員工/用戶 admin 後台「資料表格列表頁」
//
// 消費 DS canonical composition：殼對齊 sidebar.stories.tsx#IconCollapse，
// 表格 toolbar / DataTable / BulkActionBar 對齊 data-table.stories.tsx#WithBulkActions。
//
// SSOT 鐵律（per CLAUDE.md「Consumer canonical」）：
//   - 只 import `@qijenchen/design-system` public exports（不碰 /src、/dist 內部）
//   - DataTable 建立在 TanStack Table 上 → column helper / row models / 型別從
//     `@tanstack/react-table`（公開 npm 套件，非 DS internal）取得
//   - 不手刻 widget；status pill 走 column meta `display:'tag'` 的 canonical opt-in，不自寫 cell
//
// DS 公開 surface 限制（2026-06）：DataTableFilterPanel / SortManager / ColumnVisibilityPanel +
//   filter helpers（evaluateTree 等）目前未 export 在公開 API → consumer 不可用。改消費 DataTable
//   內建 header 互動：點欄位標題排序（getSortedRowModel）+ header 選單隱藏欄位（columnVisibility）。
//   全域搜尋以 Input + data 過濾自理。需要獨立面板 → 應 file PR 回 DS repo export 這些 primitive。

import { useMemo, useState, type ReactElement } from 'react'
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
  Input,
  Alert,
  BulkActionBar,
  DataTable,
} from '@qijenchen/design-system'
import {
  createColumnHelper,
  getSortedRowModel,
  type SortingState,
} from '@tanstack/react-table'
import {
  Users,
  Building2,
  ShieldCheck,
  Mail,
  Settings,
  Search,
  UserPlus,
  MoreVertical,
  Send,
  Trash2,
} from 'lucide-react'

// ── Sidebar 導覽（員工後台真實情境）────────────────────────────────────────────
const NAV = [
  { id: 'members', label: '成員', icon: Users },
  { id: 'departments', label: '部門', icon: Building2 },
  { id: 'roles', label: '角色權限', icon: ShieldCheck },
  { id: 'invites', label: '邀請', icon: Mail },
  { id: 'settings', label: '設定', icon: Settings },
] as const

// ── 資料模型 + 真實業務 sample data（mindset #4：可辨識真實情境，非 Option A/B）──
// person column 的值結構對齊 DS PersonData（name / avatarUrl / description / status /
// statusMessage / fields）；本地結構化宣告以免 import DS internal type。
interface Person {
  name: string
  avatarUrl?: string
  description?: string
  status?: 'online' | 'busy' | 'away' | 'offline'
  statusMessage?: string
  fields?: { label: string; value: string }[]
}

interface Member {
  id: string
  person: Person
  email: string
  department: string
  role: string
  status: 'active' | 'invited' | 'suspended'
  joinedAt: string
}

const p = (name: string, email: string, dept: string, description: string): Person => ({
  name,
  avatarUrl: `https://i.pravatar.cc/128?u=${encodeURIComponent(email)}`,
  description,
  status: 'online',
  statusMessage: '可線上協助。',
  fields: [
    { label: '部門', value: dept },
    { label: 'Email', value: email },
  ],
})

const members: Member[] = [
  { id: 'EMP-1001', person: p('Alice Wang', 'alice.wang@acme.com', 'Engineering', 'Engineering｜Taipei'), email: 'alice.wang@acme.com', department: 'Engineering', role: 'Admin', status: 'active', joinedAt: '2023/04/12' },
  { id: 'EMP-1002', person: p('Bob Chen', 'bob.chen@acme.com', 'Engineering', 'Engineering｜Taipei'), email: 'bob.chen@acme.com', department: 'Engineering', role: 'Member', status: 'active', joinedAt: '2023/06/01' },
  { id: 'EMP-1003', person: p('Carol Liu', 'carol.liu@acme.com', 'Design', 'Design｜Singapore'), email: 'carol.liu@acme.com', department: 'Design', role: 'Member', status: 'active', joinedAt: '2023/08/19' },
  { id: 'EMP-1004', person: p('David Wu', 'david.wu@acme.com', 'Design', 'Design｜Hong Kong'), email: 'david.wu@acme.com', department: 'Design', role: 'Viewer', status: 'invited', joinedAt: '2024/01/05' },
  { id: 'EMP-1005', person: p('Emily Zhang', 'emily.zhang@acme.com', 'Marketing', 'Marketing｜Shanghai'), email: 'emily.zhang@acme.com', department: 'Marketing', role: 'Member', status: 'active', joinedAt: '2024/02/14' },
  { id: 'EMP-1006', person: p('Frank Lin', 'frank.lin@acme.com', 'Marketing', 'Marketing｜Taipei'), email: 'frank.lin@acme.com', department: 'Marketing', role: 'Member', status: 'suspended', joinedAt: '2024/03/22' },
  { id: 'EMP-1007', person: p('Grace Huang', 'grace.huang@acme.com', 'Sales', 'Sales｜Tokyo'), email: 'grace.huang@acme.com', department: 'Sales', role: 'Admin', status: 'active', joinedAt: '2024/05/03' },
  { id: 'EMP-1008', person: p('Henry Ko', 'henry.ko@acme.com', 'Sales', 'Sales｜Sydney'), email: 'henry.ko@acme.com', department: 'Sales', role: 'Member', status: 'active', joinedAt: '2024/06/17' },
  { id: 'EMP-1009', person: p('Ivy Tsai', 'ivy.tsai@acme.com', 'HR', 'HR｜Taipei'), email: 'ivy.tsai@acme.com', department: 'HR', role: 'Member', status: 'active', joinedAt: '2024/07/29' },
  { id: 'EMP-1010', person: p('Jack Lee', 'jack.lee@acme.com', 'HR', 'HR｜Taipei'), email: 'jack.lee@acme.com', department: 'HR', role: 'Viewer', status: 'invited', joinedAt: '2024/09/08' },
  { id: 'EMP-1011', person: p('Karen Soong', 'karen.soong@acme.com', 'Engineering', 'Engineering｜Singapore'), email: 'karen.soong@acme.com', department: 'Engineering', role: 'Member', status: 'active', joinedAt: '2024/10/21' },
  { id: 'EMP-1012', person: p('Leo Park', 'leo.park@acme.com', 'Engineering', 'Engineering｜Seoul'), email: 'leo.park@acme.com', department: 'Engineering', role: 'Member', status: 'active', joinedAt: '2024/11/30' },
  { id: 'EMP-1013', person: p('Mia Wong', 'mia.wong@acme.com', 'Design', 'Design｜Hong Kong'), email: 'mia.wong@acme.com', department: 'Design', role: 'Admin', status: 'active', joinedAt: '2025/01/13' },
  { id: 'EMP-1014', person: p('Nathan Su', 'nathan.su@acme.com', 'Sales', 'Sales｜Taipei'), email: 'nathan.su@acme.com', department: 'Sales', role: 'Member', status: 'suspended', joinedAt: '2025/02/24' },
]

const DEPARTMENTS = ['Engineering', 'Design', 'Marketing', 'Sales', 'HR']
const ROLES = ['Admin', 'Member', 'Viewer']

const col = createColumnHelper<Member>()

const baseColumns = [
  col.accessor('person', { header: '成員', meta: { type: 'person', width: 220, minWidth: 160 } }),
  col.accessor('email', { header: 'Email', meta: { type: 'string', width: 240, minWidth: 160 } }),
  col.accessor('department', {
    header: '部門',
    meta: { type: 'select', width: 140, options: DEPARTMENTS.map((d) => ({ value: d, label: d })) },
  }),
  col.accessor('role', {
    header: '角色',
    meta: { type: 'select', width: 120, options: ROLES.map((r) => ({ value: r, label: r })) },
  }),
  col.accessor('status', {
    header: '狀態',
    // status pill = canonical opt-in：meta.display='tag'（不自寫 cell renderer）
    meta: {
      type: 'select',
      display: 'tag',
      width: 120,
      options: [
        { value: 'active', label: '啟用' },
        { value: 'invited', label: '待接受' },
        { value: 'suspended', label: '停用' },
      ],
    },
  }),
  col.accessor('joinedAt', { header: '加入日期', meta: { type: 'date', width: 140 } }),
]

// ── Sidebar（對齊 DS IconCollapse baseline：collapsible="icon" + brand + footer）──
function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 min-w-0 group-data-[collapsible=icon]:justify-center">
          <Avatar alt="Acme HR" size={24} shape="square" color="indigo" solid />
          <span className="text-body-lg font-medium truncate group-data-[collapsible=icon]:hidden">Acme 成員管理</span>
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
                <ItemAvatar alt="Alice Wang" color="indigo" />
                <span data-sidebar="menu-label" className="min-w-0 flex-1 truncate">Alice Wang</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

// ── PageHeader（消費 DS ChromeHeader primitive，rightSlot 型別 ReactElement<any,any> per React 19）──
function PageHeader({ title, rightSlot }: { title: string; rightSlot?: ReactElement<any, any> }) {
  return (
    <ChromeHeader className="bg-surface">
      <SidebarTrigger />
      <h1 className="text-body-lg font-medium flex-1 truncate">{title}</h1>
      {rightSlot}
    </ChromeHeader>
  )
}

// ── 成員列表頁（對齊 data-table.stories.tsx#WithBulkActions 的公開可消費部分）──────
function MembersPage() {
  const [selection, setSelection] = useState<string[]>([])
  const [allSelected, setAllSelected] = useState(false)
  const [search, setSearch] = useState('')
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({})
  const [sorting, setSorting] = useState<SortingState>([])

  const TOTAL = members.length
  const filteredData = useMemo(
    () =>
      search
        ? members.filter(
            (m) =>
              m.person.name.toLowerCase().includes(search.toLowerCase()) ||
              m.email.toLowerCase().includes(search.toLowerCase()),
          )
        : members,
    [search],
  )
  const VISIBLE = filteredData.length
  const showHint =
    selection.length > 0 && (!allSelected ? selection.length === VISIBLE && VISIBLE > 0 && TOTAL > VISIBLE : true)

  return (
    <div className="flex flex-col w-full h-full bg-canvas">
      {/* Toolbar — 左 search / 右 primary action（Gmail / Linear / Notion idiom）。
          排序 + 欄位隱藏走 DataTable 內建 header 互動，不另放 toolbar panel（DS 未公開 panel primitive）*/}
      <div className="flex items-center justify-between gap-2 px-[var(--layout-space-loose)] py-[var(--layout-space-tight)]">
        <div className="flex-1 max-w-sm">
          <Input
            size="sm"
            placeholder="搜尋成員 / Email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            startIcon={Search}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" startIcon={UserPlus}>邀請成員</Button>
          <Button variant="text" size="sm" iconOnly startIcon={MoreVertical} aria-label="更多" />
        </div>
      </div>

      {/* DataTable — height="100%" 撐滿 + 垂直滾動；mx/mb loose 對齊 chrome 邊界 + 底部呼吸。
          內建 header 點擊排序（getSortedRowModel）+ header 選單隱藏欄位（columnVisibility）*/}
      <div className="flex-1 min-h-0 mx-[var(--layout-space-loose)] mb-[var(--layout-space-loose)]">
        <DataTable
          columns={baseColumns}
          data={filteredData}
          height="100%"
          selectable
          selection={selection}
          onSelectionChange={setSelection}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          getRowId={(row) => row.id}
          tableOptions={{
            state: { sorting },
            onSortingChange: (updater) => {
              setSorting(typeof updater === 'function' ? updater(sorting) : updater)
            },
            getSortedRowModel: getSortedRowModel(),
          }}
        />
      </div>

      {/* 底部 chrome group：select-all hint + BulkActionBar（flex flow 自然推 table）*/}
      {(showHint || selection.length > 0) && (
        <div className="flex flex-col">
          {showHint && (
            <Alert
              variant="neutral"
              placement="fixed"
              dismissible={false}
              title={
                allSelected ? (
                  <>
                    已選取全部 {TOTAL} 位成員。{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setSelection([])
                        setAllSelected(false)
                      }}
                      className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      清除選取
                    </button>
                  </>
                ) : (
                  <>
                    已選取本頁全部 {selection.length} 位。{' '}
                    <button
                      type="button"
                      onClick={() => setAllSelected(true)}
                      className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      點此選取全部 {TOTAL} 位成員
                    </button>
                  </>
                )
              }
            />
          )}
          {selection.length > 0 && (
            <BulkActionBar
              selection={selection}
              onClear={() => {
                setSelection([])
                setAllSelected(false)
              }}
              actions={
                <>
                  <Button variant="tertiary" size="md" startIcon={Send}>重寄邀請</Button>
                  <Button variant="tertiary" size="md" startIcon={Trash2} danger>移除成員</Button>
                </>
              }
            />
          )}
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [activeId, setActiveId] = useState<string>('members')
  const current = NAV.find((n) => n.id === activeId) ?? NAV[0]
  return (
    <TooltipProvider delayDuration={500} skipDelayDuration={300}>
      <SidebarProvider activeId={activeId} onActiveChange={setActiveId}>
        <AppShell
          layout="primary-sidebar"
          sidebar={<AppSidebar />}
          header={
            <PageHeader
              title={current.label}
              rightSlot={<Button variant="primary" size="md" startIcon={UserPlus}>邀請成員</Button>}
            />
          }
        >
          <MembersPage />
        </AppShell>
      </SidebarProvider>
    </TooltipProvider>
  )
}
