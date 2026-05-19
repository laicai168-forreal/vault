import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ListRenderItem,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { fetchMobileOrderHistory } from "../../services/userProfile";
import { colors } from "../../theme/colors";
import {
  MobileDirectConversationListItem,
  MobileOrderHistoryItem,
} from "../../types/user";

type OrderRole = "selling" | "buying";

type MeOrderHistoryScreenProps = {
  onBack: () => void;
  onOpenConversation?: (item: MobileDirectConversationListItem) => void;
};

const PAGE_SIZE = 20;

function formatCurrency(amount?: number | null, currency?: string | null) {
  if (amount === undefined || amount === null) {
    return null;
  }

  return `${currency || "USD"} ${amount}`;
}

function formatDate(value?: string | null) {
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

export function MeOrderHistoryScreen({
  onBack,
  onOpenConversation,
}: MeOrderHistoryScreenProps) {
  const [items, setItems] = useState<MobileOrderHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [role, setRole] = useState<OrderRole>("selling");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPage = async (
    offset: number,
    replace = false,
    nextRole: OrderRole = role
  ) => {
    const response = await fetchMobileOrderHistory({
      role: nextRole,
      limit: PAGE_SIZE,
      offset,
    });

    setItems((current) =>
      replace ? response.items || [] : [...current, ...(response.items || [])]
    );
    setTotal(response.total || 0);
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        await loadPage(0, true, role);
      } catch (error: any) {
        if (!cancelled) {
          setErrorMessage(error?.message || "Failed to load order history.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [role]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMessage(null);
    try {
      await loadPage(0, true, role);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to refresh order history.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || loading || items.length >= total) {
      return;
    }

    setLoadingMore(true);
    try {
      await loadPage(items.length, false, role);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load more order history.");
    } finally {
      setLoadingMore(false);
    }
  };

  const renderItem: ListRenderItem<MobileOrderHistoryItem> = ({ item }) => {
    const conversationItem: MobileDirectConversationListItem = {
      conversationId: item.conversationId,
      partnerUserId: item.partnerUserId,
      conversationType: "showroom_transaction",
      partner: item.partner,
      lastMessageAt: item.lastMessageAt,
      lastMessagePreview: item.lastMessagePreview,
      lastMessageSenderId: item.lastMessageSenderId,
      pendingRequest: false,
      unreadCount: item.unreadCount || 0,
      mode: "transaction",
      isFriend: false,
      blocking: false,
      blockedBy: false,
      canSendMedia: false,
      showroomContext: item.showroomContext,
    };

    return (
      <Pressable
        style={styles.card}
        onPress={() => onOpenConversation?.(conversationItem)}
      >
        <View style={styles.imageFrame}>
          {item.showroomContext.imageUrl ? (
            <Image source={{ uri: item.showroomContext.imageUrl }} style={styles.image} />
          ) : (
            <View style={styles.imageFallback}>
              <Text style={styles.imageFallbackText}>No Image</Text>
            </View>
          )}
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>
                {role === "selling" ? "Selling" : "Buying"}
              </Text>
            </View>
            <Text style={styles.dateText}>{formatDate(item.lastMessageAt)}</Text>
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {item.showroomContext.title || "Marketplace listing"}
          </Text>

          <Text style={styles.partnerText} numberOfLines={1}>
            {role === "selling" ? "Buyer" : "Seller"} · {item.partner?.username || "Collector"}
          </Text>

          <View style={styles.metaRow}>
            <Text style={styles.statusText}>
              {item.showroomContext.transactionStatus || "available"}
            </Text>
            {!!formatCurrency(item.showroomContext.price, item.showroomContext.currency) && (
              <Text style={styles.priceText}>
                {formatCurrency(item.showroomContext.price, item.showroomContext.currency)}
              </Text>
            )}
          </View>

          {!!item.reviewState && (
            <Text style={styles.reviewStateText}>
              {item.reviewState.viewerHasReviewed
                ? "You reviewed"
                : item.showroomContext.transactionStatus === "sold"
                  ? "Review available"
                  : "Review locked"}
              {" · "}
              {item.reviewState.partnerHasReviewed ? "Partner reviewed" : "Partner pending"}
            </Text>
          )}
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading order history...</Text>
      </View>
    );
  }

  if (errorMessage && !items.length) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load order history</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
        <Pressable style={styles.retryButton} onPress={() => void handleRefresh()}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => `${item.role}:${item.conversationId}`}
      renderItem={renderItem}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      refreshing={refreshing}
      onRefresh={() => void handleRefresh()}
      onEndReachedThreshold={0.35}
      onEndReached={() => void handleLoadMore()}
      ListHeaderComponent={
        <View style={styles.header}>
          <Pressable style={styles.backRow} onPress={onBack}>
            <Ionicons name="chevron-back" size={18} color={colors.text} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
          <Text style={styles.heading}>Order History</Text>
          <Text style={styles.subheading}>
            {total} {role === "selling" ? "selling" : "buying"} entr{total === 1 ? "y" : "ies"}
          </Text>
          <View style={styles.tabRow}>
            {[
              { key: "selling", label: "Selling" },
              { key: "buying", label: "Buying" },
            ].map((item) => {
              const active = role === item.key;
              return (
                <Pressable
                  key={item.key}
                  style={[styles.tabButton, active && styles.tabButtonActive]}
                  onPress={() => setRole(item.key as OrderRole)}
                >
                  <Text
                    style={[styles.tabButtonText, active && styles.tabButtonTextActive]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.centerTitle}>No order history yet</Text>
          <Text style={styles.centerCopy}>
            Your marketplace conversations will show up here once you start buying or selling.
          </Text>
        </View>
      }
      ListFooterComponent={
        loadingMore ? (
          <View style={styles.footerLoader}>
            <ActivityIndicator color={colors.secondary} />
          </View>
        ) : null
      }
    />
  );
}

const shadowCard = {
  shadowColor: "#000000",
  shadowOpacity: 0.06,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 7 },
  elevation: 3,
};

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 132,
    gap: 12,
  },
  header: {
    marginBottom: 14,
    gap: 8,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
  },
  backText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  heading: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
  },
  subheading: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
  },
  tabButton: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  tabButtonActive: {
    backgroundColor: colors.secondarySoft,
  },
  tabButtonText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  tabButtonTextActive: {
    color: colors.secondaryDark,
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    overflow: "hidden",
    ...shadowCard,
  },
  imageFrame: {
    aspectRatio: 1.3,
    backgroundColor: "#ececec",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  imageFallbackText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  cardBody: {
    padding: 14,
    gap: 8,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  roleBadge: {
    minHeight: 24,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  roleBadgeText: {
    color: colors.secondaryDark,
    fontSize: 11,
    fontWeight: "700",
  },
  dateText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
  },
  partnerText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  statusText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  priceText: {
    color: colors.secondaryDark,
    fontSize: 13,
    fontWeight: "700",
  },
  reviewStateText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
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
    textAlign: "center",
  },
  centerCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  emptyState: {
    paddingTop: 40,
    paddingHorizontal: 28,
    alignItems: "center",
    gap: 10,
  },
  retryButton: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  retryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  footerLoader: {
    paddingVertical: 14,
    alignItems: "center",
  },
});
