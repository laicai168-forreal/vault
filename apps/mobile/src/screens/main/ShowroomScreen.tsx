import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  fetchMobileShowroomPosts,
  fetchMobileTrendingShowroomTags,
} from "../../services/showroom";
import { colors } from "../../theme/colors";
import {
  MobileShowroomPost,
  MobileShowroomTrendingTag,
} from "../../types/showroom";

type ShowroomMode = "showroom" | "marketplace";

type ShowroomScreenProps = {
  onCreate?: () => void;
  mode: ShowroomMode;
  onChangeMode: (mode: ShowroomMode) => void;
  onOpenPost?: (postId: string) => void;
  onOpenProfile?: (userId: string) => void;
  tagKey?: string;
  carFilter?: { id: string; label: string } | null;
  onChangeTagKey?: (tag: string) => void;
  onChangeCarFilter?: (car: { id: string; label: string } | null) => void;
};

const SCREEN_WIDTH = Dimensions.get("window").width;
const HORIZONTAL_PADDING = 6;
const COLUMN_GAP = 6;
const COLUMN_WIDTH = (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - COLUMN_GAP) / 2;

function formatPrice(post: MobileShowroomPost) {
  const amount = post.selling_details?.price;
  if (amount === undefined || amount === null) {
    return null;
  }

  return `${post.selling_details?.currency || "USD"} ${amount}`;
}

function estimateCardHeight(
  post: MobileShowroomPost,
  ratio: number | undefined,
  isMarketplace: boolean,
) {
  const safeRatio = ratio && ratio > 0 ? ratio : 1;
  const imageHeight = Math.max(160, Math.min(340, COLUMN_WIDTH / safeRatio));
  const copyHeight = isMarketplace ? 132 : 120;
  return imageHeight + copyHeight;
}

function loadImageRatio(imageUrl: string): Promise<number> {
  return new Promise((resolve) => {
    Image.getSize(
      imageUrl,
      (width, height) => {
        if (!width || !height) {
          resolve(1);
          return;
        }
        resolve(width / height);
      },
      () => resolve(1),
    );
  });
}

