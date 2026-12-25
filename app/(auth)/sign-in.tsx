import { useSignIn, useSSO } from "@clerk/clerk-expo";
import * as Linking from "expo-linking";
import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import React, { useState, useCallback } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Exported so sign-up.tsx can call it too (no-op on devices without a default browser)
export const useWarmUpBrowser = () => {};

export default function SignInScreen() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const { startSSOFlow } = useSSO();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // 2FA State
  const [pending2FA, setPending2FA] = useState(false);
  const [code, setCode] = useState("");

  const onSelectAuth = useCallback(async () => {
    try {
      const redirectUrl = Linking.createURL('/oauth-native-callback');
      const { createdSessionId, setActive: setActiveSSO, signUp } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl,
      });
      if (createdSessionId && setActiveSSO) {
        await setActiveSSO({ session: createdSessionId });
        router.replace('/(tabs)');
      } else if (signUp?.status === 'missing_requirements') {
        Alert.alert(
          'Additional Info Required',
          'Please complete your account details in Clerk settings (missing requirements).',
        );
      }
    } catch (err: any) {
      console.error("OAuth error", err);
      Alert.alert("Google Sign-In Failed", err.errors?.[0]?.message ?? err.message ?? "Please try again.");
    }
  }, [startSSOFlow, router]);

  const onSignIn = async (e?: any) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }
    
    if (!isLoaded) return;
    setLoading(true);
    try {
      const result = await signIn.create({ identifier: email, password });
      
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.replace("/(tabs)");
      } else if (result.status === "needs_second_factor") {
        // Trigger the email code to be sent
        await signIn.prepareSecondFactor({ strategy: "email_code" });
        setPending2FA(true);
      } else {
        console.log("Sign In Incomplete:", JSON.stringify(result, null, 2));
        Alert.alert("Action Required", `Sign in status: ${result.status}`);
      }
    } catch (err: any) {
      console.log("Sign In Error:", JSON.stringify(err, null, 2));
      Alert.alert("Sign In Failed", err.errors?.[0]?.message ?? err.message ?? "Unknown error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const onVerify2FA = async () => {
    if (!isLoaded) return;
    setLoading(true);
    try {
      const result = await signIn.attemptSecondFactor({
        strategy: "email_code",
        code,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.replace("/(tabs)");
      } else {
        console.log("Verify Incomplete:", JSON.stringify(result, null, 2));
        Alert.alert("Action Required", `Sign in status: ${result.status}`);
      }
    } catch (err: any) {
      console.log("Verify Error:", JSON.stringify(err, null, 2));
      Alert.alert("Verification Failed", err.errors?.[0]?.message ?? err.message ?? "Unknown error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.inner}
      >
        <View style={styles.logoArea}>
          <View style={styles.logoIcon}>
            <Ionicons name="ticket" size={40} color="#10B981" />
          </View>
          <Text style={styles.appName}>Dinuma</Text>
          <Text style={styles.tagline}>Your Lucky Ticket Scanner</Text>
        </View>

        {!pending2FA ? (
          <View style={styles.form}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to check your tickets</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color="#64748B"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor="#4B5563"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="next"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color="#64748B"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#4B5563"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onSubmitEditing={(e) => onSignIn(e)}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={() => onSignIn()}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>Sign In</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.googleBtn}
              onPress={onSelectAuth}
              activeOpacity={0.85}
            >
              <Ionicons name="logo-google" size={20} color="#F8FAFC" style={{ marginRight: 10 }} />
              <Text style={styles.googleBtnText}>Continue with Google</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Don&apos;t have an account? </Text>
              <Link href="/(auth)/sign-up" asChild>
                <TouchableOpacity>
                  <Text style={styles.footerLink}>Sign Up</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.title}>Two-Step Verification</Text>
            <Text style={styles.subtitle}>We sent a code to {email}</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Verification Code</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color="#64748B"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="123456"
                  placeholderTextColor="#4B5563"
                  value={code}
                  onChangeText={setCode}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  onSubmitEditing={onVerify2FA}
                  maxLength={6}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={onVerify2FA}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>Verify & Continue</Text>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={{ marginTop: 20, alignItems: 'center' }} 
              onPress={() => {
                setPending2FA(false);
                setCode("");
              }}
            >
              <Text style={styles.footerLink}>Back to Email/Password</Text>
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  inner: { flex: 1, justifyContent: "center", paddingHorizontal: 24 },
  logoArea: { alignItems: "center", marginBottom: 40 },
  logoIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "rgba(16,185,129,0.15)",
    borderWidth: 1,
    borderColor: "rgba(16,185,129,0.3)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  appName: {
    fontSize: 28,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 1,
  },
  tagline: { fontSize: 13, color: "#64748B", marginTop: 4 },
  form: {
    backgroundColor: "#1E293B",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  title: { fontSize: 22, fontWeight: "700", color: "#F8FAFC", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#64748B", marginBottom: 24 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: "600", color: "#94A3B8", marginBottom: 8 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0F172A",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: "#F8FAFC", fontSize: 15 },
  btn: {
    backgroundColor: "#10B981",
    borderRadius: 14,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  dividerContainer: { flexDirection: "row", alignItems: "center", marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.1)" },
  dividerText: { color: "#64748B", paddingHorizontal: 14, fontSize: 13, fontWeight: "600" },
  googleBtn: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 14,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  googleBtnText: { color: "#F8FAFC", fontSize: 16, fontWeight: "600" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 20 },
  footerText: { color: "#64748B", fontSize: 14 },
  footerLink: { color: "#10B981", fontSize: 14, fontWeight: "600" },
});
