import { CanadaDestination } from "../api/commerceApi";
import {useEffect,useRef,useState} from 'react';
import {postalError,normalizePostal} from './canadianPostal';

const provinces = [
    ["AB", "Alberta"], ["BC", "British Columbia"], ["MB", "Manitoba"], ["NB", "New Brunswick"],
    ["NL", "Newfoundland and Labrador"], ["NS", "Nova Scotia"], ["NT", "Northwest Territories"],
    ["NU", "Nunavut"], ["ON", "Ontario"], ["PE", "Prince Edward Island"], ["QC", "Quebec"],
    ["SK", "Saskatchewan"], ["YT", "Yukon"],
];

export default function CanadaDestinationFields({ value, onChange, origin = false, disabled = false, shipping = false, required = true }: {
    value: CanadaDestination; onChange: (value: CanadaDestination) => void; origin?: boolean; disabled?: boolean; shipping?: boolean; required?:boolean;
}) {
    const input=useRef<HTMLInputElement>(null);const [touched,setTouched]=useState(false);
    const error=postalError(value.postalCode,value.province);
    useEffect(()=>{input.current?.setCustomValidity(value.postalCode?error:'');},[error,value.postalCode]);
    return <fieldset className="canada-destination" disabled={disabled}>
        <legend>{origin ? "Ships from Canada" : "Destination in Canada"}</legend>
        <label>Province or territory
            <select required={required} value={value.province} onChange={event => onChange({ ...value, province: event.target.value })}>
                <option value="">Choose province or territory</option>
                {provinces.map(([code, name]) => <option key={code} value={code} disabled={!origin && shipping && ['MB','SK'].includes(code)}>{name}{!origin && shipping && ['MB','SK'].includes(code)?' · shipping unavailable in beta':''}</option>)}
            </select>
        </label>
        <label>{origin ? "Origin postal code" : "Postal code"}
            <input ref={input} required={required} autoComplete={origin ? "off" : "postal-code"} maxLength={7} placeholder="A1A 1A1" aria-invalid={touched&&!!error} onBlur={()=>{setTouched(true);onChange({...value,postalCode:normalizePostal(value.postalCode)});}}
                value={value.postalCode} onChange={event => onChange({ ...value, postalCode: event.target.value.toUpperCase() })} />
        </label>
        {touched&&value.postalCode&&error&&<p role="alert" className="field-error">{error}</p>}
        {!origin && shipping && <p className="shopping-muted">Shipping to Manitoba and Saskatchewan is unavailable during the beta.</p>}
    </fieldset>;
}
