import { useEffect, useMemo, useRef, useState } from "react";
import FormField from "./components/FormField";
import DecisionModal from "./components/DecisionModal";
import SlideToConfirm from "./components/SlideToConfirm";
import {
  validateAmount,
  validateEmail,
  validateIBAN,
  validateRecipientName
} from "./utils/validators";
import {
  DEFAULT_DECISIONS,
  DEFAULT_UI,
  INITIAL_FORM_VALUES,
  WEBHOOK_URL
} from "./config";

const VERDICT_TO_MODE = {
  APPROVED: "success",
  CAUTION: "warn",
  WARNING: "friction",
  BLOCKED: "block"
};

function formatAmount(amount, currency) {
  return `${currency} ${Number.parseFloat(amount || "0").toFixed(2)}`;
}

function getDeviceType() {
  return /Mobile|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "web";
}

function formatRiskFlag(flag) {
  if (!flag || typeof flag !== "string") {
    return "Unknown risk signal";
  }
  return flag
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

async function resolvePublicIp() {
  const sources = ["https://api64.ipify.org?format=json", "https://api.ipify.org?format=json"];

  for (const url of sources) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        continue;
      }
      const payload = await response.json();
      if (payload?.ip) {
        return payload.ip;
      }
    } catch {
      // Try the next source.
    }
  }

  throw new Error("Unable to resolve sender IP");
}

function resolveGeoLocation() {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation is not supported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
      },
      (error) => {
        reject(new Error(error.message || "Unable to resolve geolocation"));
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 300000
      }
    );
  });
}

