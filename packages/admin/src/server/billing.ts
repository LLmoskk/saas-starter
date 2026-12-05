import { db } from "@starter/db";
import { payment, subscription } from "@starter/db/schema/payment";
import { desc, eq } from "drizzle-orm";

export function listPayments(userId?: string) {
  return db
    .select()
    .from(payment)
    .where(userId ? eq(payment.userId, userId) : undefined)
    .orderBy(desc(payment.updatedAt), desc(payment.id))
    .limit(userId ? 20 : 100);
}

export function listSubscriptions(userId?: string) {
  return db
    .select()
    .from(subscription)
    .where(userId ? eq(subscription.userId, userId) : undefined)
    .orderBy(desc(subscription.updatedAt), desc(subscription.orderId))
    .limit(userId ? 20 : 100);
}
