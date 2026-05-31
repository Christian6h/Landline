import { auth, db } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    ScrollView, StyleSheet, Text,
    TouchableOpacity, View
} from 'react-native';
import { useTheme } from '../_layout';

const { width } = Dimensions.get('window');

export default function ProfileDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { isDark } = useTheme();
  
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [imgIndex, setImgIndex] = useState(0);

  useEffect(() => {
    const fetchUser = async () => {
      if (!id) return;
      const snap = await getDoc(doc(db, "users", id as string));
      if (snap.exists()) {
        setUser(snap.data());
      }
      setLoading(false);
    };
    fetchUser();
  }, [id]);

  if (loading) return (
    <View style={[styles.center, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <ActivityIndicator size="large" color="#4067dd" />
    </View>
  );

  if (!user) return (
    <View style={[styles.center, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <Text style={{ color: isDark ? '#fff' : '#000' }}>User not found.</Text>
      <TouchableOpacity onPress={() => router.back()}><Text style={{ color: '#4067dd', marginTop: 10 }}>Go Back</Text></TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        
        {/* IMAGE SECTION */}
        <View style={styles.imageContainer}>
          <ExpoImage 
            source={user.photoURIs?.[imgIndex] || 'https://via.placeholder.com/400'} 
            style={styles.mainImage}
            contentFit="cover"
            transition={300}
          />
          
          {/* Back Button Overlay */}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={28} color="#fff" />
          </TouchableOpacity>

          {/* Photo Taps */}
          <View style={styles.photoTaps}>
            <TouchableOpacity style={styles.tapArea} onPress={() => imgIndex > 0 && setImgIndex(imgIndex - 1)} />
            <TouchableOpacity style={styles.tapArea} onPress={() => imgIndex < user.photoURIs.length - 1 && setImgIndex(imgIndex + 1)} />
          </View>

          {/* Indicators */}
          <View style={styles.indicatorContainer}>
            {user.photoURIs?.map((_: any, i: number) => (
              <View key={i} style={[styles.indicator, { backgroundColor: i === imgIndex ? '#fff' : 'rgba(255,255,255,0.4)' }]} />
            ))}
          </View>
        </View>

        {/* INFO SECTION */}
        <View style={styles.details}>
          <View style={styles.row}>
            <Text style={[styles.name, { color: isDark ? '#fff' : '#000' }]}>{user.displayName}, {user.age}</Text>
            {user.isVerified && <Ionicons name="checkmark-circle" size={24} color="#4067dd" />}
          </View>
          
          <Text style={styles.subInfo}>{user.occupation} {user.institution ? `at ${user.institution}` : ''}</Text>
          
          <View style={styles.langContainer}>
            <View style={styles.langBadge}><Text style={styles.langText}>Native: {user.teaching}</Text></View>
            <Ionicons name="arrow-forward" size={16} color="#4067dd" style={{ marginHorizontal: 5 }} />
            <View style={[styles.langBadge, { backgroundColor: '#4067dd' }]}><Text style={[styles.langText, { color: '#fff' }]}>Learning: {user.learning}</Text></View>
          </View>

          <View style={styles.divider} />

          <Text style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}>About</Text>
          <Text style={[styles.bio, { color: isDark ? '#aaa' : '#444' }]}>{user.bio || "No bio yet."}</Text>

          <Text style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}>Interests</Text>
          <View style={styles.interestsRow}>
            {user.interests?.map((item: string) => (
              <View key={item} style={[styles.chip, { backgroundColor: isDark ? '#1e1e1e' : '#f0f0f0' }]}>
                <Text style={[styles.chipText, { color: isDark ? '#fff' : '#444' }]}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Floating Action Button (Message/Call) */}
      <TouchableOpacity 
        style={styles.floatingAction}
        onPress={() => router.push(`/chat/${[auth.currentUser?.uid, id].sort().join('_')}`)}
      >
        <Ionicons name="chatbubble-ellipses" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  imageContainer: { width: width, height: width * 1.25, backgroundColor: '#000' },
  mainImage: { width: '100%', height: '100%' },
  backBtn: { position: 'absolute', top: 50, left: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  photoTaps: { flexDirection: 'row', position: 'absolute', top: 0, width: '100%', height: '100%' },
  tapArea: { flex: 1 },
  indicatorContainer: { flexDirection: 'row', position: 'absolute', bottom: 20, width: '100%', paddingHorizontal: 20, justifyContent: 'center' },
  indicator: { height: 4, flex: 1, marginHorizontal: 2, borderRadius: 2 },
  details: { padding: 25, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  name: { fontSize: 32, fontWeight: 'bold', marginRight: 10 },
  subInfo: { fontSize: 16, color: '#888', marginBottom: 15 },
  langContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  langBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f0f0f0' },
  langText: { fontSize: 14, fontWeight: 'bold', color: '#4067dd' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 15 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, marginTop: 15 },
  bio: { fontSize: 16, lineHeight: 24 },
  interestsRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 5 },
  chip: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, marginRight: 10, marginBottom: 10 },
  chipText: { fontSize: 14, fontWeight: '600' },
  floatingAction: { position: 'absolute', bottom: 30, right: 30, width: 64, height: 64, borderRadius: 32, backgroundColor: '#4067dd', justifyContent: 'center', alignItems: 'center', shadowColor: '#4067dd', shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
});