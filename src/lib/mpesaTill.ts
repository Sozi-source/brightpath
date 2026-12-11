import crypto from "crypto";

export interface PublicTillConfig {
  tillNumber: string;
  tillName: string;
  isConfigured: boolean;
  darajaEnabled: boolean;
  missingDarajaConfig: string[];
}

export interface TillUnlockRequest {
  code: string;
  phone: string;
  amount_kes: number;
  status: "pending" | "approved" | "rejected";
  submitted_at: string;
  checkout_request_id?: string;
}

function cleanEnv(value: string | undefined): string {
  return (value || "").trim().replace(/^["']+|["']+$/g, "").trim();
}

export function getPublicTillConfig(): PublicTillConfig {
  const tillNumber = cleanEnv(
    process.env.NEXT_PUBLIC_MPESA_TILL_NUMBER || process.env.MPESA_TILL_NUMBER
  );
  const tillName =
    cleanEnv(process.env.NEXT_PUBLIC_MPESA_TILL_NAME || process.env.MPESA_TILL_NAME) ||
    "BrightPath TVET Hub";

  const consumerKey = cleanEnv(process.env.MPESA_CONSUMER_KEY);
  const consumerSecret = cleanEnv(process.env.MPESA_CONSUMER_SECRET);
  const storeNumber = cleanEnv(process.env.MPESA_STORE_NUMBER || process.env.MPESA_SHORTCODE);
  const passkey = cleanEnv(process.env.MPESA_PASSKEY);

  const missingDarajaConfig = [
    [consumerKey, "MPESA_CONSUMER_KEY"],
    [consumerSecret, "MPESA_CONSUMER_SECRET"],
    [storeNumber, "MPESA_STORE_NUMBER"],
    [passkey, "MPESA_PASSKEY"],
  ]
    .filter(([value]) => !value)
    .map(([, name]) => name);

  const darajaEnabled = Boolean(
    tillNumber && consumerKey && consumerSecret && storeNumber && passkey
  );

  return {
    tillNumber,
    tillName,
    isConfigured: Boolean(tillNumber),
    darajaEnabled,
    missingDarajaConfig,
  };
}

/**
 * Normalizes Kenyan mobile numbers (07..., 01..., +254..., 254...) to 2547XXXXXXXX / 2541XXXXXXXX.
 */
export function normalizeKenyanPhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  if (/^254[71]\d{8}$/.test(digits)) return digits;
  if (/^0[71]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^[71]\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

/**
 * Validates and uppercases an M-Pesa confirmation receipt code (e.g. UA42XYZ890).
 */
export function normalizeMpesaReceiptCode(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^[A-Z0-9]{8,14}$/.test(cleaned)) return null;
  if (!/[A-Z]/.test(cleaned) || !/\d/.test(cleaned)) return null;
  return cleaned;
}

export function formatTillOrderReference(code: string, index = 0): string {
  return index === 0 ? `TILL-${code}` : `TILL-${code}-${index + 1}`;
}

export function parseTillReceiptFromReference(reference: string): string | null {
  const m = reference.match(/^TILL-([A-Z0-9]{8,14})(?:-\d+)?$/);
  return m ? m[1] : null;
}

function getDarajaBaseUrl(): string {
  const env = cleanEnv(process.env.MPESA_ENV).toLowerCase();
  return env === "production" || env === "live"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

function getDarajaTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  // East Africa Time (UTC+3) timestamp YYYYMMDDHHmmss
  const eat = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return [
    eat.getUTCFullYear(),
    pad(eat.getUTCMonth() + 1),
    pad(eat.getUTCDate()),
    pad(eat.getUTCHours()),
    pad(eat.getUTCMinutes()),
    pad(eat.getUTCSeconds()),
  ].join("");
}

async function getDarajaAccessToken(): Promise<string> {
  const consumerKey = cleanEnv(process.env.MPESA_CONSUMER_KEY);
  const consumerSecret = cleanEnv(process.env.MPESA_CONSUMER_SECRET);
  if (!consumerKey || !consumerSecret) {
    throw new Error("Safaricom Daraja credentials are not configured.");
  }
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
  const res = await fetch(
    `${getDarajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: { Authorization: `Basic ${auth}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    }
  );
  const data = (await res.json().catch(() => null)) as { access_token?: string; errorMessage?: string } | null;
  if (!res.ok || !data?.access_token) {
    throw new Error(data?.errorMessage || "Failed to authenticate with Safaricom Daraja.");
  }
  return data.access_token;
}

export async function initiateDarajaTillStkPush(params: {
  phone254: string;
  amountKes: number;
  accountReference: string;
  description: string;
  callbackUrl: string;
}): Promise<{
  checkoutRequestId: string;
  merchantRequestId: string;
  customerMessage: string;
}> {
  const { tillNumber, darajaEnabled } = getPublicTillConfig();
  if (!darajaEnabled) {
    throw new Error("Direct Daraja STK Push is not configured. Pay directly to the Buy Goods Till and submit your M-Pesa code.");
  }

  const storeNumber = cleanEnv(process.env.MPESA_STORE_NUMBER || process.env.MPESA_SHORTCODE);
  const passkey = cleanEnv(process.env.MPESA_PASSKEY);
  const timestamp = getDarajaTimestamp();
  const password = Buffer.from(`${storeNumber}${passkey}${timestamp}`).toString("base64");
  const token = await getDarajaAccessToken();

  const res = await fetch(`${getDarajaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: storeNumber,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerBuyGoodsOnline",
      Amount: Math.max(1, Math.round(params.amountKes)),
      PartyA: params.phone254,
      PartyB: tillNumber,
      PhoneNumber: params.phone254,
      CallBackURL: params.callbackUrl,
      AccountReference: params.accountReference.slice(0, 12),
      TransactionDesc: params.description.slice(0, 13),
    }),
    signal: AbortSignal.timeout(20000),
  });

  const json = (await res.json().catch(() => null)) as {
    ResponseCode?: string;
    ResponseDescription?: string;
    CheckoutRequestID?: string;
    MerchantRequestID?: string;
    CustomerMessage?: string;
    errorMessage?: string;
  } | null;

  if (!res.ok || json?.ResponseCode !== "0" || !json?.CheckoutRequestID) {
    throw new Error(
      json?.errorMessage || json?.ResponseDescription || "Could not send M-Pesa STK prompt."
    );
  }

  return {
    checkoutRequestId: json.CheckoutRequestID,
    merchantRequestId: json.MerchantRequestID || "",
    customerMessage: json.CustomerMessage || "Check your phone to enter your M-Pesa PIN.",
  };
}

function getExpectedCallbackSecret(): string | null {
  const explicit = cleanEnv(process.env.MPESA_CALLBACK_SECRET);
  if (explicit) return explicit;

  const consumerSecret = cleanEnv(process.env.MPESA_CONSUMER_SECRET);
  const passkey = cleanEnv(process.env.MPESA_PASSKEY);
  if (!consumerSecret || !passkey) return null;

  return crypto
    .createHmac("sha256", `${consumerSecret}:${passkey}`)
    .update("brightpath-daraja-callback")
    .digest("hex");
}

/**
 * Appends a server-verified callback token to the Daraja CallBackURL unless already present.
 */
export function buildDarajaCallbackUrl(baseCallbackUrl: string): string {
  const token = getExpectedCallbackSecret();
  if (!token) return baseCallbackUrl;
  try {
    const url = new URL(baseCallbackUrl);
    if (!url.searchParams.has("token")) {
      url.searchParams.set("token", token);
    }
    return url.toString();
  } catch {
    return baseCallbackUrl;
  }
}

/**
 * Timing-safe check for the Daraja callback query token.
 * Returns { valid, configured } where configured indicates whether a secret exists.
 */
export function verifyDarajaCallbackToken(providedToken: string | null): {
  valid: boolean;
  explicitlyRequired: boolean;
} {
  const explicit = cleanEnv(process.env.MPESA_CALLBACK_SECRET);
  const expected = getExpectedCallbackSecret();
  if (!expected || !providedToken) {
    return { valid: false, explicitlyRequired: Boolean(explicit) };
  }

  const expectedBuf = Buffer.from(expected, "utf-8");
  const providedBuf = Buffer.from(providedToken.trim(), "utf-8");
  if (expectedBuf.length !== providedBuf.length) {
    return { valid: false, explicitlyRequired: Boolean(explicit) };
  }

  return {
    valid: crypto.timingSafeEqual(expectedBuf, providedBuf),
    explicitlyRequired: Boolean(explicit),
  };
}

export interface DarajaStkQueryResult {
  settled: boolean;
  success: boolean;
  resultCode?: string;
  resultDesc?: string;
}

/**
 * Queries Safaricom Daraja STK Push Query API directly to verify whether an
 * STK transaction is still pending, succeeded, or failed/cancelled.
 */
export async function queryDarajaStkPushStatus(
  checkoutRequestId: string
): Promise<DarajaStkQueryResult> {
  const { darajaEnabled } = getPublicTillConfig();
  if (!darajaEnabled || !checkoutRequestId) {
    return { settled: false, success: false };
  }

  const storeNumber = cleanEnv(process.env.MPESA_STORE_NUMBER || process.env.MPESA_SHORTCODE);
  const passkey = cleanEnv(process.env.MPESA_PASSKEY);
  const timestamp = getDarajaTimestamp();
  const password = Buffer.from(`${storeNumber}${passkey}${timestamp}`).toString("base64");

  try {
    const token = await getDarajaAccessToken();
    const res = await fetch(`${getDarajaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        BusinessShortCode: storeNumber,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const json = (await res.json().catch(() => null)) as {
      ResponseCode?: string;
      ResultCode?: string | number;
      ResultDesc?: string;
      errorCode?: string;
      errorMessage?: string;
    } | null;

    if (!json) {
      return { settled: false, success: false };
    }

    // Daraja returns errorCode 500.001.1001 ("The transaction is being processed") while waiting for PIN
    if (json.errorCode === "500.001.1001" || json.ResultCode === undefined || json.ResultCode === null) {
      return { settled: false, success: false, resultDesc: json.errorMessage || json.ResultDesc };
    }

    const resultCode = String(json.ResultCode).trim();
    if (resultCode === "4999") {
      return { settled: false, success: false, resultCode, resultDesc: json.ResultDesc };
    }

    return {
      settled: true,
      success: resultCode === "0",
      resultCode,
      resultDesc: json.ResultDesc,
    };
  } catch {
    return { settled: false, success: false };
  }
}
