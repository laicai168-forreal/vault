import {useCallback, useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import axios from 'axios';
import {RootState} from '../store/store';
import {apiConfig} from '../api/config';
import {applyAuthInterceptors} from '../api/applyAuthInterceptors';
import './Dashboard.scss';
const api=axios.create({baseURL:apiConfig.userApiBaseUrl});applyAuthInterceptors(api);
type Bucket={bucket:string;kind?:string;count:number};
type ErrorRow={id:string;created_at:string;source:string;session_id:string|null;user_id:string|null;request_id:string|null;path:string;status:number|null;message:string;stack:string};
type Data={days:number;timezone:string;from_time:string;until_time:string;tracking_started_at:string|null;totals:Record<string,number>;total_users:number;hourly:Bucket[];registrations:Bucket[];errors:ErrorRow[];error_count:number;offset:number;limit:number;retention_days:number};
const zone='America/Vancouver';
const stamp=(value:string)=>new Date(value).toLocaleString('en-CA',{timeZone:zone});
function dayKey(date:Date) {return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);}
export function chartPoints(data:Data,kind:string,daily=false):{label:string;value:number}[] {
    const start=new Date(data.from_time), end=new Date(data.until_time), hours:{label:string;value:number;day:string}[]=[];
    const map=new Map<string,number>();
    data.hourly.filter(row=>row.kind===kind).forEach(row=>{const key=new Date(row.bucket).toISOString();map.set(key,(map.get(key)||0)+row.count);});
    for(let date=new Date(start);date<=end;date=new Date(date.getTime()+3600000)) hours.push({label:date.toISOString(),value:map.get(date.toISOString())||0,day:dayKey(date)});
    if(!daily)return hours;
    const days=new Map<string,number>();hours.forEach(row=>days.set(row.day,(days.get(row.day)||0)+row.value));
    if(kind==='registrations')data.registrations.forEach(row=>{if(days.has(row.bucket.slice(0,10)))days.set(row.bucket.slice(0,10),row.count);});
    return [...days].map(([label,value])=>({label,value}));
}
function Chart({title,points,daily=false}:{title:string;points:{label:string;value:number}[];daily?:boolean}) {
    const max=Math.max(1,...points.map(row=>row.value)), width=720, height=150, step=width/Math.max(1,points.length);
    return <section className="observation-chart"><h2>{title}</h2><span className="chart-max">{max}</span>
        <svg viewBox={`0 0 ${width} ${height+5}`} role="img" aria-label={`${title}. ${points.reduce((sum,row)=>sum+row.value,0)} total. Hover over a bar for its count.`}>
            <line x1="0" y1={height} x2={width} y2={height} stroke="currentColor" opacity=".2"/>
            {points.map((row,index)=><rect key={row.label} x={index*step+.5} y={height-height*row.value/max} width={Math.max(.5,step-1)} height={height*row.value/max} rx={step>8?2:0}><title>{daily?row.label:stamp(row.label)} · {row.value}</title></rect>)}
        </svg><div className="chart-range"><span>{points.length?(daily?points[0].label:stamp(points[0].label)):''}</span><span>{points.length?(daily?points[points.length-1].label:stamp(points[points.length-1].label)):''}</span></div>
    </section>;
}
export default function AdminDashboard() {
    const isAdmin=useSelector((state:RootState)=>state.user.currentUser?.role==='admin');
    const [days,setDays]=useState(7),[offset,setOffset]=useState(0),[data,setData]=useState<Data|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
    const load=useCallback(async(signal?:AbortSignal)=>{if(!isAdmin)return;setLoading(true);setError('');try{const response=await api.get('/admin/observability',{params:{days,offset},signal});if(!signal?.aborted)setData(response.data);}catch(e){if(!signal?.aborted)setError('Could not load production observations. Please retry.');}finally{if(!signal?.aborted)setLoading(false);}},[days,offset,isAdmin]);
    useEffect(()=>{const controller=new AbortController();void load(controller.signal);return()=>controller.abort();},[load]);
    if(!isAdmin)return <section className="observations-page"><h1>Production dashboard</h1><p>Admin access is required.</p></section>;
    return <section className="observations-page"><header><div><h1>Production dashboard</h1><p>Garajoy · {zone} · first-party observations</p></div><div className="observation-controls"><label>Period<select className="garajoy-select" value={days} onChange={event=>{setDays(Number(event.target.value));setOffset(0);}}><option value={1}>Last 24 hours</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select></label><button className="shop-button secondary" disabled={loading} onClick={()=>void load()}>{loading?'Refreshing…':'Refresh'}</button></div></header>
    {error&&<p role="alert">{error}</p>}
    {!data&&loading&&<p role="status">Loading production observations…</p>}
    {data&&<><p className="observations-note">Browser visits and interactions start with this deployment; they exclude localhost and are approximate, not unique visitors. Chat opens count entering a conversation, not messages or polling. Registered users come from Garajoy’s user database. Events are retained for {data.retention_days} days.</p><p className="observations-note">Updated {stamp(data.until_time)}{data.tracking_started_at?` · First retained event ${stamp(data.tracking_started_at)}`:' · No events recorded yet.'}</p>
    <div className="observation-stats">{[['List visits',data.totals.list_view||0],['Detail visits',data.totals.detail_view||0],['Registered users · total',data.total_users],['New users · period',data.registrations.reduce((sum,row)=>sum+row.count,0)],['Add to cart clicks',data.totals.cart_click||0],['Chat opens · experimental',data.totals.chat_open||0],['Errors',data.error_count]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="observation-charts"><Chart title="List page visits · hourly" points={chartPoints(data,'list_view')}/><Chart title="Item detail visits · hourly" points={chartPoints(data,'detail_view')}/><Chart title="New registered users · daily" points={chartPoints(data,'registrations',true)} daily/><Chart title="Add to cart clicks · hourly" points={chartPoints(data,'cart_click')}/><Chart title="Chat opens · daily · experimental" points={chartPoints(data,'chat_open',true)} daily/><Chart title="Errors · hourly" points={chartPoints(data,'error')}/></div>
    <section className="observation-errors"><h2>Errors and diagnostic logs</h2><p>API errors include HTTP 4xx/5xx. Browser errors include uncaught exceptions, rejected promises and network failures. Traces appear when available; handled HTTP errors may have no stack. No request bodies or URL query strings are collected.</p>{data.errors.length?data.errors.map(row=><details key={row.id}><summary><time>{stamp(row.created_at)}</time> <span className="error-origin">{row.source}{row.status?` · ${row.status}`:''}</span> <strong>{row.message||'Error'}</strong></summary><dl><dt>Path</dt><dd>{row.path}</dd><dt>Session ID</dt><dd>{row.session_id||'Not available (non-browser request)'}</dd><dt>User ID</dt><dd>{row.user_id||'Guest / not authenticated'}</dd><dt>Request ID</dt><dd>{row.request_id||row.id}</dd></dl><pre>{row.stack||'No stack trace for this handled error.'}</pre></details>):<p>No errors in this period.</p>}<nav aria-label="Error log pages"><button className="shop-button secondary" disabled={!offset||loading} onClick={()=>setOffset(value=>Math.max(0,value-50))}>Previous</button><span>{data.error_count?`${offset+1}–${Math.min(offset+50,data.error_count)} of ${data.error_count}`:'0 errors'}</span><button className="shop-button secondary" disabled={offset+50>=data.error_count||loading} onClick={()=>setOffset(value=>value+50)}>Next</button></nav></section>
    </>}
    </section>;
}
