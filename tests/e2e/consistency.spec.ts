import { expect, test } from "@playwright/test";

test("월 수지는 잔액 없이 표시되고 열린 월에 새 계좌가 반영된다", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-09-15T12:00:00Z"));
  await page.goto("/");
  const monthly = page.getByRole("region", { name: "월별 기록" });
  await monthly.getByLabel("대상 월").fill("2026-08");
  await monthly.getByRole("button", { name: "기록 불러오기" }).click();
  await monthly.getByLabel("수입", { exact: true }).fill("100");
  await monthly.getByLabel("소비 지출").fill("120");
  await monthly.getByLabel("투자 납입").fill("10");
  await monthly.getByRole("button", { name: "현금 수입·지출 저장" }).click();
  const cash = page.getByRole("article", { name: "최근 월 수지" });
  await expect(cash).toContainText("-20 엔");
  await expect(cash).toContainText("-30 엔");
  const goal = page.getByRole("region", { name: "지금 속도라면 언제 목표에 도달할까요?" });
  await goal.getByRole("button", { name: "현재 자산·저축 속도 불러오기" }).click();
  await expect(goal.getByLabel("월 현금 저축(음수 가능)(엔)", { exact: true })).toHaveValue("-30");
  await page.getByLabel("계좌명", { exact: true }).fill("합성 신규 계좌");
  await page.getByRole("button", { name: "계좌 추가", exact: true }).click();
  await expect(monthly.getByLabel("합성 신규 계좌 잔액", { exact: true })).toBeVisible();
  await expect(cash).toContainText("-30 엔");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
