import { useCallback, useEffect, useRef } from "react";
import { useSelector } from "react-redux";

import { createMessageSocketTicket } from "../api/userApi";
import {
    MESSAGING_SOCKET_EVENT,
    MESSAGING_SOCKET_INACTIVITY_MS,
    MESSAGING_SOCKET_MAX_RETRIES,
    MESSAGING_SOCKET_RETRY_BASE_DELAY_MS,
} from "../constants/messaging";
import { RootState } from "../store/store";

const MessagingSocketBridge = () => {
    const { isAuthenticated } = useSelector((state: RootState) => state.auth);
    const { currentUser } = useSelector((state: RootState) => state.user);
    const socketRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<number | null>(null);
    const inactivityTimeoutRef = useRef<number | null>(null);
    const shouldReconnectRef = useRef(true);
    const shouldStayConnectedRef = useRef(true);
    const reconnectAttemptsRef = useRef(0);
    const socketPausedRef = useRef(false);

    const clearReconnectTimeout = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            window.clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
        }
    }, []);

    const clearInactivityTimeout = useCallback(() => {
        if (inactivityTimeoutRef.current) {
            window.clearTimeout(inactivityTimeoutRef.current);
            inactivityTimeoutRef.current = null;
        }
    }, []);

    const closeSocket = useCallback(() => {
        socketRef.current?.close();
        socketRef.current = null;
    }, []);

    const scheduleInactivityTimeout = useCallback(() => {
        clearInactivityTimeout();
        inactivityTimeoutRef.current = window.setTimeout(() => {
            shouldStayConnectedRef.current = false;
            clearReconnectTimeout();
            closeSocket();
        }, MESSAGING_SOCKET_INACTIVITY_MS);
    }, [clearInactivityTimeout, clearReconnectTimeout, closeSocket]);

    const markUserActive = useCallback(() => {
        shouldStayConnectedRef.current = true;
        scheduleInactivityTimeout();
    }, [scheduleInactivityTimeout]);

    useEffect(() => {
        if (!isAuthenticated || !currentUser?.id) {
            shouldReconnectRef.current = false;
            shouldStayConnectedRef.current = false;
            clearReconnectTimeout();
            clearInactivityTimeout();
            closeSocket();
            return;
        }

        shouldReconnectRef.current = true;
        shouldStayConnectedRef.current = true;
        reconnectAttemptsRef.current = 0;
        socketPausedRef.current = false;
        markUserActive();

        const pauseSocket = (reason: string, error?: unknown) => {
            shouldReconnectRef.current = false;
            socketPausedRef.current = true;
            clearReconnectTimeout();
            closeSocket();
            console.error("[messaging] websocket paused", {
                reason,
                error,
            });
        };

        const scheduleReconnect = () => {
            if (!shouldReconnectRef.current || !shouldStayConnectedRef.current || socketPausedRef.current) {
                return;
            }

            reconnectAttemptsRef.current += 1;
            if (reconnectAttemptsRef.current > MESSAGING_SOCKET_MAX_RETRIES) {
                pauseSocket("max_retries_exceeded");
                return;
            }

            const delay = MESSAGING_SOCKET_RETRY_BASE_DELAY_MS * reconnectAttemptsRef.current;
            reconnectTimeoutRef.current = window.setTimeout(connect, delay);
        };

        const connect = async () => {
            if (
                !shouldReconnectRef.current
                || !shouldStayConnectedRef.current
                || socketPausedRef.current
                || socketRef.current
            ) {
                return;
            }

            try {
                const ticket = await createMessageSocketTicket();
                const socket = new WebSocket(`${ticket.websocketUrl}?ticket=${encodeURIComponent(ticket.ticket)}`);
                socketRef.current = socket;

                socket.onopen = () => {
                    reconnectAttemptsRef.current = 0;
                    markUserActive();
                };

                socket.onmessage = (event) => {
                    try {
                        const detail = JSON.parse(event.data);
                        window.dispatchEvent(new CustomEvent(MESSAGING_SOCKET_EVENT, { detail }));
                        markUserActive();
                    } catch {
                        // ignore malformed payloads
                    }
                };

                socket.onclose = () => {
                    socketRef.current = null;
                    if (!shouldReconnectRef.current || !shouldStayConnectedRef.current || socketPausedRef.current) return;
                    scheduleReconnect();
                };
            } catch {
                socketRef.current = null;
                if (!shouldReconnectRef.current || !shouldStayConnectedRef.current || socketPausedRef.current) return;
                scheduleReconnect();
            }
        };

        const restorePresence = () => {
            if (socketPausedRef.current) return;
            const wasDisconnectedForInactivity = !shouldStayConnectedRef.current;
            markUserActive();
            if (wasDisconnectedForInactivity && !socketRef.current) {
                clearReconnectTimeout();
                connect();
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                restorePresence();
            }
        };

        const activityEvents: Array<keyof WindowEventMap> = ["focus", "click", "keydown", "mousemove", "scroll", "touchstart"];

        connect();
        document.addEventListener("visibilitychange", handleVisibilityChange);
        activityEvents.forEach((eventName) => {
            window.addEventListener(eventName, restorePresence, { passive: true });
        });

        return () => {
            shouldReconnectRef.current = false;
            shouldStayConnectedRef.current = false;
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            activityEvents.forEach((eventName) => {
                window.removeEventListener(eventName, restorePresence);
            });
            clearReconnectTimeout();
            clearInactivityTimeout();
            closeSocket();
        };
    }, [
        clearInactivityTimeout,
        clearReconnectTimeout,
        closeSocket,
        currentUser?.id,
        isAuthenticated,
        markUserActive,
    ]);

    return null;
};

export default MessagingSocketBridge;
