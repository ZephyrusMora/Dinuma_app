import { useAuth } from '@clerk/clerk-expo';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';

/**
 * Fallback route for the OAuth redirect URL (dinumaproj:///oauth-native-callback).
 * ClerkProvider handles WebBrowser.maybeCompleteAuthSession() internally.
 */
export default function OAuthNativeCallback() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      router.replace('/(tabs)');
      return;
    }
    const timer = setTimeout(() => {
      router.replace('/(auth)/sign-in');
    }, 2500);
    return () => clearTimeout(timer);
  }, [isLoaded, isSignedIn, router]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F172A' }}>
      <ActivityIndicator size="large" color="#10B981" />
    </View>
  );
}
