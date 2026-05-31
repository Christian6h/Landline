import { auth, db } from '@/firebaseConfig';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'; // Added for GIF/Translate icons
import { Image as ExpoImage } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  addDoc, collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc
} from 'firebase/firestore';
import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { useTheme } from '../_layout';

export default function ChatScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { isDark } = useTheme(); 
  const flatListRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState<any[]>([]);
  const [otherUser, setOtherUser] = useState<any>(null);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user || !id) return;

    const fetchData = async () => {
      const participants = (id as string).split('_');
      const otherUserId = participants.find(uid => uid !== user.uid);
      if (otherUserId) {
        const userSnap = await getDoc(doc(db, "users", otherUserId));
        if (userSnap.exists()) setOtherUser({ id: otherUserId, ...userSnap.data() });
      }
    };
    fetchData();

    const q = query(collection(db, "chats", id as string, "messages"), orderBy("timestamp", "asc"));
    const msgUnsub = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => msgUnsub();
  }, [id]);

  const sendMessage = async () => {
    if (inputText.trim().length === 0) return;
    const textToSend = inputText.trim();
    setInputText('');
    await addDoc(collection(db, "chats", id as string, "messages"), {
      text: textToSend,
      senderId: auth.currentUser?.uid,
      timestamp: serverTimestamp(),
    });
    await updateDoc(doc(db, "chats", id as string), {
      lastMessage: textToSend,
      lastMessageTimestamp: serverTimestamp(),
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <SafeAreaView style={{ flex: 0, backgroundColor: isDark ? '#121212' : '#fff' }} />
      
      {/* HEADER */}
      <View style={[styles.header, { borderBottomColor: isDark ? '#1e1e1e' : '#f0f0f0' }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={28} color="#4067dd" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.headerInfo} 
          onPress={() => otherUser?.id && router.push({ pathname: "/profile/[id]", params: { id: otherUser.id } })}
        >
          <ExpoImage 
            source={otherUser?.photoURIs?.[0] || 'https://via.placeholder.com/100'} 
            style={styles.headerAvatar} 
            contentFit="cover"
          />
          <View>
            <Text style={[styles.headerName, { color: isDark ? '#fff' : '#000' }]}>{otherUser?.displayName || "Operator"}</Text>
            <Text style={[styles.headerSub, { color: '#4CAF50' }]}>• Connected</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity><Ionicons name="call" size={24} color="#4067dd" /></TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? -2 : 0} 
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const isMe = item.senderId === auth.currentUser?.uid;
            return (
              <View style={[styles.msgWrapper, isMe ? styles.myMsgWrapper : styles.theirMsgWrapper]}>
                <View style={[styles.msgBubble, isMe ? styles.myBubble : [styles.theirBubble, { backgroundColor: isDark ? '#1e1e1e' : '#f3f4f6' }]]}>
                  <Text style={[styles.msgText, { color: isMe ? '#fff' : (isDark ? '#fff' : '#111') }]}>{item.text}</Text>
                </View>
              </View>
            );
          }}
          contentContainerStyle={{ padding: 15 }}
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {/* COMPACT INPUT AREA */}
        <View style={[styles.inputContainer, { backgroundColor: isDark ? '#121212' : '#fff', borderTopColor: isDark ? '#1e1e1e' : '#f0f0f0' }]}>
          
          <View style={styles.inputLine}>
            <TextInput
              style={[styles.textInput, { backgroundColor: isDark ? '#1e1e1e' : '#f3f4f6', color: isDark ? '#fff' : '#000' }]}
              placeholder="Type a message..."
              placeholderTextColor="#888"
              value={inputText}
              onChangeText={setInputText}
              multiline
            />
            <TouchableOpacity style={styles.micBtn}>
               <Ionicons name={inputText.length > 0 ? "arrow-up-circle" : "mic-outline"} size={32} color="#4067dd" onPress={sendMessage} />
            </TouchableOpacity>
          </View>

          {/* 🔥 SLIM UTILITY BAR */}
          <View style={styles.slimUtilityBar}>
            <TouchableOpacity style={styles.utilIcon}><Ionicons name="add-outline" size={26} color={isDark ? "#fff" : "#000"} /></TouchableOpacity>
            <TouchableOpacity style={styles.utilIcon}><Ionicons name="image-outline" size={24} color={isDark ? "#fff" : "#000"} /></TouchableOpacity>
            <TouchableOpacity style={styles.utilIcon}><MaterialCommunityIcons name="sticker-emoji" size={24} color={isDark ? "#fff" : "#000"} /></TouchableOpacity>
            <TouchableOpacity style={styles.utilIcon}><MaterialCommunityIcons name="gift-outline" size={24} color={isDark ? "#fff" : "#000"} /></TouchableOpacity>
            <TouchableOpacity style={styles.utilIcon}><MaterialCommunityIcons name="translate" size={24} color={isDark ? "#fff" : "#000"} /></TouchableOpacity>
            <TouchableOpacity style={styles.utilIcon}><Ionicons name="chatbox-ellipses-outline" size={24} color={isDark ? "#fff" : "#000"} /></TouchableOpacity>
          </View>
          
          {/* Safe area spacer */}
          <View style={{ height: Platform.OS === 'ios' ? 30 : 10 }} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1 },
  headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, marginHorizontal: 12 },
  headerName: { fontSize: 17, fontWeight: 'bold' },
  headerSub: { fontSize: 11, fontWeight: 'bold' },
  msgWrapper: { marginBottom: 10, flexDirection: 'row' },
  myMsgWrapper: { justifyContent: 'flex-end' },
  theirMsgWrapper: { justifyContent: 'flex-start' },
  msgBubble: { padding: 12, borderRadius: 20, maxWidth: '80%' },
  myBubble: { backgroundColor: '#4067dd', borderBottomRightRadius: 4 },
  theirBubble: { borderBottomLeftRadius: 4 },
  msgText: { fontSize: 16 },

  // COMPACT INPUT STYLING
  inputContainer: { borderTopWidth: 1 },
  inputLine: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8 },
  textInput: { flex: 1, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 8, fontSize: 17, maxHeight: 100 },
  micBtn: { marginLeft: 10 },
  
  // SLIM UTILITY BAR
  slimUtilityBar: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 15, 
    paddingTop: 12,
    paddingBottom: 5 
  },
  utilIcon: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' }
});