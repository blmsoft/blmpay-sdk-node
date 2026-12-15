# BLMPay Node.js SDK

> **API v2 required:** The API v1 migration deadline was **10 December 2026 at 23:59 EAT**. Use a v2 key and HMAC secret for all integrations.

Official Node.js SDK for BLMPay API v2. Node.js 18+.

## Install from GitHub

```bash
npm install github:blmsoft/blmpay-sdk-node
```

The package name is `@blmsoft/blmpay`.

## API v2 quick start

Create an API v2 key in BLMPay and store the public key as `BLMPAY_API_KEY`, the HMAC secret as `BLMPAY_API_SECRET`, and the approved HTTPS URL as `BLMPAY_INTEGRATION_ORIGIN` in your backend environment.

```js
import BlmPay from '@blmsoft/blmpay';

const blmpay = new BlmPay({
  apiKey: process.env.BLMPAY_API_KEY,
  hmacSecret: process.env.BLMPAY_API_SECRET,
  integrationOrigin: process.env.BLMPAY_INTEGRATION_ORIGIN
});

const balance = await blmpay.getBalance();
```

API v2 signs every request using HMAC-SHA256 with a timestamp, unique nonce and SHA-256 body hash. The SDK generates these values automatically.

## Domain-bound API keys

Domain restriction remains enabled as an additional security layer. Set `integrationOrigin` to the same HTTPS integration URL configured on the key:

```http
X-BLMPay-Origin: https://example.com
```

A mismatch can return `403 integration_domain_not_allowed`; a missing origin on a restricted key can return `403 integration_origin_required`.

## Legacy API v1 migration

The `apiVersion: 'v1'` option remains for source compatibility only. Do not use it to integrate with BLMPay. Without an explicit version, the SDK selects v2 and requires the HMAC secret.

## API v2 signing

The SDK signs:

```text
METHOD
REQUEST_TARGET
TIMESTAMP
NONCE
SHA256(RAW_BODY)
```

and sends:

```http
Authorization: BLMPay-HMAC <PUBLIC_API_KEY>
X-BLMPay-Timestamp: <unix-seconds>
X-BLMPay-Nonce: <unique-value>
X-BLMPay-Signature: <lowercase-hmac-sha256>
X-BLMPay-Origin: <approved-HTTPS-integration-URL>
```

## Test locally

Run `node --test` from the SDK checkout. The request test uses a stubbed transport, without contacting BLMPay.

## API coverage

Payments, balance, payment links, invoices, payouts, payout fee quotes, supported banks, recipient name lookup, webhooks and USDT.

## Security

Keep both the public API key and HMAC secret on a trusted backend. Never expose merchant credentials in browser JavaScript, APK/IPA, mobile apps or source control. Pass a unique, nonblank `Idempotency-Key` for each new payment, payout or USDT withdrawal quote. When retrying an identical request, reuse that key.

OpenAPI: https://github.com/blmsoft/blmpay-openapi  
MCP: https://github.com/blmsoft/blmpay-mcp

MIT License. Powered by BLMSoft.

## Static and Dynamic Outbound IP (API v2)

Choose Static Outbound IP for a fixed server IP, or Dynamic Outbound IP for serverless backends such as Supabase Edge Functions and Lovable integrations. Dynamic access must be enabled by BLMPay administration and individually approved by a Super Admin. It requires an approved HTTPS integration origin and HMAC credentials. Confirm the exact scopes approved for your key in the BLMPay dashboard. In particular, do not assume a Dynamic IP key includes USDT access. Dynamic IP keys cannot be used for payouts, recipient lookup, USDT withdrawals or account-wide webhook changes. Withdraw funds through the BLMPay dashboard. Never put the HMAC secret in frontend code, an APK or IPA. The API server enforces these restrictions; an SDK cannot grant additional scopes.

Send Authorization: BLMPay-HMAC <public_key> and the timestamp, nonce, signature and configured X-BLMPay-Origin headers over HTTPS. Do not follow redirects for signed requests: sign the exact transmitted path, query and raw UTF-8 body. If hmac_required occurs despite sending Authorization, check reverse proxy / Apache / PHP header forwarding; never switch to Bearer or disable TLS verification to work around it.
