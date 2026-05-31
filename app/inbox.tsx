import { auth, db } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from './_layout';

export default function InboxScreen() {
  const router = useRouter();
  const { isDark } = useTheme(); 
  const [activeTab, setActiveTab] = useState<'messages' | 'requests'>('messages');
  const [chats, setChats] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [cardVisible, setCardVisible] = useState(false);

  useEffect(() => {
    const user = auth.currentUser;
    // 1. EXIT IF NO USER (Prevents initial crash)
    if (!user) {
      setLoading(false);
      return;
    }

    // 2. PREMIUM LISTENER WITH SILENCER
    const unsubUser = onSnapshot(doc(db, "users", user.uid), 
      (snap) => {
        if (snap.exists()) setIsPremium(snap.data().isPremium || false);
      },
      (err) => console.log("User listener detached.")
    );

    const chatsQuery = query(collection(db, "chats"), where("users", "array-contains", user.uid));

    // 3. CHATS LISTENER WITH SILENCER
    const unsubChats = onSnapshot(chatsQuery, 
      async (snapshot) => {
        const chatPromises = snapshot.docs.map(async (chatDoc) => {
          const data = chatDoc.data();
          const otherUserId = data.users.find((id: string) => id !== user.uid);
          
          const userSnap = await getDoc(doc(db, "users", otherUserId));
          const userData = userSnap.exists() ? userSnap.data() : {};
          
          return { 
            id: chatDoc.id, 
            otherUserId,
            otherUserName: userData.displayName || "Unknown",
            otherUserPhoto: userData.photoURIs?.[0] || null,
            otherUserData: userData,
            ...data 
          };
        });

        const results = await Promise.all(chatPromises);
        const photosToCache = results.map(r => r.otherUserPhoto).filter(Boolean);
        ExpoImage.prefetch(photosToCache);

        setChats(results);
        setLoading(false);
      },
      (err) => console.log("Chats listener detached.")
    );

    // 4. REQUESTS (LIKES) LISTENER WITH SILENCER
    const unsubRequests = onSnapshot(collection(db, "users", user.uid, "likes"), 
      (snapshot) => {
        const reqs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRequests(reqs);
        const reqPhotos = reqs.map((r: any) => r.photoURIs?.[0] || r.photoURL).filter(Boolean);
        ExpoImage.prefetch(reqPhotos);
      },
      (err) => console.log("Requests listener detached.")
    );

    // 5. CLEANUP ON UNMOUNT (Critical for logout)
    return () => { 
      unsubUser(); 
      unsubChats(); 
      unsubRequests(); 
    };
  }, []);

  const openUserCard = (userData: any) => {
    setSelectedUser(userData);
    setCardVisible(true);
  };

  const renderChatItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={[styles.chatItem, { borderBottomColor: isDark ? '#1e1e1e' : '#f0f0f0' }]}
      onPress={() => router.push(`/chat/${item.id}`)}
    >
      <TouchableOpacity onPress={() => openUserCard(item.otherUserData)}>
        <ExpoImage 
          source={item.otherUserPhoto || 'https://via.placeholder.com/100'} 
          style={styles.avatar} 
          contentFit="cover"
          cachePolicy="disk"
          transition={200}
          placeholder={{ uri: 'https://via.placeholder.com/20/4067dd/ffffff' }}
        />
      </TouchableOpacity>

      <View style={styles.chatInfo}>
        <Text style={[styles.chatName, { color: isDark ? '#fff' : '#111' }]}>{item.otherUserName}</Text>
        <Text style={[styles.lastMsg, { color: isDark ? '#888' : '#666' }]} numberOfLines={1}>
          {item.lastMessage || "Establish contact..."}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={isDark ? "#333" : "#ccc"} />
    </TouchableOpacity>
  );

  const renderRequestItem = ({ item }: { item: any }) => {
    const name = item.displayName || item.name || item.fromName || 'Unknown';
    const photo = item.photoURIs?.[0] || item.photoURL || null;

    return (
      <TouchableOpacity 
        style={[styles.chatItem, { borderBottomColor: isDark ? '#1e1e1e' : '#f0f0f0' }]}
        onPress={() => openUserCard(item.userData || item)}
      >
        <ExpoImage 
          source={photo || 'https://via.placeholder.com/100'} 
          style={styles.avatar}
          contentFit="cover"
          cachePolicy="disk"
          transition={200}
          placeholder={{ uri: 'https://via.placeholder.com/20/4067dd/ffffff' }}
        />

        <View style={styles.chatInfo}>
          <Text style={[styles.chatName, { color: isDark ? '#fff' : '#111' }]}>{name}</Text>
          <Text style={[styles.lastMsg, { color: isDark ? '#888' : '#666' }]} numberOfLines={1}>
            Connect with this operator?
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={isDark ? "#333" : "#ccc"} />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={28} color="#4067dd" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#000' }]}>Switchboard</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={[styles.tabContainer, { borderBottomColor: isDark ? '#1e1e1e' : '#eee' }]}>
        <TouchableOpacity style={[styles.tab, activeTab === 'messages' && styles.activeTab]} onPress={() => setActiveTab('messages')}>
          <Text style={[styles.tabText, activeTab === 'messages' && styles.activeTabText]}>Lines</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'requests' && styles.activeTab]} onPress={() => setActiveTab('requests')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[styles.tabText, activeTab === 'requests' && styles.activeTabText]}>Signals</Text>
            {requests.length > 0 && <View style={styles.badge} />}
          </View>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color="#4067dd" /></View>
      ) : (
        <FlatList
          data={activeTab === 'messages' ? chats : requests}
          keyExtractor={(item) => item.id}
          renderItem={activeTab === 'messages' ? renderChatItem : renderRequestItem}
          contentContainerStyle={{ paddingHorizontal: 20 }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: isDark ? '#555' : '#9ca3af' }]}>
                {activeTab === 'messages' ? "No active lines yet." : "No signals detected."}
              </Text>
            </View>
          }
        />
      )}

      <Modal visible={cardVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDark ? '#1e1e1e' : '#fff' }]}>
            <View style={styles.modalHandle} />
            <ExpoImage 
              source={selectedUser?.photoURIs?.[0] || 'https://via.placeholder.com/100'} 
              style={styles.modalImage} 
              cachePolicy="disk"
            />
            <Text style={[styles.modalName, { color: isDark ? '#fff' : '#000' }]}>{selectedUser?.displayName}, {selectedUser?.age}</Text>
            <Text style={styles.modalSub}>{selectedUser?.teaching} ➔ {selectedUser?.learning}</Text>
            <Text style={[styles.modalBio, { color: isDark ? '#aaa' : '#444' }]}>{selectedUser?.bio || "No bio available."}</Text>
            
            <TouchableOpacity style={styles.closeBtn} onPress={() => setCardVisible(false)}>
              <Text style={{ color: '#fff', fontWeight: 'bold' }}>Hang Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15 },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  tabContainer: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 10, borderBottomWidth: 1 },
  tab: { paddingVertical: 12, marginRight: 30, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#4067dd' },
  tabText: { fontSize: 16, color: '#888', fontWeight: '600' },
  activeTabText: { color: '#4067dd' },
  badge: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ff4b4b', marginLeft: 6 },
  chatItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  avatar: { width: 54, height: 54, borderRadius: 27 },
  chatInfo: { flex: 1, marginLeft: 15 },
  chatName: { fontSize: 17, fontWeight: 'bold' },
  lastMsg: { fontSize: 14, marginTop: 3 },
  emptyContainer: { marginTop: 100, alignItems: 'center' },
  emptyText: { fontSize: 15, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { padding: 30, borderTopLeftRadius: 30, borderTopRightRadius: 30, alignItems: 'center' },
  modalHandle: { width: 40, height: 4, backgroundColor: '#ccc', borderRadius: 2, marginBottom: 20 },
  modalImage: { width: 140, height: 140, borderRadius: 70, marginBottom: 15 },
  modalName: { fontSize: 26, fontWeight: 'bold' },
  modalSub: { color: '#4067dd', fontWeight: 'bold', marginVertical: 5 },
  modalBio: { textAlign: 'center', marginVertical: 15, lineHeight: 22 },
  closeBtn: { backgroundColor: '#4067dd', paddingHorizontal: 40, paddingVertical: 12, borderRadius: 25, marginTop: 15 }
});