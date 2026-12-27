# Zayr Laurent storefront handover

Custom quotes and booking requests arrive in /admin/enquiries. They do not reserve stock or create paid orders. Follow up by phone or WhatsApp. The existing payment routes remain prepaid only. Never enable payment methods without merchant verification and a sandbox purchase.

## Configuration

- Use frontend/.env.example for public settings. Keep credentials in backend secrets only. Supply verified social accounts, email, phone, legal seller details, address and GSTIN if applicable. Supply approved policy copy including dates, fees and eligibility before accepting payment.
- Set VITE_DELIVERY_AREAS only with the full supported PIN list. Example format for staging only is {"400001":{"city":"Mumbai","state":"Maharashtra","estimate":"Test estimate"}}. Empty configuration requires manual confirmation. This is a storefront check, not courier integration. Shipping currently depends on subtotal.
- For artificial jewellery, publish each size as a separate SKU in the same category with a shared size group. Set its price, stock, dimensions and box contents. Use real model and detail photos plus a hosted MP4. Best sellers require a genuine Bestseller tag.
- Route catalogue_failure logs to the hosting alert system. Check Render logs and database availability during an incident. No monitoring destination is configured here.

## Checks and remaining work

Run node --test frontend/store.test.mjs backend/src/utils/paymentSecurity.test.js and npm --prefix frontend run build. Check /, /shop, one /product URL, /cart, /checkout, /policies and /track on staging. Test at 360 and 390 pixels, keyboard and real iOS and Android devices. Capture screenshots and compare slow-network timings. Verify payment cancellation, delayed and duplicate confirmation and one captured test purchase with the provider before enabling payments.

Still pending are custom order history and design file uploads, verified photo reviews, frequently bought together, courier integration, outbound notifications, merchant-approved offers, retention experiments, consent-based tracking, Search Console and full server rendering. Existing middleware serves product metadata to crawlers. No new paid services were provisioned.

Rollback by reverting the storefront commit in Git and redeploying both services. No schema migration is required.
