// 復職申請簽核 — 差勤/HR 簽核流程「資料表格列表頁」
//
// 消費 DS canonical composition：殼對齊 sidebar.stories.tsx#IconCollapse，
// 表格 toolbar / DataTable / BulkActionBar / rowActions 對齊 data-table.stories.tsx。
//
// SSOT 鐵律（per CLAUDE.md「Consumer canonical」）：
//   - 只 import `@qijenchen/design-system` public exports（不碰 /src、/dist 內部）
//   - DataTable 建立在 TanStack Table 上 → column helper / row models / 型別從
//     `@tanstack/react-table`（公開 npm 套件，非 DS internal）取得
//   - 不手刻 widget；狀態 pill 走 column meta `display:'tag'` canonical opt-in
//   - 狀態 Filter：DS DataTableFilterPanel 未公開 export → 用公開 <Select> 做 toolbar 篩選控制
//     （自行過濾 data），非 import 內部 panel。排序 / 隱藏欄位走 DataTable 內建 header 互動。

import { useMemo, useState, type ReactElement } from 'react'
import {
  AppShell,
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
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
  Select,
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
  FileText,
  ClipboardCheck,
  CheckCircle2,
  CalendarDays,
  Settings,
  Search,
  Download,
  Check,
  Eye,
  MoreVertical,
  Send,
  Trash2,
} from 'lucide-react'

// ── Sidebar 導覽（差勤簽核後台真實情境）──────────────────────────────────────────
const NAV = [
  { id: 'return-to-work', label: '復職申請', icon: FileText },
  { id: 'pending-me', label: '待我簽核', icon: ClipboardCheck },
  { id: 'signed', label: '已簽核', icon: CheckCircle2 },
  { id: 'leave', label: '假別管理', icon: CalendarDays },
  { id: 'settings', label: '設定', icon: Settings },
] as const

// ── 資料模型 + 真實業務 sample data（mindset #4：可辨識真實情境）────────────────
// person column 值結構對齊 DS PersonData；本地結構化宣告以免 import DS internal type。
interface Person {
  name: string
  avatarUrl?: string
  description?: string
  status?: 'online' | 'busy' | 'away' | 'offline'
  statusMessage?: string
  fields?: { label: string; value: string }[]
}

type ApprovalStatus = 'pending' | 'reviewing' | 'approved' | 'returned'

interface Application {
  id: string
  applicant: Person
  employeeId: string
  department: string
  returnDate: string
  phone: string
  status: ApprovalStatus
  approver: Person
  formNo: string
}

const person = (name: string, sub: string): Person => ({
  name,
  avatarUrl: `https://i.pravatar.cc/128?u=${encodeURIComponent(name)}`,
  description: sub,
  status: 'online',
  fields: [{ label: '職稱', value: sub }],
})

// 簽核人員 pool
const MGR_LIN = person('林志明', 'HR 經理')
const MGR_CHEN = person('陳怡君', '部門主管')
const MGR_WANG = person('王大衛', '人資協理')

const STATUS_OPTIONS = [
  { value: 'pending', label: '待簽核' },
  { value: 'reviewing', label: '簽核中' },
  { value: 'approved', label: '已核准' },
  { value: 'returned', label: '已退回' },
]

const DEPARTMENTS = ['研發部', '設計部', '行銷部', '業務部', '財務部', '客服部']

