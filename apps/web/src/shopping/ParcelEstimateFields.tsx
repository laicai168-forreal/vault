import {nonNegativeMeasurement} from './parcelInput';
import {ShippingParcel} from '../api/commerceApi';
export type Units={weight:'g'|'kg';dimension:'cm'|'m'};
export type Values=Record<keyof ShippingParcel,string>;
export function convertParcel(values:Values,units:Units):ShippingParcel|null{
 if(!Object.values(values).some(Boolean))return null;
 const result={} as ShippingParcel;
 for(const key of ['weightGrams','lengthCm','widthCm','heightCm'] as const){
  if(!/^\d+(\.\d{1,3})?$/.test(values[key]))throw new Error('Enter all four positive parcel measurements, or leave all blank.');
  const value=Number(values[key])*(key==='weightGrams'?(units.weight==='kg'?1000:1):(units.dimension==='m'?100:1));
  const rounded=Math.round(value);if(Math.abs(value-rounded)>0.00001||rounded<1||rounded>(key==='weightGrams'?30000:150))throw new Error('Use whole grams/centimetres after conversion: up to 30 kg and 1.5 m per side.');result[key]=rounded;
 }return result;
}
export default function ParcelEstimateFields({values,onChange,units,onUnits,disabled}:{values:Values;onChange:(v:Values)=>void;units:Units;onUnits:(u:Units)=>void;disabled:boolean}){
 function changeUnit(next:Units){const converted={...values};for(const key of Object.keys(values) as Array<keyof Values>){if(!values[key])continue;const ratio=key==='weightGrams'?(units.weight==='kg'?1000:1)/(next.weight==='kg'?1000:1):(units.dimension==='m'?100:1)/(next.dimension==='m'?100:1);converted[key]=String(Number((Number(values[key])*ratio).toFixed(3)));}onChange(converted);onUnits(next);}
 return <fieldset><legend>Parcel estimate (optional)</legend><p>Estimate the complete packed bundle. This does not buy a label.</p><div className="parcel-unit-row"><label>Weight unit (optional)<select value={units.weight} disabled={disabled} onChange={e=>changeUnit({...units,weight:e.target.value as 'g'|'kg'})}><option value="g">Grams (g)</option><option value="kg">Kilograms (kg)</option></select></label><label>Dimension unit (optional)<select value={units.dimension} disabled={disabled} onChange={e=>changeUnit({...units,dimension:e.target.value as 'cm'|'m'})}><option value="cm">Centimetres (cm)</option><option value="m">Metres (m)</option></select></label></div>{(['weightGrams','lengthCm','widthCm','heightCm'] as const).map((key,i)=><label key={key}>{['Estimated packed weight','Estimated parcel length','Estimated parcel width','Estimated parcel height'][i]} ({i===0?units.weight:units.dimension}) <span className="field-optional">(optional)</span><input type="number" min="0.001" step="any" disabled={disabled} value={values[key]} onChange={e=>onChange({...values,[key]:nonNegativeMeasurement(e.target.value)})}/></label>)}</fieldset>;
}
