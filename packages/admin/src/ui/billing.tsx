import type { payment, subscription } from "@starter/db/schema/payment";
import { Section, TableState, TableWrap } from "./page";
import { StatusChip, type StatusTone } from "./status-chip";
import { Time } from "./time";

type TableData<Row> = { rows?: readonly Row[]; isError?: boolean };

const statusLabels: Record<string, string> = {
  active: "生效中",
  canceling: "已停止续费",
  canceled: "已取消",
  past_due: "逾期",
  completed: "已完成",
  paid: "已付款",
  succeeded: "成功",
  refunded: "已退款",
  pending: "待处理",
  processing: "处理中",
  failed: "失败",
  expired: "已到期",
};

function statusTone(status: string): StatusTone {
  if (["paid", "active", "succeeded", "completed"].includes(status)) return "ok";
  if (["failed", "canceled", "expired", "refunded"].includes(status)) return "danger";
  if (["pending", "processing", "past_due", "canceling"].includes(status)) return "warning";
  return "neutral";
}

export function BillingTables({
  payments,
  subscriptions,
}: {
  payments: TableData<typeof payment.$inferSelect>;
  subscriptions: TableData<typeof subscription.$inferSelect>;
}) {
  return (
    <>
      <Section title="付款记录" contentClassName="!p-0">
        <TableWrap>
          <table className="admin-table min-w-[760px]">
            <thead>
              <tr>
                <th>订单号</th>
                <th>商品</th>
                <th>金额</th>
                <th>状态</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {payments.rows?.map((row) => (
                <tr key={row.id}>
                  <td className="max-w-52 truncate font-mono text-[11px]">{row.orderId}</td>
                  <td className="max-w-48 truncate text-muted-foreground">
                    {row.productName ?? "—"}
                  </td>
                  <td className="whitespace-nowrap font-mono text-[11px]">
                    {row.amount ? `${row.amount} ${row.currency ?? ""}` : "—"}
                  </td>
                  <td>
                    <StatusChip tone={statusTone(row.status)}>
                      {statusLabels[row.status] ?? row.status}
                    </StatusChip>
                  </td>
                  <td className="whitespace-nowrap text-[10px] text-muted-foreground">
                    <Time value={row.updatedAt} />
                  </td>
                </tr>
              ))}
              {payments.rows && payments.rows.length === 0 ? (
                <TableState colSpan={5}>暂无付款记录</TableState>
              ) : null}
              {payments.isError && !payments.rows ? (
                <TableState colSpan={5} tone="danger">
                  订单加载失败，请重试。
                </TableState>
              ) : null}
              {!payments.rows && !payments.isError ? (
                <TableState colSpan={5}>加载中…</TableState>
              ) : null}
            </tbody>
          </table>
        </TableWrap>
      </Section>

      <Section title="订阅" contentClassName="!p-0">
        <TableWrap>
          <table className="admin-table min-w-[680px]">
            <thead>
              <tr>
                <th>订单号</th>
                <th>商品</th>
                <th>状态</th>
                <th>当前周期结束</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.rows?.map((row) => (
                <tr key={row.orderId}>
                  <td className="max-w-52 truncate font-mono text-[11px]">{row.orderId}</td>
                  <td className="max-w-48 truncate text-muted-foreground">
                    {row.productName ?? "—"}
                  </td>
                  <td>
                    <StatusChip tone={statusTone(row.status)}>
                      {statusLabels[row.status] ?? row.status}
                    </StatusChip>
                  </td>
                  <td className="whitespace-nowrap text-[10px] text-muted-foreground">
                    <Time value={row.currentPeriodEnd} />
                  </td>
                </tr>
              ))}
              {subscriptions.rows && subscriptions.rows.length === 0 ? (
                <TableState colSpan={4}>暂无订阅</TableState>
              ) : null}
              {subscriptions.isError && !subscriptions.rows ? (
                <TableState colSpan={4} tone="danger">
                  订阅加载失败，请重试。
                </TableState>
              ) : null}
              {!subscriptions.rows && !subscriptions.isError ? (
                <TableState colSpan={4}>加载中…</TableState>
              ) : null}
            </tbody>
          </table>
        </TableWrap>
      </Section>
    </>
  );
}
