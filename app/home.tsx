import { auth, db } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { collection, doc, getDoc, getDocs, onSnapshot, query, QueryConstraint, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Swiper from 'react-native-deck-swiper';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { useTheme } from './_layout';

export default function HomeScreen() {
  const router = useRouter();
  const swiperRef = useRef<any>(null);
  const { isDark } = useTheme(); 
  
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [swipesLeft, setSwipesLeft] = useState(25);
  const [allSwiped, setAllSwiped] = useState(false);
  const [currentUserData, setCurrentUserData] = useState<any>(null);

  useEffect(() => {
    let userUnsub: () => void;

    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    userUnsub = onSnapshot(doc(db, "users", user.uid), 
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setCurrentUserData(data);
          setSwipesLeft(data.isPremium ? 999 : (data.swipesLeft ?? 25));
        }
      },
      (error) => {
        console.log("Snapshot listener cleaned up successfully.");
      }
    );

    const initHome = async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          let loc = await Location.getCurrentPositionAsync({});
          await updateDoc(doc(db, "users", user.uid), {
            lastLocation: { latitude: loc.coords.latitude, longitude: loc.coords.longitude, updatedAt: serverTimestamp() }
          });
        }

        const meSnap = await getDoc(doc(db, "users", user.uid));
        const myData = meSnap.data();
        
        let constraints: QueryConstraint[] = [
          where("hasCompletedProfile", "==", true),
          where("__name__", "!=", user.uid)
        ];

        if (!myData?.isGlobalMode) {
          constraints.push(where("teaching", "==", myData?.learning || "Spanish"));
        }

        const q = query(collection(db, "users"), ...constraints);
        const querySnapshot = await getDocs(q);
        const fetchedUsers = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        let finalArray: any[] = [];
        fetchedUsers.forEach((user, index) => {
          finalArray.push(user);
          if (!myData?.isPremium && (index + 1) % 5 === 0) {
            finalArray.push({ id: `ad-${index}`, isAd: true });
          }
        });

        setUsers(finalArray);
      } catch (error: any) {
        console.error("Home Init Error:", error);
      } finally {
        setLoading(false);
      }
    };

    initHome();

    return () => {
      if (userUnsub) userUnsub();
    };
  }, []);

  const handleSwipe = async (cardIndex: number, direction: string) => {
    const swipedUser = users[cardIndex];
    if (!auth.currentUser || !swipedUser || swipedUser.isAd) return;

    if (direction === 'right') {
      if (!currentUserData?.isPremium) {
        const newCount = Math.max(0, swipesLeft - 1);
        await updateDoc(doc(db, "users", auth.currentUser.uid), { swipesLeft: newCount });
      }

      const matchCheck = await getDoc(doc(db, "users", auth.currentUser.uid, "likes", swipedUser.id));
      const chatId = [auth.currentUser.uid, swipedUser.id].sort().join('_');

      if (matchCheck.exists()) {
        Alert.alert("Matched! ☎️", `You and ${swipedUser.displayName} are connected.`);
        await setDoc(doc(db, "chats", chatId), {
          users: [auth.currentUser.uid, swipedUser.id],
          lastMessage: "Connection established.",
          lastMessageTimestamp: serverTimestamp(),
          createdAt: serverTimestamp()
        }, { merge: true });
      } else {
        await setDoc(doc(db, "users", swipedUser.id, "likes", auth.currentUser.uid), {
          fromId: auth.currentUser.uid,
          fromName: currentUserData?.displayName || "A User",
          swipedAt: serverTimestamp()
        });
      }
    }
  };

  const RenderCard = ({ card }: { card: any }) => {
    const [imgIndex, setImgIndex] = useState(0);

    if (card.isAd) {
      return (
        <View style={[styles.card, styles.adCard, { backgroundColor: isDark ? '#1e1e1e' : '#fff' }]}>
          <Text style={styles.adLabel}>SPONSORED</Text>
          <BannerAd
            unitId={TestIds.BANNER}
            size={BannerAdSize.MEDIUM_RECTANGLE}
            requestOptions={{ requestNonPersonalizedAdsOnly: true }}
          />
          <Text style={[styles.adText, { color: isDark ? '#aaa' : '#666' }]}>
            Upgrade to Premium to remove ads and get unlimited swipes!
          </Text>
          <TouchableOpacity style={styles.adBtn} onPress={() => router.push('/premium')}>
            <Text style={styles.adBtnText}>Go Premium</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={[styles.card, { backgroundColor: isDark ? '#1e1e1e' : '#000' }]}>
        <ExpoImage 
          source={card.photoURIs?.[imgIndex] || 'https://via.placeholder.com/400'} 
          style={styles.cardImage}
          contentFit="cover"
          transition={300}
        />
        <View style={styles.photoTaps}>
          <TouchableOpacity style={styles.tapArea} onPress={() => imgIndex > 0 && setImgIndex(imgIndex - 1)} />
          <TouchableOpacity style={styles.tapArea} onPress={() => imgIndex < card.photoURIs.length - 1 && setImgIndex(imgIndex + 1)} />
        </View>

        <View style={[styles.cardDetails, { backgroundColor: isDark ? 'rgba(30,30,30,0.85)' : 'rgba(0,0,0,0.7)' }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <TouchableOpacity 
              onPress={() => router.push({ pathname: "/profile/[id]", params: { id: card.id } })} 
              style={{ flex: 1 }}
            >
              <Text style={styles.cardName}>{card.displayName}, {card.age}</Text>
              <Text style={styles.cardSub}>{card.occupation}</Text>
              <Text style={styles.langBadge}>{card.teaching} ➔ {card.learning}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.dmBtn} 
              onPress={async () => {
                if (currentUserData?.isPremium) {
                  const chatId = [auth.currentUser?.uid, card.id].sort().join('_');
                  const chatRef = doc(db, "chats", chatId);
                  const chatSnap = await getDoc(chatRef);

                  if (!chatSnap.exists()) {
                    await setDoc(chatRef, {
                      users: [auth.currentUser?.uid, card.id],
                      lastMessage: "Direct Message connection.",
                      lastMessageTimestamp: serverTimestamp(),
                      createdAt: serverTimestamp()
                    }, { merge: true });
                  }
                  router.push(`/chat/${chatId}`);
                } else {
                  Alert.alert("Operator's Pass Required 💎", "Upgrade to message directly!");
                }
              }}
            >
              <Ionicons name="chatbubble-ellipses" size={26} color="#fff" />
              {!currentUserData?.isPremium && (
                <View style={styles.lockBadge}><Ionicons name="lock-closed" size={10} color="#4067dd" /></View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: isDark ? '#121212' : '#fff' }}>
      <ActivityIndicator size="large" color="#4067dd" />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={() => router.push('/account')}><Ionicons name="person-circle-outline" size={32} color="#4067dd" /></TouchableOpacity>
        <View style={styles.titleWrapper}><Text style={styles.headerTitle} numberOfLines={1}>Landline</Text></View>
        <TouchableOpacity onPress={() => router.push('/inbox')}><Ionicons name="chatbubbles-outline" size={28} color="#4067dd" /></TouchableOpacity>
      </View>

      <View style={styles.swiperContainer}>
        {!allSwiped && users.length > 0 ? (
          <Swiper
            ref={swiperRef}
            cards={users}
            renderCard={(card) => <RenderCard card={card} />}
            onSwipedRight={(idx) => handleSwipe(idx, 'right')}
            onSwipedAll={() => setAllSwiped(true)}
            backgroundColor={'transparent'}
            stackSize={3}
            cardVerticalMargin={20} 
          />
        ) : (
          <View style={styles.emptyState}><Text style={{ color: isDark ? '#fff' : '#000', fontSize: 18 }}>Searching...</Text></View>
        )}
      </View>

      {/* NEW OPERATOR DASHBOARD */}
      <View style={styles.dashboardContainer}>
        <TouchableOpacity 
          style={[styles.dashboardPill, { backgroundColor: isDark ? '#1e1e1e' : '#fff', borderColor: isDark ? '#333' : '#eee' }]}
          onPress={() => router.push('/premium')}
        >
          <View style={styles.statBox}>
            <Ionicons name={currentUserData?.isPremium ? "infinite" : "finger-print"} size={18} color="#4067dd" />
            <View style={styles.statLabelWrapper}>
              <Text style={[styles.statValue, { color: isDark ? '#fff' : '#000' }]}>
                {currentUserData?.isPremium ? "∞" : swipesLeft}
              </Text>
              <Text style={styles.statLabel}>SWIPES</Text>
            </View>
          </View>

          <View style={[styles.statDivider, { backgroundColor: isDark ? '#333' : '#eee' }]} />

          <View style={styles.statBox}>
            <Ionicons name="wallet-outline" size={18} color="#28a745" />
            <View style={styles.statLabelWrapper}>
              <Text style={[styles.statValue, { color: isDark ? '#fff' : '#000' }]}>
                {currentUserData?.credits || 0}
              </Text>
              <Text style={styles.statLabel}>MINS</Text>
            </View>
          </View>

          <View style={styles.upgradeBox}>
            <Text style={styles.upgradeText}>{currentUserData?.isPremium ? "WALLET" : "GET PASS"}</Text>
            <Ionicons name="chevron-forward" size={14} color="#fff" />
          </View>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 5 },
  titleWrapper: { flex: 1, height: 70, justifyContent: 'center', alignItems: 'center', overflow: 'visible' },
  headerTitle: { fontFamily: 'RougeScript', fontSize: 55, color: '#4067dd', textAlign: 'center', width: '100%' },
  swiperContainer: { flex: 1 },
  card: { flex: 0.75, borderRadius: 25, overflow: 'hidden', elevation: 5, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10 },
  cardImage: { width: '100%', height: '100%', position: 'absolute' },
  photoTaps: { flexDirection: 'row', width: '100%', height: '80%', position: 'absolute' },
  tapArea: { flex: 1 },
  cardDetails: { position: 'absolute', bottom: 0, width: '100%', padding: 20 },
  cardName: { color: '#fff', fontSize: 26, fontWeight: 'bold' },
  cardSub: { color: '#eee', fontSize: 14 },
  langBadge: { color: '#4067dd', fontWeight: 'bold', marginTop: 8, backgroundColor: '#fff', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 12, fontSize: 12 },
  dmBtn: { backgroundColor: '#4067dd', width: 54, height: 54, borderRadius: 27, justifyContent: 'center', alignItems: 'center' },
  lockBadge: { position: 'absolute', top: -2, right: -2, backgroundColor: '#fff', width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  // DASHBOARD STYLES
  dashboardContainer: { position: 'absolute', bottom: 30, width: '100%', alignItems: 'center', zIndex: 1000 },
  dashboardPill: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingVertical: 8, borderRadius: 40, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 10 },
  statBox: { flexDirection: 'row', alignItems: 'center', paddingRight: 15 },
  statLabelWrapper: { marginLeft: 8 },
  statValue: { fontSize: 14, fontWeight: 'bold' },
  statLabel: { fontSize: 8, color: '#888', fontWeight: 'bold', letterSpacing: 0.5 },
  statDivider: { width: 1, height: 25, marginRight: 15 },
  upgradeBox: { backgroundColor: '#4067dd', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 25 },
  upgradeText: { color: '#fff', fontSize: 10, fontWeight: 'bold', marginRight: 4 },

  adCard: { justifyContent: 'center', alignItems: 'center', padding: 20, borderWidth: 1, borderColor: '#eee' },
  adLabel: { position: 'absolute', top: 20, left: 20, fontSize: 10, fontWeight: 'bold', color: '#4067dd' },
  adText: { textAlign: 'center', marginTop: 20, fontSize: 14, paddingHorizontal: 10 },
  adBtn: { marginTop: 25, backgroundColor: '#4067dd', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 25 },
  adBtnText: { color: '#fff', fontWeight: 'bold' }
});