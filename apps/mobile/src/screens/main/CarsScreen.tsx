import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ListRenderItem,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  fetchMobileBrands,
  fetchMobileCars,
  fetchMobileOwnedCars,
  getMobileCarImageUrl,
} from "../../services/carCatalog";
import { colors } from "../../theme/colors";
import { MobileBrand, MobileCar } from "../../types/car";

const PAGE_SIZE = 20;
type ReleaseSortMode = "default" | "release-old" | "release-new";

type CarsScreenProps = {
  onOpenCar?: (carId: string) => void;
  onOpenBrands?: () => void;
  onOpenAddMissingCar?: () => void;
  onOpenMySuggestions?: () => void;
  selectedBrandId?: string;
  onChangeSelectedBrandId?: (brandId: string) => void;
  carStateOverrides?: Record<
    string,
    {
      own?: boolean;
      liked?: boolean;
      loadingOwn?: boolean;
      loadingLiked?: boolean;
    }
  >;
  onToggleOwn?: (carId: string, currentOwn: boolean) => void;
  onToggleLiked?: (carId: string, currentLiked: boolean) => void;
};

export function CarsScreen({
  onOpenCar,
  onOpenBrands,
  onOpenAddMissingCar,
  onOpenMySuggestions,
  selectedBrandId: selectedBrandIdProp,
  onChangeSelectedBrandId,
  carStateOverrides = {},
  onToggleOwn,
  onToggleLiked,
}: CarsScreenProps) {
  const [cars, setCars] = useState<MobileCar[]>([]);
  const [brands, setBrands] = useState<MobileBrand[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [selectedBrandIdState, setSelectedBrandIdState] = useState<string>("");
  const [showOwnedOnly, setShowOwnedOnly] = useState(false);
  const [releaseSortMode, setReleaseSortMode] = useState<ReleaseSortMode>("default");
  const [toolsOpen, setToolsOpen] = useState(false);
  const selectedBrandId = selectedBrandIdProp ?? selectedBrandIdState;

  const parseReleaseTimestamp = (car: MobileCar) => {
    const candidates = [car.release_date_approximate, car.release_date_ai];

    for (const rawValue of candidates) {
      if (!rawValue) {
        continue;
      }

      const value = rawValue.trim();
      if (!value) {
        continue;
      }

      const direct = Date.parse(value);
      if (!Number.isNaN(direct)) {
        return direct;
      }

      const yearMonthMatch = value.match(/^(\d{4})[-/](\d{1,2})$/);
      if (yearMonthMatch) {
        const [, year, month] = yearMonthMatch;
        return Date.UTC(Number(year), Number(month) - 1, 1);
      }

      const yearMatch = value.match(/^(\d{4})$/);
      if (yearMatch) {
        return Date.UTC(Number(yearMatch[1]), 0, 1);
      }
    }

    return null;
  };

  const visibleCars = (() => {
    const ownedFiltered = showOwnedOnly
      ? cars.filter((car) => {
          const override = carStateOverrides[car.id] || {};
          return override.own ?? car.own ?? false;
        })
      : cars;

    if (releaseSortMode === "default") {
      return ownedFiltered;
    }

    return [...ownedFiltered].sort((left, right) => {
      const leftRelease = parseReleaseTimestamp(left);
      const rightRelease = parseReleaseTimestamp(right);

      if (leftRelease === null && rightRelease === null) {
        return left.title.localeCompare(right.title);
      }
      if (leftRelease === null) {
        return 1;
      }
      if (rightRelease === null) {
        return -1;
      }

      return releaseSortMode === "release-old"
        ? leftRelease - rightRelease
        : rightRelease - leftRelease;
    });
  })();

  const updateSelectedBrandId = (brandId: string) => {
    if (onChangeSelectedBrandId) {
      onChangeSelectedBrandId(brandId);
      return;
    }

    setSelectedBrandIdState(brandId);
  };

  const loadCars = async (nextPage: number, mode: "replace" | "append") => {
    if (mode === "replace") {
      setLoading(true);
      setErrorMessage(null);
    } else {
      setLoadingMore(true);
    }

    try {
      const selectedBrandName =
        brands.find((brand) => brand.id === selectedBrandId)?.name || undefined;

      const response = showOwnedOnly
        ? await fetchMobileOwnedCars({
            page: nextPage,
            pageSize: PAGE_SIZE,
            keyword,
            brandName: selectedBrandName,
          })
        : await fetchMobileCars({
            limit: PAGE_SIZE,
            offset: (nextPage - 1) * PAGE_SIZE,
            keyword,
            brandId: selectedBrandId || undefined,
          });

      setPages(response.pages);
      setPage(nextPage);
      setCars((current) =>
        mode === "replace" ? response.items : [...current, ...response.items]
      );
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load cars.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadCars(1, "replace");
  }, [keyword, selectedBrandId, showOwnedOnly, brands]);

  useEffect(() => {
    void fetchMobileBrands()
      .then(setBrands)
      .catch(() => {
        // Keep the catalog usable even if brands fail temporarily.
      });
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setKeyword(keywordInput.trim());
    }, 350);

    return () => clearTimeout(timeout);
  }, [keywordInput]);

  const handleRefresh = () => {
    setRefreshing(true);
    void loadCars(1, "replace");
  };

  const handleToolPress = (toolKey: "add-missing" | "my-suggestions") => {
    setToolsOpen(false);
    if (toolKey === "add-missing") {
      onOpenAddMissingCar?.();
      return;
    }

    onOpenMySuggestions?.();
  };

  const handleLoadMore = () => {
    if (loading || loadingMore || refreshing) {
      return;
    }

    if (page >= pages) {
      return;
    }

    void loadCars(page + 1, "append");
  };

  const renderItem: ListRenderItem<MobileCar> = ({ item }) => {
    const override = carStateOverrides[item.id] || {};
    const imageUrl =
      getMobileCarImageUrl(item.images?.[0]?.s3_url, 700) ??
      item.images?.[0]?.original_url ??
      undefined;
    const brandLabel = item.product_line || item.brand || "Diecast";
    const metaLine =
      item.release_date_approximate || item.release_date_ai || item.make || item.make_ai;
    const own = override.own ?? item.own ?? false;
    const liked = override.liked ?? item.liked ?? false;
    const loadingOwn = override.loadingOwn ?? false;
    const loadingLiked = override.loadingLiked ?? false;

    return (
      <View style={styles.cardWrap}>
        <View style={[styles.card, own && styles.cardOwned]}>
          <Pressable onPress={() => onOpenCar?.(item.id)}>
            <View style={styles.imageFrame}>
              {own ? (
                <View style={styles.ownedBadge}>
                  <Ionicons name="albums" size={12} color={colors.secondary} />
                  <Text style={styles.ownedBadgeText}>Owned</Text>
                </View>
              ) : null}
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
              ) : (
                <View style={styles.imageFallback}>
                  <Text style={styles.imageFallbackText}>No Image</Text>
                </View>
              )}
            </View>
          </Pressable>
          <View style={styles.cardBody}>
            <Pressable onPress={() => onOpenCar?.(item.id)}>
              <Text style={styles.brand}>{brandLabel}</Text>
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.originalId} numberOfLines={1}>
                {item.original_id || " "}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {metaLine || " "}
              </Text>
            </Pressable>
            <View style={styles.actionRow}>
              <Pressable
                style={[styles.actionButton, own && styles.actionButtonActive]}
                disabled={loadingOwn}
                onPress={() => onToggleOwn?.(item.id, own)}
              >
                <Ionicons
                  name={own ? "albums" : "albums-outline"}
                  size={15}
                  color={own ? colors.secondary : colors.textMuted}
                />
                <Text
                  style={[
                    styles.actionButtonText,
                    own && styles.actionButtonTextActive,
                  ]}
                >
                  {loadingOwn ? "..." : own ? "Owned" : "Own"}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.actionButton, liked && styles.actionButtonActive]}
                disabled={loadingLiked}
                onPress={() => onToggleLiked?.(item.id, liked)}
              >
                <Ionicons
                  name={liked ? "heart" : "heart-outline"}
                  size={15}
                  color={liked ? colors.secondary : colors.textMuted}
                />
                <Text
                  style={[
                    styles.actionButtonText,
                    liked && styles.actionButtonTextActive,
                  ]}
                >
                  {loadingLiked ? "..." : liked ? "Liked" : "Like"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    );
  };

  if (loading && cars.length === 0) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.stateCopy}>Loading cars...</Text>
      </View>
    );
  }

  if (errorMessage && cars.length === 0) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.stateTitle}>Could not load cars</Text>
        <Text style={styles.stateCopy}>{errorMessage}</Text>
        <Pressable style={styles.retryButton} onPress={() => void loadCars(1, "replace")}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <FlatList
        data={visibleCars}
        keyExtractor={(item) => item.id}
        numColumns={2}
        renderItem={renderItem}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.45}
        onEndReached={handleLoadMore}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.heading}>Cars</Text>
            <Text style={styles.subheading}>
              Browse the catalog with the same two-column, image-first feel as the web app.
            </Text>
            <View style={styles.toolbarRow}>
              <View style={styles.searchWrap}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search cars"
                  placeholderTextColor={colors.textMuted}
                  value={keywordInput}
                  onChangeText={setKeywordInput}
                  autoCapitalize="none"
                  returnKeyType="search"
                />
              </View>
              <Pressable style={styles.toolsButton} onPress={onOpenBrands}>
                <Text style={styles.toolsButtonText}>Brands</Text>
              </Pressable>
              <Pressable style={styles.toolsButton} onPress={() => setToolsOpen(true)}>
                <Text style={styles.toolsButtonText}>Tools</Text>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.brandChips}
            >
              <Pressable
                style={[
                  styles.brandChip,
                  !selectedBrandId && styles.brandChipActive,
                ]}
                onPress={() => updateSelectedBrandId("")}
              >
                <Text
                  style={[
                    styles.brandChipText,
                    !selectedBrandId && styles.brandChipTextActive,
                  ]}
                >
                  All Brands
                </Text>
              </Pressable>
              {brands.map((brand) => {
                const active = selectedBrandId === brand.id;
                return (
                  <Pressable
                    key={brand.id}
                    style={[styles.brandChip, active && styles.brandChipActive]}
                    onPress={() => updateSelectedBrandId(brand.id)}
                  >
                    <Text
                      style={[
                        styles.brandChipText,
                        active && styles.brandChipTextActive,
                      ]}
                    >
                      {brand.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.filterRow}>
              <Pressable
                style={[styles.filterChip, showOwnedOnly && styles.filterChipActive]}
                onPress={() => setShowOwnedOnly((current) => !current)}
              >
                <Ionicons
                  name={showOwnedOnly ? "albums" : "albums-outline"}
                  size={14}
                  color={showOwnedOnly ? colors.secondaryDark : colors.textMuted}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    showOwnedOnly && styles.filterChipTextActive,
                  ]}
                >
                  My Collection Only
                </Text>
              </Pressable>
              {([
                ["default", "Catalog Order"],
                ["release-new", "Release New"],
                ["release-old", "Release Old"],
              ] as Array<[ReleaseSortMode, string]>).map(([value, label]) => {
                const active = releaseSortMode === value;

                return (
                  <Pressable
                    key={value}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setReleaseSortMode(value)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <Text style={styles.stateTitle}>{showOwnedOnly ? "No owned cars match this view" : "No cars found"}</Text>
              <Text style={styles.stateCopy}>
                {showOwnedOnly
                  ? "Try turning off the collection-only filter or changing your search."
                  : "Try a different search or brand filter."}
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoading}>
              <ActivityIndicator color={colors.secondary} />
            </View>
          ) : null
        }
      />
      <Modal
        visible={toolsOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setToolsOpen(false)}
      >
        <View style={styles.toolsOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setToolsOpen(false)} />
          <View style={styles.toolsSheet}>
            <Text style={styles.toolsSheetTitle}>Cars Tools</Text>
            <Text style={styles.toolsSheetCopy}>
              These customer tools are part of the migration plan and will be brought over next.
            </Text>

            <Pressable
              style={styles.toolsOption}
              onPress={() => handleToolPress("add-missing")}
            >
              <Text style={styles.toolsOptionTitle}>Add Missing Car</Text>
              <Text style={styles.toolsOptionCopy}>
                Start a new customer suggestion for a car not yet in the catalog.
              </Text>
            </Pressable>

            <Pressable
              style={styles.toolsOption}
              onPress={() => handleToolPress("my-suggestions")}
            >
              <Text style={styles.toolsOptionTitle}>My Suggestions</Text>
              <Text style={styles.toolsOptionCopy}>
                Review the car corrections and additions you have already submitted.
              </Text>
            </Pressable>

            <Pressable style={styles.toolsCloseButton} onPress={() => setToolsOpen(false)}>
              <Text style={styles.toolsCloseButtonText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 132,
  },
  listHeader: {
    marginBottom: 14,
    gap: 10,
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
  toolbarRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  searchWrap: {
    flex: 1,
  },
  searchInput: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 15,
  },
  toolsButton: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  toolsButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  brandChips: {
    paddingTop: 2,
    gap: 8,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  filterChipActive: {
    backgroundColor: colors.secondarySoft,
    borderColor: colors.secondarySoft,
  },
  filterChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  filterChipTextActive: {
    color: colors.secondaryDark,
  },
  brandChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  brandChipActive: {
    backgroundColor: colors.secondarySoft,
    borderColor: colors.secondarySoft,
  },
  brandChipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  brandChipTextActive: {
    color: colors.secondary,
  },
  row: {
    gap: 12,
    marginBottom: 12,
    justifyContent: "flex-start",
  },
  cardWrap: {
    width: "48.2%",
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  cardOwned: {
    borderWidth: 1,
    borderColor: "rgba(210, 76, 30, 0.32)",
    shadowColor: colors.secondary,
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  imageFrame: {
    aspectRatio: 1,
    backgroundColor: "#f7f7f7",
    position: "relative",
  },
  ownedBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    zIndex: 2,
    minHeight: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.94)",
    borderWidth: 1,
    borderColor: "rgba(210, 76, 30, 0.2)",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ownedBadgeText: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  imageFallbackText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  cardBody: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 4,
    minHeight: 96,
  },
  brand: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    minHeight: 40,
  },
  originalId: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    minHeight: 16,
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    minHeight: 16,
  },
  actionRow: {
    marginTop: 6,
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    minHeight: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceMuted,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  actionButtonActive: {
    borderColor: colors.secondarySoft,
    backgroundColor: colors.secondarySoft,
  },
  actionButtonText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  actionButtonTextActive: {
    color: colors.secondary,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  stateTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  stateCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 8,
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: 21,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  retryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  footerLoading: {
    paddingVertical: 16,
  },
  emptyState: {
    paddingVertical: 40,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 6,
  },
  toolsOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.22)",
  },
  toolsSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 12,
  },
  toolsSheetTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  toolsSheetCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  toolsOption: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    padding: 16,
    gap: 6,
  },
  toolsOptionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  toolsOptionCopy: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  toolsCloseButton: {
    marginTop: 4,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  toolsCloseButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
