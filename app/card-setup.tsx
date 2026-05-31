import { auth, db, storage } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import React, { useState } from 'react';
import {
  ActivityIndicator, Alert,
  FlatList,
  Image, KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { useTheme } from './_layout';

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

export default function CardSetup() {
  const router = useRouter();
  const { isDark } = useTheme();
  
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [occupation, setOccupation] = useState('');
  const [institution, setInstitution] = useState('');
  const [age, setAge] = useState('');
  const [teaching, setTeaching] = useState(''); 
  const [learning, setLearning] = useState(''); 
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null, null]);

  const [langModalVisible, setLangModalVisible] = useState(false);
  const [selectingFor, setSelectingFor] = useState<'teaching' | 'learning' | null>(null);

  const openLangPicker = (type: 'teaching' | 'learning') => {
    setSelectingFor(type);
    setLangModalVisible(true);
  };

  const selectLanguage = (lang: string) => {
    if (selectingFor === 'teaching') setTeaching(lang);
    else setLearning(lang);
    setLangModalVisible(false);
  };

  // 🔥 UPDATED: Instant Feedback + Background Compression
  const pickImage = async (index: number) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permission Denied", "We need gallery permission.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.1, // Low quality initial fetch for instant pop-in
    });

    if (!result.canceled) {
      const rawUri = result.assets[0].uri;

      // ⚡️ LAYER 1: Show image immediately (0ms Latency)
      const instantPhotos = [...photos];
      instantPhotos[index] = rawUri;
      setPhotos(instantPhotos);

      // ⚡️ LAYER 2: Background Compression for "Premium" quality/speed
      try {
        const manipulatedImage = await ImageManipulator.manipulateAsync(
          rawUri,
          [{ resize: { width: 1000 } }],
          { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
        );

        // Silently swap raw preview for optimized file
        const finalPhotos = [...instantPhotos];
        finalPhotos[index] = manipulatedImage.uri;
        setPhotos(finalPhotos);
      } catch (e) {
        console.error("Background Processing Error:", e);
      }
    }
  };

  const handleSaveCard = async () => {
    const ageNum = parseInt(age.trim());

    if (!displayName || !age || !occupation || !teaching || !learning || !photos[0]) {
        Alert.alert("Required", "Fill out your name, age, occupation, languages, and at least one photo.");
        return;
    }

    setLoading(true);
    try {
      let locData = null;
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        locData = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          updatedAt: serverTimestamp()
        };
      }

      const remoteURLs = await Promise.all(
        photos.map(uri => uri ? uploadImage(uri) : null)
      );
      const finalPhotoURIs = remoteURLs.filter(url => url !== null);

      await setDoc(doc(db, "users", auth.currentUser?.uid!), {
        displayName: displayName,
        photoURIs: finalPhotoURIs,
        age: ageNum,
        occupation: occupation,
        institution: institution,
        bio: bio,
        teaching: teaching,
        learning: learning,
        hasCompletedProfile: true,
        swipesLeft: 25,
        isPremium: false,
        lastLocation: locData,
        createdAt: serverTimestamp(),
      }, { merge: true });

      router.replace('/home');
    } catch (e) {
      console.error(e);
      Alert.alert("Upload failed", "Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.inner}>
            <Text style={[styles.title, { color: isDark ? '#fff' : '#111827' }]}>Build Your Card</Text>
            <Text style={[styles.subtitle, { color: isDark ? '#aaa' : '#666' }]}>Your digital identity on the switchboard.</Text>

            <View style={styles.photoGrid}>
              {photos.map((uri, index) => (
                <TouchableOpacity 
                  key={index} 
                  activeOpacity={0.8}
                  style={[styles.photoBox, { 
                    backgroundColor: isDark ? '#1e1e1e' : '#f3f4f6', 
                    borderColor: isDark ? '#333' : '#e5e7eb' 
                  }]} 
                  onPress={() => pickImage(index)}
                >
                  {uri ? (
                    <Image source={{ uri }} style={styles.image} />
                  ) : (
                    <View style={styles.placeholderBox}>
                      <Ionicons name="add-outline" size={32} color="#4067dd" />
                    </View>
                  )}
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
                style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', color: isDark ? '#fff' : '#000', borderColor: isDark ? '#333' : '#eee' }]} 
                placeholder="John Doe" 
                placeholderTextColor={isDark ? '#555' : '#9ca3af'}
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
                  <Text style={styles.label}>Learning</Text>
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
                    style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', color: isDark ? '#fff' : '#000', borderColor: isDark ? '#333' : '#eee' }]} 
                    placeholder="22" keyboardType="numeric" value={age} onChangeText={setAge} maxLength={2} 
                    placeholderTextColor={isDark ? '#555' : '#9ca3af'}
                  />
                </View>
                <View style={{ flex: 2, marginLeft: 15 }}>
                  <Text style={styles.label}>Occupation</Text>
                  <TextInput 
                    style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', color: isDark ? '#fff' : '#000', borderColor: isDark ? '#333' : '#eee' }]} 
                    placeholder="e.g. Law Student" value={occupation} onChangeText={setOccupation} 
                    placeholderTextColor={isDark ? '#555' : '#9ca3af'}
                  />
                </View>
              </View>

              <Text style={styles.label}>Institution (Optional)</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', color: isDark ? '#fff' : '#000', borderColor: isDark ? '#333' : '#eee' }]} 
                placeholder="e.g. Sam Houston or STCL" value={institution} onChangeText={setInstitution} 
                placeholderTextColor={isDark ? '#555' : '#9ca3af'}
              />

              <Text style={styles.label}>Bio</Text>
              <TextInput 
                style={[styles.input, styles.bioInput, { backgroundColor: isDark ? '#1e1e1e' : '#f9f9f9', color: isDark ? '#fff' : '#000', borderColor: isDark ? '#333' : '#eee' }]} 
                placeholder="Your signal on the airwaves..." value={bio} onChangeText={setBio} multiline 
                placeholderTextColor={isDark ? '#555' : '#9ca3af'}
              />
            </View>

            <TouchableOpacity 
                style={[styles.button, { opacity: loading ? 0.7 : 1 }]} 
                onPress={handleSaveCard} 
                disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Establish Connection</Text>}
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
                <TouchableOpacity 
                  style={[styles.langItem, { borderBottomColor: isDark ? '#333' : '#eee' }]} 
                  onPress={() => selectLanguage(item)}
                >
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
  scrollContainer: { flexGrow: 1 },
  inner: { paddingHorizontal: 25, paddingVertical: 20 },
  title: { fontSize: 32, fontWeight: 'bold' },
  subtitle: { fontSize: 16, marginBottom: 25, marginTop: 5 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
  photoBox: { width: '48%', aspectRatio: 0.8, borderRadius: 15, marginBottom: 15, overflow: 'hidden', borderWidth: 1 },
  placeholderBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: '100%' },
  verifyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderWidth: 1, borderColor: '#4067dd', borderRadius: 12, marginBottom: 25 },
  verifyText: { marginLeft: 8, color: '#4067dd', fontWeight: 'bold' },
  row: { flexDirection: 'row' },
  inputSection: { width: '100%' },
  label: { fontSize: 11, fontWeight: '800', color: '#4067dd', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 },
  input: { width: '100%', height: 55, borderRadius: 12, paddingHorizontal: 15, marginBottom: 18, borderWidth: 1, fontSize: 16, justifyContent: 'center' },
  bioInput: { height: 100, paddingTop: 15, textAlignVertical: 'top' },
  button: { width: '100%', height: 60, backgroundColor: '#4067dd', borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, maxHeight: '70%' },
  modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  langItem: { paddingVertical: 18, borderBottomWidth: 1 },
  langItemText: { fontSize: 16, textAlign: 'center' },
  closeModal: { marginTop: 15, paddingVertical: 15, alignItems: 'center' }
});