export function ShowroomScreen({
  onCreate,
  mode,
  onChangeMode,
  onOpenPost,
  onOpenProfile,
  tagKey = "",
  carFilter = null,
  onChangeTagKey,
  onChangeCarFilter,
}: ShowroomScreenProps) {
  const [items, setItems] = useState<MobileShowroomPost[]>([]);
  const [trendingTags, setTrendingTags] = useState<MobileShowroomTrendingTag[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [imageRatios, setImageRatios] = useState<Record<string, number>>({});
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const isMarketplace = mode === "marketplace";

  const loadFeed = async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage(null);

    try {
      const response = await fetchMobileShowroomPosts({
        limit: 20,
        offset: 0,
        postType: isMarketplace ? "selling" : undefined,
        feedMode: isMarketplace ? "popular" : "recent",
        tagKey: tagKey || undefined,
        carId: carFilter?.id || undefined,
      });

      const nextItems = response.items || [];
      const nextRatios = await Promise.all(
        nextItems.map(async (post) => {
          const imageUrl = post.images?.[0]?.imageUrl;
          if (!imageUrl) {
            return [post.id, 1] as const;
          }

          const ratio = await loadImageRatio(imageUrl);
          return [post.id, ratio] as const;
        }),
      );

      setImageRatios(Object.fromEntries(nextRatios));
      setItems(nextItems);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load showroom.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    fetchMobileTrendingShowroomTags({ limit: 8 })
      .then((response) => {
        if (!cancelled) {
          setTrendingTags(response.items || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTrendingTags([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void loadFeed(false);
  }, [carFilter?.id, mode, tagKey]);

  const columns = useMemo(() => {
    const left: MobileShowroomPost[] = [];
    const right: MobileShowroomPost[] = [];
    let leftHeight = 0;
    let rightHeight = 0;

    items.forEach((post) => {
      const nextHeight = estimateCardHeight(
        post,
        imageRatios[post.id],
        isMarketplace,
      );

      if (leftHeight <= rightHeight) {
        left.push(post);
        leftHeight += nextHeight;
      } else {
        right.push(post);
        rightHeight += nextHeight;
      }
    });

    return [left, right];
  }, [imageRatios, isMarketplace, items]);

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>
          Loading {isMarketplace ? "marketplace" : "showroom"}...
        </Text>
      </View>
    );
  }

  if (errorMessage && !items.length) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>
          Could not load {isMarketplace ? "marketplace" : "showroom"}
        </Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadFeed(true)}
        />
      }
      showsVerticalScrollIndicator={false}
      onTouchStart={(event) => {
        touchStartRef.current = {
          x: event.nativeEvent.pageX,
          y: event.nativeEvent.pageY,
        };
      }}
      onTouchEnd={(event) => {
        const start = touchStartRef.current;
        if (!start) return;

        const dx = event.nativeEvent.pageX - start.x;
        const dy = event.nativeEvent.pageY - start.y;

        if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.15) {
          return;
        }

        if (dx < 0 && mode === "showroom") {
          onChangeMode("marketplace");
        } else if (dx > 0 && mode === "marketplace") {
          onChangeMode("showroom");
        }
      }}
    >
      <View style={styles.segmentRow}>
        <Pressable
          style={[
            styles.segmentButton,
            !isMarketplace && styles.segmentButtonActive,
          ]}
          onPress={() => onChangeMode("showroom")}
        >
          <Text
            style={[
              styles.segmentLabel,
              !isMarketplace && styles.segmentLabelActive,
            ]}
          >
            Showroom
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.segmentButton,
            isMarketplace && styles.segmentButtonActive,
          ]}
          onPress={() => onChangeMode("marketplace")}
        >
          <Text
            style={[
              styles.segmentLabel,
              isMarketplace && styles.segmentLabelActive,
            ]}
          >
            Marketplace
          </Text>
        </Pressable>
      </View>

      {onCreate && (
        <Pressable
          onPress={onCreate}
          style={{
            alignSelf: "flex-end",
            margin: 12,
            paddingVertical: 10,
            paddingHorizontal: 16,
            borderRadius: 24,
            backgroundColor: colors.primary,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "700" }}>
            {isMarketplace ? "+ Sell an item" : "+ Share a showroom post"}
          </Text>
        </Pressable>
      )}
      {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}

      {tagKey || carFilter ? (
        <View style={styles.discoveryBanner}>
          <View style={styles.discoveryCopy}>
            <Text style={styles.discoveryTitle}>
              {tagKey
                ? `Topic: #${tagKey}`
                : `Car: ${carFilter?.label || "Linked car"}`}
            </Text>
            <Text style={styles.discoveryText}>
              {tagKey
                ? "Showing posts around this topic."
                : "Showing posts linked to this model."}
            </Text>
          </View>
          <Pressable
            style={styles.discoveryClear}
            onPress={() => {
              onChangeTagKey?.("");
              onChangeCarFilter?.(null);
            }}
          >
            <Text style={styles.discoveryClearText}>Clear</Text>
          </Pressable>
        </View>
      ) : null}

      {!!trendingTags.length && !tagKey && !carFilter ? (
        <View style={styles.trendingBlock}>
          <View style={styles.trendingHeader}>
            <Text style={styles.trendingTitle}>Trending Topics</Text>
            <Text style={styles.trendingCopy}>
              Jump into current collector conversations.
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.trendingRow}
          >
            {trendingTags.map((tag) => (
              <Pressable
                key={tag.tagKey}
                style={styles.trendingChip}
                onPress={() => {
                  onChangeCarFilter?.(null);
                  onChangeTagKey?.(tag.tagKey.replace(/^#/, ""));
                }}
              >
                <Text style={styles.trendingChipText}>{tag.displayName}</Text>
                <Text style={styles.trendingChipMeta}>{tag.postCount}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.masonryWrap}>
        {columns.map((columnItems, columnIndex) => (
          <View key={`column-${columnIndex}`} style={styles.column}>
            {columnItems.map((post) => {
              const imageUrl = post.images?.[0]?.imageUrl || undefined;
              const price = formatPrice(post);
              const ratio = imageRatios[post.id] || 1;
              const imageHeight = Math.max(
                160,
                Math.min(340, COLUMN_WIDTH / ratio),
              );

              return (
                <Pressable
                  key={post.id}
                  style={[styles.postCard, isMarketplace && styles.marketCard]}
                  onPress={() => onOpenPost?.(post.id)}
                >
                  <View
                    style={[styles.postImageFrame, { height: imageHeight }]}
                  >
                    {imageUrl ? (
                      <Image
                        source={{ uri: imageUrl }}
                        style={styles.postImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.postImageFallback}>
                        <Text style={styles.postImageFallbackText}>
                          No Image
                        </Text>
                      </View>
                    )}
                    {isMarketplace ? (
                      <View style={styles.marketBadge}>
                        <Text style={styles.marketBadgeText}>Selling</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.postCopy}>
                    {!isMarketplace && (
                      <Pressable
                        onPress={(event) => {
                          event.stopPropagation();
                          if (post.author?.id) {
                            onOpenProfile?.(post.author.id);
                          }
                        }}
                      >
                        <Text style={styles.postAuthor}>
                          {post.author?.username || "Collector"}
                        </Text>
                      </Pressable>
                    )}
                    <Text style={styles.postTitle} numberOfLines={2}>
                      {post.title || "Untitled post"}
                    </Text>

                    {isMarketplace ? (
                      <>
                        {!!price && (
                          <Text style={styles.postPrice}>{price}</Text>
                        )}
                        <Text style={styles.postMeta} numberOfLines={1}>
                          {(
                            post.selling_details?.sellingStatus ||
                            post.selling_details?.selling_status ||
                            "available"
                          ).toUpperCase()}
                        </Text>
                        <Text style={styles.postSeller} numberOfLines={1}>
                          {post.author?.username || "Collector"}
                        </Text>
                      </>
                    ) : (
                      <Text style={styles.postMeta}>
                        {post.like_count || 0} likes · {post.comment_count || 0}{" "}
                        comments
                      </Text>
                    )}

                    {!!post.tags?.length && (
                      <View style={styles.discoveryChipWrap}>
                        {post.tags.slice(0, 2).map((tag) => (
                          <Pressable
                            key={`${post.id}-${tag}`}
                            style={styles.discoveryChip}
                            onPress={(event) => {
                              event.stopPropagation();
                              onChangeCarFilter?.(null);
                              onChangeTagKey?.(tag.replace(/^#/, ""));
                            }}
                          >
                            <Text style={styles.discoveryChipText}>{tag}</Text>
                          </Pressable>
                        ))}
                      </View>
                    )}

                    {!!post.cars?.length && (
                      <View style={styles.discoveryChipWrap}>
                        {post.cars.slice(0, 1).map((car) => (
                          <Pressable
                            key={car.id}
                            style={styles.discoveryChip}
                            onPress={(event) => {
                              event.stopPropagation();
                              onChangeTagKey?.("");
                              onChangeCarFilter?.({
                                id: car.id,
                                label:
                                  car.title ||
                                  car.originalId ||
                                  car.brand ||
                                  "Linked car",
                              });
                            }}
                          >
                            <Text
                              style={styles.discoveryChipText}
                              numberOfLines={1}
                            >
                              {car.title ||
                                car.originalId ||
                                car.brand ||
                                "Linked car"}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {!items.length && (
        <Text style={styles.emptyCopy}>
          No {isMarketplace ? "marketplace" : "showroom"} posts yet.
        </Text>
      )}
    </ScrollView>
  );
}

const shadowCard = {
  shadowColor: "#000000",
  shadowOpacity: 0.03,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 1,
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: 6,
    paddingBottom: 132,
    gap: 8,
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
  segmentRow: {
    flexDirection: "row",
    gap: 18,
    alignItems: "center",
    paddingHorizontal: 2,
    paddingBottom: 0,
  },
  segmentButton: {
    minHeight: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentButtonActive: {
    borderBottomWidth: 2,
    borderBottomColor: colors.secondary,
  },
  segmentLabel: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: "500",
  },
  segmentLabelActive: {
    color: colors.text,
    fontWeight: "700",
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 19,
  },
  discoveryBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderRadius: 16,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...shadowCard,
  },
  discoveryCopy: {
    flex: 1,
    gap: 2,
  },
  discoveryTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  discoveryText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 15,
  },
  discoveryClear: {
    minHeight: 30,
    paddingHorizontal: 10,
    borderRadius: 15,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  discoveryClearText: {
    color: colors.secondaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  trendingBlock: {
    gap: 8,
  },
  trendingHeader: {
    gap: 2,
    paddingHorizontal: 2,
  },
  trendingTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  trendingCopy: {
    color: colors.textMuted,
    fontSize: 11,
  },
  trendingRow: {
    gap: 8,
    paddingRight: 12,
  },
  trendingChip: {
    minHeight: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    ...shadowCard,
  },
  trendingChipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "600",
  },
  trendingChipMeta: {
    color: colors.secondaryDark,
    fontSize: 11,
    fontWeight: "700",
  },
  masonryWrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: COLUMN_GAP,
  },
  column: {
    flex: 1,
    gap: 6,
  },
  postCard: {
    backgroundColor: "transparent",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 0,
  },
  marketCard: {
    backgroundColor: "transparent",
  },
  postImageFrame: {
    width: "100%",
    backgroundColor: colors.primarySoft,
    position: "relative",
  },
  postImage: {
    width: "100%",
    height: "100%",
  },
  postImageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  postImageFallbackText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  marketBadge: {
    position: "absolute",
    top: 7,
    left: 7,
    minHeight: 20,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  marketBadgeText: {
    color: colors.secondaryDark,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  postCopy: {
    paddingHorizontal: 8,
    paddingTop: 7,
    paddingBottom: 9,
    gap: 4,
  },
  postAuthor: {
    color: colors.secondary,
    fontSize: 10,
    fontWeight: "500",
  },
  postTitle: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
  postPrice: {
    color: colors.secondary,
    fontSize: 17,
    fontWeight: "700",
  },
  postMeta: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 14,
  },
  postSeller: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "400",
  },
  discoveryChipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  discoveryChip: {
    minHeight: 22,
    maxWidth: "100%",
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  discoveryChipText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "600",
  },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
});
