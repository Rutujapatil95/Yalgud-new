import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  StyleSheet,
  FlatList,
  Animated,
  TouchableOpacity,
  Platform,
  Image,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import ImageViewer from 'react-native-image-zoom-viewer';
import io from 'socket.io-client';
import CameraRoll from '@react-native-camera-roll/camera-roll';


import {
  getAgentNotifications,
  markSingleNotificationAsRead,
  markNotificationsAsRead,
  getImageUrl,
  formatNotificationTime,
  getUnreadNotifications,
  getReadNotifications,
  sortNotificationsByDate,
} from '../services/notificationService';
import { initializeSocket, disconnectSocket } from '../services/socketService';

import { BASE_URL } from '@env';



export default function NotificationScreen() {
  const navigation = useNavigation();

  const [agentCode, setAgentCode] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState('NEW');
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerImage, setViewerImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);    

  const slideAnim = useRef(new Animated.Value(-120)).current;
  const socketRef = useRef(null);

  /* ================= LOAD AGENT CODE ================= */
  useEffect(() => {
    const loadAgentCode = async () => {
      try {
        const code = await AsyncStorage.getItem('saved_agent_code');
        if (code) setAgentCode(code);
      } catch (error) {
        console.error('Error loading agent code:', error);
      }
    };
    loadAgentCode();
  }, []);

  /* ================= FETCH NOTIFICATIONS ================= */
  const fetchNotifications = async () => {
    if (!agentCode) {
      console.log('⚠️  [NotificationScreen] No agentCode available');
      return;
    }
    try {
      console.log(
        '🔄 [NotificationScreen] Fetching notifications for agentCode:',
        agentCode,
      );
      setLoading(true);
      const notificationsList = await getAgentNotifications(agentCode);
      console.log(
        '✅ [NotificationScreen] Fetched notifications:',
        notificationsList.length,
        'items',
      );
      console.log(
        '📋 [NotificationScreen] Notifications data:',
        JSON.stringify(notificationsList, null, 2),
      );
      const sortedNotifications = sortNotificationsByDate(notificationsList);
      console.log(
        '🔀 [NotificationScreen] Sorted notifications:',
        sortedNotifications.length,
        'items',
      );
      setNotifications(sortedNotifications);
      console.log('💾 [NotificationScreen] State updated with notifications');
    } catch (error) {
      console.error(
        '❌ [NotificationScreen] Error fetching notifications:',
        error.message,
      );
      Alert.alert('Error', 'Failed to fetch notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (agentCode) {
      fetchNotifications();
    }
  }, [agentCode]);

  /* ================= SOCKET.IO SETUP ================= */
  useEffect(() => {
    if (!agentCode) {
      console.log('⚠️  [Socket] No agentCode, skipping Socket setup');
      return;
    }

    console.log('🔌 [Socket] Initializing Socket.IO for agentCode:', agentCode);

    // Initialize a direct socket connection for emitting events
    socketRef.current = io(BASE_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socketRef.current.on('connect', () => {
      console.log('🔌 [Socket] Connected to server');
      socketRef.current.emit('join-agent', String(agentCode));
    });

    const handleNewNotification = notification => {
      console.log('🔔 [Socket] New notification received:', notification);
      // ✅ Use isReadByThisAgent if available (new backend), fallback to isRead (legacy)
      const normalized = {
        ...notification,
        isReadByThisAgent:
          notification.isReadByThisAgent ?? notification.isRead ?? false,
      };
      console.log('📨 [Socket] Normalized notification:', normalized);
      setNotifications(prev => {
        console.log(
          '📊 [Socket] Adding to notifications. Previous count:',
          prev.length,
        );
        return [normalized, ...prev];
      });
      console.log('🔊 [Socket] Showing toast notification');
      showToast();
    };

    socketRef.current.on('new-notification', handleNewNotification);

    return () => {
      console.log('🔌 [Socket] Disconnecting socket');
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [agentCode]);

  /* ================= MARK ALL READ ON SCREEN EXIT ================= */
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', () => {
      markAllUnreadAsRead();
    });
    return unsub;
  }, [navigation, notifications]);

  const markAllUnreadAsRead = async () => {
    const unreadNotifications = getUnreadNotifications(notifications);
    const unreadIds = unreadNotifications.map(n => String(n._id));

    if (unreadIds.length === 0) {
      console.log('✅ [markAllUnreadAsRead] No unread notifications to mark');
      return;
    }

    console.log(
      '🔄 [markAllUnreadAsRead] Marking',
      unreadIds.length,
      'unread notifications as read',
    );

    try {
      // ✅ Pass agentCode so backend tracks per-agent read status
      await markNotificationsAsRead(unreadIds, agentCode);
      console.log('✅ [markAllUnreadAsRead] Backend marked all as read');
      setNotifications(prev =>
        prev.map(n =>
          unreadIds.includes(String(n._id))
            ? { ...n, isReadByThisAgent: true }
            : n,
        ),
      );

      // Emit socket event to notify home screen that all unread are now read
      if (socketRef.current && socketRef.current.connected) {
        console.log(
          '📡 [markAllUnreadAsRead] Emitting all-notifications-read event',
        );
        socketRef.current.emit('all-notifications-read', {
          agentCode,
          unreadIds,
        });
      } else {
        console.log(
          '⚠️ [markAllUnreadAsRead] Socket not connected, trying to emit anyway',
        );
        try {
          socketRef.current?.emit('all-notifications-read', {
            agentCode,
            unreadIds,
          });
        } catch (e) {
          console.log(
            '⚠️ [markAllUnreadAsRead] Failed to emit event:',
            e.message,
          );
        }
      }
    } catch (error) {
      console.error(
        '❌ [markAllUnreadAsRead] Error marking all as read:',
        error,
      );
    }
  };
 const downloadImage = async () => {
  try {
    if (!viewerImage) {
      Alert.alert('Error', 'Image not found');
      return;
    }

    const permission = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
    );

    if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
      Alert.alert('Permission denied');
      return;
    }

    const fileName = `notification_${Date.now()}.jpg`;
    const path = `${RNFS.DownloadDirectoryPath}/${fileName}`;

    const result = await RNFS.downloadFile({
      fromUrl: viewerImage,
      toFile: path,
    }).promise;

    if (result.statusCode === 200) {
      await CameraRoll.save(path, { type: 'photo' });
      Alert.alert('Success', 'Image saved to gallery');
    }
  } catch (error) {
    console.log('DOWNLOAD ERROR:', error);
    Alert.alert('Error', 'Failed to save image');
  }
};

  /* ================= MARK SINGLE AS READ ================= */
  const markAsRead = async notificationId => {
    console.log('🔍 [markAsRead] Current state before update:');
    console.log('   Total notifications:', notifications.length);
    console.log(
      '   Unread count:',
      getUnreadNotifications(notifications).length,
    );
    console.log('   Read count:', getReadNotifications(notifications).length);

    // Optimistically update UI
    setNotifications(prev => {
      const updated = prev.map(n =>
        String(n._id) === String(notificationId)
          ? { ...n, isReadByThisAgent: true }
          : n,
      );
      console.log('✅ [markAsRead] State updated with isReadByThisAgent: true');
      console.log('   Total notifications after update:', updated.length);
      console.log(
        '   Unread count after update:',
        updated.filter(n => !n.isReadByThisAgent).length,
      );
      console.log(
        '   Read count after update:',
        updated.filter(n => n.isReadByThisAgent).length,
      );
      return updated;
    });

    try {
      console.log(
        '📡 [markAsRead] Calling backend to mark as read:',
        notificationId,
      );
      // ✅ Pass agentCode so backend tracks per-agent read status
      await markSingleNotificationAsRead(notificationId, agentCode);
      console.log('✅ [markAsRead] Backend confirmed read status');

      // Emit socket event to notify home screen and other listeners
      if (socketRef.current) {
        console.log(
          '[markAsRead] Socket status - connected:',
          socketRef.current.connected,
        );
        if (socketRef.current.connected) {
          console.log('📡 [markAsRead] Emitting notification-read event');
          socketRef.current.emit('notification-read', {
            notificationId,
            agentCode,
          });
        } else {
          console.log(
            '⚠️ [markAsRead] Socket not connected, event not emitted',
          );
          // Attempt to emit anyway
          try {
            socketRef.current.emit('notification-read', {
              notificationId,
              agentCode,
            });
          } catch (e) {
            console.log(
              '⚠️ [markAsRead] Failed to emit notification-read event:',
              e.message,
            );
          }
        }
      } else {
        console.log('⚠️ [markAsRead] No socket reference available');
      }
    } catch (error) {
      console.error('❌ [markAsRead] Backend error:', error.message);
      // Revert optimistic update on error
      setNotifications(prev =>
        prev.map(n =>
          String(n._id) === String(notificationId)
            ? { ...n, isReadByThisAgent: false }
            : n,
        ),
      );
      console.log('⚠️  [markAsRead] Reverted isReadByThisAgent due to error');
    }
  };

  /* ================= TOAST ANIMATION ================= */
  const showToast = () => {
    Animated.spring(slideAnim, {
      toValue: 50,
      useNativeDriver: true,
      damping: 14,
    }).start();

    setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -120,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 3000);
  };

  /* ================= IMAGE VIEWER ================= */
  const openImage = (url, id) => {
    console.log('🖼️  [openImage] Opening image for notification:', id);
    markAsRead(id);
    setViewerImage(url);
    setViewerVisible(true);
    console.log('✅ [openImage] Viewer opened');
  };

  const closeViewer = () => {
    setViewerVisible(false);
    setViewerImage(null);
  };

  /* ================= PULL TO REFRESH ================= */
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
  };

  /* ================= FILTER NOTIFICATIONS ================= */
  const unreadNotifications = sortNotificationsByDate(
    getUnreadNotifications(notifications),
  );
  const readNotifications = sortNotificationsByDate(
    getReadNotifications(notifications),
  );

  console.log(
    '📊 [Render] NEW tab will show:',
    unreadNotifications.length,
    'unread notifications (isReadByThisAgent = false)',
  );
  console.log(
    '📊 [Render] SEEN tab will show:',
    readNotifications.length,
    'read notifications (isReadByThisAgent = true)',
  );
  console.log(
    '📊 [Render] Total notifications in state:',
    notifications.length,
  );

  /* ================= RENDER NOTIFICATION ITEM ================= */
  const renderItem = ({ item }) => {
    const imageUrl = getImageUrl(
      item.image || item.imageUrl || item.image_path,
    );
    // ✅ Use isReadByThisAgent if available (new backend), fallback to isRead (legacy)
    const isRead = item.isReadByThisAgent ?? item.isRead ?? false;
    const formattedTime = formatNotificationTime(item.createdAt);

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          console.log(
            '👆 [Notification Clicked] ID:',
            item._id,
            'hasImage:',
            !!imageUrl,
            'isRead:',
            isRead,
          );
          if (imageUrl) {
            console.log('   → Opening image');
            openImage(imageUrl, item._id);
          } else {
            console.log('   → No image, just marking as read');
            markAsRead(item._id);
          }
        }}
      >
        <View
          style={[
            styles.card,
            { borderLeftColor: isRead ? '#cbd5e1' : '#2563eb' },
          ]}
        >
          <View style={{ flexDirection: 'row' }}>
            {imageUrl && (
              <Image source={{ uri: imageUrl }} style={styles.image} />
            )}

            <View style={{ flex: 1 }}>
              <View style={styles.cardHeader}>
                <Text
                  style={[
                    styles.title,
                    isRead && { color: '#64748b', fontWeight: '500' },
                  ]}
                  numberOfLines={1}
                >
                  {item.title || 'Notification'}
                </Text>
                <Ionicons
                  name={isRead ? 'checkmark-done' : 'notifications'}
                  size={18}
                  color={isRead ? '#94a3b8' : '#2563eb'}
                />
              </View>
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.time}>{formattedTime}</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* TOAST NOTIFICATION */}
      <Animated.View
        style={[styles.toast, { transform: [{ translateY: slideAnim }] }]}
      >
        <Ionicons name="notifications" size={20} color="#fff" />
        <Text style={styles.toastText}>New notification received!</Text>
      </Animated.View>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Notifications</Text>
      </View>

      {/* TABS */}
      <View style={styles.tabsWrapper}>
        {['NEW', 'SEEN'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={activeTab === tab ? styles.activeTabText : styles.tabText}
            >
              {tab} (
              {tab === 'NEW'
                ? unreadNotifications.length
                : readNotifications.length}
              )
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* LOADING STATE */}
      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading notifications...</Text>
        </View>
      ) : (
        /* NOTIFICATIONS LIST */
        <FlatList
          data={activeTab === 'NEW' ? unreadNotifications : readNotifications}
          keyExtractor={item => String(item._id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onRefresh={onRefresh}
          refreshing={refreshing}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="notifications-off" size={48} color="#cbd5e1" />
              <Text style={styles.emptyText}>
                No {activeTab.toLowerCase()} notifications
              </Text>
            </View>
          }
        />
      )}

      {/* IMAGE VIEWER MODAL */}
      <Modal visible={viewerVisible} transparent onRequestClose={closeViewer}>
      <View style={styles.viewerHeader}>
  <View style={{ flexDirection: 'row', alignItems: 'center' }}>

    {/* DOWNLOAD BUTTON */}
    {/* <TouchableOpacity
      style={{ marginRight: 20 }}
      onPress={downloadImage}
    >
      <Ionicons name="download-outline" size={28} color="#fff" />
    </TouchableOpacity> */}

    {/* CLOSE BUTTON */}
    <TouchableOpacity onPress={closeViewer}>
      <Ionicons name="close" size={30} color="#fff" />
    </TouchableOpacity>

  </View>
</View>
        {viewerImage && (
          <ImageViewer
            imageUrls={[{ url: viewerImage }]}
            enableSwipeDown
            onSwipeDown={closeViewer}
            onCancel={closeViewer}
            renderIndicator={() => null}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#2563eb',
    paddingVertical: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 45 : 0,
  },
  headerText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 12,
  },
  tabsWrapper: {
    flexDirection: 'row',
    margin: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 14,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 14,
  },
  activeTab: {
    backgroundColor: '#2563eb',
  },
  tabText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 13,
  },
  activeTabText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
    elevation: 3,
    borderLeftWidth: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e3a8a',
    flex: 1,
    marginRight: 8,
  },
  message: {
    fontSize: 15,
    color: '#334155',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  time: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 10,
    textAlign: 'right',
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 12,
  },
  toast: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    backgroundColor: '#1e293b',
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10000,
    elevation: 5,
  },
  toastText: {
    color: '#fff',
    marginLeft: 10,
    fontWeight: '600',
    fontSize: 14,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 14,
  },
  listContent: {
    padding: 16,
    paddingBottom: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 12,
    color: '#94a3b8',
    fontSize: 16,
  },
  viewerHeader: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 9999,
  },
});
