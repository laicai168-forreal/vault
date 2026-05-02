import "./MessageCenter.scss";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";

import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import { getDirectConversation, getPublicUserProfile, markDirectConversationRead, sendDirectMessage } from "../../../api/userApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CInfoBlock from "../../../components/common/CInfoBlock";
import CInput from "../../../components/common/CInput";
import { MESSAGING_SOCKET_EVENT } from "../../../constants/messaging";
import useMessageInbox from "../../../hooks/useMessageInbox";
import { useAuthAction } from "../../../hooks/useAuthAction";
import { RootState } from "../../../store/store";
import { DirectConversationListItem, DirectConversationResponse } from "../../../types/User";

const THREAD_PAGE_SIZE = 30;
const MAX_MESSAGE_LENGTH = 500;

const MessageCenter = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { currentUser } = useSelector((state: RootState) => state.user);
    const [selectedConversation, setSelectedConversation] = useState<DirectConversationResponse | null>(null);
    const [loadingThread, setLoadingThread] = useState(false);
    const [sending, setSending] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [messageText, setMessageText] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [draftConversationItem, setDraftConversationItem] = useState<DirectConversationListItem | null>(null);
    const threadContainerRef = useRef<HTMLDivElement | null>(null);
    const composerInputRef = useRef<HTMLTextAreaElement | null>(null);
    const shouldStickToBottomRef = useRef(true);
    const prependScrollRestoreRef = useRef<{ previousHeight: number; previousTop: number } | null>(null);
    const pendingInitialScrollRef = useRef(false);
    const lastConversationIdRef = useRef<string | null>(null);
    const {
        items: conversations,
        loading: loadingList,
        error: listError,
        refresh: refreshInbox,
    } = useMessageInbox();

    const selectedUserId = searchParams.get("userId") || "";

    const conversationItems = useMemo(() => {
        if (!draftConversationItem) {
            return conversations;
        }

        const alreadyPresent = conversations.some((item) => item.partnerUserId === draftConversationItem.partnerUserId);
        return alreadyPresent ? conversations : [draftConversationItem, ...conversations];
    }, [conversations, draftConversationItem]);

    const selectedSummary = useMemo(
        () => conversationItems.find((item) => item.partnerUserId === selectedUserId) || null,
        [conversationItems, selectedUserId],
    );

    const markConversationAsRead = useCallback((userId: string, conversationId?: string) => {
        window.dispatchEvent(new CustomEvent(MESSAGING_SOCKET_EVENT, {
            detail: {
                type: "conversation.read",
                partnerUserId: userId,
                conversationId,
            },
        }));
    }, []);

    const loadThread = useCallback(async (
        userId: string,
        options?: {
            markRead?: boolean;
            silent?: boolean;
            before?: string;
            appendOlder?: boolean;
        },
    ) => {
        if (!userId) {
            setSelectedConversation(null);
            return;
        }

        const markRead = options?.markRead ?? false;
        const silent = options?.silent ?? false;
        const before = options?.before;
        const appendOlder = options?.appendOlder ?? false;

        if (!appendOlder) {
            prependScrollRestoreRef.current = null;
            shouldStickToBottomRef.current = true;
            pendingInitialScrollRef.current = true;
        }

        if (appendOlder) {
            setLoadingOlder(true);
        } else if (!silent) {
            setLoadingThread(true);
        }
        setError(null);

        try {
            const response = await getDirectConversation(userId, {
                limit: THREAD_PAGE_SIZE,
                before,
            });
            setSelectedConversation((currentConversation) => {
                if (!appendOlder || !currentConversation) {
                    return response;
                }

                const existingIds = new Set(currentConversation.messages.map((message) => message.id));
                const olderMessages = response.messages.filter((message) => !existingIds.has(message.id));

                return {
                    ...currentConversation,
                    ...response,
                    unreadCount: currentConversation.unreadCount,
                    messages: [...olderMessages, ...currentConversation.messages],
                };
            });
            if (markRead && response.unreadCount > 0) {
                await markDirectConversationRead(userId);
                markConversationAsRead(userId, response.conversationId);
                setSelectedConversation({
                    ...response,
                    unreadCount: 0,
                });
            }
        } catch (loadError: any) {
            setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load this thread.");
        } finally {
            if (appendOlder) {
                setLoadingOlder(false);
            } else if (!silent) {
                setLoadingThread(false);
            }
        }
    }, [markConversationAsRead]);

    useEffect(() => {
        prependScrollRestoreRef.current = null;
        shouldStickToBottomRef.current = true;
        pendingInitialScrollRef.current = true;
        loadThread(selectedUserId, { markRead: true });
    }, [loadThread, selectedUserId]);

    useEffect(() => {
        if (!selectedUserId) return;

        const handleMessageEvent = (event: Event) => {
            const customEvent = event as CustomEvent<{ partnerUserId?: string }>;
            if (customEvent.detail?.partnerUserId === selectedUserId) {
                loadThread(selectedUserId, {
                    silent: true,
                    markRead: document.visibilityState === "visible",
                });
            }
        };

        window.addEventListener(MESSAGING_SOCKET_EVENT, handleMessageEvent as EventListener);
        return () => {
            window.removeEventListener(MESSAGING_SOCKET_EVENT, handleMessageEvent as EventListener);
        };
    }, [loadThread, selectedUserId]);

    useEffect(() => {
        if (!selectedUserId) return;

        const handleReturn = () => {
            if (document.visibilityState === "visible") {
                loadThread(selectedUserId, {
                    silent: true,
                    markRead: true,
                });
            }
        };

        window.addEventListener("focus", handleReturn);
        document.addEventListener("visibilitychange", handleReturn);
        return () => {
            window.removeEventListener("focus", handleReturn);
            document.removeEventListener("visibilitychange", handleReturn);
        };
    }, [loadThread, selectedUserId]);

    useEffect(() => {
        if (selectedUserId || loadingList) return;
        if (conversations.length) {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("userId", conversations[0].partnerUserId);
                return next;
            });
        }
    }, [conversations, loadingList, selectedUserId, setSearchParams]);

    useEffect(() => {
        setError(listError);
    }, [listError]);

    useEffect(() => {
        if (!selectedUserId) {
            setDraftConversationItem(null);
            return;
        }

        const existingConversation = conversations.find((item) => item.partnerUserId === selectedUserId);
        if (existingConversation) {
            setDraftConversationItem(null);
            return;
        }

        let cancelled = false;

        getPublicUserProfile(selectedUserId, { limit: 1, offset: 0 })
            .then((profile) => {
                if (cancelled) return;
                setDraftConversationItem({
                    conversationId: `draft-${selectedUserId}`,
                    partnerUserId: selectedUserId,
                    partner: {
                        id: profile.user?.id || selectedUserId,
                        username: profile.user?.username || "Collector",
                        profileImageUrl: profile.user?.profile_image_url || null,
                        bio: profile.user?.bio || null,
                    },
                    lastMessageAt: null,
                    lastMessagePreview: null,
                    lastMessageSenderId: null,
                    pendingRequest: false,
                    unreadCount: 0,
                    mode: "request_available",
                    isFriend: false,
                    blocking: false,
                    blockedBy: false,
                    canSendMedia: false,
                });
            })
            .catch(() => {
                if (cancelled) return;
                setDraftConversationItem({
                    conversationId: `draft-${selectedUserId}`,
                    partnerUserId: selectedUserId,
                    partner: {
                        id: selectedUserId,
                        username: "Collector",
                        profileImageUrl: null,
                        bio: null,
                    },
                    lastMessageAt: null,
                    lastMessagePreview: null,
                    lastMessageSenderId: null,
                    pendingRequest: false,
                    unreadCount: 0,
                    mode: "request_available",
                    isFriend: false,
                    blocking: false,
                    blockedBy: false,
                    canSendMedia: false,
                });
            });

        return () => {
            cancelled = true;
        };
    }, [conversations, selectedUserId]);

    const handleSelectConversation = (userId: string) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("userId", userId);
            return next;
        });
    };

    const handleSendMessage = useAuthAction(async () => {
        if (!selectedUserId) return;

        const trimmed = messageText.trim();
        if (!trimmed) {
            setError("Message text is required.");
            return;
        }
        if (trimmed.length > MAX_MESSAGE_LENGTH) {
            setError(`Message is too long. Keep it under ${MAX_MESSAGE_LENGTH} characters.`);
            return;
        }

        setSending(true);
        setError(null);

        try {
            const updatedConversation = await sendDirectMessage(selectedUserId, { text: trimmed });
            setSelectedConversation({
                ...updatedConversation,
                unreadCount: 0,
            });
            setDraftConversationItem(null);
            setMessageText("");
            markConversationAsRead(selectedUserId, updatedConversation.conversationId);
            await refreshInbox({ silent: true });
            window.setTimeout(() => {
                composerInputRef.current?.focus();
            }, 0);
        } catch (sendError: any) {
            setError(sendError?.response?.data?.detail || sendError?.message || "Unable to send this message.");
        } finally {
            setSending(false);
        }
    });

    const handleComposerKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (!sending && !loadingThread && selectedConversation?.canSend) {
                handleSendMessage();
            }
        }
    };

    const handleLoadOlderMessages = useCallback(async () => {
        if (!selectedUserId || !selectedConversation?.hasMore || !selectedConversation?.nextCursor || loadingOlder) {
            return;
        }

        const threadContainer = threadContainerRef.current;
        if (threadContainer) {
            prependScrollRestoreRef.current = {
                previousHeight: threadContainer.scrollHeight,
                previousTop: threadContainer.scrollTop,
            };
        }
        shouldStickToBottomRef.current = false;
        await loadThread(selectedUserId, {
            silent: true,
            before: selectedConversation.nextCursor,
            appendOlder: true,
        });
    }, [loadThread, loadingOlder, selectedConversation?.hasMore, selectedConversation?.nextCursor, selectedUserId]);

    const handleThreadScroll = useCallback(() => {
        const threadContainer = threadContainerRef.current;
        if (!threadContainer) return;

        const nearBottom = threadContainer.scrollHeight - threadContainer.scrollTop - threadContainer.clientHeight < 40;
        shouldStickToBottomRef.current = nearBottom;

        if (threadContainer.scrollTop <= 32) {
            handleLoadOlderMessages();
        }
    }, [handleLoadOlderMessages]);

    useEffect(() => {
        const threadContainer = threadContainerRef.current;
        if (!threadContainer) return;

        const conversationChanged = lastConversationIdRef.current !== (selectedConversation?.conversationId || null);
        lastConversationIdRef.current = selectedConversation?.conversationId || null;

        if (prependScrollRestoreRef.current) {
            const { previousHeight, previousTop } = prependScrollRestoreRef.current;
            const nextHeight = threadContainer.scrollHeight;
            threadContainer.scrollTop = previousTop + (nextHeight - previousHeight);
            prependScrollRestoreRef.current = null;
            return;
        }

        if (pendingInitialScrollRef.current || conversationChanged) {
            threadContainer.scrollTop = threadContainer.scrollHeight;
            pendingInitialScrollRef.current = false;
            return;
        }

        if (!shouldStickToBottomRef.current) {
            return;
        }

        threadContainer.scrollTo({
            top: threadContainer.scrollHeight,
            behavior: "smooth",
        });
    }, [selectedConversation?.conversationId, selectedConversation?.messages?.length]);

    return (
        <CContainer className="message-center-page">
            <div className="message-center-header">
                <div>
                    <h1>Messages</h1>
                    <p>Phase 3 inbox view. Request threads stay lightweight here while we prepare realtime and transaction-context messaging.</p>
                </div>
                <CButton theme="outline-primary" onClick={() => navigate("/cars")}>
                    Back to Cars
                </CButton>
            </div>

            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>

            <div className="message-center-shell">
                <aside className="message-center-sidebar">
                    <div className="message-center-sidebar-header">
                        <h2>Conversations</h2>
                    </div>

                    <div className="message-center-list">
                        {loadingList ? (
                            <div className="message-center-empty">Loading conversations...</div>
                        ) : conversationItems.length ? (
                            conversationItems.map((item) => (
                                <button
                                    key={item.conversationId}
                                    type="button"
                                    className={`message-center-list-item ${item.partnerUserId === selectedUserId ? "active" : ""}`}
                                    onClick={() => handleSelectConversation(item.partnerUserId)}
                                >
                                    <div className="message-center-list-avatar">
                                        <CImage
                                            src={item.partner?.profileImageUrl || ""}
                                            defaultImage={defaultAvatar}
                                            alt={item.partner?.username ? `${item.partner.username} profile` : "Collector profile"}
                                            objectFit="cover"
                                        />
                                    </div>
                                    <div className="message-center-list-copy">
                                        <div className="message-center-list-title">
                                            <strong>{item.partner?.username || "Collector"}</strong>
                                            <span>{item.mode === "request_pending" ? "Request" : item.isFriend ? "Friend" : "Direct"}</span>
                                        </div>
                                        <p>{item.lastMessagePreview || "No messages yet."}</p>
                                        {!!item.unreadCount && (
                                            <div className="message-center-list-unread">
                                                {item.unreadCount} new
                                            </div>
                                        )}
                                    </div>
                                </button>
                            ))
                        ) : (
                            <div className="message-center-empty">
                                No conversations yet. Start from a collector profile.
                            </div>
                        )}
                    </div>
                </aside>

                <section className="message-center-thread-panel">
                    {selectedUserId ? (
                        <>
                            <div className="message-center-thread-header">
                                <div className="message-center-thread-partner">
                                    <div className="message-center-thread-avatar">
                                        <CImage
                                            src={selectedSummary?.partner?.profileImageUrl || ""}
                                            defaultImage={defaultAvatar}
                                            alt={selectedSummary?.partner?.username ? `${selectedSummary.partner.username} profile` : "Collector profile"}
                                            objectFit="cover"
                                        />
                                    </div>
                                    <div>
                                        <h2>{selectedSummary?.partner?.username || "Collector"}</h2>
                                        <p>
                                            {selectedConversation?.mode === "request_pending"
                                                ? "Intro request pending"
                                                : selectedConversation?.mode === "friend"
                                                    ? "Friends"
                                                    : selectedConversation?.mode === "direct_unlocked"
                                                        ? "Reply unlocked"
                                                        : selectedConversation?.mode === "blocked_by"
                                                            ? "Blocked you"
                                                            : selectedConversation?.mode === "blocking"
                                                                ? "Blocked"
                                                                : "Ready for intro"}
                                        </p>
                                    </div>
                                </div>
                                {selectedSummary?.partnerUserId && (
                                    <CButton
                                        theme="outline-primary"
                                        size="small"
                                        onClick={() => navigate(`/users/${selectedSummary.partnerUserId}`)}
                                    >
                                        View Profile
                                    </CButton>
                                )}
                            </div>

                            <div
                                ref={threadContainerRef}
                                className="message-center-thread"
                                onScroll={handleThreadScroll}
                            >
                                {loadingOlder && (
                                    <div className="message-center-history-loading">
                                        Loading older messages...
                                    </div>
                                )}
                                {loadingThread ? (
                                    <div className="message-center-empty">Loading thread...</div>
                                ) : selectedConversation?.messages?.length ? (
                                    selectedConversation.messages.map((message) => {
                                        const isMine = message.senderId === currentUser?.id;
                                        return (
                                            <div
                                                key={message.id}
                                                className={`message-center-bubble ${isMine ? "mine" : "theirs"}`}
                                            >
                                                <span className="message-center-author">
                                                    {isMine ? "You" : selectedSummary?.partner?.username || "Collector"}
                                                </span>
                                                <p>{message.text}</p>
                                                <time>{new Date(message.createdAt).toLocaleString()}</time>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="message-center-empty">
                                        No messages yet in this thread.
                                    </div>
                                )}
                            </div>

                            <div className="message-center-compose">
                                <CInfoBlock type="error" show={!!selectedConversation?.lockReason}>
                                    {selectedConversation?.lockReason}
                                </CInfoBlock>
                                <CInput
                                    label="Message"
                                    multiline
                                    rows={4}
                                    value={messageText}
                                    onChange={(value) => setMessageText(String(value))}
                                    placeholder={
                                        selectedConversation?.isFriend
                                            ? "Write a message..."
                                            : "Example: I'm interested in your collection. Are you open for a trade?"
                                    }
                                    tip={`${messageText.length}/${MAX_MESSAGE_LENGTH} characters`}
                                    maxLength={MAX_MESSAGE_LENGTH}
                                    disabled={sending || loadingThread || !selectedConversation?.canSend}
                                    onKeyDown={handleComposerKeyDown}
                                    inputRef={composerInputRef}
                                />
                                <div className="message-center-compose-actions">
                                    <span>
                                        {selectedConversation?.mode === "friend"
                                            ? "Text messaging is open for friends. Media comes in a later phase."
                                            : "Non-friend threads stay text-only and follow the one-intro unlock rule."}
                                    </span>
                                    <CButton
                                        onClick={handleSendMessage}
                                        disabled={sending || loadingThread || !selectedConversation?.canSend}
                                    >
                                        {sending ? "Sending..." : "Send"}
                                    </CButton>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="message-center-empty message-center-empty-thread">
                            Pick a conversation from the left, or start from a collector profile.
                        </div>
                    )}
                </section>
            </div>
        </CContainer>
    );
};

export default MessageCenter;
