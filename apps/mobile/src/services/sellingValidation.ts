export const CONDITIONS = [
  "NEW",
  "LIKE NEW",
  "ONLY OPENED",
  "USED",
  "FOR PARTS",
] as const;
export const PROVINCES = [
  { value: "AB", label: "Alberta" },
  { value: "BC", label: "British Columbia" },
  { value: "MB", label: "Manitoba" },
  { value: "NB", label: "New Brunswick" },
  { value: "NL", label: "Newfoundland and Labrador" },
  { value: "NS", label: "Nova Scotia" },
  { value: "NT", label: "Northwest Territories" },
  { value: "NU", label: "Nunavut" },
  { value: "ON", label: "Ontario" },
  { value: "PE", label: "Prince Edward Island" },
  { value: "QC", label: "Quebec" },
  { value: "SK", label: "Saskatchewan" },
  { value: "YT", label: "Yukon" },
] as const;
const prefixes: Record<string, string> = {
  AB: "T",
  BC: "V",
  MB: "R",
  NB: "E",
  NL: "A",
  NS: "B",
  NT: "X",
  NU: "X",
  ON: "KLMNP",
  PE: "C",
  QC: "GHJ",
  SK: "S",
  YT: "Y",
};
export function normalizePostal(value: string) {
  const code = value.replace(/\s/g, "").toUpperCase();
  return code.length > 3 ? code.slice(0, 3) + " " + code.slice(3) : code;
}
export function postalError(value: string, province: string) {
  const code = value.replace(/\s/g, "").toUpperCase();
  if (
    !/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z]\d$/.test(code)
  )
    return "Enter a valid Canadian postal code, such as V6B 1A1.";
  if (!prefixes[province] || !prefixes[province].includes(code[0]))
    return "The postal code does not match the selected province or territory.";
  return "";
}
export function priceCents(value: string): number | null {
  if (!/^(0|[1-9]\d{0,6})(\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents > 0 && cents <= 999999999 ? cents : null;
}
export function sellingError(form: {
  title: string;
  description: string;
  price: string;
  condition: string;
  postalCode: string;
  province: string;
  shippingSupported: boolean;
  pickupSupported: boolean;
  imageCount: number;
}) {
  if (!form.title.trim()) return "Give your item a title.";
  if (!form.description.trim())
    return "Describe the item and any wear or flaws.";
  if (priceCents(form.price) === null)
    return "Enter a price above zero with no more than two decimal places.";
  if (!form.condition) return "Choose the item condition.";
  if (!form.shippingSupported && !form.pickupSupported)
    return "Allow shipping, local meetup, or both.";
  const originError = postalError(form.postalCode, form.province);
  if (originError) return originError;
  if (form.imageCount < 1 || form.imageCount > 10)
    return "Add between 1 and 10 photos of this item.";
  return "";
}
