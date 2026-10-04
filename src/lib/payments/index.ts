/**
 * Payment abstraction layer.
 *
 * Selvora takes orders over WhatsApp today. When a gateway (Razorpay, Cashfree,
 * Stripe…) is chosen, implement `PaymentProvider` in a new file, register it in
 * `getPaymentProvider()`, set PAYMENT_PROVIDER in env — no UI refactor needed:
 * components only ever call `getPaymentProvider().isEnabled` / `createCheckout()`.
 */

export interface CheckoutItem {
  productId: string;
  name: string;
  unitPrice: number; // INR, whole rupees
  qty: number;
  variant?: string;
}

export interface CheckoutCustomer {
  name?: string;
  phone?: string;
  email?: string;
}

export interface CheckoutSession {
  provider: string;
  orderId: string;
  amount: number; // paise
  currency: "INR";
  /** Provider-specific payload the client SDK needs (e.g. Razorpay order id + key). */
  clientPayload: Record<string, unknown>;
}

export interface PaymentVerification {
  orderId: string;
  paymentId: string;
  signature?: string;
  raw?: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly id: string;
  readonly isEnabled: boolean;
  createCheckout(items: CheckoutItem[], customer?: CheckoutCustomer): Promise<CheckoutSession>;
  verifyPayment(v: PaymentVerification): Promise<{ ok: boolean; reason?: string }>;
  /** Handle provider webhooks (payment captured, refunded…). */
  handleWebhook(body: string, signature: string | null): Promise<{ ok: boolean }>;
}

export class PaymentsDisabledError extends Error {
  constructor() {
    super("Online payments are not enabled yet. Orders are placed via WhatsApp.");
    this.name = "PaymentsDisabledError";
  }
}

/** Default stub: everything is disabled, nothing touches a gateway. */
export const disabledProvider: PaymentProvider = {
  id: "disabled",
  isEnabled: false,
  async createCheckout() {
    throw new PaymentsDisabledError();
  },
  async verifyPayment() {
    return { ok: false, reason: "payments-disabled" };
  },
  async handleWebhook() {
    return { ok: false };
  },
};

const providers: Record<string, PaymentProvider> = {
  disabled: disabledProvider,
  // razorpay: razorpayProvider,  <- add when the gateway is finalised
};

export function getPaymentProvider(): PaymentProvider {
  return providers[process.env.PAYMENT_PROVIDER ?? "disabled"] ?? disabledProvider;
}

export const toPaise = (rupees: number) => Math.round(rupees * 100);
