// Generic IBAN format check for international transfers.
const IBAN_REGEX = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateIBAN(iban) {
  if (!iban) {
    return { valid: false, message: "Account number is required" };
  }

  const cleaned = iban.toUpperCase().replaceAll(/\s/g, "");

  if (!IBAN_REGEX.test(cleaned)) {
    return {
      valid: false,
      message: "Invalid IBAN format (example: LV84BANK0000000000000)"
    };
  }

  return { valid: true, message: "" };
}

export function validateRecipientName(name) {
  if (!name) {
    return { valid: false, message: "Recipient name is required" };
  }

  const trimmed = name.trim();

  if (trimmed.length < 3) {
    return { valid: false, message: "Name must be at least 3 characters" };
  }

  // Allow letters (Latin and Cyrillic), spaces, hyphens, apostrophes
  if (!/^[a-zA-ZāčēģīķļņšūžĀČĒĢĪĶĻŅŠŪŽ\s\-']+$/.test(trimmed)) {
    return { valid: false, message: "Name contains invalid characters" };
  }

  return { valid: true, message: "" };
}

export function validateAmount(amount) {
  if (!amount) {
    return { valid: false, message: "Amount is required" };
  }

  const parsed = Number.parseFloat(amount);

  if (Number.isNaN(parsed) || parsed <= 0) {
    return { valid: false, message: "Amount must be greater than 0" };
  }

  if (parsed > 99999.99) {
    return { valid: false, message: "Amount exceeds maximum limit" };
  }

  return { valid: true, message: "" };
}

export function validateEmail(email) {
  if (!email) {
    return { valid: true, message: "" };
  }

  const trimmed = email.trim();
  if (!EMAIL_REGEX.test(trimmed)) {
    return { valid: false, message: "Invalid email format" };
  }

  return { valid: true, message: "" };
}
