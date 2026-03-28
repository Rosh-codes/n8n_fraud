export const WEBHOOK_URL =
  import.meta.env.VITE_N8N_WEBHOOK_URL ??
  "http://localhost:5678/webhook-test/bank-transfer-check";

export const DEFAULT_UI = {
  title: "Mans konts",
  userInitials: "VU",
  labels: {
    senderName: "Maksataja vards",
    senderAccount: "Maksataja konta numurs",
    senderEmail: "Maksataja e-pasts (neobligati)",
    recipientName: "Sanemeja nosaukums",
    recipientAccount: "Konta numurs",
    reference: "Maksajuma merkis",
    amount: "Maksajuma summa"
  },
  placeholders: {
    senderName: "Vards Uzvards",
    senderAccount: "LV00BANK0000000000000",
    senderEmail: "vards@example.com",
    recipientName: "Vards Uzvards",
    recipientAccount: "LV00BANK0000000000000",
    reference: "Rina nr. 123",
    amount: "2.50"
  },
  defaults: {
    amount: "2.50",
    currency: "EUR",
    bankName: "Swedbank",
    availableBalance: "656.17",
    fee: "0.16"
  },
  links: {
    feeMore: "Vairak"
  },
  actions: {
    submit: "Nosutit",
    analyze: "Parbauda...",
    slideToConfirm: "Slide to confirm"
  }
};

export const DEFAULT_DECISIONS = {
  warn: {
    icon: "CAUTION",
    title: "Caution Advised",
    message: "This transaction shows unusual patterns.",
    factorsHeading: "Risk factors detected:",
    actions: {
      primary: "I Understand, Proceed",
      secondary: "Cancel Transaction"
    }
  },
  friction: {
    icon: "VERIFICATION",
    title: "Additional Verification Required",
    message: "For your security, this transaction requires extra confirmation.",
    factorsHeading: "Why this is happening:",
    checkboxLabel: "I understand the risks and want to proceed",
    actions: {
      primary: "Confirm Transaction",
      secondary: "Cancel"
    },
    delaySeconds: 30
  },
  block: {
    icon: "BLOCKED",
    title: "Transaction Blocked",
    message: "This transaction was blocked due to high fraud risk.",
    factorsHeading: "Reasons for blocking:",
    referenceLabel: "Reference Number",
    actions: {
      primary: "Close"
    }
  },
  success: {
    icon: "SUCCESS",
    title: "Payment Sent",
    messagePrefix: "Your payment of",
    messageSuffix: "has been sent successfully.",
    actions: {
      primary: "Send Another Payment"
    }
  }
};

export const INITIAL_FORM_VALUES = {
  senderName: "",
  senderAccount: "",
  senderEmail: "",
  recipientName: "",
  recipientAccount: "",
  reference: "",
  currency: DEFAULT_UI.defaults.currency,
  amount: DEFAULT_UI.defaults.amount
};
