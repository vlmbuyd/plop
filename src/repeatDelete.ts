import {addDays, type Item} from './domain';
import {dailyKey, isDailyPlan, type DailySettings} from './daily';

export function removeRepeat(rows: Item[], daily: DailySettings, item: Item, all: boolean) {
  const key = dailyKey(item);
  if (!key) {
    const head = item.continuationOf || item.id;
    const match = (x: Item) => item.seriesId && x.seriesId === item.seriesId &&
      (all || x.id === head || x.continuationOf === head || x.id === item.id);
    return {rows: rows.filter(x => !match(x) || x.google?.readOnly), daily};
  }
  if (all) {
    const slots = {...daily.slots, [key]: {...daily.slots[key], on: false}};
    return {rows: rows.filter(x => dailyKey(x) !== key || x.google?.readOnly), daily: {...daily, slots}};
  }
  const skipped = new Set(daily.skipped);
  skipped.add(item.id);
  const sleep = daily.slots.sleep;
  if (key === 'sleep' && isDailyPlan(item) && sleep.start > sleep.end && sleep.end !== '00:00') {
    const bed = item.id.endsWith(':bed');
    const other = 'daily:' + addDays(item.date, bed ? 1 : -1) + (bed ? ':sleep' : ':bed');
    if (!rows.some(x => x.id === other)) skipped.add(other);
  }
  return {rows: rows.filter(x => x.id !== item.id), daily: {...daily, skipped: [...skipped]}};
}
