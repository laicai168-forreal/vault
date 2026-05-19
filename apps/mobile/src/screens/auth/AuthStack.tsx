import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { FormInput } from "../../components/FormInput";
import { PrimaryButton } from "../../components/PrimaryButton";
import {
  confirmCognitoRegistration,
  confirmForgotPassword,
  requestForgotPasswordCode,
  resendCognitoRegistrationCode,
  signInWithCognito,
  signUpWithCognito,
} from "../../services/cognitoAuth";
import { colors } from "../../theme/colors";
import { AuthSession } from "../../types/auth";
import {
  AuthScreenKey,
  authScreenContent,
  phoneCountryCodes,
  RegisterMethod,
} from "./authData";

type AuthStackProps = {
  onLoginSuccess: (session: AuthSession) => Promise<void> | void;
  onScreenChange?: (screen: AuthScreenKey) => void;
};

export function AuthStack({ onLoginSuccess, onScreenChange }: AuthStackProps) {
  const [screen, setScreen] = useState<AuthScreenKey>("login");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const [loginUser, setLoginUser] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [displayName, setDisplayName] = useState("");
  const [registerMethod, setRegisterMethod] = useState<RegisterMethod>("email");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPhoneCountry, setRegisterPhoneCountry] = useState("CA");
  const [registerPhoneCountryCode, setRegisterPhoneCountryCode] = useState("+1");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState("");
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);

  const [confirmCode, setConfirmCode] = useState("");

  const [forgotUser, setForgotUser] = useState("");
  const [forgotCodeRequested, setForgotCodeRequested] = useState(false);
  const [forgotCode, setForgotCode] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");

  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, {
      toValue: 1,
      duration: 360,
      useNativeDriver: true,
    }).start();
  }, [fadeIn]);

  useEffect(() => {
    onScreenChange?.(screen);
  }, [onScreenChange, screen]);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const registerIdentifier =
    registerMethod === "email"
      ? registerEmail.trim()
      : `${registerPhoneCountryCode}${registerPhone.replace(/\D/g, "")}`;

  const resetMessages = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const goToScreen = (nextScreen: AuthScreenKey) => {
    resetMessages();
    setScreen(nextScreen);
  };

  const handleLogin = async () => {
    resetMessages();

    if (!loginUser.trim()) {
      setErrorMessage("Enter your email or phone number.");
      return;
    }

    if (!loginPassword.trim()) {
      setErrorMessage("Enter your password.");
      return;
    }

    try {
      setLoading(true);
      const session = await signInWithCognito({
        userId: loginUser.trim(),
        password: loginPassword,
      });
      await onLoginSuccess(session);
    } catch (error: any) {
      if (error?.name === "UserNotConfirmedException") {
        setErrorMessage("This account is not confirmed yet. Please verify it first.");
      } else {
        setErrorMessage(error?.message || "Login failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    resetMessages();

    if (!displayName.trim()) {
      setErrorMessage("Display name is required.");
      return;
    }

    if (registerMethod === "email") {
      if (!registerEmail.trim()) {
        setErrorMessage("Email is required.");
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerEmail.trim())) {
        setErrorMessage("Enter a valid email address.");
        return;
      }
    } else {
      const phoneDigits = registerPhone.replace(/\D/g, "");
      if (!phoneDigits) {
        setErrorMessage("Phone number is required.");
        return;
      }
      if (phoneDigits.length < 6 || phoneDigits.length > 15) {
        setErrorMessage("Enter a valid phone number.");
        return;
      }
    }

    if (!registerPassword.trim()) {
      setErrorMessage("Password is required.");
      return;
    }

    if (registerPassword.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    if (!registerConfirmPassword.trim()) {
      setErrorMessage("Confirm your password.");
      return;
    }

    if (registerPassword !== registerConfirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      await signUpWithCognito({
        method: registerMethod,
        displayedName: displayName.trim(),
        identifier: registerIdentifier,
        password: registerPassword,
      });
      setSuccessMessage("Registration started. Enter the verification code to continue.");
      setScreen("confirm");
    } catch (error: any) {
      setErrorMessage(error?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRegistration = async () => {
    resetMessages();

    if (!registerIdentifier) {
      setErrorMessage("Missing account identifier. Go back and register again.");
      return;
    }

    if (!confirmCode.trim()) {
      setErrorMessage("Enter the verification code.");
      return;
    }

    try {
      setLoading(true);
      await confirmCognitoRegistration({
        username: registerIdentifier,
        code: confirmCode.trim(),
      });
      setSuccessMessage("Registration confirmed. Sign in to continue.");
      setLoginUser(registerIdentifier);
      setLoginPassword("");
      setScreen("login");
    } catch (error: any) {
      setErrorMessage(error?.message || "Confirmation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async (username = registerIdentifier) => {
    resetMessages();

    if (!username) {
      setErrorMessage("Missing account identifier. Go back and register again.");
      return;
    }

    try {
      setLoading(true);
      await resendCognitoRegistrationCode(username);
      setSuccessMessage(`A new verification code was sent to ${username}.`);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to resend the verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    resetMessages();

    if (!forgotUser.trim()) {
      setErrorMessage("Enter your email or phone number first.");
      return;
    }

    try {
      setLoading(true);
      await requestForgotPasswordCode({ username: forgotUser.trim() });
      setForgotCodeRequested(true);
      setSuccessMessage(`A reset code was sent to ${forgotUser.trim()}.`);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to request reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordConfirm = async () => {
    resetMessages();

    if (!forgotUser.trim()) {
      setErrorMessage("Missing account identifier.");
      return;
    }

    if (!forgotCode.trim()) {
      setErrorMessage("Enter the reset code.");
      return;
    }

    if (!forgotNewPassword.trim()) {
      setErrorMessage("Enter the new password.");
      return;
    }

    if (forgotNewPassword.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    try {
      setLoading(true);
      await confirmForgotPassword({
        username: forgotUser.trim(),
        code: forgotCode.trim(),
        newPassword: forgotNewPassword,
      });
      setSuccessMessage("Password changed successfully. Sign in with your new password.");
      setLoginUser(forgotUser.trim());
      setLoginPassword("");
      setForgotCodeRequested(false);
      setForgotCode("");
      setForgotNewPassword("");
      setScreen("login");
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

  const renderHeader = () => {
    return (
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Malo Mobile</Text>
        <Text style={styles.title}>{authScreenContent[screen].title}</Text>
        <Text style={styles.copy}>{authScreenContent[screen].copy}</Text>
      </View>
    );
  };

  const renderRegisterPhoneField = () => (
    <View style={styles.phoneField}>
      <Text style={styles.phoneLabel}>Phone Number</Text>
      <View style={styles.phoneInputRow}>
        <Pressable
          style={styles.countryCodeButton}
          onPress={() => {
            resetMessages();
            setCountryPickerOpen(true);
          }}
        >
          <Text style={styles.countryCodeButtonText}>
            {phoneCountryCodes.find((country) => country.code === registerPhoneCountry)
              ?.dialCode || registerPhoneCountryCode}
          </Text>
          <Text style={styles.countryCodeButtonChevron}>▾</Text>
        </Pressable>
        <View style={styles.phoneNumberField}>
          <FormInput
            label=""
            placeholder="604 000 0000"
            value={registerPhone}
            onChangeText={(value) => {
              resetMessages();
              setRegisterPhone(value.replace(/[^\d\s\-()]/g, ""));
            }}
          />
        </View>
      </View>
      <Modal
        visible={countryPickerOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setCountryPickerOpen(false)}
      >
        <View style={styles.countryPickerOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setCountryPickerOpen(false)}
          />
          <View style={styles.countryPickerSheet}>
            <Text style={styles.countryPickerTitle}>Choose Country Code</Text>
            <ScrollView
              style={styles.countryPickerList}
              contentContainerStyle={styles.countryPickerListContent}
            >
              {phoneCountryCodes.map((country) => (
                <Pressable
                  key={`${country.code}-${country.dialCode}`}
                  style={[
                    styles.countryPickerItem,
                    registerPhoneCountry === country.code &&
                      styles.countryPickerItemActive,
                  ]}
                  onPress={() => {
                    resetMessages();
                    setRegisterPhoneCountry(country.code);
                    setRegisterPhoneCountryCode(country.dialCode);
                    setCountryPickerOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.countryPickerItemText,
                      registerPhoneCountry === country.code &&
                        styles.countryPickerItemTextActive,
                    ]}
                  >
                    {country.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );

  const renderScreen = () => {
    switch (screen) {
      case "register":
        return (
          <>
            <FormInput
              label="Display Name"
              placeholder="Collector name"
              value={displayName}
              onChangeText={(value) => {
                resetMessages();
                setDisplayName(value);
              }}
              autoCapitalize="words"
            />
            <View style={styles.segmentRow}>
              <Pressable
                style={[
                  styles.segmentButton,
                  registerMethod === "email" && styles.segmentButtonActive,
                ]}
                onPress={() => {
                  resetMessages();
                  setRegisterMethod("email");
                }}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    registerMethod === "email" && styles.segmentLabelActive,
                  ]}
                >
                  Email
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.segmentButton,
                  registerMethod === "phone" && styles.segmentButtonActive,
                ]}
                onPress={() => {
                  resetMessages();
                  setRegisterMethod("phone");
                }}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    registerMethod === "phone" && styles.segmentLabelActive,
                  ]}
                >
                  Phone
                </Text>
              </Pressable>
            </View>
            {registerMethod === "email" ? (
              <FormInput
                label="Email"
                placeholder="you@example.com"
                value={registerEmail}
                onChangeText={(value) => {
                  resetMessages();
                  setRegisterEmail(value);
                }}
              />
            ) : (
              renderRegisterPhoneField()
            )}
            <FormInput
              label="Password"
              placeholder="Create a password"
              value={registerPassword}
              onChangeText={(value) => {
                resetMessages();
                setRegisterPassword(value);
              }}
              secureTextEntry
            />
            <FormInput
              label="Confirm Password"
              placeholder="Enter your password again"
              value={registerConfirmPassword}
              onChangeText={(value) => {
                resetMessages();
                setRegisterConfirmPassword(value);
              }}
              secureTextEntry
            />
            <PrimaryButton
              label={loading ? "Creating..." : "Create Account"}
              onPress={handleRegister}
            />
            <View style={styles.linkRow}>
              <Text style={styles.linkText}>Already have an account?</Text>
              <Pressable onPress={() => goToScreen("login")}>
                <Text style={styles.linkAction}>Login</Text>
              </Pressable>
            </View>
          </>
        );
      case "confirm":
        return (
          <>
            <FormInput
              label={registerMethod === "email" ? "Email" : "Phone Number"}
              placeholder="Registered account"
              value={registerIdentifier}
              onChangeText={() => undefined}
            />
            <FormInput
              label="Verification Code"
              placeholder="Enter code"
              value={confirmCode}
              onChangeText={(value) => {
                resetMessages();
                setConfirmCode(value);
              }}
            />
            <PrimaryButton
              label={loading ? "Confirming..." : "Confirm Registration"}
              onPress={handleConfirmRegistration}
            />
            <PrimaryButton
              label={loading ? "Sending..." : "Resend Code"}
              theme="outline"
              onPress={() => handleResendCode()}
            />
            <PrimaryButton
              label="Back To Login"
              theme="outline"
              onPress={() => goToScreen("login")}
            />
          </>
        );
      case "forgot":
        return (
          <>
            <FormInput
              label="Email Or Phone"
              placeholder="Account email or phone"
              value={forgotUser}
              onChangeText={(value) => {
                resetMessages();
                setForgotUser(value);
              }}
            />
            <PrimaryButton
              label={loading ? "Sending..." : "Request Reset"}
              onPress={handleForgotPassword}
            />
            {forgotCodeRequested && (
              <>
                <FormInput
                  label="Reset Code"
                  placeholder="Enter the code"
                  value={forgotCode}
                  onChangeText={(value) => {
                    resetMessages();
                    setForgotCode(value);
                  }}
                />
                <FormInput
                  label="New Password"
                  placeholder="Enter a new password"
                  value={forgotNewPassword}
                  onChangeText={(value) => {
                    resetMessages();
                    setForgotNewPassword(value);
                  }}
                  secureTextEntry
                />
                <PrimaryButton
                  label={loading ? "Resetting..." : "Reset Password"}
                  onPress={handleForgotPasswordConfirm}
                />
              </>
            )}
            <PrimaryButton
              label="Back To Login"
              theme="outline"
              onPress={() => goToScreen("login")}
            />
          </>
        );
      case "login":
      default:
        return (
          <>
            <FormInput
              label="Email Or Phone"
              placeholder="you@example.com"
              value={loginUser}
              onChangeText={(value) => {
                resetMessages();
                setLoginUser(value);
              }}
            />
            <FormInput
              label="Password"
              placeholder="Enter your password"
              value={loginPassword}
              onChangeText={(value) => {
                resetMessages();
                setLoginPassword(value);
              }}
              secureTextEntry
            />
            <PrimaryButton
              label={loading ? "Signing In..." : "Login"}
              onPress={handleLogin}
            />
            {!!errorMessage?.includes("not confirmed") && (
              <PrimaryButton
                label={loading ? "Sending..." : "Resend Confirmation Code"}
                theme="outline"
                onPress={() => handleResendCode(loginUser.trim())}
              />
            )}
            <View style={styles.inlineLinks}>
              <Pressable onPress={() => goToScreen("register")}>
                <Text style={styles.linkAction}>Create Account</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  resetMessages();
                  setForgotUser(loginUser.trim());
                  setForgotCodeRequested(false);
                  setForgotCode("");
                  setForgotNewPassword("");
                  setScreen("forgot");
                }}
              >
                <Text style={styles.linkAction}>Forgot Password</Text>
              </Pressable>
            </View>
          </>
        );
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardShell}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
    >
      <Animated.ScrollView
        contentContainerStyle={[
          styles.container,
          keyboardVisible && styles.containerKeyboardVisible,
        ]}
        style={{ opacity: fadeIn }}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="always"
      >
        <View style={styles.card}>
          {renderHeader()}
          <View style={styles.form}>
            {!!successMessage && (
              <Text style={styles.successBanner}>{successMessage}</Text>
            )}
            {!!errorMessage && <Text style={styles.errorBanner}>{errorMessage}</Text>}
            {renderScreen()}
          </View>
        </View>
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardShell: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    backgroundColor: colors.surfaceMuted,
    justifyContent: "center",
    padding: 20,
  },
  containerKeyboardVisible: {
    justifyContent: "flex-start",
    paddingTop: 84,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: colors.surfaceMuted,
    gap: 18,
  },
  header: {
    gap: 10,
  },
  eyebrow: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 31,
    lineHeight: 37,
    fontWeight: "700",
  },
  copy: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  form: {
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
  },
  successBanner: {
    backgroundColor: "#eaf5ee",
    color: colors.success,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  errorBanner: {
    backgroundColor: colors.secondarySoft,
    color: colors.secondaryDark,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 10,
  },
  segmentButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  segmentButtonActive: {
    backgroundColor: colors.secondarySoft,
  },
  segmentLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
  },
  segmentLabelActive: {
    color: colors.secondaryDark,
  },
  phoneField: {
    gap: 8,
  },
  phoneLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  phoneInputRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-end",
  },
  countryCodeButton: {
    minHeight: 52,
    minWidth: 96,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  countryCodeButtonText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  countryCodeButtonChevron: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  phoneNumberField: {
    flex: 1,
  },
  countryPickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.18)",
    justifyContent: "center",
    padding: 20,
  },
  countryPickerSheet: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    maxHeight: "70%",
    overflow: "hidden",
  },
  countryPickerTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 10,
  },
  countryPickerList: {
    maxHeight: 420,
  },
  countryPickerListContent: {
    padding: 12,
    gap: 6,
  },
  countryPickerItem: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  countryPickerItemActive: {
    backgroundColor: colors.secondarySoft,
  },
  countryPickerItemText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "500",
  },
  countryPickerItemTextActive: {
    color: colors.secondaryDark,
  },
  inlineLinks: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },
  linkRow: {
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    flexWrap: "wrap",
  },
  linkText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  linkAction: {
    color: colors.secondary,
    fontSize: 14,
    fontWeight: "600",
  },
});
