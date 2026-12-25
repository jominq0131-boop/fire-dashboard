import { expect, test } from "@playwright/test";

test("전월 마감과 과거 기록, 실시간 수지, 입력 초기화", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-03-03T12:00:00"));
  await page.goto("/");
  const panel = page.getByRole("region", { name: "월별 기록" });
  await expect(panel.getByLabel("대상 월")).toHaveValue("2026-02");
  await expect(panel.getByLabel("수입", { exact: true })).toBeVisible();
  await panel.getByLabel("수입", { exact: true }).fill("100");
  await panel.getByLabel("소비 지출").fill("120");
  await expect(panel.getByText("소비 후 수지 -20 엔")).toBeVisible();
  await panel.getByLabel("투자 납입").fill("10");
  await expect(panel.getByText(/투자 후 잔액 -30 엔/)).toBeVisible();
  await panel.getByRole("button", { name: "현금 수입·지출 저장" }).click();
  await expect(panel.getByRole("status")).toContainText("저장했습니다");
  await panel.getByRole("button", { name: "이전 달" }).click();
  await expect(panel.getByLabel("대상 월")).toHaveValue("2026-01");
  await expect(panel.getByLabel("수입", { exact: true })).toHaveValue("");
  await panel.getByRole("button", { name: "지난달" }).click();
  await expect(panel.getByLabel("수입", { exact: true })).toHaveValue("100");
  page.once("dialog", (dialog) => dialog.accept());
  await panel.getByRole("button", { name: "화면 입력란 비우기" }).click();
  await expect(panel.getByLabel("수입", { exact: true })).toHaveValue("");
  page.once("dialog", (dialog) => dialog.accept());
  await panel.getByRole("button", { name: "기록 불러오기" }).click();
  await expect(panel.getByLabel("수입", { exact: true })).toHaveValue("100");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
