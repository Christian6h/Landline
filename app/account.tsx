import { auth, db, storage } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert,
  FlatList,
  Image, KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { useTheme } from './_layout'; // Import Global Theme

const LANGUAGES = [
  "English", "Spanish", "French", "German", "Mandarin", "Japanese", "Portuguese", 
  "Italian", "Korean", "Arabic", "Russian", "Hindi", "Bengali", "Turkish", 
  "Vietnamese", "Polish", "Dutch", "Thai", "Greek", "Hebrew"
];

const uploadImage = async (uri: string) => {
  const response = await fetch(uri);
  const blob = await response.blob(); 
  const filename = `profile_pics/${auth.currentUser?.uid}_${Date.now()}.jpg`;
  const storageRef = ref(storage, filename);
  await uploadBytes(storageRef, blob);
  return await getDownloadURL(storageRef);
};

export default function AccountScreen() {
  const router = useRouter();
  const { isDark } = useTheme(); // Use Theme Hook
  
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [occupation, setOccupation] = useState('');
  const [institution, setInstitution] = useState('');
  const [age, setAge] = useState('');
  const [teaching, setTeaching] = useState(''); 
  const [learning, setLearning] = useState(''); 
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null, null]);
  
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [selectingFor, setSelectingFor] = useState<'teaching' | 'learning' | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      if (auth.currentUser) {
        const snap = await getDoc(doc(db, "users", auth.currentUser.uid));
        if (snap.exists()) {
          const data = snap.data();
          setDisplayName(data.displayName || '');
          setBio(data.bio || '');
          setOccupation(data.occupation || '');
          setInstitution(data.institution || '');
          setAge(data.age?.toString() || '');
          setTeaching(data.teaching || '');
          setLearning(data.learning || '');
          setIsPremium(data.isPremium || false);
          
          const existingPhotos = data.photoURIs || [];
          const paddedPhotos = [...existingPhotos];
          while (paddedPhotos.length < 4) paddedPhotos.push(null);
          setPhotos(paddedPhotos);
        }
      }
      setInitialLoading(false);
    };
    loadProfile();
  }, []);

  const openLangPicker = (type: 'teaching' | 'learning') => {
    if (type === 'learning' && !isPremium) {
      Alert.alert(
        "Operator's Pass Required 💎",
        "Free accounts are locked to one learning language. Upgrade to switch your focus anytime!",
        [{ text: "Later", style: "cancel" }, { text: "Go Premium", onPress: () => router.push('/premium' as any) }]
      );
      return;
    }
    setSelectingFor(type);
    setLangModalVisible(true);
  };

  const selectLanguage = (lang: string) => {
    if (selectingFor === 'teaching') setTeaching(lang);
    else setLearning(lang);
    setLangModalVisible(false);
  };

  const pickImage = async (index: number) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.8,
    });
    if (!result.canceled) {
      const newPhotos = [...photos];
      newPhotos[index] = result.assets[0].uri;
      setPhotos(newPhotos);
    }
  };

  const handleUpdateProfile = async () => {
    const ageNum = parseInt(age.trim());
    if (!displayName || !age || !occupation || !photos[0] || !teaching || !learning) {
        Alert.alert("Missing Info", "Required: Name, age, occupation, languages, and 1 photo.");
        return;
    }
    setLoading(true);
    try {
      const remoteURLs = await Promise.all(
        photos.map(async (uri) => {
          if (!uri) return null;
          if (uri.startsWith('http')) return uri; 
          return await uploadImage(uri);
        })
      );
      const finalPhotoURIs = remoteURLs.filter(url => url !== null);

      await updateDoc(doc(db, "users", auth.currentUser?.uid!), {
        displayName, photoURIs: finalPhotoURIs, age: ageNum, occupation, institution, bio, teaching, learning
      });
      Alert.alert("Success", "Profile updated!");
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) return (
    <View style={{flex: 1, justifyContent: 'center', backgroundColor: isDark ? '#121212' : '#fff'}}>
      <ActivityIndicator size="large" color="#4067dd" />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <View style={[styles.header, { borderBottomColor: isDark ? '#333' : '#eee' }]}>
        <TouchableOpacity onPress={() => router.push('/options' as any)}>
          <Ionicons name="settings-outline" size={28} color="#4067dd" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#000' }]}>Edit Profile</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={30} color={isDark ? "#fff" : "#666"} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.inner}>
            
            <View style={styles.photoGrid}>
              {photos.map((uri, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={[styles.photoBox, { 
                    backgroundColor: isDark ? '#1e1e1e' : '#f3f4f6',
                    borderColor: isDark ? '#333' : '#e5e7eb'
                  }]} 
                  onPress={() => pickImage(index)}
                >
                  {uri ? <Image source={{ uri }} style={styles.image} /> : <View style={styles.placeholderBox}><Text style={styles.plusSign}>+</Text></View>}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.verifyBtn} onPress={() => router.push('/verify' as any)}>
              <Ionicons name="shield-checkmark" size={18} color="#4067dd" />
              <Text style={styles.verifyText}>Verify as Real Person</Text>
            </TouchableOpacity>

            <View style={styles.inputSection}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', borderColor: isDark ? '#333' : '#eee', color: isDark ? '#fff' : '#000' }]} 
                placeholder="John Doe" 
                placeholderTextColor={isDark ? '#666' : '#aaa'}
                value={displayName} 
                onChangeText={setDisplayName} 
              />

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Fluent In</Text>
                  <TouchableOpacity 
                    style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', borderColor: isDark ? '#333' : '#eee' }]} 
                    onPress={() => openLangPicker('teaching')}
                  >
                    <Text style={{ color: teaching ? (isDark ? '#fff' : '#000') : '#9ca3af' }}>{teaching || "Select"}</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1, marginLeft: 15 }}>
                  <Text style={styles.label}>
                    Learning {!isPremium && <Ionicons name="lock-closed" size={10} color="#9ca3af" />}
                  </Text>
                  <TouchableOpacity 
                    style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', borderColor: isDark ? '#333' : '#eee' }]} 
                    onPress={() => openLangPicker('learning')}
                  >
                    <Text style={{ color: learning ? (isDark ? '#fff' : '#000') : '#9ca3af' }}>{learning || "Select"}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Age</Text>
                  <TextInput 
                    style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', borderColor: isDark ? '#333' : '#eee', color: isDark ? '#fff' : '#000' }]} 
                    keyboardType="numeric" value={age} onChangeText={setAge} maxLength={2} 
                  />
                </View>
                <View style={{ flex: 2, marginLeft: 15 }}>
                  <Text style={styles.label}>Occupation</Text>
                  <TextInput 
                    style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', borderColor: isDark ? '#333' : '#eee', color: isDark ? '#fff' : '#000' }]} 
                    value={occupation} onChangeText={setOccupation} 
                  />
                </View>
              </View>

              <Text style={styles.label}>Institution</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', borderColor: isDark ? '#333' : '#eee', color: isDark ? '#fff' : '#000' }]} 
                value={institution} onChangeText={setInstitution} 
              />

              <Text style={styles.label}>Bio</Text>
              <TextInput 
                style={[styles.input, styles.bioInput, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', borderColor: isDark ? '#333' : '#eee', color: isDark ? '#fff' : '#000' }]} 
                value={bio} onChangeText={setBio} multiline 
              />
            </View>

            <TouchableOpacity style={styles.button} onPress={handleUpdateProfile} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Save Changes</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={langModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDark ? '#1e1e1e' : '#fff' }]}>
            <Text style={[styles.modalTitle, { color: isDark ? '#fff' : '#000' }]}>Select Language</Text>
            <FlatList 
              data={LANGUAGES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity style={[styles.langItem, { borderBottomColor: isDark ? '#333' : '#eee' }]} onPress={() => selectLanguage(item)}>
                  <Text style={[styles.langItemText, { color: isDark ? '#fff' : '#000' }]}>{item}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.closeModal} onPress={() => setLangModalVisible(false)}>
              <Text style={{ color: '#4067dd', fontWeight: 'bold' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  scrollContainer: { flexGrow: 1 },
  inner: { paddingHorizontal: 25, paddingVertical: 10 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 15 },
  photoBox: { width: '48%', aspectRatio: 0.85, borderRadius: 15, marginBottom: 15, overflow: 'hidden', borderWidth: 1 },
  placeholderBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: '100%' },
  plusSign: { fontSize: 32, color: '#4067dd', fontWeight: '300' },
  verifyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, borderWidth: 1, borderColor: '#4067dd', borderRadius: 10, marginBottom: 20 },
  verifyText: { marginLeft: 8, color: '#4067dd', fontWeight: 'bold' },
  row: { flexDirection: 'row' },
  inputSection: { width: '100%' },
  label: { fontSize: 11, fontWeight: '800', color: '#4067dd', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 },
  input: { width: '100%', height: 50, borderRadius: 12, paddingHorizontal: 15, marginBottom: 18, borderWidth: 1, fontSize: 15, justifyContent: 'center' },
  bioInput: { height: 100, paddingTop: 15, textAlignVertical: 'top' },
  button: { width: '100%', height: 60, backgroundColor: '#4067dd', borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 10, marginBottom: 30 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, maxHeight: '60%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  langItem: { paddingVertical: 15, borderBottomWidth: 1 },
  langItemText: { fontSize: 16, textAlign: 'center' },
  closeModal: { marginTop: 15, paddingVertical: 10, alignItems: 'center' }
});