import { toAsciiDigits } from './i18n';

export const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isValidBdPhone(phone: string): boolean {
  return BD_PHONE_REGEX.test(toAsciiDigits(phone).trim());
}

export function validateRegisterFields(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  }
  if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!isValidBdPhone(input.phone)) {
    errors.phone = 'Enter a valid 11-digit BD phone number (01XXXXXXXXX).';
  }
  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateFoodFields(input: {
  name: string;
  originalPrice: number;
  minPrice: number;
  quantity: number;
  closingTime: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Food name must be at least 2 characters.';
  }
  if (!Number.isFinite(input.originalPrice) || input.originalPrice <= 0) {
    errors.originalPrice = 'Original price must be greater than 0.';
  }
  if (!Number.isFinite(input.minPrice) || input.minPrice <= 0) {
    errors.minPrice = 'Minimum price must be greater than 0.';
  } else if (input.minPrice > input.originalPrice) {
    errors.minPrice = 'Minimum price cannot exceed original price.';
  }
  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    errors.quantity = 'Quantity must be at least 1.';
  }
  const closingMs = new Date(input.closingTime).getTime();
  if (Number.isNaN(closingMs) || closingMs <= Date.now()) {
    errors.closingTime = 'Closing time must be in the future.';
  }
  return errors;
}
