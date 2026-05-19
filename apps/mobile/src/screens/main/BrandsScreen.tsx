import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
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

import { fetchMobileBrands } from "../../services/carCatalog";
import { colors } from "../../theme/colors";
import { MobileBrand } from "../../types/car";
import hotwheelsLogo from "../../../../web/src/assets/images/hot_wheels_logo.png";
import innoLogo from "../../../../web/src/assets/images/inno_logo.png";
import minigtLogo from "../../../../web/src/assets/images/minigt_logo.png";
import popraceLogo from "../../../../web/src/assets/images/poprace_logo.webp";
import tarmacLogo from "../../../../web/src/assets/images/tarmac_works_logo.avif";

type BrandsScreenProps = {
  onBack: () => void;
  onSelectBrand: (brandId: string) => void;
};

const BRAND_DISPLAY_NAME: Record<string, string> = {
  hotwheels: "Hot Wheels",
  minigt: "Mini GT",
  tarmacworks: "Tarmac Works",
  inno: "Inno",
  poprace: "Pop Race",
};

const BRAND_LOGO: Record<string, any> = {
  hotwheels: hotwheelsLogo,
  minigt: minigtLogo,
  tarmacworks: tarmacLogo,
  inno: innoLogo,
  poprace: popraceLogo,
};

function getBrandDisplayName(name?: string | null) {
  const normalized = String(name || "").trim().toLowerCase();
  return BRAND_DISPLAY_NAME[normalized] || name || "Brand";
}

export function BrandsScreen({ onBack, onSelectBrand }: BrandsScreenProps) {
  const [brands, setBrands] = useState<MobileBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const response = await fetchMobileBrands();
        if (!cancelled) {
          setBrands(response || []);
        }
      } catch (error: any) {
        if (!cancelled) {
          setErrorMessage(error?.message || "Failed to load brands.");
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
  }, []);

  const sortedBrands = useMemo(
    () =>
      [...brands].sort(
        (a, b) => (b.car_count || 0) - (a.car_count || 0) || a.name.localeCompare(b.name)
      ),
    [brands]
  );

  const renderItem: ListRenderItem<MobileBrand> = ({ item }) => {
    const normalizedName = String(item.name || "").trim().toLowerCase();
    const displayName = getBrandDisplayName(item.name);
    const logo = BRAND_LOGO[normalizedName];
    const badgeText = displayName
      .split(" ")
      .map((part) => part.charAt(0))
      .join("")
      .slice(0, 3)
      .toUpperCase();

    return (
      <Pressable style={styles.cardWrap} onPress={() => onSelectBrand(item.id)}>
        <View style={styles.card}>
          <View style={styles.logoFrame}>
            {logo ? (
              <Image source={logo} style={styles.logoImage} resizeMode="contain" />
            ) : (
              <Text style={styles.logoText}>{badgeText}</Text>
            )}
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.title} numberOfLines={2}>
              {displayName}
            </Text>
            <Text style={styles.meta}>{item.car_count || 0} cars</Text>
          </View>
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.stateCopy}>Loading brands...</Text>
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.stateTitle}>Could not load brands</Text>
        <Text style={styles.stateCopy}>{errorMessage}</Text>
        <Pressable style={styles.backButtonFallback} onPress={onBack}>
          <Text style={styles.backButtonFallbackText}>Back To Cars</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      data={sortedBrands}
      keyExtractor={(item) => item.id}
      numColumns={2}
      renderItem={renderItem}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={styles.listHeader}>
          <Pressable style={styles.backRow} onPress={onBack}>
            <Ionicons name="chevron-back" size={18} color={colors.text} />
            <Text style={styles.backText}>Back to Cars</Text>
          </Pressable>
          <Text style={styles.heading}>Brands</Text>
          <Text style={styles.subheading}>
            Choose a brand to jump into a filtered car catalog.
          </Text>
        </View>
      }
    />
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
  row: {
    gap: 12,
    marginBottom: 12,
    justifyContent: "flex-start",
  },
  cardWrap: {
    width: "48.2%",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  logoFrame: {
    aspectRatio: 1,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
  },
  logoImage: {
    width: "80%",
    height: "62%",
  },
  logoText: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 1,
  },
  cardBody: {
    minHeight: 88,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    minHeight: 40,
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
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