export default function App() {
  const [formValues, setFormValues] = useState(INITIAL_FORM_VALUES);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalMode, setModalMode] = useState(null);
  const [modalData, setModalData] = useState(null);
  const [riskFactors, setRiskFactors] = useState([]);
  const [countdown, setCountdown] = useState(DEFAULT_DECISIONS.friction.delaySeconds);
  const [confirmationChecked, setConfirmationChecked] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [senderIp, setSenderIp] = useState("");
  const [ipStatus, setIpStatus] = useState("idle");
  const [geoLocation, setGeoLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState("idle");
  const [errors, setErrors] = useState({
    senderName: "",
    senderAccount: "",
    senderEmail: "",
    recipientName: "",
    recipientAccount: "",
    amount: ""
  });

  const tracking = useRef({
    sessionStartTime: Date.now(),
    pasteDetected: false,
    hesitationScore: 0,
    appSwitches: 0,
    keyPressTimes: [],
    lastActivity: Date.now(),
    typingSpeed: 150
  });

  const closeModal = () => {
    setModalMode(null);
    setModalData(null);
    setRiskFactors([]);
    setCountdown(DEFAULT_DECISIONS.friction.delaySeconds);
    setConfirmationChecked(false);
    setReferenceNumber("");
  };

  const collectSenderContext = async () => {
    setIpStatus("loading");
    setLocationStatus("loading");

    try {
      const ip = await resolvePublicIp();
      setSenderIp(ip);
      setIpStatus("ready");
    } catch {
      setSenderIp("");
      setIpStatus("error");
    }

    try {
      const location = await resolveGeoLocation();
      setGeoLocation(location);
      setLocationStatus("ready");
    } catch {
      setGeoLocation(null);
      setLocationStatus("error");
    }
  };

  useEffect(() => {
    collectSenderContext();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        tracking.current.appSwitches += 1;
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    const intervalId = globalThis.setInterval(() => {
      const now = Date.now();
      if (now - tracking.current.lastActivity > 5000) {
        tracking.current.hesitationScore = Math.min(
          tracking.current.hesitationScore + 0.1,
          1
        );
      }
      tracking.current.lastActivity = now;
    }, 1000);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      globalThis.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (modalMode !== "friction") {
      return undefined;
    }

    if (countdown <= 0) {
      return undefined;
    }

    const intervalId = globalThis.setInterval(() => {
      setCountdown((current) => (current > 0 ? current - 1 : 0));
    }, 1000);

    return () => {
      globalThis.clearInterval(intervalId);
    };
  }, [modalMode, countdown]);

  const activeModalContent = useMemo(() => {
    if (!modalMode) {
      return null;
    }
    return modalData?.intervention ?? DEFAULT_DECISIONS[modalMode];
  }, [modalData, modalMode]);

  const onFieldChange = (field) => (event) => {
    const value = event.target.value;

    setFormValues((current) => ({
      ...current,
      [field]: value
    }));

    if (field === "senderName" || field === "recipientName") {
      const validation = validateRecipientName(value);
      setErrors((current) => ({
        ...current,
        [field]: validation.valid ? "" : validation.message
      }));
    } else if (field === "senderAccount" || field === "recipientAccount") {
      const validation = validateIBAN(value);
      setErrors((current) => ({
        ...current,
        [field]: validation.valid ? "" : validation.message
      }));
    } else if (field === "senderEmail") {
      const validation = validateEmail(value);
      setErrors((current) => ({
        ...current,
        senderEmail: validation.valid ? "" : validation.message
      }));
    }
  };

  const onAmountChange = (event) => {
    const nextValue = event.target.value;
    const normalized = nextValue.replace(",", ".");
    if (/^\d*(\.\d{0,2})?$/.test(normalized)) {
      setFormValues((current) => ({
        ...current,
        amount: normalized
      }));

      const validation = validateAmount(normalized);
      setErrors((current) => ({
        ...current,
        amount: validation.valid ? "" : validation.message
      }));
    }
  };

  const onKeyDown = () => {
    const now = Date.now();
    const pressTimes = tracking.current.keyPressTimes;

    if (pressTimes.length > 0) {
      const diff = now - pressTimes[pressTimes.length - 1];
      if (diff < 2000) {
        pressTimes.push(now);
      }
    } else {
      pressTimes.push(now);
    }

    if (pressTimes.length >= 2) {
      const totalSeconds = (pressTimes[pressTimes.length - 1] - pressTimes[0]) / 1000;
      if (totalSeconds > 0) {
        tracking.current.typingSpeed = Math.round((pressTimes.length / totalSeconds) * 60);
      }
    }

    tracking.current.lastActivity = now;
  };

  const onPaste = () => {
    tracking.current.pasteDetected = true;
  };

  const submitTransfer = async (event) => {
    event?.preventDefault?.();

    if (
      !formValues.senderName ||
      !formValues.senderAccount ||
      !formValues.recipientName ||
      !formValues.recipientAccount
    ) {
      return;
    }

    if (!Number.parseFloat(formValues.amount)) {
      return;
    }

    if (!senderIp) {
      setIpStatus("error");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      sender_iban: formValues.senderAccount,
      recipient_iban: formValues.recipientAccount,
      amount: formValues.amount,
      currency: formValues.currency,
      sender_name: formValues.senderName,
      recipient_name: formValues.recipientName,
      sender_ip: senderIp,
      sender_email: formValues.senderEmail,
      reference: formValues.reference,
      device_context: {
        device_type: getDeviceType(),
        typing_speed: tracking.current.typingSpeed,
        session_duration: (Date.now() - tracking.current.sessionStartTime) / 1000,
        paste_detected: tracking.current.pasteDetected,
        hesitation_score: tracking.current.hesitationScore,
        app_switches: tracking.current.appSwitches,
        location: geoLocation
      }
    };

    try {
      const response = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const result = await response.json();
      const verdict = String(result?.verdict ?? "APPROVED").toUpperCase();
      const mode = VERDICT_TO_MODE[verdict] ?? "success";
      const rawFlags = Array.isArray(result?.risk_flags) ? result.risk_flags : [];

      setModalMode(mode);
      setModalData({
        ...result,
        intervention: {
          ...(DEFAULT_DECISIONS[mode] ?? DEFAULT_DECISIONS.success),
          message: result?.message ?? DEFAULT_DECISIONS[mode]?.message
        }
      });
      setRiskFactors(rawFlags.map(formatRiskFlag));
      setReferenceNumber(result?.transfer_id ?? result?.intervention?.referenceNumber ?? "FRAUD-000000");
      setCountdown(DEFAULT_DECISIONS.friction.delaySeconds);
      setConfirmationChecked(false);
    } catch (error) {
      console.error("Transfer request failed", error);
      setModalMode("warn");
      setModalData({
        intervention: {
          ...DEFAULT_DECISIONS.warn,
          title: "Unable to process transfer",
          message: "Please try again in a moment."
        },
        riskFactors: ["Network error or webhook is unavailable"]
      });
      setRiskFactors(["Network error or webhook is unavailable"]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrimaryModalAction = () => {
    if (modalMode === "warn" || modalMode === "friction") {
      setModalMode("success");
      setModalData({
        intervention: DEFAULT_DECISIONS.success
      });
      setRiskFactors([]);
      return;
    }

    if (modalMode === "success") {
      setFormValues(INITIAL_FORM_VALUES);
      tracking.current = {
        sessionStartTime: Date.now(),
        pasteDetected: false,
        hesitationScore: 0,
        appSwitches: 0,
        keyPressTimes: [],
        lastActivity: Date.now(),
        typingSpeed: 150
      };
    }

    closeModal();
  };

  const transferAmount = formatAmount(formValues.amount, formValues.currency);
  const canSubmit =
    formValues.senderName.trim().length > 0 &&
    formValues.senderAccount.trim().length > 0 &&
    formValues.recipientName.trim().length > 0 &&
    formValues.recipientAccount.trim().length > 0 &&
    Number.parseFloat(formValues.amount) > 0 &&
    Boolean(senderIp) &&
    !errors.senderName &&
    !errors.senderAccount &&
    !errors.senderEmail &&
    !errors.recipientName &&
    !errors.recipientAccount &&
    !errors.amount;

  return (
    <main className="app-shell">
      <div className="phone-frame">
        <section className="transfer-card">
          <header className="transfer-header">
            <button type="button" className="icon-button" aria-label="Close transfer form">
              ×
            </button>
            <h1>{DEFAULT_UI.title}</h1>
            <div className="avatar">{DEFAULT_UI.userInitials}</div>
          </header>

          <form className="transfer-form" onSubmit={submitTransfer}>
            <FormField
              id="senderName"
              label={DEFAULT_UI.labels.senderName}
              placeholder={DEFAULT_UI.placeholders.senderName}
              value={formValues.senderName}
              required
              onChange={onFieldChange("senderName")}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              error={errors.senderName}
            />

            <FormField
              id="senderAccount"
              label={DEFAULT_UI.labels.senderAccount}
              placeholder={DEFAULT_UI.placeholders.senderAccount}
              value={formValues.senderAccount}
              required
              onChange={onFieldChange("senderAccount")}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              error={errors.senderAccount}
            />

            <FormField
              id="senderEmail"
              label={DEFAULT_UI.labels.senderEmail}
              placeholder={DEFAULT_UI.placeholders.senderEmail}
              value={formValues.senderEmail}
              onChange={onFieldChange("senderEmail")}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              error={errors.senderEmail}
              type="email"
            />

            <FormField
              id="recipientName"
              label={DEFAULT_UI.labels.recipientName}
              placeholder={DEFAULT_UI.placeholders.recipientName}
              value={formValues.recipientName}
              required
              onChange={onFieldChange("recipientName")}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              error={errors.recipientName}
            />

            <FormField
              id="recipientAccount"
              label={DEFAULT_UI.labels.recipientAccount}
              placeholder={DEFAULT_UI.placeholders.recipientAccount}
              value={formValues.recipientAccount}
              required
              onChange={onFieldChange("recipientAccount")}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              error={errors.recipientAccount}
            />

            <section className="amount-section">
              <div>
                <label className="amount-label" htmlFor="paymentAmount">
                  {DEFAULT_UI.labels.amount}
                </label>
                <input
                  id="paymentAmount"
                  className="amount-input"
                  placeholder={DEFAULT_UI.placeholders.amount}
                  value={formValues.amount}
                  inputMode="decimal"
                  onChange={onAmountChange}
                  onKeyDown={onKeyDown}
                  onPaste={onPaste}
                />
                <p className="bank-caption">{DEFAULT_UI.defaults.bankName}</p>
              </div>
              <select
                className="currency-select"
                value={formValues.currency}
                onChange={onFieldChange("currency")}
                aria-label="Currency"
              >
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
                <option value="CHF">CHF</option>
              </select>
            </section>

            <p className="balance-caption">
              Pieejamais atlikums {DEFAULT_UI.defaults.availableBalance} {DEFAULT_UI.defaults.currency}
            </p>

            <FormField
              id="reference"
              label={DEFAULT_UI.labels.reference}
              placeholder={DEFAULT_UI.placeholders.reference}
              value={formValues.reference}
              onChange={onFieldChange("reference")}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
            />

            <section className="device-context-box" aria-live="polite">
              <p className="device-context-row">
                <strong>Sender IP:</strong>{" "}
                {ipStatus === "loading" && "Detecting..."}
                {ipStatus === "ready" && senderIp}
                {ipStatus === "error" && "Unavailable"}
              </p>
              <p className="device-context-row">
                <strong>Sender location:</strong>{" "}
                {locationStatus === "loading" && "Detecting..."}
                {locationStatus === "ready" && geoLocation
                  ? `${geoLocation.latitude.toFixed(4)}, ${geoLocation.longitude.toFixed(4)}`
                  : "Not shared"}
              </p>
              {(ipStatus === "error" || locationStatus === "error") && (
                <button type="button" className="retry-button" onClick={collectSenderContext}>
                  Retry device detection
                </button>
              )}
            </section>

            <div className="fee-row">
              <span>
                Komisija: {DEFAULT_UI.defaults.fee} {DEFAULT_UI.defaults.currency}
              </span>
              <button type="button" className="link-button">
                {DEFAULT_UI.links.feeMore}
              </button>
            </div>

            <SlideToConfirm
              label={DEFAULT_UI.actions.slideToConfirm}
              loadingLabel={DEFAULT_UI.actions.analyze}
              disabled={!canSubmit}
              loading={isSubmitting}
              onComplete={submitTransfer}
            />
          </form>
        </section>
      </div>

      <DecisionModal
        mode={modalMode}
        content={activeModalContent}
        factors={riskFactors}
        amount={transferAmount}
        riskScore={typeof modalData?.final_score === "number" ? modalData.final_score : null}
        verdict={modalData?.verdict ?? ""}
        countdown={countdown}
        confirmationChecked={confirmationChecked}
        referenceNumber={referenceNumber}
        onClose={closeModal}
        onPrimary={handlePrimaryModalAction}
        onToggleConfirmation={setConfirmationChecked}
      />
    </main>
  );
}
