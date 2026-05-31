import { auth, db } from '@/firebaseConfig';
import { RougeScript_400Regular, useFonts } from '@expo-google-fonts/rouge-script';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useRouter, useSegments } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';

// 1. Create the Theme Context
export const ThemeContext = createContext({ 
  isDark: false, 
  toggleTheme: () => {},
  isPremium: false 
});

export default function RootLayout() {
  const [isDark, setIsDark] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [user, setUser] = useState<any>(null);
  
  const segments = useSegments();
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    'RougeScript': RougeScript_400Regular,
  });

  // 2. FIXED AUTH & PREMIUM LISTENER
  useEffect(() => {
    let unsubUser: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);

      // Kill any existing user listener before starting a new one or logging out
      if (unsubUser) {
        unsubUser();
        unsubUser = undefined;
      }

      if (currentUser) {
        // ATTACH PREMIUM LISTENER WITH SILENCER
        unsubUser = onSnapshot(doc(db, "users", currentUser.uid), 
          (snap) => {
            if (snap.exists()) {
              setIsPremium(snap.data().isPremium || false);
            }
          },
          (error) => {
            // This catches the 'permission-denied' during the logout transition
            console.log("Layout: User snapshot safely detached.");
          }
        );
      } else {
        setIsPremium(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubUser) unsubUser();
    };
  }, []);

  // 3. PROTECTED ROUTES LOGIC (Keep as is or uncomment if ready)
  useEffect(() => {
    if (!isLoaded || !fontsLoaded) return;
    // Navigation logic here...
  }, [user, segments, isLoaded, fontsLoaded]);

  useEffect(() => {
    const initApp = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('user-theme');
        if (savedTheme !== null) setIsDark(savedTheme === 'dark');
      } catch (e) {
        console.error("Theme Error", e);
      } finally {
        setIsLoaded(true);
      }
    };
    initApp();
  }, []);

  const toggleTheme = async () => {
    const newValue = !isDark;
    setIsDark(newValue);
    await AsyncStorage.setItem('user-theme', newValue ? 'dark' : 'light');
  };

  if (!isLoaded || !fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.loadingLogo}>Landline</Text>
        <ActivityIndicator size="small" color="#fff" style={{ marginTop: 20 }} />
      </View>
    );
  }

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, isPremium }}>
      <View style={{ flex: 1, backgroundColor: isDark ? '#121212' : '#fff' }}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
        <Stack screenOptions={{ 
          headerShown: false,
          animation: 'fade_from_bottom', 
          contentStyle: { backgroundColor: isDark ? '#121212' : '#fff' } 
        }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="home" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="profile/[id]" />
        </Stack>
      </View>
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, backgroundColor: '#4067dd', justifyContent: 'center', alignItems: 'center' },
  loadingLogo: { fontFamily: 'RougeScript', fontSize: 85, color: '#fff' }
});

export const useTheme = () => useContext(ThemeContext);