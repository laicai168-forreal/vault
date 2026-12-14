import ChatPhotoPicker,{DraftPhoto} from '../../../components/ChatPhotoPicker';
import PurchasePanel from '../../../shopping/PurchasePanel';
import BundleChatContext from "../../../shopping/BundleChatContext";
import "./MessageCenter.scss";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";

import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import { getShowroomPost } from "../../../api/showroomApi";
import {
    createShowroomTransactionReview,
    getDirectConversation,
    getPublicUserProfile,
    getShowroomTransactionConversation,
    markDirectConversationRead,
    markShowroomTransactionRead,
    sendDirectMessage,
    sendShowroomTransactionMessage,
    updateShowroomTransactionConversationStatus,
} from "../../../api/userApi";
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
import { ShowroomPost } from "../../../types/Showroom";
import { getCarCfnUrlByS3Url } from "../../../utils/carsUtil";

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
    const [draftPhotos,setDraftPhotos]=useState<DraftPhoto[]>([]),[uploadingPhotos,setUploadingPhotos]=useState(false);
    const [error, setError] = useState<string | null>(null);
    const [draftConversationItem, setDraftConversationItem] = useState<DirectConversationListItem | null>(null);
    const [showroomContextPost, setShowroomContextPost] = useState<ShowroomPost | null>(null);
    const [updatingTransactionStatus, setUpdatingTransactionStatus] = useState(false);
    const [reviewRating, setReviewRating] = useState("5");
    const [reviewComment, setReviewComment] = useState("");
    const [submittingReview, setSubmittingReview] = useState(false);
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
    const selectedConversationId = searchParams.get("conversationId") || "";
    const showroomPostId = searchParams.get("showroomPostId") || "";
    const orderId=searchParams.get("orderId")||"";
    const bundle=searchParams.get("bundle")||"";

    const conversationItems = useMemo(() => {
        if (!draftConversationItem) {
            return conversations;
        }

        const alreadyPresent = conversations.some((item) => item.conversationId === draftConversationItem.conversationId);
        return alreadyPresent ? conversations : [draftConversationItem, ...conversations];
    }, [conversations, draftConversationItem]);

    const selectedSummary = useMemo(
        () => {
            if (selectedConversationId) {
                return conversationItems.find((item) => item.conversationId === selectedConversationId) || null;
            }
            return conversationItems.find((item) => item.partnerUserId === selectedUserId && (!!showroomPostId ? item.showroomContext?.postId === showroomPostId : !item.showroomContext?.postId)) || null;
        },
        [conversationItems, selectedConversationId, selectedUserId, showroomPostId],
    );

    const markConversationAsRead = useCallback((userId: string, conversationId?: string, conversationType?: string, postId?: string) => {
        window.dispatchEvent(new CustomEvent(MESSAGING_SOCKET_EVENT, {
            detail: {
                type: "conversation.read",
                partnerUserId: userId,
                conversationId,
                conversationType,
                showroomPostId: postId,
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
            const response = showroomPostId
                ? await getShowroomTransactionConversation(showroomPostId, userId, {
                    limit: THREAD_PAGE_SIZE, before, orderId:orderId||undefined, bundle:bundle||undefined,
                })
                : await getDirectConversation(userId, {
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
                if (showroomPostId) {
                    await markShowroomTransactionRead(showroomPostId, userId, undefined, {orderId:orderId||undefined,bundle:bundle||undefined});
                } else {
                    await markDirectConversationRead(userId);
                }
                markConversationAsRead(userId, response.conversationId, response.conversationType, showroomPostId || undefined);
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
    }, [markConversationAsRead, showroomPostId, orderId, bundle]);

    useEffect(() => {
        prependScrollRestoreRef.current = null;
        shouldStickToBottomRef.current = true;
        pendingInitialScrollRef.current = true;
        loadThread(selectedUserId, { markRead: true });
    }, [loadThread, selectedUserId]);

    useEffect(() => {
        if (!selectedUserId) return;

        const handleMessageEvent = (event: Event) => {
            const customEvent = event as CustomEvent<{ type?: string; partnerUserId?: string; conversationId?: string; showroomPostId?: string }>;
            const matchesConversation = selectedConversation?.conversationId
                ? customEvent.detail?.conversationId === selectedConversation.conversationId
                : customEvent.detail?.partnerUserId === selectedUserId;
            const matchesContext = showroomPostId ? customEvent.detail?.showroomPostId === showroomPostId : true;
            if (customEvent.detail?.type === "message.sync" || (matchesConversation && matchesContext)) {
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
    }, [loadThread, selectedConversation?.conversationId, selectedUserId, showroomPostId]);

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
                next.set("conversationId", conversations[0].conversationId);
                next.delete("orderId");next.delete("bundle");
                if(conversations[0].showroomContext?.orderId)next.set("orderId",conversations[0].showroomContext.orderId);
                if(conversations[0].showroomContext?.bundleItems?.length)next.set("bundle",conversations[0].showroomContext.bundleItems.map(p=>p.postId).join(','));
                if (conversations[0].showroomContext?.postId) {
                    next.set("showroomPostId", conversations[0].showroomContext.postId);
                } else {
                    next.delete("showroomPostId");
                }
                return next;
            });
        }
    }, [conversations, loadingList, selectedUserId, setSearchParams]);

    useEffect(() => {
        setError(listError);
    }, [listError]);

    useEffect(() => {
        if (!showroomPostId) {
            setShowroomContextPost(null);
            return;
        }

        let cancelled = false;

        getShowroomPost(showroomPostId)
            .then((post) => {
                if (cancelled) return;
                setShowroomContextPost(post);
                if (!selectedUserId && post.author?.id) {
                    setSearchParams((prev) => {
                        const next = new URLSearchParams(prev);
                        next.set("userId", post.author.id);
                        return next;
                    });
                }
            })
            .catch(() => {
                if (cancelled) return;
                setShowroomContextPost(null);
            });

        return () => {
            cancelled = true;
        };
    }, [selectedUserId, setSearchParams, showroomPostId]);

    useEffect(() => {
        if (!selectedUserId) {
            setDraftConversationItem(null);
            return;
        }

        const existingConversation = conversations.find((item) => (
            item.partnerUserId === selectedUserId
            && (!!showroomPostId ? item.showroomContext?.postId === showroomPostId : !item.showroomContext?.postId)
        ));
        if (existingConversation) {
            setDraftConversationItem(null);
            return;
        }

        let cancelled = false;

        getPublicUserProfile(selectedUserId, { limit: 1, offset: 0 })
            .then((profile) => {
                if (cancelled) return;
                setDraftConversationItem({
                    conversationId: showroomPostId ? `draft-${showroomPostId}-${selectedUserId}` : `draft-${selectedUserId}`,
                    partnerUserId: selectedUserId,
                    conversationType: showroomPostId ? "showroom_transaction" : "direct",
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
                    showroomContext: showroomPostId && showroomContextPost ? {
                        postId: showroomContextPost.id,
                        title: showroomContextPost.title,
                        imageUrl: showroomContextPost.images?.[0]?.imageUrl || null,
                        price: showroomContextPost.selling_details?.price ?? null,
                        currency: showroomContextPost.selling_details?.currency ?? null,
                        transactionStatus: (showroomContextPost.selling_details?.sellingStatus || showroomContextPost.selling_details?.selling_status || "available") as "available" | "pending" | "sold",
                        sellerUserId: showroomContextPost.author?.id || null,
                        buyerUserId: currentUser?.id || null,
                    } : null,
                });
            })
            .catch(() => {
                if (cancelled) return;
                setDraftConversationItem({
                    conversationId: showroomPostId ? `draft-${showroomPostId}-${selectedUserId}` : `draft-${selectedUserId}`,
                    partnerUserId: selectedUserId,
                    conversationType: showroomPostId ? "showroom_transaction" : "direct",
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
                    showroomContext: showroomPostId && showroomContextPost ? {
                        postId: showroomContextPost.id,
                        title: showroomContextPost.title,
                        imageUrl: showroomContextPost.images?.[0]?.imageUrl || null,
                        price: showroomContextPost.selling_details?.price ?? null,
                        currency: showroomContextPost.selling_details?.currency ?? null,
                        transactionStatus: (showroomContextPost.selling_details?.sellingStatus || showroomContextPost.selling_details?.selling_status || "available") as "available" | "pending" | "sold",
                        sellerUserId: showroomContextPost.author?.id || null,
                        buyerUserId: currentUser?.id || null,
                    } : null,
                });
            });

        return () => {
            cancelled = true;
        };
    }, [conversations, currentUser?.id, selectedUserId, showroomContextPost, showroomPostId]);

    useEffect(()=>{setMessageText('');setDraftPhotos([]);setUploadingPhotos(false);},[selectedUserId,showroomPostId,orderId,bundle]);

    const handleSelectConversation = (item: DirectConversationListItem) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("userId", item.partnerUserId);
            next.set("conversationId", item.conversationId);
            next.delete("orderId");next.delete("bundle");
            if(item.showroomContext?.orderId)next.set("orderId",item.showroomContext.orderId);
            if(item.showroomContext?.bundleItems?.length)next.set("bundle",item.showroomContext.bundleItems.map(p=>p.postId).join(','));
            if (item.showroomContext?.postId) {
                next.set("showroomPostId", item.showroomContext.postId);
            } else {
                next.delete("showroomPostId");
            }
            return next;
        });
    };

    const handleSendMessage = useAuthAction(async () => {
        if (!selectedUserId||uploadingPhotos||sending) return;

        const trimmed = messageText.trim();
        if (!trimmed&&!draftPhotos.length) {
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
            const updatedConversation = showroomPostId
                ? await sendShowroomTransactionMessage(showroomPostId, selectedUserId, { text: trimmed,imageIds:draftPhotos.map(p=>p.id), orderId:orderId||undefined, bundlePostIds:bundle?bundle.split(','):undefined })
                : await sendDirectMessage(selectedUserId, { text: trimmed,imageIds:draftPhotos.map(p=>p.id) });
            setSelectedConversation({
                ...updatedConversation,
                unreadCount: 0,
            });
            setDraftConversationItem(null);
            setMessageText("");setDraftPhotos([]);
            markConversationAsRead(
                selectedUserId,
                updatedConversation.conversationId,
                updatedConversation.conversationType,
                showroomPostId || undefined,
            );
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("conversationId", updatedConversation.conversationId);
                return next;
            });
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

    const handleUpdateTransactionStatus = useAuthAction(async (nextStatus: "available" | "pending" | "sold") => {
        if (!selectedUserId || !showroomPostId) return;

        setUpdatingTransactionStatus(true);
        setError(null);
        try {
            const updatedConversation = await updateShowroomTransactionConversationStatus(showroomPostId, selectedUserId, {
                transactionStatus: nextStatus,
            });
            setSelectedConversation(updatedConversation);
            await refreshInbox({ silent: true });
        } catch (statusError: any) {
            setError(statusError?.response?.data?.detail || statusError?.message || "Unable to update transaction status.");
        } finally {
            setUpdatingTransactionStatus(false);
        }
    });

    const handleSubmitTransactionReview = useAuthAction(async () => {
        if (!selectedUserId || !showroomPostId || !selectedConversation?.transactionReview?.canLeaveReview) return;

        const trimmedComment = reviewComment.trim();
        if (!trimmedComment) {
            setError("Review comment is required.");
            return;
        }

        setSubmittingReview(true);
        setError(null);
        try {
            const updatedConversation = await createShowroomTransactionReview(showroomPostId, selectedUserId, {
                rating: Number(reviewRating),
                comment: trimmedComment,
            });
            setSelectedConversation(updatedConversation);
            setReviewComment("");
            setReviewRating("5");
        } catch (reviewError: any) {
            setError(reviewError?.response?.data?.detail || reviewError?.message || "Unable to submit this review.");
        } finally {
            setSubmittingReview(false);
        }
    });

    const handleComposerKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (!sending && !uploadingPhotos && !loadingThread && selectedConversation?.canSend) {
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
                                    className={`message-center-list-item ${(selectedConversationId ? item.conversationId === selectedConversationId : item.partnerUserId === selectedUserId) ? "active" : ""}`}
                                    onClick={() => handleSelectConversation(item)}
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
                                            <span>
                                                {item.conversationType === "showroom_transaction"
                                                    ? "Marketplace"
                                                    : item.mode === "request_pending"
                                                        ? "Request"
                                                        : item.isFriend
                                                            ? "Friend"
                                                            : "Direct"}
                                            </span>
                                        </div>
                                        <p>{item.showroomContext?.title || item.lastMessagePreview || "No messages yet."}</p>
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
                                            {selectedConversation?.conversationType === "showroom_transaction"
                                                ? "Marketplace transaction chat"
                                                : selectedConversation?.mode === "request_pending"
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

                            {!!(bundle||orderId||selectedConversation?.showroomContext?.bundleItems?.length) && selectedUserId && <BundleChatContext value={bundle} sellerId={selectedUserId} viewerId={currentUser?.id} orderId={orderId||selectedConversation?.showroomContext?.orderId||undefined} items={selectedConversation?.showroomContext?.bundleItems} lastMessageId={selectedConversation?.messages?.slice(-1)[0]?.id} emptyDraft={!messageText.trim()} onDraft={setMessageText}/> }

                            {showroomContextPost?.post_type==='selling' && !(bundle||orderId||selectedConversation?.showroomContext?.orderId) && <PurchasePanel post={showroomContextPost} hideChat/>}
                            {!(bundle||orderId||selectedConversation?.showroomContext?.bundleItems?.length) && !!(selectedConversation?.showroomContext || showroomContextPost) && (
                                <div className="message-center-context-card">
                                    <div className="message-center-context-image">
                                        <CImage
                                            src={selectedConversation?.showroomContext?.imageUrl || showroomContextPost?.images?.[0]?.imageUrl || getCarCfnUrlByS3Url(showroomContextPost?.cars?.[0]?.images?.[0]?.s3_url, 240) || ""}
                                            defaultImage={defaultItemImage}
                                            alt={selectedConversation?.showroomContext?.title || showroomContextPost?.title || "Showroom post"}
                                            objectFit="cover"
                                        />
                                    </div>
                                    <div className="message-center-context-copy">
                                        <strong>{selectedConversation?.showroomContext?.title || showroomContextPost?.title}</strong>
                                        <span>{selectedConversation?.conversationType === "showroom_transaction" ? "Marketplace transaction context" : showroomContextPost?.post_type === "selling" ? "Selling post context" : "Showroom post context"}</span>
                                        {(selectedConversation?.showroomContext?.price !== undefined || showroomContextPost?.selling_details?.price !== undefined) && (
                                            <span>
                                                {(selectedConversation?.showroomContext?.currency || showroomContextPost?.selling_details?.currency || "USD")} {(selectedConversation?.showroomContext?.price ?? showroomContextPost?.selling_details?.price)}
                                            </span>
                                        )}
                                        <p>
                                            {selectedConversation?.conversationType === "showroom_transaction"
                                                ? "This is a product-tied marketplace chat. Use the order page for quotes, payment, shipping and tracking."
                                                : "This conversation started from a showroom selling post. Open the purchase order to manage quotes, payment and delivery."}
                                        </p>
                                    </div>
                                    {selectedConversation?.conversationType === "showroom_transaction" && (
                                        <div className="message-center-context-status">
                                            <span>Status</span>
                                            {selectedConversation?.canSellerUpdateTransactionStatus ? (
                                                <div className="message-center-context-status-editor">
                                                    <select
                                                        value={selectedConversation.showroomContext?.transactionStatus || "available"}
                                                        onChange={(event) => handleUpdateTransactionStatus(event.target.value as "available" | "pending" | "sold")}
                                                        disabled={updatingTransactionStatus}
                                                    >
                                                        <option value="available">Available</option>
                                                        <option value="pending">Pending</option>
                                                        <option value="sold">Sold</option>
                                                    </select>
                                                </div>
                                            ) : (
                                                <strong>{selectedConversation.showroomContext?.transactionStatus || "available"}</strong>
                                            )}
                                        </div>
                                    )}
                                    <CButton
                                        theme="outline-primary"
                                        size="small"
                                        onClick={() => navigate(`/showroom/${selectedConversation?.showroomContext?.postId || showroomContextPost?.id}`)}
                                    >
                                        View Post
                                    </CButton>
                                </div>
                            )}

                            {selectedConversation?.conversationType === "showroom_transaction" && selectedConversation?.transactionReview?.transactionStatus === "sold" && (
                                <div className="message-center-review-panel">
                                    <div className="message-center-review-block">
                                        <h3>Transaction Review</h3>
                                        {selectedConversation.transactionReview.viewerReview ? (
                                            <div className="message-center-review-summary">
                                                <strong>You rated {selectedConversation.transactionReview.viewerReview.rating}/5</strong>
                                                <p>{selectedConversation.transactionReview.viewerReview.comment}</p>
                                            </div>
                                        ) : selectedConversation.transactionReview.canLeaveReview ? (
                                            <div className="message-center-review-form">
                                                <label className="message-center-review-field">
                                                    <span>Your Rating</span>
                                                    <select value={reviewRating} onChange={(event) => setReviewRating(event.target.value)} disabled={submittingReview}>
                                                        <option value="5">5</option>
                                                        <option value="4">4</option>
                                                        <option value="3">3</option>
                                                        <option value="2">2</option>
                                                        <option value="1">1</option>
                                                    </select>
                                                </label>
                                                <CInput
                                                    label="Comment"
                                                    multiline
                                                    rows={3}
                                                    value={reviewComment}
                                                    onChange={(value) => setReviewComment(String(value))}
                                                    placeholder="Share how the trade or sale experience went."
                                                    disabled={submittingReview}
                                                />
                                                <CButton onClick={handleSubmitTransactionReview} disabled={submittingReview}>
                                                    {submittingReview ? "Submitting..." : "Submit Review"}
                                                </CButton>
                                            </div>
                                        ) : (
                                            <div className="message-center-review-summary">
                                                <p>Reviews unlock for both sides after the transaction is marked sold.</p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="message-center-review-block">
                                        <h3>{selectedSummary?.partner?.username || "Collector"}'s Review</h3>
                                        {selectedConversation.transactionReview.partnerReview ? (
                                            <div className="message-center-review-summary">
                                                <strong>{selectedConversation.transactionReview.partnerReview.rating}/5</strong>
                                                <p>{selectedConversation.transactionReview.partnerReview.comment}</p>
                                            </div>
                                        ) : (
                                            <div className="message-center-review-summary">
                                                <p>No review submitted yet.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div
                                ref={threadContainerRef}
                                className="message-center-thread"
                                onScroll={handleThreadScroll}
                            >
                                {(orderId||selectedConversation?.conversationType==='showroom_transaction')&&<div className="garajoy-chat-notice"><strong>Garajoy</strong><p>{orderId||selectedConversation?.showroomContext?.orderId?'This chat was created for a purchase request.':'This chat is about the attached listing.'} Say hello and discuss the item and delivery politely. Keep payment in Garajoy; you can report harassment or suspicious behaviour from the order.</p></div>}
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
                                                className={`message-center-bubble ${message.systemKind ? "system" : isMine ? "mine" : "theirs"}`}
                                            >
                                                <span className="message-center-author">
                                                    {message.systemKind ? "Garajoy" : isMine ? "You" : selectedSummary?.partner?.username || "Collector"}
                                                </span>
                                                <p>{message.text.split(/(https?:\/\/[^\s]+)/g).map((part,i)=>/^https?:\/\//.test(part)?<a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a>:part)}</p>
                                                {!!message.images?.length&&<div className="chat-message-photos">{message.images.map(photo=>photo.expired?<p key={photo.id} className="shopping-muted">Photo expired after 90 days.</p>:<a key={photo.id} href={photo.url} target="_blank" rel="noopener noreferrer"><img src={photo.url} alt="Photo shared in chat" loading="lazy" referrerPolicy="no-referrer"/><small>Open photo · kept until {photo.expiresAt?new Date(photo.expiresAt).toLocaleDateString():'90 days'}</small></a>)}</div>}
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
                                {selectedUserId&&<ChatPhotoPicker key={[selectedUserId,showroomPostId,orderId,bundle].join(':')} targetUserId={selectedUserId} postId={showroomPostId||undefined} orderId={orderId||undefined} bundle={bundle||undefined} value={draftPhotos} onChange={setDraftPhotos} onBusy={setUploadingPhotos} disabled={sending||loadingThread||!selectedConversation?.canSend}/>}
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
                                    disabled={sending || uploadingPhotos || loadingThread || !selectedConversation?.canSend}
                                    onKeyDown={handleComposerKeyDown}
                                    inputRef={composerInputRef}
                                />
                                <div className="message-center-compose-actions">
                                    <span>
                                        {selectedConversation?.mode === "friend"
                                            ? "Text messaging is open for friends. Media comes in a later phase."
                                            : selectedConversation?.conversationType === "showroom_transaction"
                                                ? "Share item details and packaging photos here. Keep payment in Garajoy."
                                                : "Non-friend threads follow the one-intro unlock rule. Share relevant photos only."}
                                    </span>
                                    <CButton
                                        onClick={handleSendMessage}
                                        disabled={sending || uploadingPhotos || loadingThread || !selectedConversation?.canSend}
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
