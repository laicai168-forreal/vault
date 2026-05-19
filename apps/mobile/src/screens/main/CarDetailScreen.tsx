import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  fetchMobileCarDetail,
  getMobileCarImageUrl,
} from "../../services/carCatalog";
import { colors } from "../../theme/colors";
import { MobileCarDetail } from "../../types/car";

type CarDetailScreenProps = {
  carId: string;
  onBack: () => void;
  onCorrectInfo?: (carId: string) => void;
  stateOverride?: {
    own?: boolean;
    liked?: boolean;
    loadingOwn?: boolean;
    loadingLiked?: boolean;
  };
  onToggleOwn?: (carId: string, currentOwn: boolean) => void;
  onToggleLiked?: (carId: string, currentLiked: boolean) => void;
};

export function CarDetailScreen({
  carId,
  onBack,
  onCorrectInfo,
  stateOverride,
  onToggleOwn,
  onToggleLiked,
}: CarDetailScreenProps) {
  const [car, setCar] = useState<MobileCarDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const response = await fetchMobileCarDetail(carId);
        if (!cancelled) {
          setCar(response);
          setActiveImageIndex(0);
        }
      } catch (error: any) {
        if (!cancelled) {
          setErrorMessage(error?.message || "Failed to load car details.");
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
  }, [carId]);

  const galleryImages = useMemo(() => {
    const images = (car?.images || [])
      .map((image) => getMobileCarImageUrl(image.s3_url, 1000) || image.original_url)
      .filter(Boolean) as string[];

    if (images.length > 0) {
      return images;
    }

    const fallback = getMobileCarImageUrl(car?.image_url || undefined, 1000);
    return fallback ? [fallback] : [];
  }, [car]);

  const activeImage = galleryImages[activeImageIndex] || galleryImages[0];
  const ownerPreview = car?.owners_preview || [];
  const brandLine = [car?.brand, car?.product_line].filter(Boolean).join(" · ");
  const specBadges = [
    car?.make || car?.make_ai,
    car?.model_ai,
    car?.scale,
    car?.release_date_approximate || car?.release_date_ai,
  ].filter(Boolean) as string[];
  const own = stateOverride?.own ?? car?.own ?? false;
  const liked = stateOverride?.liked ?? car?.liked ?? false;
  const loadingOwn = stateOverride?.loadingOwn ?? false;
  const loadingLiked = stateOverride?.loadingLiked ?? false;

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.stateCopy}>Loading car details...</Text>
      </View>
    );
  }

  if (errorMessage || !car) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.stateTitle}>Could not load this car</Text>
        <Text style={styles.stateCopy}>{errorMessage || "Unknown error."}</Text>
        <Pressable style={styles.backButtonFallback} onPress={onBack}>
          <Text style={styles.backButtonFallbackText}>Back To Cars</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Pressable style={styles.backRow} onPress={onBack}>
        <Ionicons name="chevron-back" size={18} color={colors.text} />
        <Text style={styles.backText}>Back to Cars</Text>
      </Pressable>

      <View style={styles.heroCard}>
        <View style={styles.heroImageFrame}>
          {activeImage ? (
            <Image source={{ uri: activeImage }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={styles.heroImageFallback}>
              <Text style={styles.heroImageFallbackText}>No Image</Text>
            </View>
          )}
        </View>

        {galleryImages.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbnailRow}
          >
            {galleryImages.map((image, index) => {
              const active = index === activeImageIndex;
              return (
                <Pressable
                  key={`${image}-${index}`}
                  style={[
                    styles.thumbnailWrap,
                    active && styles.thumbnailWrapActive,
                  ]}
                  onPress={() => setActiveImageIndex(index)}
                >
                  <Image source={{ uri: image }} style={styles.thumbnailImage} />
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      <View style={styles.summaryCard}>
        {!!brandLine && <Text style={styles.brandLine}>{brandLine}</Text>}
        <Text style={styles.title}>{car.title}</Text>
        {!!car.original_id && <Text style={styles.originalId}>{car.original_id}</Text>}

        {specBadges.length > 0 && (
          <View style={styles.specRow}>
            {specBadges.map((item) => (
              <View key={item} style={styles.specBadge}>
                <Text style={styles.specBadgeText}>{item}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.actionButton, own && styles.actionButtonActive]}
            disabled={loadingOwn}
            onPress={() => onToggleOwn?.(car.id, own)}
          >
            <Ionicons
              name={own ? "albums" : "albums-outline"}
              size={16}
              color={own ? colors.secondary : colors.textMuted}
            />
            <Text
              style={[
                styles.actionButtonText,
                own && styles.actionButtonTextActive,
              ]}
            >
              {loadingOwn ? "Updating..." : own ? "In Collection" : "Add To Collection"}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.actionButton, liked && styles.actionButtonActive]}
            disabled={loadingLiked}
            onPress={() => onToggleLiked?.(car.id, liked)}
          >
            <Ionicons
              name={liked ? "heart" : "heart-outline"}
              size={16}
              color={liked ? colors.secondary : colors.textMuted}
            />
            <Text
              style={[
                styles.actionButtonText,
                liked && styles.actionButtonTextActive,
              ]}
            >
              {loadingLiked ? "Updating..." : liked ? "Liked" : "Like"}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Collectors</Text>
        <Text style={styles.sectionCopy}>
          {car.owners_count && car.owners_count > 0
            ? `${car.owners_count} collector${car.owners_count === 1 ? "" : "s"} currently own this model.`
            : "No owners have added this model yet."}
        </Text>

        {ownerPreview.length > 0 && (
          <View style={styles.ownerPreviewRow}>
            <View style={styles.ownerAvatarStack}>
              {ownerPreview.slice(0, 5).map((owner, index) =>
                owner.profile_image_url ? (
                  <Image
                    key={owner.id}
                    source={{ uri: owner.profile_image_url }}
                    style={[styles.ownerAvatar, { marginLeft: index === 0 ? 0 : -12 }]}
                  />
                ) : (
                  <View
                    key={owner.id}
                    style={[
                      styles.ownerAvatar,
                      styles.ownerAvatarFallback,
                      { marginLeft: index === 0 ? 0 : -12 },
                    ]}
                  >
                    <Text style={styles.ownerAvatarFallbackText}>
                      {(owner.username || "C").trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )
              )}
            </View>
            <Text style={styles.ownerPreviewCopy}>
              Owner list and profile links will be expanded in the next mobile pass.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>About This Model</Text>
        <Text style={styles.sectionCopy}>
          If you spot incorrect catalog details, send a correction request for review.
        </Text>
        <Pressable
          style={styles.correctInfoButton}
          onPress={() => onCorrectInfo?.(car.id)}
        >
          <Text style={styles.correctInfoButtonText}>Correct Info</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 132,
    gap: 14,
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
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 14,
    gap: 12,
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  heroImageFrame: {
    aspectRatio: 1,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#f7f7f7",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroImageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  heroImageFallbackText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
  },
  thumbnailRow: {
    gap: 10,
  },
  thumbnailWrap: {
    width: 72,
    height: 72,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  thumbnailWrapActive: {
    borderColor: colors.secondary,
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  brandLine: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "700",
  },
  originalId: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  specRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionRow: {
    marginTop: 4,
    gap: 10,
  },
  actionButton: {
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceMuted,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 14,
  },
  actionButtonActive: {
    borderColor: colors.secondarySoft,
    backgroundColor: colors.secondarySoft,
  },
  actionButtonText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  actionButtonTextActive: {
    color: colors.secondary,
  },
  specBadge: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  specBadgeText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "600",
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 18,
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  sectionCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  correctInfoButton: {
    marginTop: 4,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  correctInfoButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  ownerPreviewRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ownerAvatarStack: {
    flexDirection: "row",
    alignItems: "center",
  },
  ownerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: colors.surface,
    backgroundColor: colors.primarySoft,
  },
  ownerAvatarFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.secondarySoft,
  },
  ownerAvatarFallbackText: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "700",
  },
  ownerPreviewCopy: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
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
  backButtonFallback: {
    marginTop: 8,
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: 21,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonFallbackText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
});
