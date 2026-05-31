import { auth, db } from '@/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, updateDoc, increment } from 'firebase/firestore';
import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View, Image, Platform } from 'react-native';
import createAgoraRtcEngine, {
  ChannelProfileType,
  ClientRoleType,
  IRtcEngine,
  RtcSurfaceView,
} from 'react-native-agora';
import { useTheme } from './_layout';

const APP_ID = '0cd7765660df4d88b7ba9ee3bb917c7e'; // Your Registered App ID

export default function CallScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const { id, name, photo } = useLocalSearchParams(); 
  
  // FIXED: Added null initialization for TypeScript
  const agoraEngine = useRef<IRtcEngine | null>(null); 
  const [joined, setJoined] = useState(false);
  const [remoteUid, setRemoteUid] = useState<number>(0);
  const [callTime, setCallTime] = useState(0);

  useEffect(() => {
    setupVideoSDKEngine();
    return () => {
      // FIXED: Added optional chaining for the null ref
      agoraEngine.current?.unregisterEventHandler({});
      agoraEngine.current?.release();
    };
  }, []);

  const setupVideoSDKEngine = async () => {
    try {
      agoraEngine.current = createAgoraRtcEngine();
      const engine = agoraEngine.current;

      engine.initialize({ appId: APP_ID });

      engine.registerEventHandler({
        onJoinChannelSuccess: () => {
          setJoined(true);
          console.log("Successfully joined the Landline.");
        },
        onUserJoined: (_connection, uid) => {
          setRemoteUid(uid);
          console.log("Remote user joined:", uid);
        },
        onUserOffline: () => {
          setRemoteUid(0);
          handleEndCall();
        },
      });

      engine.enableVideo();
      engine.startPreview();
      
      // FIXED: Ensured channelId is a clean string
      const channelId = Array.isArray(id) ? id[0] : id;

      engine.joinChannel('', channelId as string, 0, {
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        channelProfile: ChannelProfileType.ChannelProfileCommunication,
      });

    } catch (e) {
      console.error("Agora Setup Error:", e);
    }
  };

  // REVENUE METER (Charges 1 credit per minute)
  useEffect(() => {
    let interval: any;
    if (joined && remoteUid !== 0) {
      interval = setInterval(() => {
        setCallTime((prev) => {
          const next = prev + 1;
          if (next > 0 && next % 60 === 0) {
            updateDoc(doc(db, "users", auth.currentUser!.uid), {
              credits: increment(-1)
            });
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [joined, remoteUid]);

  const handleEndCall = () => {
    agoraEngine.current?.leaveChannel();
    setJoined(false);
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* REMOTE VIDEO (The other person) */}
      {remoteUid !== 0 ? (
        <RtcSurfaceView
          canvas={{ uid: remoteUid }}
          style={styles.fullScreenVideo}
        />
      ) : (
        <View style={styles.waitingState}>
          <Image source={{ uri: photo as string }} style={styles.avatarLarge} />
          <Text style={styles.callingText}>Calling {name}...</Text>
        </View>
      )}

      {/* LOCAL VIDEO (You) */}
      <View style={styles.localVideoContainer}>
        <RtcSurfaceView
          canvas={{ uid: 0 }}
          style={styles.localVideo}
          zOrderMediaOverlay={true}
        />
      </View>

      {/* CONTROLS */}
      <SafeAreaView style={styles.overlay}>
        <View style={styles.header}>
          <Text style={styles.timer}>{Math.floor(callTime / 60)}:{String(callTime % 60).padStart(2, '0')}</Text>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.endCallBtn} onPress={handleEndCall}>
            <Ionicons name="call" size={32} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  fullScreenVideo: { flex: 1 },
  waitingState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  avatarLarge: { width: 120, height: 120, borderRadius: 60, marginBottom: 20 },
  callingText: { color: '#fff', fontSize: 20, fontWeight: '600' },
  localVideoContainer: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 120,
    height: 180,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#333',
    borderWidth: 2,
    borderColor: '#4067dd'
  },
  localVideo: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-between', padding: 20 },
  header: { alignItems: 'center', marginTop: 20 },
  timer: { color: '#fff', fontSize: 18, fontWeight: 'bold', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 20 },
  footer: { alignItems: 'center', marginBottom: 40 },
  endCallBtn: { backgroundColor: '#ff3b30', width: 75, height: 75, borderRadius: 37.5, justifyContent: 'center', alignItems: 'center' }
});