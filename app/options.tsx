import { auth, db } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { deleteDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text, TouchableOpacity, View
} from 'react-native';
import { useTheme } from './_layout';

export default function OptionsScreen() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme(); 
  
  const [isIncognito, setIsIncognito] = useState(false);
  const [isGlobalMode, setIsGlobalMode] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      const user = auth.currentUser;
      if (user) {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          const data = snap.data();
          setIsPremium(data.isPremium || false);
          // MATCHING THE NAMES TO HOMESCREEN
          setIsGlobalMode(data.isGlobalMode || false);
          setIsIncognito(data.isIncognito || false);
        }
      }
    };
    loadSettings();
  }, []);

  const toggleSetting = async (field: string, value: boolean, setter: (v: boolean) => void) => {
    // Check for Premium if trying to turn Global Mode ON
    if (field === 'isGlobalMode' && !isPremium && value === true) {
      Alert.alert(
        "Operator's Pass Required 💎",
        "Global Mode allows you to connect worldwide. Upgrade to unlock!",
        [
          { text: "Later", style: "cancel" },
          { text: "Go Premium", onPress: () => router.push('/premium') }
        ]
      );
      return;
    }

    setter(value);
    const user = auth.currentUser;
    if (user) {
      try {
        await updateDoc(doc(db, "users", user.uid), { [field]: value });
      } catch (error) {
        console.error("Update Setting Error:", error);
      }
    }
  };

  const handleSupport = () => {
    const email = 'support@landlineapp.com';
    const subject = `Support Request - ${auth.currentUser?.uid}`;
    Linking.openURL(`mailto:${email}?subject=${subject}`);
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to hang up?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: () => {
        signOut(auth);
        router.replace('/');
      }}
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert("Delete Account", "This is permanent. All matches and messages will be lost.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        const user = auth.currentUser;
        if (user) {
          try {
            await deleteDoc(doc(db, "users", user.uid));
            await user.delete();
            router.replace('/');
          } catch (e) {
            // Firebase requires recent login to delete account
            Alert.alert("Security Check", "Please log out and log back in to verify your identity before deleting your account.");
          }
        }
      }}
    ]);
  };

  const SettingItem = ({ icon, title, value, onValueChange, type = 'toggle', onPress, isLocked }: any) => (
    <TouchableOpacity 
      style={[styles.item, { borderBottomColor: isDark ? '#333' : '#f0f0f0' }]} 
      onPress={onPress} 
      disabled={type === 'toggle'}
    >
      <View style={styles.itemLeft}>
        <Ionicons name={icon} size={22} color="#4067dd" />
        <Text style={[styles.itemTitle, { color: isDark ? '#fff' : '#111' }]}>{title}</Text>
        {isLocked && <Ionicons name="lock-closed" size={12} color="#ccc" style={{ marginLeft: 8 }} />}
      </View>
      {type === 'toggle' ? (
        <Switch 
          value={value} 
          onValueChange={onValueChange} 
          trackColor={{ false: "#767577", true: "#4067dd" }}
        />
      ) : (
        <Ionicons name="chevron-forward" size={20} color="#ccc" />
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f9f9f9' }]}>
      <View style={[styles.header, { 
        backgroundColor: isDark ? '#1e1e1e' : '#fff', 
        borderBottomColor: isDark ? '#333' : '#eee' 
      }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={28} color={isDark ? "#fff" : "#111"} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#000' }]}>Settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.sectionLabel}>Preferences</Text>
        <View style={[styles.section, { 
          backgroundColor: isDark ? '#1e1e1e' : '#fff', 
          borderColor: isDark ? '#333' : '#eee' 
        }]}>
          <SettingItem 
            icon="moon-outline" 
            title="Dark Mode" 
            value={isDark} 
            onValueChange={toggleTheme} 
          />
          <SettingItem 
            icon="globe-outline" 
            title="Global Mode" 
            value={isGlobalMode} 
            isLocked={!isPremium}
            onValueChange={(v: boolean) => toggleSetting('isGlobalMode', v, setIsGlobalMode)} 
          />
          <SettingItem 
            icon="eye-off-outline" 
            title="Incognito Mode" 
            value={isIncognito} 
            onValueChange={(v: boolean) => toggleSetting('isIncognito', v, setIsIncognito)} 
          />
        </View>

        <Text style={styles.sectionLabel}>Support & Language</Text>
        <View style={[styles.section, { 
          backgroundColor: isDark ? '#1e1e1e' : '#fff', 
          borderColor: isDark ? '#333' : '#eee' 
        }]}>
          <SettingItem 
            icon="help-buoy-outline" 
            title="Help & Support" 
            type="link" 
            onPress={handleSupport}
          />
          <SettingItem 
            icon="language-outline" 
            title="App Language" 
            type="link" 
            onPress={() => Alert.alert("Language", "The app uses your system language.")}
          />
        </View>

        <Text style={styles.sectionLabel}>Account Management</Text>
        <TouchableOpacity style={[styles.logoutBtn, { 
          backgroundColor: isDark ? '#1e1e1e' : '#fff',
          borderColor: isDark ? '#333' : '#eee'
        }]} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteAccount}>
          <Text style={styles.deleteText}>Delete Account</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Landline v1.0.4 (BETA)</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1 },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  scroll: { paddingBottom: 40 },
  sectionLabel: { fontSize: 12, fontWeight: '800', color: '#9ca3af', marginLeft: 20, marginTop: 25, marginBottom: 8, textTransform: 'uppercase' },
  section: { borderTopWidth: 1, borderBottomWidth: 1 },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15, paddingHorizontal: 20, borderBottomWidth: 1 },
  itemLeft: { flexDirection: 'row', alignItems: 'center' },
  itemTitle: { fontSize: 16, marginLeft: 15 },
  logoutBtn: { marginTop: 40, padding: 18, alignItems: 'center', borderTopWidth: 1, borderBottomWidth: 1 },
  logoutText: { color: '#ff4b4b', fontWeight: 'bold', fontSize: 16 },
  deleteBtn: { marginTop: 20, alignItems: 'center' },
  deleteText: { color: '#bbb', fontSize: 14, textDecorationLine: 'underline' },
  version: { textAlign: 'center', marginTop: 30, color: '#ccc', fontSize: 12 }
});