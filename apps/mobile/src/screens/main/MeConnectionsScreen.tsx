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

import {
  fetchMobileCurrentUserProfile,
  fetchMobilePublicFollowers,
  fetchMobilePublicFollowing,
} from "../../services/userProfile";
import { colors } from "../../theme/colors";
import {
  MobilePublicUserConnectionItem,
  MobileUserProfile,
} from "../../types/user";

type MeConnectionsScreenProps = {
  mode: "followers" | "following";
  onBack: () => void;
  onOpenProfile?: (userId: string) => void;
};

const PAGE_SIZE = 20;

function getInitial(value?: string | null) {
  if (!value?.trim()) return "C";
  return value.trim().charAt(0).toUpperCase();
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

export function MeConnectionsScreen({
  mode,
  onBack,
  onOpenProfile,
}: MeConnectionsScreenProps) {
  const [viewer, setViewer] = useState<MobileUserProfile | null>(null);
  const [items, setItems] = useState<MobilePublicUserConnectionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPage = async (offset: number, replace = false) => {
    const me = viewer || (await fetchMobileCurrentUserProfile());
    if (!me.id) {
      throw new Error("Missing current user id.");
    }

    if (!viewer) {
      setViewer(me);
    }

    const response =
      mode === "followers"
        ? await fetchMobilePublicFollowers(me.id, { limit: PAGE_SIZE, offset })
        : await fetchMobilePublicFollowing(me.id, { limit: PAGE_SIZE, offset });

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
        await loadPage(0, true);
      } catch (error: any) {
        if (!cancelled) {
          setErrorMessage(
            error?.message ||
              `Failed to load ${mode === "followers" ? "followers" : "following"}.`
          );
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
  }, [mode]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMessage(null);
    try {
      await loadPage(0, true);
    } catch (error: any) {
      setErrorMessage(
        error?.message ||
          `Failed to refresh ${mode === "followers" ? "followers" : "following"}.`
      );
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
      await loadPage(items.length);
    } catch (error: any) {
      setErrorMessage(
        error?.message ||
          `Failed to load more ${mode === "followers" ? "followers" : "following"}.`
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const renderItem: ListRenderItem<MobilePublicUserConnectionItem> = ({ item }) => (
    <Pressable style={styles.row} onPress={() => onOpenProfile?.(item.id)}>
      {item.profile_image_url ? (
        <Image source={{ uri: item.profile_image_url }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarFallback}>
          <Text style={styles.avatarFallbackText}>{getInitial(item.username)}</Text>
        </View>
      )}
      <View style={styles.copy}>
        <Text style={styles.name}>{item.username || "Collector"}</Text>
        <Text style={styles.bio} numberOfLines={2}>
          {item.bio || "No bio yet."}
        </Text>
      </View>
      <View style={styles.side}>
        {!!item.followed_at && <Text style={styles.date}>{formatDate(item.followed_at)}</Text>}
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </Pressable>
  );

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>
          Loading {mode === "followers" ? "followers" : "following"}...
        </Text>
      </View>
    );
  }

  if (errorMessage && !items.length) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load this network list</Text>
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
      keyExtractor={(item) => item.id}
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
          <Text style={styles.heading}>
            {mode === "followers" ? "Followers" : "Following"}
          </Text>
          <Text style={styles.subheading}>
            {total} {mode === "followers" ? "follower" : "following connection"}
            {total === 1 ? "" : "s"}
          </Text>
          {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.centerTitle}>
            No {mode === "followers" ? "followers" : "following"} yet
          </Text>
          <Text style={styles.centerCopy}>
            {mode === "followers"
              ? "Once collectors follow you, they will appear here."
              : "Collectors you follow will appear here."}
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
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 5 },
  elevation: 2,
};

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 132,
  },
  header: {
    marginBottom: 14,
    gap: 6,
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
    fontSize: 13,
    lineHeight: 19,
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 12,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...shadowCard,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primarySoft,
  },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarFallbackText: {
    color: colors.secondaryDark,
    fontSize: 20,
    fontWeight: "700",
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  name: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  bio: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  side: {
    alignItems: "flex-end",
    gap: 4,
  },
  date: {
    color: colors.textMuted,
    fontSize: 11,
  },
  emptyState: {
    paddingTop: 48,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 10,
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
    fontSize: 14,
    fontWeight: "700",
  },
  footerLoader: {
    paddingVertical: 18,
  },
});
