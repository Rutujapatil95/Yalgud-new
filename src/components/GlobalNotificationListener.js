import React, { createContext, useEffect, useRef, useState } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import io from 'socket.io-client';
import { BASE_URL } from '@env';

export const NotificationContext = createContext(null);

export default function GlobalNotificationProvider({ children }) {
  const [toast, setToast] = useState(null);
  const slideAnim = useRef(new Animated.Value(-120)).current;
  const socketRef = useRef(null);

  useEffect(() => {
    const initSocket = async () => {
      const AgentCode = await AsyncStorage.getItem('saved_agent_code');
      if (!AgentCode) return;

      socketRef.current = io(BASE_URL, {
        transports: ['websocket'],
      });

      socketRef.current.emit('join-agent', AgentCode);

      socketRef.current.on('new-notification', data => {
        showToast(data);
      });
    };

    initSocket();

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  const showToast = data => {
    setToast(data);

    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -120,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setToast(null));
    }, 3000);
  };

  return (
    <NotificationContext.Provider value={{}}>
      {children}

      {/* GLOBAL POPUP */}
      {toast && (
        <Animated.View
          style={[styles.toast, { transform: [{ translateY: slideAnim }] }]}
        >
          <Text style={styles.toastTitle}>{toast.title}</Text>
          <Text style={styles.toastMessage}>{toast.message}</Text>
        </Animated.View>
      )}
    </NotificationContext.Provider>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 60,
    width: '90%',
    alignSelf: 'center',
    backgroundColor: '#1e40af',
    padding: 14,
    borderRadius: 12,
    zIndex: 9999,
    elevation: 10,
  },
  toastTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  toastMessage: {
    color: '#dbeafe',
    fontSize: 14,
    marginTop: 4,
  },
});
