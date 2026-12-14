import { createFileRoute } from '@tanstack/react-router'
import { MonthRecords } from '../components/reviews/month-records'

export const Route = createFileRoute('/calendar')({
  component: function Calendar() {
    return <section><h1>캘린더</h1><MonthRecords /></section>
  },
})
