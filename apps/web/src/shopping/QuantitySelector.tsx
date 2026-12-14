import {useEffect,useState} from 'react';
import {getShowroomPost} from '../api/showroomApi';
import {ShowroomPost} from '../types/Showroom';
export function availableUnits(post:ShowroomPost){const details=post.selling_details;return Math.max(0,details?.availableQuantity??details?.quantity??1);}
export default function QuantitySelector({post,value,onChange,onFresh,onChecking}:{post:ShowroomPost;value:number;onChange:(quantity:number)=>void;onFresh:(post:ShowroomPost)=>void;onChecking?:(checking:boolean)=>void}){
 const [input,setInput]=useState(String(value)),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const maximum=availableUnits(post);
 useEffect(()=>setInput(String(value)),[value]);
 useEffect(()=>{if(maximum>0&&value>maximum){onChange(maximum);setNotice(`Only ${maximum} available. Quantity adjusted.`);}},[maximum,value,onChange]);
 async function check(next:number){
  if(busy)return;
  if(!Number.isSafeInteger(next)||next<1){setInput(String(value));setNotice('Use a positive whole number.');return;}
  setBusy(true);onChecking?.(true);setNotice('');
  try{const fresh=await getShowroomPost(post.id),max=availableUnits(fresh);onFresh(fresh);
   if(max<1){setNotice('No units are available right now.');setInput(String(value));return;}
   const selected=Math.min(max,next);onChange(selected);setInput(String(selected));if(selected!==next)setNotice(`Only ${max} available. Quantity adjusted.`);
  }catch{setNotice('Could not check current stock. Please try again.');setInput(String(value));}
  finally{setBusy(false);onChecking?.(false);}
 }
 return <div className="listing-quantity"><label>Quantity <span className="quantity-controls"><button type="button" aria-label={`Decrease quantity for ${post.title}`} disabled={busy||value<=1||maximum<1} onClick={()=>void check(value-1)}>−</button><input aria-label={`Quantity for ${post.title}`} type="text" inputMode="numeric" pattern="[0-9]+" value={input} disabled={busy||maximum<1} onChange={event=>setInput(event.target.value)} onBlur={()=>{if(input!==String(value))void check(/^\d+$/.test(input)?Number(input):NaN);}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();void check(/^\d+$/.test(input)?Number(input):NaN);}}}/><button type="button" aria-label={`Increase quantity for ${post.title}`} disabled={busy||maximum<1||value>=maximum} onClick={()=>void check(value+1)}>+</button></span></label><span className="shopping-muted">{busy?'Checking stock…':`${maximum} available`}</span>{notice&&<span role="status">{notice}</span>}</div>;
}
