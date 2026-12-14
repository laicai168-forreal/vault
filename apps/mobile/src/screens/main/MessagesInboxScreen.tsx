import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  TextInput,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { fetchMobileConversations } from "../../services/messages";
import { colors } from "../../theme/colors";
import { MobileDirectConversationListItem, MobileMessageRealtimeEvent } from "../../types/user";

type MessagesInboxScreenProps = {
  onOpenConversation: (item: MobileDirectConversationListItem) => void;
  onUnreadCountChange?: (count: number) => void;
  realtimeEvent?: MobileMessageRealtimeEvent | null;
};

function formatMessageTime(value?: string | null) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function getInitial(value?: string | null) {
  if (!value?.trim()) return "M";
  return value.trim().charAt(0).toUpperCase();
}

export function MessagesInboxScreen({
  onOpenConversation,
  onUnreadCountChange,
  realtimeEvent,
}: MessagesInboxScreenProps) {
  const [items, setItems] = useState<MobileDirectConversationListItem[]>([]);
  const [serverUnreadCount, setServerUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");

  const loadInbox = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "refresh") {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage(null);

    try {
      const response = await fetchMobileConversations();
      setItems(response.items || []);
      setServerUnreadCount(response.totalUnreadCount || 0);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load your messages.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadInbox("initial");
  }, []);

  useEffect(() => {
    if (!realtimeEvent) {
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

    void loadInbox("refresh");
  }, [realtimeEvent?.receivedAt]);

  const unreadCount = useMemo(() => serverUnreadCount, [serverUnreadCount]);

  useEffect(() => {
    onUnreadCountChange?.(unreadCount);
  }, [onUnreadCountChange, unreadCount]);

  const visibleItems = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    if (!keyword) {
      return items;
    }

    return items.filter((item) => {
      const partner = item.partner?.username?.toLowerCase() || "";
      const preview = item.lastMessagePreview?.toLowerCase() || "";
      const title = item.showroomContext?.title?.toLowerCase() || "";
      return partner.includes(keyword) || preview.includes(keyword) || title.includes(keyword);
    });
  }, [items, searchText]);

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading your messages...</Text>
      </View>
    );
  }

  if (errorMessage && !items.length) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load messages</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => void loadInbox("refresh")} />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <Text style={styles.pageTitle}>Messages</Text>
        <View style={styles.topBarActions}>
          <Pressable style={styles.circleAction}>
            <Ionicons name="people-outline" size={18} color={colors.text} />
          </Pressable>
          <Pressable style={styles.circleAction}>
            <Ionicons name="settings-outline" size={18} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search chats, contacts, or listings"
          placeholderTextColor={colors.textMuted}
          value={searchText}
          onChangeText={setSearchText}
        />
      </View>

      {!!unreadCount && (
        <View style={styles.summaryRow}>
          <View style={styles.summaryBadge}>
            <Text style={styles.summaryBadgeValue}>{unreadCount}</Text>
          </View>
          <Text style={styles.summaryCopy}>Unread messages</Text>
        </View>
      )}

      {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}

      <View style={styles.listWrap}>
        {visibleItems.map((item) => {
          const hasContext = !!item.showroomContext?.postId;
          const status = item.showroomContext?.transactionStatus;
          const imageUrl = item.showroomContext?.imageUrl || undefined;

          return (
            <Pressable
              key={`${item.conversationId}:${item.showroomContext?.postId || "direct"}`}
              style={styles.threadCard}
              onPress={() => onOpenConversation(item)}
            >
              <View style={styles.threadLeft}>
                {item.partner?.profileImageUrl ? (
                  <Image source={{ uri: item.partner.profileImageUrl }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarFallbackText}>
                      {getInitial(item.partner?.username)}
                    </Text>
                  </View>
                )}

                <View style={styles.threadCopy}>
                  <View style={styles.threadTop}>
                    <Text style={styles.threadName} numberOfLines={1}>
                      {item.partner?.username || "Collector"}
                    </Text>
                    <Text style={styles.threadTime}>{formatMessageTime(item.lastMessageAt)}</Text>
                  </View>

                  {hasContext ? (
                    <View style={styles.contextRow}>
                      <Text style={styles.contextBadge}>Marketplace</Text>
                      {!!status && (
                        <Text style={styles.contextStatus}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Text>
                      )}
                    </View>
                  ) : (
                    <Text style={styles.modeLabel}>
                      {item.isFriend ? "Friend chat" : "Direct chat"}
                    </Text>
                  )}

                  <Text style={styles.threadPreview} numberOfLines={2}>
                    {item.showroomContext?.title || item.lastMessagePreview || "No messages yet."}
                  </Text>
                </View>
              </View>

              <View style={styles.threadRight}>
                {imageUrl ? (
                  <Image source={{ uri: imageUrl }} style={styles.contextThumb} />
                ) : (
                  <View style={styles.contextThumbFallback}>
                    <Text style={styles.contextThumbFallbackText}>
                      {hasContext ? "Post" : "Chat"}
                    </Text>
                  </View>
                )}
                {!!item.unreadCount && (
                  <View style={styles.unreadBubble}>
                    <Text style={styles.unreadBubbleText}>{item.unreadCount}</Text>
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      {!visibleItems.length && <Text style={styles.emptyCopy}>No conversations yet.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 132,
    gap: 12,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  centerTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  centerCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageTitle: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "700",
  },
  topBarActions: {
    flexDirection: "row",
    gap: 10,
  },
  circleAction: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    minHeight: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 8,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  summaryBadge: {
    minWidth: 26,
    height: 26,
    paddingHorizontal: 7,
    borderRadius: 13,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryBadgeValue: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  summaryCopy: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 19,
  },
  listWrap: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    overflow: "hidden",
  },
  threadCard: {
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f1f1",
  },
  threadLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primarySoft,
  },
  avatarFallback: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarFallbackText: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700",
  },
  threadCopy: {
    flex: 1,
    gap: 3,
  },
  threadTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  threadName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    flex: 1,
  },
  threadTime: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
  },
  contextRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  contextBadge: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  contextStatus: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  modeLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  threadPreview: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  threadRight: {
    alignItems: "flex-end",
    gap: 8,
  },
  contextThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  contextThumbFallback: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  contextThumbFallbackText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  unreadBubble: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBubbleText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 6,
  },
});
