import { BillingTables, Page, PageHeader } from "@starter/admin/ui";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_admin/payments")({
  component: PaymentsPage,
});

function PaymentsPage() {
  const payments = useQuery(orpc.payments.list.queryOptions());
  const subscriptions = useQuery(orpc.payments.subscriptions.queryOptions());

  return (
    <Page>
      <PageHeader title="支付" />
      <BillingTables
        payments={{ rows: payments.data, isError: payments.isError }}
        subscriptions={{ rows: subscriptions.data, isError: subscriptions.isError }}
      />
    </Page>
  );
}
