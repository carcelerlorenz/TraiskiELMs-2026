// Philippine mobile numbers. Forms show a fixed +63 and keep the 10 digits
// after it ("9171234567"); the server saves 09171234567.

// Any common form (09171234567, +63 917 123 4567, 639171234567) as the
// 10 digits after +63, or as many digits as were typed so far.
export function localMobile(value) {
  let digits = String(value ?? "").replace(/\D/g, "");
  if (digits.startsWith("63") && digits.length > 10) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

// Empty (optional) or a complete mobile number.
export const meetsPhoneRule = (digits) => !digits || /^9\d{9}$/.test(digits);

// For the server: "+639171234567", or "" when empty.
export const toMobile = (digits) => (digits ? `+63${digits}` : "");

// For display: "+63 917 123 4567".
export function formatMobile(value) {
  const digits = localMobile(value);
  return /^9\d{9}$/.test(digits) ? `+63 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}` : String(value ?? "");
}
