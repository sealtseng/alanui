import type { Meta, StoryObj } from '@storybook/react'
import App from './App'

const meta: Meta<typeof App> = {
  title: 'Apps/part6-dashboard/Maintenance Overview',
  component: App,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Part 6 維護總覽 Dashboard。視覺化 Assign Site (TM32) 與 Assign Matching Result (PQ) 的完成／未完成數量與完成比，' +
          '讓 user 快速確認各 Part6 未維護的數量及比例。含總覽 stat 卡、完成比 ProgressBar、堆疊長條圖（DS Chart + Recharts）。',
      },
    },
  },
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj<typeof App>
export const Default: Story = { name: 'Part 6 維護總覽' }
