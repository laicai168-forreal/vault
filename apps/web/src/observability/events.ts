import { getBearerAuthHeaders } from '../api/authHeaders';
import { apiConfig } from '../api/config';
export type EventKind = 'list_view'|'detail_view'|'cart_click'|'chat_open'|'error';
let fallbackSession = '';
let errorWindow = 0, errorCount = 0;
export function sessionId(): string {
    try {
        let id = sessionStorage.getItem('garajoy.session.v1');
        if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('garajoy.session.v1', id); }
        return id;
    } catch { return fallbackSession || (fallbackSession = crypto.randomUUID()); }
}
export function safeText(value: string, limit = 600): string {
    return value.replace(/\b(?:sk|rk|pk)_(?:live|test)_\w+|\bwhsec_\w+/g, '[credential]')
        .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, '[token]')
        .replace(/Bearer\s+[\w.\-]+/gi, '[authorization]')
        .replace(/(password|secret|token|authorization|cookie|api[_-]?key|client_secret)\s*[=:]\s*[^\s,;]+/gi, '$1=[redacted]')
        .replace(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/g, '[email]')
        .replace(/(https?:\/\/[^\s?]+)\?[^\s]*/g, '$1?[redacted]').slice(0, limit);
}
export function trackEvent(kind: EventKind, message = '', stack = '') {
    // Production only. This endpoint is first-party and cannot interrupt an action.
    if (window.location.hostname !== 'garajoy.com' && window.location.hostname !== 'www.garajoy.com') return;
    if (kind === 'error') {
        const minute = Math.floor(Date.now()/60000);
        if (minute !== errorWindow) {errorWindow = minute; errorCount = 0;}
        if (++errorCount > 10) return;
    }
    try {
        const headers:Record<string,string>={'Content-Type':'application/json'};
        const token=getBearerAuthHeaders().Authorization; if(token)headers.Authorization=token;
        void fetch(`${apiConfig.userApiBaseUrl}/observability/events`, {
            method:'POST', keepalive:true, headers,
            body:JSON.stringify({id:crypto.randomUUID(),session_id:sessionId(),kind,path:window.location.pathname.slice(0,240),message:safeText(message),stack:safeText(stack,8000)})
        }).catch(()=>{});
    } catch { /* Observations must not break the app. */ }
}
