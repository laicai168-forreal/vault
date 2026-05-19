export type AuthScreenKey = "login" | "register" | "confirm" | "forgot";

export type RegisterMethod = "email" | "phone";

export const phoneCountryCodes = [
  { code: "CA", dialCode: "+1", label: "Canada (+1)" },
  { code: "US", dialCode: "+1", label: "United States (+1)" },
  { code: "AU", dialCode: "+61", label: "Australia (+61)" },
  { code: "CN", dialCode: "+86", label: "China (+86)" },
  { code: "FR", dialCode: "+33", label: "France (+33)" },
  { code: "DE", dialCode: "+49", label: "Germany (+49)" },
  { code: "HK", dialCode: "+852", label: "Hong Kong (+852)" },
  { code: "IN", dialCode: "+91", label: "India (+91)" },
  { code: "IE", dialCode: "+353", label: "Ireland (+353)" },
  { code: "IT", dialCode: "+39", label: "Italy (+39)" },
  { code: "JP", dialCode: "+81", label: "Japan (+81)" },
  { code: "KR", dialCode: "+82", label: "Korea (+82)" },
  { code: "MX", dialCode: "+52", label: "Mexico (+52)" },
  { code: "NL", dialCode: "+31", label: "Netherlands (+31)" },
  { code: "NZ", dialCode: "+64", label: "New Zealand (+64)" },
  { code: "PH", dialCode: "+63", label: "Philippines (+63)" },
  { code: "SG", dialCode: "+65", label: "Singapore (+65)" },
  { code: "ZA", dialCode: "+27", label: "South Africa (+27)" },
  { code: "ES", dialCode: "+34", label: "Spain (+34)" },
  { code: "SE", dialCode: "+46", label: "Sweden (+46)" },
  { code: "CH", dialCode: "+41", label: "Switzerland (+41)" },
  { code: "TW", dialCode: "+886", label: "Taiwan (+886)" },
  { code: "AE", dialCode: "+971", label: "United Arab Emirates (+971)" },
  { code: "GB", dialCode: "+44", label: "United Kingdom (+44)" },
];

export const authScreenContent: Record<
  AuthScreenKey,
  { title: string; copy: string }
> = {
  login: {
    title: "Login",
    copy: "Sign in to access your collection, showroom, messages, and marketplace.",
  },
  register: {
    title: "Create Account",
    copy: "Register with either email or phone number, then add the other contact method later in your account.",
  },
  confirm: {
    title: "Confirm Registration",
    copy: "Enter the verification code sent to the email or phone number you used to register.",
  },
  forgot: {
    title: "Forgot Password",
    copy: "Request a reset code, then set a new password once the code arrives.",
  },
};
