import { auth, db } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { doc, increment, onSnapshot, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from './_layout';

export default function PremiumScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const unsub = onSnapshot(doc(db, "users", user.uid), (snap) => {
      if (snap.exists()) setUserData(snap.data());
    });
    return () => unsub();
  }, []);

  const handlePurchase = async (tier: 'local' | 'long' | 'pass', price: string) => {
    const user = auth.currentUser;
    if (!user) return;

    Alert.alert(
      "Authorize Connection",
      `Confirm purchase of the ${tier.toUpperCase()} card for ${price}?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Confirm", 
          onPress: async () => {
            try {
              const userRef = doc(db, "users", user.uid);
              
              if (tier === 'local') {
                // $0.99: 15 Mins + 20 Swipes
                await updateDoc(userRef, {
                  credits: increment(15),
                  swipesLeft: increment(20)
                });
              } else if (tier === 'long') {
                // $2.99: 60 Mins + 24h Unlimited Swipes
                await updateDoc(userRef, {
                  credits: increment(60),
                  swipesLeft: 999 
                });
              } else if (tier === 'pass') {
                // $9.99: Full Premium + 100 Bonus Mins
                await updateDoc(userRef, {
                  isPremium: true,
                  credits: increment(100),
                  swipesLeft: 999
                });
              }
              Alert.alert("Success! ⚡", "Your line has been updated.");
            } catch (error) {
              Alert.alert("Connection Error", "Transaction failed. Please try again.");
            }
          }
        }
      ]
    );
  };

  const CallingCard = ({ title, sub, price, color, tier, features }: any) => (
    <TouchableOpacity 
      style={[styles.card, { backgroundColor: color }]} 
      onPress={() => handlePurchase(tier, price)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Ionicons name="flash" size={18} color="rgba(255,255,255,0.7)" />
      </View>
      <View>
        <Text style={styles.cardMins}>{sub}</Text>
        {features.map((f: string, i: number) => (
          <Text key={i} style={styles.featureLine}>• {f}</Text>
        ))}
      </View>
      <View style={styles.cardFooter}>
        <Text style={styles.cardPrice}>{price}</Text>
        <View style={styles.buyBtn}><Text style={styles.buyBtnText}>RECHARGE</Text></View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f8f9fa' }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="close" size={28} color="#4067dd" /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#000' }]}>Operator's Exchange</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.walletDisplay}>
          <Text style={styles.walletLabel}>LINE BALANCE</Text>
          <Text style={[styles.walletValue, { color: isDark ? '#fff' : '#000' }]}>
            {userData?.credits || 0} <Text style={styles.minLabel}>MINS</Text>
          </Text>
          {userData?.isPremium && (
            <View style={styles.passBadge}>
              <Ionicons name="shield-checkmark" size={12} color="#fff" />
              <Text style={styles.passBadgeText}>OPERATOR PASS ACTIVE</Text>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>SELECT CALLING CARD</Text>
        
        <CallingCard 
          tier="local"
          title="LOCAL CONNECTION" 
          sub="15 MINS" 
          price="$0.99" 
          color="#4067dd" 
          features={["+20 Bonus Swipes", "No Expiration"]}
        />

        <CallingCard 
          tier="long"
          title="LONG DISTANCE" 
          sub="60 MINS" 
          price="$2.99" 
          color="#28a745" 
          features={["24h Unlimited Swipes", "Priority Matching"]}
        />

        <CallingCard 
          tier="pass"
          title="THE OPERATOR'S PASS" 
          sub="100 MINS / MO" 
          price="$9.99" 
          color="#f39c12" 
          features={["Unlimited Swipes Forever", "Incognito Mode", "Global Reach"]}
        />

        <View style={styles.infoBox}>
          <Ionicons name="lock-closed-outline" size={14} color="#888" />
          <Text style={styles.infoText}>
            All transactions are secure. Minutes can be used for both Voice and Video calls. 
            Data rates may apply if not on Wi-Fi.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  scrollContent: { padding: 20 },
  walletDisplay: { alignItems: 'center', marginVertical: 20, padding: 25, borderRadius: 25, backgroundColor: 'rgba(64,103,221,0.08)' },
  walletLabel: { color: '#888', fontSize: 11, fontWeight: 'bold', letterSpacing: 2 },
  walletValue: { fontSize: 54, fontWeight: 'bold' },
  minLabel: { fontSize: 16, color: '#4067dd', fontWeight: 'bold' },
  passBadge: { flexDirection: 'row', backgroundColor: '#f39c12', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 10, alignItems: 'center' },
  passBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold', marginLeft: 5 },
  sectionTitle: { fontSize: 11, fontWeight: 'bold', color: '#888', marginBottom: 15, letterSpacing: 1.5 },
  card: { height: 180, borderRadius: 24, padding: 20, marginBottom: 20, justifyContent: 'space-between', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 5 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: '#fff', fontSize: 11, fontWeight: 'bold', letterSpacing: 1 },
  cardMins: { color: '#fff', fontSize: 28, fontWeight: 'bold', marginBottom: 5 },
  featureLine: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '500', marginBottom: 2 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardPrice: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  buyBtn: { backgroundColor: '#fff', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 18 },
  buyBtnText: { color: '#000', fontWeight: 'bold', fontSize: 11 },
  infoBox: { flexDirection: 'row', padding: 20, alignItems: 'flex-start' },
  infoText: { color: '#888', fontSize: 11, marginLeft: 10, flex: 1, lineHeight: 16 }
});