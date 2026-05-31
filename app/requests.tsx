import { auth, db } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useTheme } from './_layout'; // Import Global Theme

export default function RequestsScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    // Use onSnapshot for real-time "Incoming Signals"
    const unsub = onSnapshot(collection(db, "users", user.uid, "likes"), async (snapshot) => {
      try {
        const requesterData = await Promise.all(
          snapshot.docs.map(async (likeDoc) => {
            const userSnap = await getDoc(doc(db, "users", likeDoc.id));
            if (userSnap.exists()) {
              const data = userSnap.data();
              return { 
                id: userSnap.id, 
                displayName: data.displayName || 'Operator',
                age: data.age || '',
                photoURIs: data.photoURIs || [],
                teaching: data.teaching || 'N/A',
                learning: data.learning || 'N/A'
              };
            }
            return null;
          })
        );
        setRequests(requesterData.filter(user => user !== null));
      } catch (e) {
        console.error("Error fetching signals:", e);
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  const handleConnect = async (otherUser: any) => {
    const myId = auth.currentUser?.uid;
    if (!myId) return;

    // Generate alphabetical Chat ID
    const chatId = [myId, otherUser.id].sort().join('_');

    try {
      // 1. Establish the "Line" (Create Chat Doc)
      await setDoc(doc(db, "chats", chatId), {
        users: [myId, otherUser.id],
        lastMessage: "Connection established.",
        lastMessageTimestamp: serverTimestamp(),
        createdAt: serverTimestamp()
      }, { merge: true });

      // 2. Remove the Signal (Delete Like Doc)
      await deleteDoc(doc(db, "users", myId, "likes", otherUser.id));

      // 3. Patch through to Chat
      router.push(`/chat/${chatId}`);
    } catch (error) {
      console.error("Connection failed:", error);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[
      styles.requestItem, 
      { 
        backgroundColor: isDark ? '#1e1e1e' : '#f9f9fb', 
        borderColor: isDark ? '#333' : '#eee' 
      }
    ]}>
      <Image 
        source={{ uri: item.photoURIs?.[0] || 'https://via.placeholder.com/100' }} 
        style={styles.avatar} 
      />
      <View style={styles.info}>
        <Text style={[styles.name, { color: isDark ? '#fff' : '#111' }]}>
          {item.displayName}, {item.age}
        </Text>
        <Text style={[styles.langText, { color: isDark ? '#aaa' : '#666' }]}>
          Native in {item.teaching}
        </Text>
      </View>
      <TouchableOpacity 
        style={styles.acceptBtn} 
        onPress={() => handleConnect(item)} 
      >
        <Ionicons name="call" size={22} color="#fff" />
      </TouchableOpacity>
    </View>
  );

  if (loading) return (
    <View style={[styles.container, { justifyContent: 'center', backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <ActivityIndicator size="large" color="#4067dd" />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={28} color="#4067dd" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#111' }]}>Incoming Signals</Text>
        <View style={{ width: 28 }} />
      </View>

      <FlatList 
        data={requests}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 50 }}>📡</Text>
            <Text style={[styles.emptyTitle, { color: isDark ? '#fff' : '#111' }]}>Silence on the line</Text>
            <Text style={[styles.emptySub, { color: isDark ? '#aaa' : '#666' }]}>
              Signals from operators who speak your target language will appear here.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    marginVertical: 10 
  },
  headerTitle: { fontSize: 22, fontWeight: 'bold' },
  requestItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 15, 
    borderRadius: 20, 
    marginBottom: 15,
    borderWidth: 1,
  },
  avatar: { width: 65, height: 65, borderRadius: 32.5, backgroundColor: '#eee' },
  info: { flex: 1, marginLeft: 15 },
  name: { fontSize: 18, fontWeight: 'bold' },
  langText: { fontSize: 13, marginTop: 4 },
  acceptBtn: { 
    backgroundColor: '#4067dd', 
    width: 48, 
    height: 48, 
    borderRadius: 24, 
    justifyContent: 'center', 
    alignItems: 'center',
  },
  empty: { alignItems: 'center', marginTop: 120 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', marginTop: 20 },
  emptySub: { marginTop: 10, textAlign: 'center', paddingHorizontal: 40 }
});