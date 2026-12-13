# Prepaid payment setup

The checkout supports Razorpay (UPI/cards) and direct UPI with seller verification. COD is rejected by the order API. Each method stays disabled until its backend environment values are configured. Never put secret keys in frontend variables or Git.

## Razorpay

1. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` on the backend host. Start with Razorpay test credentials.
2. In Razorpay, enable automatic payment capture and configure the webhook URL `https://api.zayrlaurent.in/api/payments/razorpay/webhook` (or the actual backend hostname). Subscribe to `payment.captured` and `order.paid`. Use the same webhook secret as the backend.
3. Restart/redeploy the backend. Confirm the checkout enables Razorpay.
4. Make test payments and verify that order amount, INR currency and payment status match. Test success, dismissal, failure, duplicate callbacks, webhook delivery after closing the tab, and cancellation followed by a late captured payment.
5. After merchant activation/KYC and test verification, switch to live credentials and configure the webhook in live mode too.

The server creates the Razorpay order using stored product prices, verifies the checkout HMAC signature, fetches the payment, and accepts only a matching captured payment. Signed webhooks update the same order idempotently if the browser callback is lost. No real payment or provider account setup has been performed by the code changes alone.

## Direct UPI / QR

Set `UPI_ID` and `UPI_PAYEE_NAME` to the real merchant account. Optionally set `UPI_QR_URL` to an HTTPS image of the same merchant's verified QR. Confirm that scanning it pays the displayed UPI ID. The customer can also open a UPI app using the payment link or copy the displayed UPI ID. The payment screen shows the exact server-calculated total and order ID.

Customers submit a 12-digit UPI reference. This sets `verification_pending`, not `paid`. In Admin → Orders, compare the amount and UTR with the actual credit in the merchant bank/UPI account, then select **Verify UPI**. A reference or screenshot alone is not proof. Rejecting an incorrect reference allows the customer to submit a corrected one from Checkout on the original browser. Do not ask for a second payment if money was already received.

## Operations and recovery

- Stock is reserved when an unpaid order is created. Repeated submissions of the same checkout token reuse the order and do not deduct stock twice. Checkout sessions are retained in the original browser for retries.
- Review abandoned unpaid orders in Admin and cancel them to release stock. There is currently no automatic reservation expiry. Checkout creation is rate limited per process/IP; use hosting-level limits for multi-instance deployments.
- Prepaid orders cannot be confirmed or shipped until payment is verified. Legacy COD order history remains intact.
- Cancellation restores stock once. A paid cancellation or a payment captured after cancellation is flagged `refund_required`. Refund it manually through Razorpay/bank; cancellation does not issue an automatic refund. Refund reconciliation is manual in this version.
- If browser storage is cleared, contact the store using the order ID before paying again. Phone plus order ID provides status lookup, not payment modification access.
- Test/live payment verification requires configured merchant credentials and a reachable backend/database. Unit tests and a frontend build do not replace end-to-end test-mode checks.

References: [Razorpay integration](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [webhook verification](https://razorpay.com/docs/webhooks/validate-test/).
