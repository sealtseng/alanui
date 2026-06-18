import type { Meta, StoryObj } from '@storybook/react'
import App from './App'

const meta: Meta<typeof App> = {
  title: 'Apps/people-admin/Members List',
  component: App,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '成員管理（員工/用戶 admin 後台）資料表格列表頁。消費 DS DataTable + 搜尋 / 篩選 / 排序 / 欄位顯示 / 多選 / 批次操作，' +
          '對齊 DS 官方 `data-table.stories.tsx#WithBulkActions` composition。狀態欄走 column meta `display:\'tag\'` canonical opt-in。',
      },
    },
  },
  tags: ['autodocs'],
}
export default meta

type Story = StoryObj<typeof App>

// 預設 story 直接 render 完整 AppShell + 表格（表格預設可見，免互動即可截圖 → M15 visual-audit coverable）
export const Default: Story = {
  name: '成員管理列表',
}
