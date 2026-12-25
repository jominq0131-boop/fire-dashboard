import { describe, expect, it } from "vitest";
import { closingMonth, draftCashBalance, shiftMonth } from "../../src/domain/monthly-close";

describe("월말 기록", () => {
  it("월말에는 이번 달, 그 외에는 완료된 지난달을 제안한다", () => {
    expect(closingMonth("2026-12-31")).toBe("2026-12");
    expect(closingMonth("2027-01-01")).toBe("2026-12");
    expect(closingMonth("2028-02-29")).toBe("2028-02");
    expect(closingMonth("2028-02-28")).toBe("2028-01");
    expect(() => closingMonth("2027-02-29")).toThrow();
  });
  it("연도를 넘겨 이동하고 범위 밖은 거부한다", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(() => shiftMonth("1900-01", -1)).toThrow();
    expect(() => shiftMonth("2199-12", 1)).toThrow();
  });
  it("수입과 소비, 투자 납입을 구분하고 빈칸을 0으로 바꾸지 않는다", () => {
    expect(draftCashBalance("100", "20")).toBe(80);
    expect(draftCashBalance("20", "100")).toBe(-80);
    expect(draftCashBalance("20", "20")).toBe(0);
    expect(draftCashBalance("100", "20", "90")).toBe(-10);
    expect(draftCashBalance("", "0")).toBeNull();
    expect(draftCashBalance("100", "1e3")).toBeNull();
    expect(draftCashBalance("0", "9007199254740991", "1")).toBe("overflow");
  });
});
