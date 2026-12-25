import { assertMonth, parseYen } from "./monthly";
import { isObservationDate, monthEnd } from "./observations";

export function shiftMonth(month: string, offset: number): string {
  assertMonth(month);
  if (!Number.isSafeInteger(offset)) throw new Error("월 이동 값을 확인해 주세요.");
  const [year, index] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, index - 1 + offset, 1));
  const next = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  assertMonth(next);
  return next;
}

/** At month end close this month. Otherwise suggest the last completed month. */
export function closingMonth(today: string): string {
  if (!isObservationDate(today)) throw new Error("현재 날짜를 확인해 주세요.");
  const month = today.slice(0, 7);
  return today === monthEnd(month) || month === "1900-01" ? month : shiftMonth(month, -1);
}

/** Blank fields remain unknown, including while the user is typing. */
export function draftCashBalance(income: string, expenses: string, investment?: string) {
  try {
    const surplus = BigInt(parseYen(income)) - BigInt(parseYen(expenses));
    const remaining = investment === undefined ? surplus : surplus - BigInt(parseYen(investment));
    return remaining < BigInt(Number.MIN_SAFE_INTEGER) ||
      remaining > BigInt(Number.MAX_SAFE_INTEGER)
      ? "overflow"
      : Number(remaining);
  } catch {
    return null;
  }
}
