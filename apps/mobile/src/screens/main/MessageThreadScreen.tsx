import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  createMobileShowroomTransactionReview,
  fetchMobileDirectConversation,
  fetchMobileShowroomConversation,
  markMobileDirectConversationRead,
  markMobileShowroomConversationRead,
  sendMobileDirectMessage,
  sendMobileShowroomMessage,
  updateMobileShowroomConversationStatus,
} from "../../services/messages";
import { colors } from "../../theme/colors";
import {
  MobileDirectConversationListItem,
  MobileDirectConversationResponse,
  MobileMessageRealtimeEvent,
} from "../../types/user";

const THREAD_PAGE_SIZE = 30;
const MAX_MESSAGE_LENGTH = 500;

type MessageThreadScreenProps = {
  conversationItem: MobileDirectConversationListItem;
  onBack: () => void;
  realtimeEvent?: MobileMessageRealtimeEvent | null;
  onUnreadCleared?: (clearedCount: number) => void;
};

function formatMessageDate(value?: string | null) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatMessageSeparator(value?: string | null) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatCurrency(amount?: number | null, currency?: string | null) {
  if (amount === undefined || amount === null) {
    return null;
  }

  return `${currency || "USD"} ${amount}`;
}

function getInitial(value?: string | null) {
  if (!value?.trim()) return "M";
  return value.trim().charAt(0).toUpperCase();
}

