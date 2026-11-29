const COUNTRY_DIAL_CODES: Record<string, string> = {
  NG: "234",
  GH: "233",
  KE: "254",
  ZA: "27",
  GB: "44",
  US: "1",
  CA: "1",
  IN: "91",
  AE: "971",
};

function stripNonDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function normalizeRegistrationPhone(
  phoneNumber: string,
  countryCode: string,
): string {
  const digits = stripNonDigits(phoneNumber);
  if (!digits) return phoneNumber;

  const dialCode = COUNTRY_DIAL_CODES[countryCode];
  if (!dialCode) return phoneNumber;

  const internationalPrefix = "+" + dialCode;
  if (digits.startsWith(dialCode) && digits.length > dialCode.length) {
    return "+" + digits;
  }

  if (digits.startsWith("0")) {
    return "+" + dialCode + digits.slice(1);
  }

  return "+" + dialCode + digits;
}
