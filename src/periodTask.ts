import {addDays, daysBetween, isAnnual, isBirthday, isDue, shortDate, type Item} from './domain';
import {isDaily, routineIcon} from './daily';

export const lastDay = (x: Item) => x.spanDays && x.date ? addDays(x.date, x.spanDays - 1) : x.date;
export const occursOn = (x: Item, day: string) => x.date === day || (!!x.spanDays && x.date < day && lastDay(x) >= day);
export const spanLength = (date: string, end: string) => daysBetween(date, end) + 1;
export const MAX_SPAN = 366;
export const spanLabel = (date: string, end: string) => date === end ? shortDate(date) + ' 하루' : `${shortDate(date)} – ${shortDate(end)}, ${spanLength(date, end)}일`;

/** Work without a time can cover several days. Repeats, deadlines and read-only records keep their one day. */
export const canSpan = (x: Item) => !!x.date && !x.time && x.kind !== 'note' && !x.google && (!!x.spanDays ||
  !x.routine && !x.continuationOf && !isDue(x) && !isBirthday(x) && !isAnnual(x) && !occasion(x) && !isDaily(x) && !routineIcon(x));

export function withSpan(x: Item, date: string, end: string): Item {
  const days = spanLength(date, end);
  return {...x, date, spanDays: days > 1 ? days : undefined, updatedAt: new Date().toISOString()};
}

// Some imported birthdays predate the annual event type. Keep actual preparation tasks.
export const occasion = (x: Item) => !x.time && !isDue(x) && /(?:^|\s)(?:생일|생신|기념일)$/.test(x.title.trim());
export const workItem = (x: Item) => x.kind === 'task' && !isDaily(x) && !routineIcon(x) &&
  (!x.routine || !!x.seriesId) && !occasion(x);
