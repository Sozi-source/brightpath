"use client";

import { useEffect } from "react";

type OptInStyle =
  | "CENTER_DIALOG"
  | "BOTTOM_RIGHT_DIALOG"
  | "BOTTOM_LEFT_DIALOG"
  | "TOP_RIGHT_DIALOG"
  | "TOP_LEFT_DIALOG"
  | "BOTTOM_TRAY";

interface GoogleCustomerReviewsOptInProps {
  orderId: string;
  email: string;
  deliveryCountry?: string;
  estimatedDeliveryDate?: string;
  paidAt?: string | null;
  optInStyle?: OptInStyle;
}

function formatKenyaIsoDate(isoDate?: string | null): string {
  const date = isoDate ? new Date(isoDate) : new Date();
  const validDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(validDate);
}

declare global {
  interface Window {
    renderOptIn?: () => void;
    gapi?: {
      load: (moduleName: string, callback: () => void) => void;
      surveyoptin?: {
        render: (config: {
          merchant_id: number;
          order_id: string;
          email: string;
          delivery_country: string;
          estimated_delivery_date: string;
          opt_in_style?: OptInStyle;
        }) => void;
      };
    };
  }
}

const PLATFORM_SCRIPT_SRC = "https://apis.google.com/js/platform.js?onload=renderOptIn";
const DEFAULT_GOOGLE_MERCHANT_ID = "5947683145";

/**
 * Loads the Google Customer Reviews survey opt-in module on order confirmation pages.
 * Uses NEXT_PUBLIC_GOOGLE_MERCHANT_ID when provided, falling back to the store's Google Merchant ID.
 */
export function GoogleCustomerReviewsOptIn({
  orderId,
  email,
  deliveryCountry = "KE",
  estimatedDeliveryDate,
  paidAt,
  optInStyle = "CENTER_DIALOG",
}: GoogleCustomerReviewsOptInProps) {
  useEffect(() => {
    const merchantId = Number(
      process.env.NEXT_PUBLIC_GOOGLE_MERCHANT_ID?.trim() || DEFAULT_GOOGLE_MERCHANT_ID
    );
    const trimmedOrderId = orderId.trim();
    const trimmedEmail = email.trim();
    const country = deliveryCountry.trim().toUpperCase();
    const deliveryDate = (estimatedDeliveryDate ?? formatKenyaIsoDate(paidAt)).trim();

    if (
      !Number.isInteger(merchantId) ||
      merchantId <= 0 ||
      !trimmedOrderId ||
      !trimmedEmail.includes("@") ||
      !/^[A-Z]{2}$/.test(country) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)
    ) {
      return;
    }

    const storageKey = `gcr_survey_optin:${trimmedOrderId}`;
    try {
      if (window.sessionStorage.getItem(storageKey)) {
        return;
      }
    } catch {
      // Ignore restricted sessionStorage environments
    }

    let cancelled = false;

    const renderSurvey = () => {
      if (cancelled || !window.gapi?.load) return;
      window.gapi.load("surveyoptin", () => {
        if (cancelled || !window.gapi?.surveyoptin?.render) return;
        try {
          window.sessionStorage.setItem(storageKey, "1");
        } catch {
          // Ignore storage write errors
        }
        window.gapi.surveyoptin.render({
          merchant_id: merchantId,
          order_id: trimmedOrderId,
          email: trimmedEmail,
          delivery_country: country,
          estimated_delivery_date: deliveryDate,
          opt_in_style: optInStyle,
        });
      });
    };

    window.renderOptIn = renderSurvey;

    if (window.gapi?.load) {
      renderSurvey();
    } else if (!document.querySelector('script[data-google-customer-reviews="platform"]')) {
      const script = document.createElement("script");
      script.src = PLATFORM_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.dataset.googleCustomerReviews = "platform";
      document.body.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [deliveryCountry, email, estimatedDeliveryDate, optInStyle, orderId, paidAt]);

  return null;
}
