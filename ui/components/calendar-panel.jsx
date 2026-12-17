import {Calendar} from './ui/calendar'
import {enUS,zhCN,zhTW,fr,ko,es,ru,ja} from 'date-fns/locale'
import {localDay} from '../logic.js'

const locales={en:enUS,'zh-CN':zhCN,'zh-TW':zhTW,fr,ko,es,ru,ja}
const local=day=>new Date(day+'T12:00:00')
export default function CalendarPanel({date,pick}){
  const selected=local(date.value),min=local(date.min),max=local(date.max)
  return <Calendar mode="single" required locale={locales[document.documentElement.lang]}
    selected={selected} defaultMonth={selected} startMonth={min} endMonth={max}
    disabled={[{before:min},{after:max}]} onSelect={day=>{if(day)pick(localDay(day.getTime()))}}/>
}
