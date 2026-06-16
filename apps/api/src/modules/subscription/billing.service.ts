import { Injectable } from "@nestjs/common";

/** Phase 1 stub — Invoice/Payment models land in Sprint 6+ */
@Injectable()
export class BillingService {
  async createInvoice(
    subscriptionId: string,
    amount: number,
    lineItems: object[],
  ) {
    return {
      id: "stub-invoice",
      subscriptionId,
      amount,
      lineItems,
      status: "DRAFT",
    };
  }

  async recordPayment(
    invoiceId: string,
    amount: number,
    provider: "STRIPE" | "RAZORPAY",
    externalId: string,
  ) {
    return {
      id: "stub-payment",
      invoiceId,
      amount,
      provider,
      externalId,
      status: "COMPLETED",
    };
  }

  async handleStripeWebhook(_event: {
    type: string;
    data: { object: Record<string, unknown> };
  }) {
    // Stripe integration in Sprint 6+
  }
}
