/** Keep parcel entry non-negative; server validation still enforces positive limits. */
export function nonNegativeMeasurement(value:string):string {
 return value.trim().startsWith('-') || (value!=='' && Number(value)<0) ? '0' : value;
}
