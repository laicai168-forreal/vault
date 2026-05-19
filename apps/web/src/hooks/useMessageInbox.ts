import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";

import { listDirectConversations } from "../api/userApi";
import { MESSAGING_SOCKET_EVENT } from "../constants/messaging";
import { RootState } from "../store/store";
import { DirectConversationListItem } from "../types/User";

type UseMessageInboxOptions = {
    enabled?: boolean;
};

type RefreshInboxOptions = {
    silent?: boolean;
};

export const useMessageInbox = (options?: UseMessageInboxOptions) => {
    const { isAuthenticated } = useSelector((state: RootState) => state.auth);
    const enabled = options?.enabled ?? true;
    const [items, setItems] = useState<DirectConversationListItem[]>([]);
    const [totalUnreadCount, setTotalUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const refresh = useCallback(async (refreshOptions?: RefreshInboxOptions) => {
        if (!enabled || !isAuthenticated) {
            setItems([]);
            setTotalUnreadCount(0);
            return;
        }

        const silent = refreshOptions?.silent ?? false;
        if (!silent) {
            setLoading(true);
        }

        try {
            const response = await listDirectConversations();
            setItems(response.items || []);
            setTotalUnreadCount(response.totalUnreadCount || 0);
            setError(null);
        } catch (loadError: any) {
            setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load conversations.");
        } finally {
            if (!silent) {
                setLoading(false);
            }
        }
    }, [enabled, isAuthenticated]);

    useEffect(() => {
        if (!enabled || !isAuthenticated) {
            setItems([]);
            setTotalUnreadCount(0);
            return;
        }

        refresh();
    }, [enabled, isAuthenticated, refresh]);

    useEffect(() => {
        if (!enabled || !isAuthenticated) return;

        const handleMessageEvent = (event: Event) => {
            const customEvent = event as CustomEvent<{ type?: string; partnerUserId?: string; conversationId?: string }>;
            if (customEvent.detail?.type === "conversation.read" && (customEvent.detail?.conversationId || customEvent.detail?.partnerUserId)) {
                let clearedUnreadCount = 0;
                setItems((currentItems) => currentItems.map((item) => {
                    const matchesConversation = customEvent.detail?.conversationId
                        ? item.conversationId === customEvent.detail.conversationId
                        : item.partnerUserId === customEvent.detail?.partnerUserId;
                    if (matchesConversation) {
                        clearedUnreadCount = item.unreadCount || 0;
                        return { ...item, unreadCount: 0 };
                    }
                    return item;
                }));
                setTotalUnreadCount((currentTotal) => {
                    return Math.max(0, currentTotal - clearedUnreadCount);
                });
                return;
            }

            refresh({ silent: true });
        };

        window.addEventListener(MESSAGING_SOCKET_EVENT, handleMessageEvent as EventListener);
        return () => {
            window.removeEventListener(MESSAGING_SOCKET_EVENT, handleMessageEvent as EventListener);
        };
    }, [enabled, isAuthenticated, refresh]);

    useEffect(() => {
        if (!enabled || !isAuthenticated) return;

        const handleReturn = () => {
            if (document.visibilityState === "visible") {
                refresh({ silent: true });
            }
        };

        window.addEventListener("focus", handleReturn);
        document.addEventListener("visibilitychange", handleReturn);
        return () => {
            window.removeEventListener("focus", handleReturn);
            document.removeEventListener("visibilitychange", handleReturn);
        };
    }, [enabled, isAuthenticated, refresh]);

    return {
        items,
        totalUnreadCount,
        loading,
        error,
        refresh,
    };
};

export default useMessageInbox;
