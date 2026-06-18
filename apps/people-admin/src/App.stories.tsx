import type { Meta, StoryObj } from '@storybook/react'
import App from './App'

const meta: Meta<typeof App> = {
  title: 'Apps/people-admin/Return-to-Work Approvals',
  component: App,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '復職申請簽核（差勤/HR 簽核流程）資料表格列表頁。欄位：員工姓名 / 員工工號 / 部門 / 預定復職日 / ' +
          '連絡電話 / 狀態 / 現在簽核人員 / 單號 + Action。功能：搜尋（姓名/工號）、狀態 Select 篩選、' +
          '欄位標題排序、多選 + 批次簽核/退回、rowActions（簽核/檢視/更多）。消費 DS DataTable，狀態走 meta.display=\'tag\'。',
      },
    },
  },
  tags: ['autodocs'],
}
export default meta

type Story = StoryObj<typeof App>

// 預設 story 直接 render 完整 AppShell + 表格（免互動即可截圖 → M15 visual-audit coverable）
export const Default: Story = {
  name: '復職申請簽核列表',
}
