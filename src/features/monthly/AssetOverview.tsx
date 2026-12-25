import { currentTotal, localDate, observationStatus } from "../../domain/observations";
import { useEffect, useState } from "react";
import { HistoryExplorer } from "./HistoryExplorer";
import { monthlyMetrics, type MetricAmount } from "../../domain/metrics";
import {
  localMonth,
  monthChange,
  type PortfolioOverview,
  type PortfolioRepository,
} from "../../domain/portfolio";

const yen = (value: MetricAmount) =>
  value === null
    ? "미입력"
    : value === "overflow"
      ? "계산 범위 초과"
      : `${value.toLocaleString("ko-KR")} 엔`;
export function AssetOverview({
  repository,
  revision,
  onSelectMonth,
  onRecordToday,
  onForecast,
}: {
  repository: PortfolioRepository;
  revision: number;
  onSelectMonth: (month: string) => void;
  onRecordToday: (accountId?: string) => void;
  onForecast: (value: number, source: string) => void;
}) {
  const [data, setData] = useState<PortfolioOverview | null>(null);
  const [end, setEnd] = useState<string>();
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let cancelled = false;
    repository
      .readOverview(localMonth(), end, localDate())
      .then((value) => {
        if (!cancelled) {
          setData(value);
          setError("");
          setBusy(false);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setData(null);
          setError(e instanceof Error ? e.message : "자산을 불러올 수 없습니다.");
          setBusy(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repository, revision, end, refresh]);
  const latest = data?.latest;
  const current = data?.current;
  const total = current ? currentTotal(current) : null;
  const cashMonth = data?.months
    .slice()
    .reverse()
    .find((source) => source.month <= localMonth() && source.records.cash);
  const cashMetrics = cashMonth ? monthlyMetrics(cashMonth) : null;
  const rows =
    data?.months.map((source, index) => ({
      source,
      metrics: monthlyMetrics(source),
      change: monthChange(data.months[index - 1], source),
    })) ?? [];
  const lastRecorded = rows
    .slice()
    .reverse()
    .find((r) => r.metrics.assets !== null);
  const signedYen = (n: number) => `${n > 0 ? "+" : ""}${yen(n)}`;
  return (
    <section className="asset-history" aria-label="전체 자산 현황" aria-busy={busy}>
      <article className="asset-card">
        <div className="section-heading">
          <h2>총 금융자산</h2>
          <button type="button" onClick={() => onRecordToday()}>
            오늘 잔액 기록
          </button>
          <button
            type="button"
            onClick={() => {
              setBusy(true);
              setRefresh((n) => n + 1);
            }}
          >
            자산 다시 불러오기
          </button>
        </div>
        {error ? (
          <p className="error-message">{error}</p>
        ) : busy ? (
          <p>자산을 불러오는 중…</p>
        ) : (
          <>
            <p className="dashboard-caption">계좌별 마지막 확인 잔액 · {localDate()} 기준</p>
            <div className="asset-value">
              <strong
                aria-label={!current?.balances.length ? "총 금융자산: 데이터 없음" : undefined}
              >
                {current?.balances.length ? yen(total) : "—"}
              </strong>
            </div>
            {lastRecorded && (
              <p className="dashboard-caption">
                {lastRecorded.source.month} 공통 계좌 전월 대비{" "}
                {typeof lastRecorded.change.delta === "number" ? (
                  <strong className={lastRecorded.change.delta < 0 ? "change-down" : "change-up"}>
                    {signedYen(lastRecorded.change.delta)}
                    {lastRecorded.change.percent !== null
                      ? ` (${lastRecorded.change.percent > 0 ? "+" : ""}${lastRecorded.change.percent}%)`
                      : ""}
                  </strong>
                ) : (
                  "기록 없음"
                )}
              </p>
            )}
            {current && (
              <p>
                잔액 입력 {current.balances.length} / {current.accounts.length}개 계좌(사용 중지
                포함)
              </p>
            )}
            <p className="field-hint">
              계좌별 마지막 기록을 합산합니다. 확인일은 계좌마다 다르며 현재 평가액을 보장하지
              않습니다. 미기록 계좌는 합계에서 제외합니다.
            </p>
            {current && (
              <details className="freshness-list">
                <summary>계좌별 확인 상태</summary>
                {current.accounts.length === 0 ? (
                  <p>계좌를 등록하면 오늘 잔액부터 기록할 수 있습니다.</p>
                ) : (
                  current.accounts.map((a) => {
                    const b = current.balances.find((b) => b.accountId === a.id);
                    return (
                      <div key={a.id}>
                        <strong>
                          {a.name}
                          {!a.isActive ? "(사용 중지)" : ""}
                        </strong>
                        <span>{yen(b?.balance ?? null)}</span>
                        <small>{observationStatus(b, localDate())}</small>
                        <button
                          type="button"
                          aria-label={`${a.name} 갱신`}
                          onClick={() => onRecordToday(a.id)}
                        >
                          갱신
                        </button>
                      </div>
                    );
                  })
                )}
              </details>
            )}
            {latest && (
              <button type="button" onClick={() => onSelectMonth(latest.month)}>
                최근 잔액 월 상세 보기
              </button>
            )}
          </>
        )}
      </article>
      {!error && !busy && (
        <article className="asset-card" aria-label="최근 월 수지">
          <h2>최근 월 수지</h2>
          {cashMonth && cashMetrics ? (
            <>
              <p>{cashMonth.month} · 저장된 월 전체 수입·지출</p>
              <dl className="metrics-list">
                {(
                  [
                    ["수입", cashMetrics.income],
                    ["소비 지출", cashMetrics.expenses],
                    ["소비 후 수지", cashMetrics.surplus],
                    ["투자 납입", cashMetrics.investmentContribution],
                    ["투자 후 잔액", cashMetrics.remainingCash],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{yen(value)}</dd>
                  </div>
                ))}
              </dl>
              <p className="field-hint">
                월 수지는 계좌 잔액과 별도로 집계합니다. 계좌에 자동으로 더하지 않습니다.
              </p>
              <button type="button" onClick={() => onSelectMonth(cashMonth.month)}>
                수지 기록 보기
              </button>
            </>
          ) : (
            <p>최근 12개월에 저장된 수입·지출이 없습니다.</p>
          )}
        </article>
      )}
      <article className="asset-card trend-card">
        <div className="section-heading">
          <h2>자산 변화</h2>
          <label>
            그래프 종료 월
            <input
              type="month"
              min="1900-01"
              max="2199-12"
              value={end ?? data?.months.at(-1)?.month ?? localMonth()}
              onChange={(e) => {
                if (e.target.value) {
                  setBusy(true);
                  setEnd(e.target.value);
                }
              }}
            />
          </label>
        </div>
        <p className="field-hint">
          월별 기록액의 흐름입니다. 전월과 공통으로 기록한 계좌의 증감을 비교합니다. 미기록과 계좌
          구성 변경은 점선으로 표시합니다.
        </p>
        {!error && !busy && (
          <>
            {data && (
              <HistoryExplorer data={data} onSelectMonth={onSelectMonth} onForecast={onForecast} />
            )}
            <details className="history-table-details">
              <summary>월별 기록표 펼치기</summary>
              <div
                className="history-table"
                role="region"
                aria-label="월별 기록표·가로로 스크롤할 수 있습니다"
                tabIndex={0}
              >
                <table>
                  <caption>월별 기록액과 비교</caption>
                  <thead>
                    <tr>
                      <th>월</th>
                      <th>잔액 합계</th>
                      <th>계좌 수</th>
                      <th>기록액 차이</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.source.month}>
                        <td>
                          <button type="button" onClick={() => onSelectMonth(r.source.month)}>
                            {r.source.month}
                          </button>
                        </td>
                        <td>
                          {yen(r.metrics.assets)}
                          <small className="record-basis">
                            {r.source.records.balances.some((b) => b.asOfDate)
                              ? "확인일이 있는 기록"
                              : "월말 입력·확인일 미기록"}
                          </small>
                        </td>
                        <td>
                          {r.metrics.recordedAccounts}/{r.metrics.totalAccounts}
                        </td>
                        <td>
                          {r.change.delta === null
                            ? "공통 전월 기록 없음"
                            : `${yen(r.change.delta)}${r.change.percent === null ? "" : ` (${r.change.percent}%)`}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </article>
    </section>
  );
}