export function MessageThreadScreen({
  conversationItem,
  onBack,
  realtimeEvent,
  onUnreadCleared,
}: MessageThreadScreenProps) {
  const [conversation, setConversation] = useState<MobileDirectConversationResponse | null>(null);
  const [messageText, setMessageText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [expandedMessageId, setExpandedMessageId] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView | null>(null);

  const purchaseId = conversationItem.orderId || conversationItem.showroomContext?.orderId;
  const isTransaction = !!conversationItem.showroomContext?.postId;

  const loadThread = async (
    options?: {
      before?: string;
      appendOlder?: boolean;
      markRead?: boolean;
    }
  ) => {
    const before = options?.before;
    const appendOlder = options?.appendOlder ?? false;
    const markRead = options?.markRead ?? false;

    if (appendOlder) {
      setLoadingOlder(true);
    } else {
      setLoading(true);
    }
    setErrorMessage(null);

    try {
      const response = isTransaction && conversationItem.showroomContext?.postId
        ? await fetchMobileShowroomConversation(
            conversationItem.showroomContext.postId,
            conversationItem.partnerUserId,
            { limit: THREAD_PAGE_SIZE, before, orderId: conversationItem.orderId || conversationItem.showroomContext?.orderId || undefined }
          )
        : await fetchMobileDirectConversation(conversationItem.partnerUserId, {
            limit: THREAD_PAGE_SIZE,
            before,
          });

      setConversation((current) => {
        if (!appendOlder || !current) {
          return response;
        }

        const existingIds = new Set(current.messages.map((message) => message.id));
        const olderMessages = response.messages.filter((message) => !existingIds.has(message.id));

        return {
          ...current,
          ...response,
          unreadCount: 0,
          messages: [...olderMessages, ...current.messages],
        };
      });

      if (markRead && response.unreadCount > 0) {
        if (isTransaction && conversationItem.showroomContext?.postId) {
          await markMobileShowroomConversationRead(
            conversationItem.showroomContext.postId,
            conversationItem.partnerUserId,
            conversationItem.orderId || conversationItem.showroomContext?.orderId || undefined
          );
        } else {
          await markMobileDirectConversationRead(conversationItem.partnerUserId);
        }

        setConversation((current) =>
          current
            ? {
                ...current,
                unreadCount: 0,
              }
            : current
        );
        onUnreadCleared?.(response.unreadCount);
      }
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load this conversation.");
    } finally {
      setLoading(false);
      setLoadingOlder(false);
    }
  };

  useEffect(() => {
    void loadThread({ markRead: true });
  }, [conversationItem.conversationId]);

  useEffect(() => {
    if (!realtimeEvent) {
      return;
    }

    if (realtimeEvent.type !== "message.sync" && realtimeEvent.conversationId !== conversationItem.conversationId) {
      return;
    }

    if (
      realtimeEvent.type !== "message.sync" &&
      realtimeEvent.type !== "message.updated" &&
      realtimeEvent.type !== "conversation.read" &&
      realtimeEvent.type !== "conversation.transaction_status_updated"
    ) {
      return;
    }

    void loadThread({ markRead: true });
  }, [conversationItem.conversationId, realtimeEvent?.receivedAt]);

  useEffect(() => {
    if (!conversation?.messages?.length) {
      return;
    }

    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 40);

    return () => clearTimeout(timer);
  }, [conversation?.messages?.length]);

  const handleSend = async () => {
    const trimmed = messageText.trim();
    if (!trimmed || sending) {
      return;
    }

    setSending(true);
    setErrorMessage(null);

    try {
      const response = isTransaction && conversationItem.showroomContext?.postId
        ? await sendMobileShowroomMessage(
            conversationItem.showroomContext.postId,
            conversationItem.partnerUserId,
            trimmed,
            conversationItem.orderId || conversationItem.showroomContext?.orderId || undefined
          )
        : await sendMobileDirectMessage(conversationItem.partnerUserId, trimmed);

      setConversation(response);
      setMessageText("");
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to send this message.");
    } finally {
      setSending(false);
    }
  };

  const handleLoadOlder = async () => {
    if (!conversation?.hasMore || loadingOlder || !conversation.messages.length) {
      return;
    }

    await loadThread({
      appendOlder: true,
      before: conversation.messages[0]?.sortKey,
    });
  };

  const handleUpdateStatus = async (
    nextStatus: "available" | "pending" | "sold"
  ) => {
    if (!conversationItem.showroomContext?.postId || updatingStatus) {
      return;
    }

    setUpdatingStatus(true);
    setErrorMessage(null);

    try {
      const response = await updateMobileShowroomConversationStatus(
        conversationItem.showroomContext.postId,
        conversationItem.partnerUserId,
        nextStatus
      );
      setConversation(response);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to update transaction status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!conversationItem.showroomContext?.postId || submittingReview) {
      return;
    }

    const trimmedComment = reviewComment.trim();
    if (!trimmedComment) {
      setErrorMessage("Please add a short review comment.");
      return;
    }

    setSubmittingReview(true);
    setErrorMessage(null);

    try {
      const response = await createMobileShowroomTransactionReview(
        conversationItem.showroomContext.postId,
        conversationItem.partnerUserId,
        {
          rating: reviewRating,
          comment: trimmedComment,
        }
      );
      setConversation(response);
      setReviewComment("");
      setReviewRating(5);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to submit this review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeStatus =
    conversation?.showroomContext?.transactionStatus ||
    conversationItem.showroomContext?.transactionStatus ||
    "available";

  const messageRows = useMemo(() => conversation?.messages || [], [conversation?.messages]);
  const shouldShowTimeSeparator = (
    currentCreatedAt?: string | null,
    previousCreatedAt?: string | null
  ) => {
    if (!currentCreatedAt) {
      return false;
    }
    if (!previousCreatedAt) {
      return true;
    }

    const currentTimestamp = Date.parse(currentCreatedAt);
    const previousTimestamp = Date.parse(previousCreatedAt);

    if (Number.isNaN(currentTimestamp) || Number.isNaN(previousTimestamp)) {
      return true;
    }

    return currentTimestamp - previousTimestamp >= 15 * 60 * 1000;
  };

  if (loading && !conversation) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading conversation...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={12}
    >
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        {conversationItem.partner?.profileImageUrl ? (
          <Image source={{ uri: conversationItem.partner.profileImageUrl }} style={styles.headerAvatar} />
        ) : (
          <View style={styles.headerAvatarFallback}>
            <Text style={styles.headerAvatarFallbackText}>
              {getInitial(conversationItem.partner?.username)}
            </Text>
          </View>
        )}
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {conversationItem.partner?.username || "Collector"}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isTransaction ? "Marketplace conversation" : "Direct conversation"}
          </Text>
        </View>
        <Pressable style={styles.moreButton}>
          <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
        </Pressable>
      </View>

      {errorMessage ? <Text style={styles.inlineError}>{errorMessage}</Text> : null}

      {conversation?.showroomContext?.postId ? (
        <View style={styles.contextCard}>
          <View style={styles.contextLeft}>
            {conversation.showroomContext.imageUrl ? (
              <Image
                source={{ uri: conversation.showroomContext.imageUrl }}
                style={styles.contextImage}
              />
            ) : (
              <View style={styles.contextImageFallback}>
                <Text style={styles.contextImageFallbackText}>Post</Text>
              </View>
            )}
            <View style={styles.contextCopy}>
              <Text style={styles.contextBadge}>Marketplace</Text>
              <Text style={styles.contextTitle} numberOfLines={2}>
                {conversation.showroomContext.title || "Marketplace listing"}
              </Text>
              {!!formatCurrency(
                conversation.showroomContext.price,
                conversation.showroomContext.currency
              ) && (
                <Text style={styles.contextPrice}>
                  {formatCurrency(
                    conversation.showroomContext.price,
                    conversation.showroomContext.currency
                  )}
                </Text>
              )}
            </View>
          </View>

          {purchaseId ? <Pressable style={styles.statusChip} onPress={() => void Linking.openURL(`https://garajoy.com/purchases/${purchaseId}`)}>
            <Text style={styles.statusChipText}>Open purchase request and delivery quote ↗</Text>
          </Pressable> : null}
          <View style={styles.contextActionsRow}>
            {conversation.canSellerUpdateTransactionStatus && !purchaseId ? (
              <View style={styles.statusRow}>
                {(["available", "pending", "sold"] as const).map((status) => {
                  const active = activeStatus === status;
                  return (
                    <Pressable
                      key={status}
                      style={[styles.statusChip, active && styles.statusChipActive]}
                      disabled={updatingStatus}
                      onPress={() => handleUpdateStatus(status)}
                    >
                      <Text
                        style={[
                          styles.statusChipText,
                          active && styles.statusChipTextActive,
                        ]}
                      >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={styles.statusViewerRow}>
                <Text style={styles.statusViewerValue}>
                  {activeStatus.charAt(0).toUpperCase() + activeStatus.slice(1)}
                </Text>
              </View>
            )}
            <View style={styles.reviewButton}>
              <Text style={styles.reviewButtonText}>
                {conversation?.transactionReview?.viewerReview
                  ? "Reviewed"
                  : activeStatus === "sold"
                    ? "Review"
                    : "Pending"}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {conversation?.conversationType === "showroom_transaction" &&
      conversation?.transactionReview?.transactionStatus === "sold" ? (
        <View style={styles.reviewPanel}>
          <View style={styles.reviewBlock}>
            <Text style={styles.reviewPanelTitle}>Transaction Review</Text>
            {conversation.transactionReview.viewerReview ? (
              <View style={styles.reviewSummary}>
                <Text style={styles.reviewSummaryStrong}>
                  You rated {conversation.transactionReview.viewerReview.rating}/5
                </Text>
                <Text style={styles.reviewSummaryText}>
                  {conversation.transactionReview.viewerReview.comment}
                </Text>
              </View>
            ) : conversation.transactionReview.canLeaveReview ? (
              <View style={styles.reviewForm}>
                <View style={styles.ratingRow}>
                  {[5, 4, 3, 2, 1].map((rating) => {
                    const active = reviewRating === rating;
                    return (
                      <Pressable
                        key={rating}
                        style={[styles.ratingChip, active && styles.ratingChipActive]}
                        disabled={submittingReview}
                        onPress={() => setReviewRating(rating)}
                      >
                        <Text
                          style={[
                            styles.ratingChipText,
                            active && styles.ratingChipTextActive,
                          ]}
                        >
                          {rating}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Share how the sale or trade went."
                  placeholderTextColor={colors.textMuted}
                  value={reviewComment}
                  onChangeText={setReviewComment}
                  multiline
                  textAlignVertical="top"
                  editable={!submittingReview}
                  maxLength={300}
                />
                <Pressable
                  style={[
                    styles.reviewSubmitButton,
                    (submittingReview || !reviewComment.trim()) &&
                      styles.reviewSubmitButtonDisabled,
                  ]}
                  disabled={submittingReview || !reviewComment.trim()}
                  onPress={() => void handleSubmitReview()}
                >
                  <Text style={styles.reviewSubmitButtonText}>
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.reviewSummary}>
                <Text style={styles.reviewSummaryText}>
                  Reviews unlock for both sides after the transaction is marked sold.
                </Text>
              </View>
            )}
          </View>

          <View style={styles.reviewBlock}>
            <Text style={styles.reviewPanelTitle}>
              {conversationItem.partner?.username || "Collector"}'s Review
            </Text>
            {conversation.transactionReview.partnerReview ? (
              <View style={styles.reviewSummary}>
                <Text style={styles.reviewSummaryStrong}>
                  {conversation.transactionReview.partnerReview.rating}/5
                </Text>
                <Text style={styles.reviewSummaryText}>
                  {conversation.transactionReview.partnerReview.comment}
                </Text>
              </View>
            ) : (
              <View style={styles.reviewSummary}>
                <Text style={styles.reviewSummaryText}>No review submitted yet.</Text>
              </View>
            )}
          </View>
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {conversation?.hasMore ? (
          <Pressable style={styles.loadOlderButton} onPress={handleLoadOlder}>
            <Text style={styles.loadOlderText}>
              {loadingOlder ? "Loading..." : "Load older messages"}
            </Text>
          </Pressable>
        ) : null}

        {messageRows.map((message, index) => {
          const isOwn = message.senderId !== conversationItem.partnerUserId;
          const previousMessage = index > 0 ? messageRows[index - 1] : null;
          const showTimeSeparator = shouldShowTimeSeparator(
            message.createdAt,
            previousMessage?.createdAt
          );
          const showExactTime = expandedMessageId === message.id;

          return (
            <View key={message.id} style={styles.messageGroup}>
              {showTimeSeparator ? (
                <View style={styles.messageTimeRow}>
                  <Text style={styles.messageTimeSeparator}>
                    {formatMessageSeparator(message.createdAt)}
                  </Text>
                </View>
              ) : null}

              <View
                style={[styles.messageBubbleRow, isOwn && styles.messageBubbleRowOwn]}
              >
                {!isOwn &&
                  (conversationItem.partner?.profileImageUrl ? (
                    <Image
                      source={{ uri: conversationItem.partner.profileImageUrl }}
                      style={styles.messageAvatar}
                    />
                  ) : (
                    <View style={styles.messageAvatarFallback}>
                      <Text style={styles.messageAvatarFallbackText}>
                        {getInitial(conversationItem.partner?.username)}
                      </Text>
                    </View>
                  ))}
                <Pressable
                  style={[styles.messageBubble, isOwn && styles.messageBubbleOwn]}
                  onPress={() =>
                    setExpandedMessageId((current) =>
                      current === message.id ? null : message.id
                    )
                  }
                >
                  <Text style={[styles.messageText, isOwn && styles.messageTextOwn]}>
                    {message.text}
                  </Text>
                </Pressable>
              </View>
              {showExactTime ? (
                <View
                  style={[
                    styles.messageExactTimeRow,
                    isOwn && styles.messageExactTimeRowOwn,
                  ]}
                >
                  <Text style={styles.messageExactTime}>
                    {formatMessageDate(message.createdAt)}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}

        {!messageRows.length ? (
          <Text style={styles.emptyCopy}>No messages yet in this thread.</Text>
        ) : null}
      </ScrollView>

      <View style={styles.composerWrap}>
        <View style={styles.composerCard}>
          <Pressable style={styles.composerIconButton}>
            <Ionicons name="mic-outline" size={20} color={colors.textMuted} />
          </Pressable>
          <TextInput
            style={styles.composerInput}
            placeholder="Say something..."
            placeholderTextColor={colors.textMuted}
            value={messageText}
            onChangeText={setMessageText}
            multiline
            maxLength={MAX_MESSAGE_LENGTH}
          />
          <Pressable style={styles.composerIconButton}>
            <Ionicons name="happy-outline" size={20} color={colors.textMuted} />
          </Pressable>
          <Pressable
            style={[
              styles.sendButton,
              (!messageText.trim() || sending) && styles.sendButtonDisabled,
            ]}
            disabled={!messageText.trim() || sending}
            onPress={() => void handleSend()}
          >
            <Ionicons name="arrow-up" size={18} color={colors.text} />
          </Pressable>
        </View>
        <Text style={styles.characterCount}>{messageText.length}/{MAX_MESSAGE_LENGTH}</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const shadowCard = {
  shadowColor: "#000000",
  shadowOpacity: 0.05,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fbfbfb",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  centerCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
  },
  headerAvatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatarFallbackText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  headerSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  moreButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 19,
  },
  contextCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 12,
    gap: 10,
    ...shadowCard,
  },
  contextLeft: {
    flexDirection: "row",
    gap: 12,
  },
  contextImage: {
    width: 62,
    height: 62,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  contextImageFallback: {
    width: 62,
    height: 62,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  contextImageFallbackText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  contextCopy: {
    flex: 1,
    gap: 4,
  },
  contextBadge: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  contextTitle: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  contextPrice: {
    color: colors.secondary,
    fontSize: 22,
    fontWeight: "700",
  },
  contextActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusRow: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
  },
  statusChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: "#f4f4f4",
    alignItems: "center",
    justifyContent: "center",
  },
  statusChipActive: {
    backgroundColor: colors.secondarySoft,
  },
  statusChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  statusChipTextActive: {
    color: colors.text,
  },
  statusViewerRow: {
    flex: 1,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: "#f4f4f4",
    justifyContent: "center",
  },
  reviewButton: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  reviewPanel: {
    gap: 10,
  },
  reviewBlock: {
    borderRadius: 18,
    backgroundColor: colors.surface,
    padding: 12,
    gap: 10,
    ...shadowCard,
  },
  reviewPanelTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  reviewSummary: {
    gap: 6,
  },
  reviewSummaryStrong: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  reviewSummaryText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  reviewForm: {
    gap: 10,
  },
  ratingRow: {
    flexDirection: "row",
    gap: 8,
  },
  ratingChip: {
    minHeight: 34,
    minWidth: 34,
    paddingHorizontal: 10,
    borderRadius: 17,
    backgroundColor: "#f4f4f4",
    alignItems: "center",
    justifyContent: "center",
  },
  ratingChipActive: {
    backgroundColor: colors.secondarySoft,
  },
  ratingChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  ratingChipTextActive: {
    color: colors.secondaryDark,
  },
  reviewInput: {
    minHeight: 82,
    borderRadius: 16,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
    color: colors.text,
    fontSize: 14,
  },
  reviewSubmitButton: {
    minHeight: 38,
    borderRadius: 19,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 14,
  },
  reviewSubmitButtonDisabled: {
    opacity: 0.7,
  },
  reviewSubmitButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  statusViewerValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  messagesContent: {
    paddingVertical: 6,
    gap: 10,
  },
  loadOlderButton: {
    alignSelf: "center",
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...shadowCard,
  },
  loadOlderText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  messageGroup: {
    gap: 6,
  },
  messageTimeRow: {
    alignItems: "center",
  },
  messageTimeSeparator: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
  },
  messageBubbleRow: {
    alignSelf: "flex-start",
    maxWidth: "86%",
    gap: 4,
    flexDirection: "row",
    alignItems: "flex-end",
  },
  messageBubbleRowOwn: {
    alignSelf: "flex-end",
  },
  messageAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
  },
  messageAvatarFallback: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  messageAvatarFallbackText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },
  messageBubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: "#eef1f4",
    ...shadowCard,
  },
  messageBubbleOwn: {
    backgroundColor: "#fff1a8",
  },
  messageText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  messageTextOwn: {
    color: colors.text,
  },
  messageExactTimeRow: {
    alignSelf: "flex-start",
    paddingLeft: 34,
  },
  messageExactTimeRowOwn: {
    alignSelf: "flex-end",
    paddingLeft: 0,
    paddingRight: 4,
  },
  messageExactTime: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "600",
    paddingHorizontal: 4,
  },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 12,
  },
  composerWrap: {
    gap: 6,
    paddingBottom: 12,
    paddingHorizontal: 4,
  },
  composerCard: {
    minHeight: 52,
    borderRadius: 26,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    ...shadowCard,
  },
  composerIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  composerInput: {
    flex: 1,
    maxHeight: 100,
    color: colors.text,
    fontSize: 14,
    paddingTop: 8,
    paddingBottom: 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#d7d7d7",
  },
  characterCount: {
    alignSelf: "flex-end",
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
    paddingRight: 8,
  },
});
