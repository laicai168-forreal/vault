import areas from './data/canadianPostalAreas.json';
import {ShowroomSellingDetails} from '../types/Showroom';
/** Public location uses only the first three postal characters, never the full code. */
export function listingLocation(details?:ShowroomSellingDetails|null):string {
 if(!details)return 'Ask seller for location';
 const location=details.location?.trim()||'';
 const legacyPostal=/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z](?:\s?\d[ABCEGHJ-NPRSTV-Z]\d)?$/i.test(location);
 const prefix=(details.postal_prefix||details.postal_code||details.postalCode||(legacyPostal?location:'')).replace(/\s/g,'').slice(0,3).toUpperCase();
 const area=(areas as Record<string,string[]>)[prefix];
 const matched=area&&(!details.province||area[1]===details.province)?area:null;
 const place=(!legacyPostal&&location)||matched?.[0];
 return [place,details.province||matched?.[1],prefix].filter(Boolean).join(' · ')||'Ask seller for location';
}