const applications: Application[] = [
  { id: 'RTW-2025-0001', applicant: person('張美玲', '研發部 工程師'), employeeId: 'E10231', department: '研發部', returnDate: '2025/07/01', phone: '0912-345-678', status: 'pending', approver: MGR_CHEN, formNo: 'RTW-2025-0001' },
  { id: 'RTW-2025-0002', applicant: person('李俊賢', '研發部 資深工程師'), employeeId: 'E10244', department: '研發部', returnDate: '2025/07/03', phone: '0922-118-220', status: 'reviewing', approver: MGR_LIN, formNo: 'RTW-2025-0002' },
  { id: 'RTW-2025-0003', applicant: person('王淑芬', '設計部 設計師'), employeeId: 'E10310', department: '設計部', returnDate: '2025/07/08', phone: '0933-552-104', status: 'approved', approver: MGR_WANG, formNo: 'RTW-2025-0003' },
  { id: 'RTW-2025-0004', applicant: person('陳冠宇', '設計部 設計師'), employeeId: 'E10318', department: '設計部', returnDate: '2025/07/10', phone: '0916-770-883', status: 'returned', approver: MGR_CHEN, formNo: 'RTW-2025-0004' },
  { id: 'RTW-2025-0005', applicant: person('林雅婷', '行銷部 專員'), employeeId: 'E10402', department: '行銷部', returnDate: '2025/07/14', phone: '0988-201-456', status: 'pending', approver: MGR_LIN, formNo: 'RTW-2025-0005' },
  { id: 'RTW-2025-0006', applicant: person('黃志豪', '行銷部 經理'), employeeId: 'E10410', department: '行銷部', returnDate: '2025/07/16', phone: '0955-330-771', status: 'reviewing', approver: MGR_WANG, formNo: 'RTW-2025-0006' },
  { id: 'RTW-2025-0007', applicant: person('吳佩珊', '業務部 專員'), employeeId: 'E10507', department: '業務部', returnDate: '2025/07/21', phone: '0921-664-099', status: 'approved', approver: MGR_CHEN, formNo: 'RTW-2025-0007' },
  { id: 'RTW-2025-0008', applicant: person('鄭家豪', '業務部 經理'), employeeId: 'E10515', department: '業務部', returnDate: '2025/07/24', phone: '0910-228-447', status: 'pending', approver: MGR_LIN, formNo: 'RTW-2025-0008' },
  { id: 'RTW-2025-0009', applicant: person('許雅雯', '財務部 會計'), employeeId: 'E10603', department: '財務部', returnDate: '2025/07/28', phone: '0937-901-225', status: 'reviewing', approver: MGR_WANG, formNo: 'RTW-2025-0009' },
  { id: 'RTW-2025-0010', applicant: person('蔡明翰', '財務部 專員'), employeeId: 'E10611', department: '財務部', returnDate: '2025/08/01', phone: '0918-540-336', status: 'approved', approver: MGR_CHEN, formNo: 'RTW-2025-0010' },
  { id: 'RTW-2025-0011', applicant: person('劉宜君', '客服部 專員'), employeeId: 'E10702', department: '客服部', returnDate: '2025/08/04', phone: '0961-372-880', status: 'returned', approver: MGR_LIN, formNo: 'RTW-2025-0011' },
  { id: 'RTW-2025-0012', applicant: person('趙偉成', '客服部 組長'), employeeId: 'E10709', department: '客服部', returnDate: '2025/08/07', phone: '0972-145-908', status: 'pending', approver: MGR_WANG, formNo: 'RTW-2025-0012' },
]

const col = createColumnHelper<Application>()

const baseColumns = [
  col.accessor('applicant', { header: '員工姓名', meta: { type: 'person', width: 200, minWidth: 160 } }),
  col.accessor('employeeId', { header: '員工工號', meta: { type: 'string', width: 120, minWidth: 90 } }),
  col.accessor('department', {
    header: '部門',
    meta: { type: 'select', width: 120, options: DEPARTMENTS.map((d) => ({ value: d, label: d })) },
  }),
  col.accessor('returnDate', { header: '預定復職日', meta: { type: 'date', width: 140 } }),
  col.accessor('phone', { header: '連絡電話', meta: { type: 'string', width: 150, minWidth: 120 } }),
  col.accessor('status', {
    header: '狀態',
    meta: { type: 'select', display: 'tag', width: 110, options: STATUS_OPTIONS },
  }),
  col.accessor('approver', { header: '現在簽核人員', meta: { type: 'person', width: 180, minWidth: 140 } }),
  col.accessor('formNo', { header: '單號', meta: { type: 'string', width: 150, minWidth: 120 } }),
]

