import { auth, db } from '@/firebaseConfig';
import { RougeScript_400Regular, useFonts } from '@expo-google-fonts/rouge-script';
import * as Google from 'expo-auth-session/providers/google';
import * as Location from 'expo-location'; // Added for GPS
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithCredential
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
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
import { useTheme } from './_layout'; // Import Global Theme

WebBrowser.maybeCompleteAuthSession();

export default function SignupScreen() {
  const router = useRouter();
  const { isDark } = useTheme(); // Use the Theme Hook
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [fontsLoaded] = useFonts({
    'RougeScript': RougeScript_400Regular,
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: '133048540749-uon2fitd159dho4dcca3c4p96gfhm9la.apps.googleusercontent.com',
    iosClientId: '133048540749-7scnc6bl6rusdcn4tq56s8iv49q7va6f.apps.googleusercontent.com',
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      const credential = GoogleAuthProvider.credential(id_token);
      handleGoogleAuth(credential);
    }
  }, [response]);

  // HELPER: Get Location Data
  const getInitialLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        return {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        };
      }
    } catch (e) {
      console.log("Location permission denied during signup");
    }
    return null;
  };

  const handleGoogleAuth = async (credential: any) => {
    setLoading(true);
    try {
      const userCredential = await signInWithCredential(auth, credential);
      const user = userCredential.user;
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (!userDoc.exists()) {
        const userLoc = await getInitialLocation();
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          email: user.email,
          hasCompletedProfile: false,
          createdAt: serverTimestamp(),
          lastLocation: userLoc, // Save location on signup
        });
        router.replace('/card-setup');
      } else {
        router.replace('/home');
      }
    } catch (error) {
      Alert.alert("Signup Error", "Could not complete Google signup.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    Keyboard.dismiss();
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;
      const userLoc = await getInitialLocation();

      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: user.email,
        hasCompletedProfile: false,
        createdAt: serverTimestamp(),
        lastLocation: userLoc, // Save location on signup
      });

      router.replace('/card-setup'); 
    } catch (error: any) {
      let message = "Could not create account.";
      if (error.code === 'auth/email-already-in-use') message = "That email is already registered.";
      Alert.alert("Signup Failed", message);
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) return null;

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
            <Text style={[styles.logo, { color: '#4067dd' }]}>Landline</Text>
            <Text style={[styles.subtitle, { color: isDark ? '#aaa' : '#666' }]}>Join the conversation.</Text>

            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9',
                  borderColor: isDark ? '#333' : '#eee',
                  color: isDark ? '#fff' : '#000'
                }]}
                placeholder="Email Address"
                placeholderTextColor={isDark ? '#666' : '#aaa'}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <TextInput
                style={[styles.input, { 
                  backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9',
                  borderColor: isDark ? '#333' : '#eee',
                  color: isDark ? '#fff' : '#000'
                }]}
                placeholder="Create Password"
                placeholderTextColor={isDark ? '#666' : '#aaa'}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            <TouchableOpacity style={styles.button} onPress={handleSignup} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account</Text>}
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.appleButton, { backgroundColor: isDark ? '#fff' : '#000' }]} 
              onPress={() => Alert.alert("Coming Soon", "Apple Sign-In placeholder")}
            >
              <Text style={[styles.appleButtonText, { color: isDark ? '#000' : '#fff' }]}> Sign up with Apple</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.googleButton, { backgroundColor: isDark ? '#1e1e1e' : '#fff' }]} 
              onPress={() => promptAsync()}
              disabled={!request || loading}
            >
              <Text style={styles.googleButtonText}>Sign up with Google</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.link} onPress={() => router.back()}>
              <Text style={styles.linkText}>Already have an account? Login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContainer: { flexGrow: 1 },
  inner: { 
    paddingHorizontal: 25, 
    paddingBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1
  },
  logo: { 
    fontFamily: 'RougeScript', 
    fontSize: 72, 
    textAlign: 'center', 
    lineHeight: 90,
    width: '120%',           
    marginHorizontal: '-10%', 
    paddingHorizontal: 20,   
    overflow: 'visible',     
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
  linkText: { color: '#4067dd', fontWeight: '600', fontSize: 15 },
});