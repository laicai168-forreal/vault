import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  fetchMobileCarChangeRequestDetail,
  fetchMobileCarChangeRequestSummary,
  submitMobileCarChangeRequest,
  updateMobileCarChangeRequest,
} from "../../services/carChangeRequests";
import { fetchMobileCarDetail } from "../../services/carCatalog";
import { colors } from "../../theme/colors";
import { MobileCarChangeRequestDetail } from "../../types/carChangeRequest";
import { MobileCarDetail } from "../../types/car";

type CarSuggestionCreateScreenProps = {
  onBack: () => void;
  onSubmitted?: () => void;
  mode?: "create" | "correction";
  carId?: string;
  requestId?: string;
};

type SuggestionForm = {
  brand: string;
  title: string;
  make: string;
  model_ai: string;
  product_line: string;
  scale: string;
  original_id: string;
  release_date_approximate: string;
  description_ai: string;
};

const emptyForm: SuggestionForm = {
  brand: "",
  title: "",
  make: "",
  model_ai: "",
  product_line: "",
  scale: "",
  original_id: "",
  release_date_approximate: "",
  description_ai: "",
};

export function CarSuggestionCreateScreen({
  onBack,
  onSubmitted,
  mode = "create",
  carId,
  requestId,
}: CarSuggestionCreateScreenProps) {
  const [form, setForm] = useState<SuggestionForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [remainingCount, setRemainingCount] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [prefillLoading, setPrefillLoading] = useState(mode === "correction" || !!requestId);
  const [resolvedMode, setResolvedMode] = useState<"create" | "correction">(mode);

  useEffect(() => {
    let cancelled = false;

    void fetchMobileCarChangeRequestSummary()
      .then((summary) => {
        if (!cancelled) {
          setRemainingCount(summary.remainingCount);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemainingCount(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSummaryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!requestId && (mode !== "correction" || !carId)) {
      setPrefillLoading(false);
      return;
    }

    setPrefillLoading(true);
    setErrorMessage(null);

    const loadExistingRequest = async () => {
      const detail: MobileCarChangeRequestDetail =
        await fetchMobileCarChangeRequestDetail(requestId as string);
      if (cancelled) return;

      const payload = detail.request.payload || {};
      const currentCar = detail.currentCar || {};
      const nextMode =
        detail.request.request_type === "create" ? "create" : "correction";

      setResolvedMode(nextMode);
      setForm({
        brand: String(payload.brand || currentCar.brand || ""),
        title: String(payload.title || currentCar.title || ""),
        make: String(payload.make || currentCar.make || currentCar.make_ai || ""),
        model_ai: String(payload.model_ai || currentCar.model_ai || ""),
        product_line: String(payload.product_line || currentCar.product_line || ""),
        scale: String(payload.scale || currentCar.scale || ""),
        original_id: String(payload.original_id || currentCar.original_id || ""),
        release_date_approximate: String(
          payload.release_date_approximate ||
            currentCar.release_date_approximate ||
            currentCar.release_date_ai ||
            ""
        ),
        description_ai: String(payload.description_ai || ""),
      });
    };

    const loadCurrentCar = async () => {
      const car: MobileCarDetail = await fetchMobileCarDetail(carId as string);
      if (cancelled) return;

      setResolvedMode("correction");
      setForm({
        brand: car.brand || "",
        title: car.title || "",
        make: car.make || car.make_ai || "",
        model_ai: car.model_ai || "",
        product_line: car.product_line || "",
        scale: car.scale || "",
        original_id: car.original_id || "",
        release_date_approximate:
          car.release_date_approximate || car.release_date_ai || "",
        description_ai: "",
      });
    };

    void (requestId ? loadExistingRequest() : loadCurrentCar())
      .catch((error: any) => {
        if (cancelled) return;
        setErrorMessage(
          error?.message ||
            (requestId
              ? "Failed to load the current suggestion."
              : "Failed to load the current car info.")
        );
      })
      .finally(() => {
        if (!cancelled) {
          setPrefillLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [carId, mode, requestId]);

  const updateField = (field: keyof SuggestionForm, value: string) => {
    setErrorMessage(null);
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async () => {
    setErrorMessage(null);

    if (!form.title.trim()) {
      setErrorMessage("Title is required.");
      return;
    }

    if (!form.brand.trim()) {
      setErrorMessage("Brand is required.");
      return;
    }

    if (remainingCount !== null && remainingCount <= 0) {
      setErrorMessage("You have reached the weekly submission limit.");
      return;
    }

    setSaving(true);

    try {
      const requestPayload = {
        car_id: resolvedMode === "correction" ? carId : undefined,
        request_type: resolvedMode,
        payload: {
          ...form,
          brand: form.brand.trim(),
          title: form.title.trim(),
          make: form.make.trim(),
          model_ai: form.model_ai.trim(),
          product_line: form.product_line.trim(),
          scale: form.scale.trim(),
          original_id: form.original_id.trim(),
          release_date_approximate: form.release_date_approximate.trim(),
          description_ai: form.description_ai.trim(),
        },
      };

      if (requestId) {
        await updateMobileCarChangeRequest(requestId, requestPayload);
      } else {
        await submitMobileCarChangeRequest(requestPayload);
      }

      Alert.alert(
        requestId ? "Updated" : "Submitted",
        requestId
          ? "Your pending suggestion has been updated."
          : resolvedMode === "correction"
            ? "Your correction request is now in review."
            : "Your car suggestion is now in review."
      );
      onSubmitted?.();
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to submit your suggestion.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Pressable style={styles.backRow} onPress={onBack}>
        <Text style={styles.backText}>Back to Cars</Text>
      </Pressable>

      <View style={styles.heroCard}>
        <Text style={styles.eyebrow}>
          {resolvedMode === "correction" ? "Correct Info" : "Add Missing Car"}
        </Text>
        <Text style={styles.title}>
          {resolvedMode === "correction"
            ? "Suggest a correction for this catalog entry."
            : "Suggest a car that is not in the catalog yet."}
        </Text>
        <Text style={styles.copy}>
          {resolvedMode === "correction"
            ? "Update the fields that look wrong and send them to admin for review."
            : "Keep it lightweight: enter the key identifying details now, and admin can refine the rest during review."}
        </Text>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Submission Limit</Text>
        {summaryLoading ? (
          <View style={styles.limitRow}>
            <ActivityIndicator color={colors.secondary} />
            <Text style={styles.sectionCopy}>Checking your weekly limit...</Text>
          </View>
        ) : (
          <Text style={styles.sectionCopy}>
            {remainingCount !== null
              ? `You have ${remainingCount} submission chance${remainingCount === 1 ? "" : "s"} remaining this week.`
              : "Weekly submission limits are enforced by the backend. We could not load your remaining count right now."}
          </Text>
        )}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Core Details</Text>
        {prefillLoading && (
          <View style={styles.limitRow}>
            <ActivityIndicator color={colors.secondary} />
            <Text style={styles.sectionCopy}>Loading current car info...</Text>
          </View>
        )}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            placeholder="Display title"
            placeholderTextColor={colors.textMuted}
            value={form.title}
            onChangeText={(value) => updateField("title", value)}
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Brand</Text>
          <TextInput
            style={styles.input}
            placeholder="Brand name"
            placeholderTextColor={colors.textMuted}
            value={form.brand}
            onChangeText={(value) => updateField("brand", value)}
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Make</Text>
          <TextInput
            style={styles.input}
            placeholder="Car make"
            placeholderTextColor={colors.textMuted}
            value={form.make}
            onChangeText={(value) => updateField("make", value)}
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Model</Text>
          <TextInput
            style={styles.input}
            placeholder="Model name"
            placeholderTextColor={colors.textMuted}
            value={form.model_ai}
            onChangeText={(value) => updateField("model_ai", value)}
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Product Line</Text>
          <TextInput
            style={styles.input}
            placeholder="Product line"
            placeholderTextColor={colors.textMuted}
            value={form.product_line}
            onChangeText={(value) => updateField("product_line", value)}
          />
        </View>
        <View style={styles.formRow}>
          <View style={[styles.formGroup, styles.formHalf]}>
            <Text style={styles.label}>Scale</Text>
            <TextInput
              style={styles.input}
              placeholder="1:64"
              placeholderTextColor={colors.textMuted}
              value={form.scale}
              onChangeText={(value) => updateField("scale", value)}
            />
          </View>
          <View style={[styles.formGroup, styles.formHalf]}>
            <Text style={styles.label}>Original ID</Text>
            <TextInput
              style={styles.input}
              placeholder="SKU / original id"
              placeholderTextColor={colors.textMuted}
              value={form.original_id}
              onChangeText={(value) => updateField("original_id", value)}
            />
          </View>
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Release Date</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
            value={form.release_date_approximate}
            onChangeText={(value) => updateField("release_date_approximate", value)}
          />
        </View>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Anything the reviewer should know"
            placeholderTextColor={colors.textMuted}
            multiline
            value={form.description_ai}
            onChangeText={(value) => updateField("description_ai", value)}
          />
        </View>

        {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}

        <Pressable
          style={[
            styles.submitButton,
            (saving || prefillLoading) && styles.submitButtonDisabled,
          ]}
          disabled={saving || prefillLoading}
          onPress={handleSubmit}
        >
          <Text style={styles.submitButtonText}>
            {saving
              ? "Submitting..."
              : requestId
                ? "Save Suggestion"
                : resolvedMode === "correction"
                ? "Submit Correction"
                : "Submit Suggestion"}
          </Text>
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
    padding: 20,
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  eyebrow: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "700",
  },
  copy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 18,
    gap: 12,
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
  limitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  formGroup: {
    gap: 8,
  },
  formRow: {
    flexDirection: "row",
    gap: 12,
  },
  formHalf: {
    flex: 1,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 15,
  },
  textArea: {
    minHeight: 120,
    paddingTop: 14,
    paddingBottom: 14,
    textAlignVertical: "top",
  },
  errorText: {
    color: "#a73c17",
    fontSize: 13,
    lineHeight: 19,
  },
  submitButton: {
    minHeight: 48,
    borderRadius: 18,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