// ── Sidebar（對齊 DS IconCollapse baseline：collapsible="icon" + brand + footer）──
function AppSidebar() {
  return (
    <Sidebar collapsible="icon" viewportInsetTop="var(--chrome-header-height)">
      {/* primary-header mode：品牌移到 GlobalHeader → Sidebar 不重複 render brand（includeWorkspaceBrand=false 慣例）*/}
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
                <ItemAvatar alt="林志明" color="indigo" />
                <span data-sidebar="menu-label" className="min-w-0 flex-1 truncate">林志明</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

// ── GlobalHeader（primary-header mode 的跨頁頂部 bar：左品牌 + 右帳號；消費 ChromeHeader leadingRail
//    → SidebarTrigger 對齊 sidebar collapsed icon 中線。對齊 GitHub top nav / Slack workspace bar）──
function GlobalHeader() {
  return (
    <ChromeHeader className="bg-surface" leadingRail={<SidebarTrigger />}>
      <div className="flex items-center gap-2 min-w-0">
        <Avatar alt="Acme 差勤" size={24} shape="square" color="indigo" solid />
        <span className="text-body-lg font-medium truncate">Acme 差勤簽核</span>
      </div>
      <div className="flex-1" />
      <Avatar alt="林志明" size={28} color="indigo" />
    </ChromeHeader>
  )
}

// ── PageHeader（消費 DS ChromeHeader primitive，rightSlot 型別 ReactElement<any,any> per React 19）──
function PageHeader({ title, rightSlot }: { title: string; rightSlot?: ReactElement<any, any> }) {
  return (
    <ChromeHeader className="bg-surface">
      {/* primary-header mode：SidebarTrigger 在 GlobalHeader → local header 不重複 */}
      <h1 className="text-body-lg font-medium flex-1 truncate">{title}</h1>
      {rightSlot}
    </ChromeHeader>
  )
}

// ── 復職申請簽核列表頁 ────────────────────────────────────────────────────────
function ApplicationsPage() {
  const [selection, setSelection] = useState<string[]>([])
  const [allSelected, setAllSelected] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({})
  const [sorting, setSorting] = useState<SortingState>([])

  const TOTAL = applications.length
  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase()
    return applications.filter((a) => {
      const matchSearch =
        !q || a.applicant.name.toLowerCase().includes(q) || a.employeeId.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'all' || a.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [search, statusFilter])
  const VISIBLE = filteredData.length
  const showHint =
    selection.length > 0 && (!allSelected ? selection.length === VISIBLE && VISIBLE > 0 && TOTAL > VISIBLE : true)

  return (
    <div className="flex flex-col w-full h-full bg-canvas">
      {/* Toolbar — 左 search（姓名/工號）+ 狀態 Filter / 右 匯出。排序+隱藏欄位走 DataTable 內建 header */}
      <div className="flex items-center justify-between gap-2 px-[var(--layout-space-loose)] py-[var(--layout-space-tight)]">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="flex-1 max-w-xs">
            <Input
              size="sm"
              placeholder="搜尋員工姓名 / 工號"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              startIcon={Search}
            />
          </div>
          <div className="w-40 shrink-0">
            <Select
              size="sm"
              aria-label="狀態篩選"
              options={[{ value: 'all', label: '全部狀態' }, ...STATUS_OPTIONS]}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="tertiary" size="sm" startIcon={Download}>匯出</Button>
        </div>
      </div>

      {/* DataTable — height="100%" 撐滿 + 滾動；內建 header 排序（getSortedRowModel）+ 隱藏欄位。
          Action 欄走 rowActions（fixed-right）：簽核 / 檢視 / 更多 */}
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
          rowActions={() => (
            <>
              <Button variant="text" size="xs" iconOnly startIcon={Check} aria-label="簽核" />
              <Button variant="text" size="xs" iconOnly startIcon={Eye} aria-label="檢視" />
              <Button variant="text" size="xs" iconOnly startIcon={MoreVertical} aria-label="更多" />
            </>
          )}
          tableOptions={{
            state: { sorting },
            onSortingChange: (updater) => {
              setSorting(typeof updater === 'function' ? updater(sorting) : updater)
            },
            getSortedRowModel: getSortedRowModel(),
          }}
        />
      </div>

      {/* 底部 chrome group：select-all hint + BulkActionBar */}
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
                    已選取全部 {TOTAL} 筆申請。{' '}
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
                    已選取本頁全部 {selection.length} 筆。{' '}
                    <button
                      type="button"
                      onClick={() => setAllSelected(true)}
                      className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      點此選取全部 {TOTAL} 筆申請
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
                  <Button variant="tertiary" size="md" startIcon={Send}>批次簽核</Button>
                  <Button variant="tertiary" size="md" startIcon={Trash2} danger>退回</Button>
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
  const [activeId, setActiveId] = useState<string>('return-to-work')
  const current = NAV.find((n) => n.id === activeId) ?? NAV[0]
  return (
    <TooltipProvider delayDuration={500} skipDelayDuration={300}>
      <SidebarProvider activeId={activeId} onActiveChange={setActiveId}>
        <AppShell
          layout="primary-header"
          sidebar={<AppSidebar />}
          globalHeader={<GlobalHeader />}
          header={
            <PageHeader
              title="復職申請簽核"
              rightSlot={<Button variant="primary" size="md" startIcon={FileText}>新增復職申請</Button>}
            />
          }
        >
          <ApplicationsPage />
        </AppShell>
      </SidebarProvider>
    </TooltipProvider>
  )
}
