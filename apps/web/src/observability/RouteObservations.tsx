import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { trackEvent } from './events';
export default function RouteObservations() {
    const location = useLocation(), last = useRef('');
    const params = new URLSearchParams(location.search);
    const conversation = location.pathname === '/messages' ? (params.get('conversationId') || params.get('orderId') || [params.get('userId'),params.get('showroomPostId')].filter(Boolean).join(':')) : '';
    const key = location.pathname + ':' + conversation;
    useEffect(() => {
        if (last.current === key) return;
        last.current = key;
        if (['/marketplace','/showroom'].includes(location.pathname)) trackEvent('list_view');
        else if (/^\/(marketplace|showroom)\/[0-9a-f-]{36}$/i.test(location.pathname)) trackEvent('detail_view');
        else if (location.pathname === '/messages' && conversation) trackEvent('chat_open');
    }, [key, location.pathname, conversation]);
    useEffect(() => {
        const error = (event: ErrorEvent) => trackEvent('error', event.message, event.error?.stack || '');
        const rejection = (event: PromiseRejectionEvent) => {
            // API responses are logged on the server. Avoid serializing arbitrary rejected objects.
            if (event.reason?.isAxiosError && event.reason?.response) return;
            trackEvent('error', event.reason instanceof Error ? event.reason.message : 'Unhandled promise rejection', event.reason instanceof Error ? event.reason.stack || '' : '');
        };
        window.addEventListener('error',error); window.addEventListener('unhandledrejection',rejection);
        return () => {window.removeEventListener('error',error);window.removeEventListener('unhandledrejection',rejection);};
    }, []);
    return null;
}
