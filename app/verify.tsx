import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '@/firebaseConfig';
import { doc, updateDoc } from 'firebase/firestore';

export default function VerifyScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);
  const cameraRef = useRef<any>(null);

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>We need camera access to verify you're a real person.</Text>
        <TouchableOpacity style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleVerify = async () => {
    setLoading(true);
    try {
      // In a real production app, you'd upload this photo to an admin 
      // for review. For your build, we'll auto-verify on "Capture".
      if (auth.currentUser) {
        await updateDoc(doc(db, "users", auth.currentUser.uid), {
          isVerified: true
        });
        Alert.alert("Verified!", "The blue checkmark has been added to your profile.");
        router.back();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={30} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Identity Verification</Text>
        <View style={{ width: 30 }} />
      </View>

      <View style={styles.content}>
        <Text style={styles.instruction}>
          Please take a selfie to verify your account. Make sure your face is clearly visible.
        </Text>
        
        <View style={styles.cameraContainer}>
          <CameraView style={styles.camera} facing="front" ref={cameraRef} />
        </View>

        <TouchableOpacity style={styles.captureBtn} onPress={handleVerify} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.captureText}>Verify Me</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  content: { flex: 1, padding: 25, alignItems: 'center' },
  instruction: { textAlign: 'center', color: '#666', marginBottom: 30, fontSize: 16 },
  cameraContainer: { width: '100%', aspectRatio: 1, borderRadius: 200, overflow: 'hidden', borderWidth: 5, borderColor: '#f3f4f6' },
  camera: { flex: 1 },
  captureBtn: { marginTop: 40, backgroundColor: '#4067dd', paddingHorizontal: 40, paddingVertical: 18, borderRadius: 30, width: '100%' },
  captureText: { color: '#fff', textAlign: 'center', fontWeight: 'bold', fontSize: 18 },
  message: { textAlign: 'center', padding: 40, fontSize: 16 },
  btn: { backgroundColor: '#4067dd', padding: 15, borderRadius: 10, alignSelf: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' }
});