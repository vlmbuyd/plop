import {addDays, daysBetween, isDue, type Item} from './domain';
import {isDaily, routineIcon} from './daily';

export const lastDay = (x: Item) => x.spanDays && x.date ? addDays(x.date, x.spanDays - 1) : x.date;
export const occursOn = (x: Item, day: string) => x.date === day || (!!x.spanDays && x.date < day && lastDay(x) >= day);
export const spanLength = (date: string, end: string) => daysBetween(date, end) + 1;

// Some imported birthdays predate the annual event type. Keep actual preparation tasks.
export const occasion = (x: Item) => !x.time && !isDue(x) && /(?:^|\s)(?:생일|생신|기념일)$/.test(x.title.trim());
export const workItem = (x: Item) => x.kind === 'task' && !isDaily(x) && !routineIcon(x) &&
  (!x.routine || !!x.seriesId) && !occasion(x);
