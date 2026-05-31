import { auth, db } from '@/firebaseConfig';
import { RougeScript_400Regular, useFonts } from '@expo-google-fonts/rouge-script';
import * as Google from 'expo-auth-session/providers/google';
import * as Location from 'expo-location'; 
import * as Camera from 'expo-camera'; 
import { Audio } from 'expo-av'; 
import { Link, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useTheme } from './_layout'; 

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // --- FIX: Modern Expo Permission Requesters ---
  const [cameraPermission, requestCameraPermission] = Camera.useCameraPermissions();
  const [micPermission, requestMicPermission] = Audio.usePermissions();

  const [fontsLoaded] = useFonts({
    'RougeScript': RougeScript_400Regular,
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: '133048540749-uon2fitd159dho4dcca3c4p96gfhm9la.apps.googleusercontent.com',
    iosClientId: '133048540749-7scnc6bl6rusdcn4tq56s8iv49q7va6f.apps.googleusercontent.com',
  });

  // HELPER: Now refreshes Location AND primes Call Permissions
  const refreshLocation = async (uid: string) => {
    try {
      // 1. Trigger the Popups (Priming for Agora)
      await requestCameraPermission();
      await requestMicPermission();

      // 2. Request GPS
      const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
      
      if (locStatus === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        await updateDoc(doc(db, "users", uid), {
          lastLocation: {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            updatedAt: serverTimestamp()
          }
        });
      }
    } catch (e) {
      console.log("Permission refresh skipped or denied", e);
    }
  };

  const checkProfileStatus = async (uid: string) => {
    try {
      await refreshLocation(uid); 
      const userDoc = await getDoc(doc(db, "users", uid));
      if (userDoc.exists() && userDoc.data().hasCompletedProfile === true) {
        router.replace('/home');
      } else {
        router.replace('/card-setup');
      }
    } catch (error) {
      console.error("Status check error:", error);
      router.replace('/card-setup'); 
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        await checkProfileStatus(user.uid);
      }
      setIsCheckingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      const credential = GoogleAuthProvider.credential(id_token);
      setLoading(true);
      signInWithCredential(auth, credential)
        .then((result) => checkProfileStatus(result.user.uid))
        .catch(() => Alert.alert("Google Error", "Could not sign in."))
        .finally(() => setLoading(false));
    }
  }, [response]);

  const handleLogin = async () => {
    Keyboard.dismiss();
    if (!email || !password) {
      Alert.alert("Error", "Please enter your credentials.");
      return;
    }
    setLoading(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      await checkProfileStatus(result.user.uid); 
    } catch (error: any) {
      Alert.alert("Login Failed", "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded || isCheckingAuth) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
        <ActivityIndicator size="large" color="#4067dd" />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer} 
          bounces={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inner}>
            <View style={styles.logoWrapper}>
              <Text style={[styles.logoText, { color: '#4067dd' }]}>Landline</Text>
            </View>
            <Text style={[styles.subtitle, { color: isDark ? '#aaa' : '#666' }]}>Connect through conversation.</Text>

            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9',
                  borderColor: isDark ? '#333' : '#eee',
                  color: isDark ? '#fff' : '#000'
                }]}
                placeholder="Email"
                placeholderTextColor={isDark ? '#666' : '#aaa'}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
              />
              <TextInput
                style={[styles.input, { 
                  backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9',
                  borderColor: isDark ? '#333' : '#eee',
                  color: isDark ? '#fff' : '#000'
                }]}
                placeholder="Password"
                placeholderTextColor={isDark ? '#666' : '#aaa'}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
              <TouchableOpacity 
                onPress={() => router.push('/forgot-password' as any)} 
                style={styles.forgotContainer}
              >
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Login</Text>}
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.appleButton, { backgroundColor: isDark ? '#fff' : '#000' }]} 
              onPress={() => Alert.alert("Coming Soon", "Apple Sign-In placeholder")}
            >
              <Text style={[styles.appleButtonText, { color: isDark ? '#000' : '#fff' }]}> Continue with Apple</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.googleButton, { backgroundColor: isDark ? '#1e1e1e' : '#fff' }]} 
              onPress={() => promptAsync()}
              disabled={!request || loading}
            >
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </TouchableOpacity>

            <Link href="/signup" asChild>
              <TouchableOpacity style={styles.link}>
                <Text style={styles.linkText}>Don't have an account? Sign Up</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContainer: { flexGrow: 1 },
  inner: { 
    paddingHorizontal: 25, 
    paddingBottom: 40,
    alignItems: 'center',
    justifyContent: 'center', 
    flex: 1
  },
  logoWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    height: 100,
    overflow: 'visible',
  },
  logoText: { 
    fontFamily: 'RougeScript', 
    fontSize: 85, 
    textAlign: 'center',
    width: 350,
    paddingHorizontal: 10,
    overflow: 'visible',
    transform: [{ translateX: 6 }], 
  },
  subtitle: { fontSize: 16, marginBottom: 30 },
  inputContainer: { width: '100%', marginBottom: 15 },
  input: { 
    width: '100%', 
    height: 55, 
    borderRadius: 12, 
    paddingHorizontal: 15, 
    marginBottom: 12, 
    borderWidth: 1, 
    fontSize: 16,
  },
  forgotContainer: { alignSelf: 'flex-end', paddingVertical: 5 },
  forgotText: { color: '#4067dd', fontWeight: '600', fontSize: 14 },
  button: { 
    width: '100%', 
    height: 55, 
    backgroundColor: '#4067dd', 
    borderRadius: 12, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  appleButton: {
    width: '100%',
    height: 55,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
  },
  appleButtonText: { fontSize: 16, fontWeight: '600' },
  googleButton: {
    width: '100%',
    height: 55,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#4067dd',
  },
  googleButtonText: { color: '#4067dd', fontSize: 16, fontWeight: '600' },
  link: { marginTop: 25 },
  linkText: { color: '#4067dd', fontWeight: '600' },
});