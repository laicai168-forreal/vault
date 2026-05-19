import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import { fetchMobileCars, getMobileCarImageUrl } from "../../services/carCatalog";
import {
  createMobileShowroomImageUpload,
  createMobileShowroomPost,
} from "../../services/showroom";
import { colors } from "../../theme/colors";
import { MobileCar } from "../../types/car";

type AddPostScreenProps = {
  onCreated?: () => void;
};

type PendingImage = {
  objectKey: string;
  fileName: string;
  fileUrl: string;
  localUri: string;
};

const MAX_LINKED_CARS = 10;
const MAX_IMAGES = 10;

function parseTags(value: string) {
  return value
    .split(/[\s,]+/)
    .map((tag) => tag.trim().replace(/^#+/, ""))
    .filter(Boolean)
    .slice(0, 10);
}

function getFallbackFileName(uri: string) {
  const lastSegment = uri.split("/").pop() || `showroom-${Date.now()}.jpg`;
  return lastSegment.includes(".") ? lastSegment : `${lastSegment}.jpg`;
}

function getContentType(asset: ImagePicker.ImagePickerAsset) {
  if (asset.mimeType) {
    return asset.mimeType;
  }

  const normalizedUri = asset.uri.toLowerCase();
  if (normalizedUri.endsWith(".png")) {
    return "image/png";
  }
  if (normalizedUri.endsWith(".webp")) {
    return "image/webp";
  }

  return "image/jpeg";
}

export function AddPostScreen({ onCreated }: AddPostScreenProps) {
  const [postType, setPostType] = useState<"display_only" | "selling">("display_only");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [carKeyword, setCarKeyword] = useState("");
  const [carResults, setCarResults] = useState<MobileCar[]>([]);
  const [linkedCars, setLinkedCars] = useState<MobileCar[]>([]);
  const [images, setImages] = useState<PendingImage[]>([]);
  const [loadingCars, setLoadingCars] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [condition, setCondition] = useState("");
  const [location, setLocation] = useState("");
  const [shippingSupported, setShippingSupported] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const normalizedTags = useMemo(() => parseTags(tags), [tags]);
  const isSelling = postType === "selling";

  const handleSearchCars = async () => {
    const keyword = carKeyword.trim();

    if (!keyword) {
      setCarResults([]);
      return;
    }

    setLoadingCars(true);
    setErrorMessage(null);

    try {
      const response = await fetchMobileCars({
        keyword,
        limit: 12,
        offset: 0,
      });
      const selectedIds = new Set(linkedCars.map((car) => car.id));
      setCarResults((response.items || []).filter((car) => !selectedIds.has(car.id)));
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to search cars.");
    } finally {
      setLoadingCars(false);
    }
  };

  const handleAddCar = (car: MobileCar) => {
    if (linkedCars.some((item) => item.id === car.id)) {
      return;
    }

    if (linkedCars.length >= MAX_LINKED_CARS) {
      setErrorMessage(`You can link up to ${MAX_LINKED_CARS} cars.`);
      return;
    }

    setLinkedCars((current) => [...current, car]);
    setCarResults((current) => current.filter((item) => item.id !== car.id));
  };

  const handleRemoveCar = (carId: string) => {
    setLinkedCars((current) => current.filter((item) => item.id !== carId));
  };

  const handlePickImages = async () => {
    const remainingSlots = MAX_IMAGES - images.length;

    if (remainingSlots <= 0) {
      setErrorMessage(`You can upload up to ${MAX_IMAGES} images.`);
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Photo Access Needed", "Please allow photo library access to add images.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      allowsMultipleSelection: true,
      selectionLimit: remainingSlots,
      quality: 0.9,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    setUploadingImages(true);
    setErrorMessage(null);

    try {
      const uploaded = await Promise.all(
        result.assets.slice(0, remainingSlots).map(async (asset) => {
          const fileName = asset.fileName || getFallbackFileName(asset.uri);
          const contentType = getContentType(asset);
          const upload = await createMobileShowroomImageUpload({
            fileName,
            contentType,
          });
          const blob = await (await fetch(asset.uri)).blob();
          const uploadResponse = await fetch(upload.uploadUrl, {
            method: "PUT",
            headers: {
              "Content-Type": contentType,
            },
            body: blob,
          });

          if (!uploadResponse.ok) {
            throw new Error(`Failed to upload ${fileName}.`);
          }

          return {
            objectKey: upload.objectKey,
            fileName,
            fileUrl: upload.fileUrl,
            localUri: asset.uri,
          };
        })
      );

      setImages((current) => [...current, ...uploaded].slice(0, MAX_IMAGES));
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to upload one or more images.");
    } finally {
      setUploadingImages(false);
    }
  };

  const handleRemoveImage = (objectKey: string) => {
    setImages((current) => current.filter((image) => image.objectKey !== objectKey));
  };

  const resetForm = () => {
    setPostType("display_only");
    setTitle("");
    setDescription("");
    setTags("");
    setCarKeyword("");
    setCarResults([]);
    setLinkedCars([]);
    setImages([]);
    setPrice("");
    setCurrency("USD");
    setCondition("");
    setLocation("");
    setShippingSupported(false);
  };

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (!trimmedTitle) {
      setErrorMessage("Title is required.");
      return;
    }

    if (!trimmedDescription) {
      setErrorMessage("Description is required.");
      return;
    }

    if (isSelling && (!price.trim() || Number.isNaN(Number(price)) || Number(price) <= 0)) {
      setErrorMessage("Selling posts need a valid price.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      await createMobileShowroomPost({
        postType,
        title: trimmedTitle,
        description: trimmedDescription,
        visibility: "public",
        tags: normalizedTags,
        carIds: linkedCars.map((car) => car.id),
        images: images.map((image, index) => ({
          objectKey: image.objectKey,
          fileName: image.fileName,
          sortOrder: index,
        })),
        sellingDetails: isSelling
          ? {
              price: Number(price),
              currency: currency.trim() || "USD",
              condition: condition.trim() || null,
              location: location.trim() || null,
              shippingSupported,
            }
          : null,
      });

      Alert.alert(
        "Post Created",
        isSelling
          ? "Your selling post is now live in Marketplace."
          : "Your showroom post is now live."
      );

      resetForm();
      onCreated?.();
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to create this post.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={12}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.segmentRow}>
          <Pressable
            style={[styles.segmentButton, !isSelling && styles.segmentButtonActive]}
            onPress={() => setPostType("display_only")}
          >
            <Text style={[styles.segmentLabel, !isSelling && styles.segmentLabelActive]}>
              Showroom
            </Text>
          </Pressable>
          <Pressable
            style={[styles.segmentButton, isSelling && styles.segmentButtonActive]}
            onPress={() => setPostType("selling")}
          >
            <Text style={[styles.segmentLabel, isSelling && styles.segmentLabelActive]}>
              Selling
            </Text>
          </Pressable>
        </View>

        <View style={styles.headerBlock}>
          <Text style={styles.headerTitle}>
            {isSelling ? "Create a selling post" : "Create a showroom post"}
          </Text>
          <Text style={styles.headerCopy}>
            Start with the mobile posting flow first, then refine ordering and editing next.
          </Text>
        </View>

        {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>Title</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Give this post a clear title"
            placeholderTextColor={colors.textMuted}
            maxLength={120}
          />

          <Text style={styles.fieldLabel}>Description</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Share the story, details, or condition"
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
            maxLength={2000}
          />

          <Text style={styles.fieldLabel}>Tags</Text>
          <TextInput
            style={styles.input}
            value={tags}
            onChangeText={setTags}
            placeholder="#porsche #rwb #hotwheels"
            placeholderTextColor={colors.textMuted}
          />
          {!!normalizedTags.length && (
            <View style={styles.tagsWrap}>
              {normalizedTags.map((tag) => (
                <View key={tag} style={styles.tagChip}>
                  <Text style={styles.tagChipText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.imagesHeaderRow}>
            <Text style={styles.fieldLabel}>Images</Text>
            <Text style={styles.imagesCounter}>
              {images.length}/{MAX_IMAGES}
            </Text>
          </View>
          <Pressable
            style={[styles.imagePickerButton, uploadingImages && styles.submitButtonDisabled]}
            onPress={() => void handlePickImages()}
            disabled={uploadingImages || saving}
          >
            {uploadingImages ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <>
                <Ionicons name="images-outline" size={18} color={colors.text} />
                <Text style={styles.imagePickerButtonText}>
                  {images.length ? "Add More Images" : "Choose Images"}
                </Text>
              </>
            )}
          </Pressable>
          {!!images.length && (
            <View style={styles.imageGrid}>
              {images.map((image, index) => (
                <View key={image.objectKey} style={styles.imageTile}>
                  <Image source={{ uri: image.localUri }} style={styles.imageTilePreview} />
                  <View style={styles.imageTileBadge}>
                    <Text style={styles.imageTileBadgeText}>{index === 0 ? "Cover" : index + 1}</Text>
                  </View>
                  <Pressable
                    style={styles.imageTileRemove}
                    onPress={() => handleRemoveImage(image.objectKey)}
                    hitSlop={8}
                  >
                    <Ionicons name="close-circle" size={22} color={colors.surface} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          <Text style={styles.fieldLabel}>Linked Cars</Text>
          <View style={styles.carSearchRow}>
            <TextInput
              style={[styles.input, styles.carSearchInput]}
              value={carKeyword}
              onChangeText={setCarKeyword}
              placeholder="Search cars to link"
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              onSubmitEditing={() => void handleSearchCars()}
            />
            <Pressable
              style={[styles.searchButton, loadingCars && styles.submitButtonDisabled]}
              onPress={() => void handleSearchCars()}
              disabled={loadingCars}
            >
              {loadingCars ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Ionicons name="search" size={16} color={colors.text} />
              )}
            </Pressable>
          </View>

          {!!linkedCars.length && (
            <View style={styles.linkedCarsWrap}>
              {linkedCars.map((car) => (
                <View key={car.id} style={styles.linkedCarChip}>
                  <Text style={styles.linkedCarChipText} numberOfLines={1}>
                    {car.brand ? `${car.brand} · ` : ""}
                    {car.title}
                  </Text>
                  <Pressable onPress={() => handleRemoveCar(car.id)} hitSlop={8}>
                    <Ionicons name="close" size={16} color={colors.textMuted} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {!!carResults.length && (
            <View style={styles.carResultsList}>
              {carResults.map((car) => {
                const imageUrl = getMobileCarImageUrl(car.images?.[0]?.s3_url, 240);

                return (
                  <Pressable
                    key={car.id}
                    style={styles.carResultCard}
                    onPress={() => handleAddCar(car)}
                  >
                    <View style={styles.carResultCopy}>
                      <Text style={styles.carResultTitle} numberOfLines={2}>
                        {car.title}
                      </Text>
                      <Text style={styles.carResultMeta} numberOfLines={1}>
                        {[car.brand, car.original_id].filter(Boolean).join(" · ") || "Car"}
                      </Text>
                    </View>
                    {imageUrl ? (
                      <Image source={{ uri: imageUrl }} style={styles.carResultImage} />
                    ) : (
                      <View style={styles.carResultImageFallback}>
                        <Ionicons name="car-sport-outline" size={18} color={colors.textMuted} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {isSelling ? (
            <>
              <View style={styles.inlineRow}>
                <View style={styles.inlineField}>
                  <Text style={styles.fieldLabel}>Price</Text>
                  <TextInput
                    style={styles.input}
                    value={price}
                    onChangeText={setPrice}
                    placeholder="0.00"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.inlineCurrency}>
                  <Text style={styles.fieldLabel}>Currency</Text>
                  <TextInput
                    style={styles.input}
                    value={currency}
                    onChangeText={setCurrency}
                    placeholder="USD"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="characters"
                    maxLength={5}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Condition</Text>
              <TextInput
                style={styles.input}
                value={condition}
                onChangeText={setCondition}
                placeholder="Mint, opened, loose, etc."
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Location</Text>
              <TextInput
                style={styles.input}
                value={location}
                onChangeText={setLocation}
                placeholder="City or region"
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.switchRow}>
                <View style={styles.switchCopy}>
                  <Text style={styles.fieldLabel}>Shipping supported</Text>
                  <Text style={styles.switchHint}>Turn this on if you can ship the item.</Text>
                </View>
                <Switch
                  value={shippingSupported}
                  onValueChange={setShippingSupported}
                  trackColor={{ false: "#d9d9d9", true: colors.secondarySoft }}
                  thumbColor={shippingSupported ? colors.secondary : "#ffffff"}
                />
              </View>
            </>
          ) : null}

          <View style={styles.noteCard}>
            <Text style={styles.noteTitle}>Next mobile follow-up</Text>
            <Text style={styles.noteCopy}>
              Image ordering and edit post are still the next mobile follow-up so this composer reaches fuller web parity.
            </Text>
          </View>

          <Pressable
            style={[
              styles.submitButton,
              (saving || uploadingImages) && styles.submitButtonDisabled,
            ]}
            disabled={saving || uploadingImages}
            onPress={() => void handleSubmit()}
          >
            {saving ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <Text style={styles.submitButtonText}>
                {isSelling ? "Publish Selling Post" : "Publish Showroom Post"}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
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
    backgroundColor: colors.surfaceMuted,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 132,
    gap: 12,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 18,
    alignItems: "center",
    paddingHorizontal: 2,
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
  headerBlock: {
    gap: 6,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
  },
  headerCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 19,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    gap: 10,
    ...shadowCard,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  input: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 14,
  },
  textarea: {
    minHeight: 120,
    paddingTop: 12,
    paddingBottom: 12,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tagChip: {
    minHeight: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  tagChipText: {
    color: colors.secondaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  imagesHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  imagesCounter: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  imagePickerButton: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  imagePickerButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  imageGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  imageTile: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#ececec",
  },
  imageTilePreview: {
    width: "100%",
    height: "100%",
  },
  imageTileBadge: {
    position: "absolute",
    left: 8,
    bottom: 8,
    minHeight: 24,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: "rgba(0, 0, 0, 0.58)",
    alignItems: "center",
    justifyContent: "center",
  },
  imageTileBadgeText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: "700",
  },
  imageTileRemove: {
    position: "absolute",
    top: 6,
    right: 6,
  },
  inlineRow: {
    flexDirection: "row",
    gap: 10,
  },
  inlineField: {
    flex: 1,
    gap: 8,
  },
  inlineCurrency: {
    width: 108,
    gap: 8,
  },
  carSearchRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  carSearchInput: {
    flex: 1,
  },
  searchButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  linkedCarsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  linkedCarChip: {
    maxWidth: "100%",
    minHeight: 32,
    paddingLeft: 12,
    paddingRight: 8,
    borderRadius: 16,
    backgroundColor: "#f2f2f2",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  linkedCarChipText: {
    maxWidth: 220,
    color: colors.text,
    fontSize: 12,
    fontWeight: "600",
  },
  carResultsList: {
    gap: 8,
  },
  carResultCard: {
    minHeight: 74,
    borderRadius: 16,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  carResultCopy: {
    flex: 1,
    gap: 4,
  },
  carResultTitle: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  carResultMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  carResultImage: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: "#ececec",
  },
  carResultImageFallback: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: "#ececec",
    alignItems: "center",
    justifyContent: "center",
  },
  switchRow: {
    minHeight: 60,
    borderRadius: 16,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  switchCopy: {
    flex: 1,
    gap: 4,
  },
  switchHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  noteCard: {
    borderRadius: 16,
    backgroundColor: colors.secondarySoft,
    padding: 12,
    gap: 4,
  },
  noteTitle: {
    color: colors.secondaryDark,
    fontSize: 13,
    fontWeight: "700",
  },
  noteCopy: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 18,
  },
  submitButton: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
});
