import { Controller, Post, Body, Headers } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { BillingService } from "../billing/billing.service";

@ApiTags("Webhooks")
@Controller({ path: "webhooks", version: "1" })
export class WebhooksController {
  constructor(private readonly billing: BillingService) {}

  @Post("stripe")
  stripe(
    @Body()
    body: {
      type?: string;
      data?: { object?: { id?: string; metadata?: { sessionId?: string } } };
    },
    @Headers("stripe-signature") _sig?: string,
  ) {
    const eventType = body.type ?? "checkout.session.completed";
    if (eventType === "checkout.session.completed") {
      const sessionId =
        body.data?.object?.metadata?.sessionId ?? body.data?.object?.id;
      if (sessionId) {
        return this.billing.completeCheckout(sessionId, "STRIPE");
      }
    }
    return { received: true, provider: "stripe" };
  }

  @Post("razorpay")
  razorpay(
    @Body()
    body: {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; notes?: { sessionId?: string } } };
      };
    },
    @Headers("x-razorpay-signature") _sig?: string,
  ) {
    const event = body.event ?? "payment.captured";
    if (event === "payment.captured") {
      const sessionId =
        body.payload?.payment?.entity?.notes?.sessionId ??
        body.payload?.payment?.entity?.id;
      if (sessionId) {
        return this.billing.completeCheckout(sessionId, "RAZORPAY");
      }
    }
    return { received: true, provider: "razorpay" };
  }
}
