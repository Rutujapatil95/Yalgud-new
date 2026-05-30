import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
  Image,
  Dimensions,
  Modal,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSelector } from 'react-redux';

import { BASE_URL } from '@env';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const wp = p => (SCREEN_WIDTH * p) / 100;
const hp = p => (SCREEN_HEIGHT * p) / 100;
const isTablet = SCREEN_WIDTH >= 768;
const scale = v => (isTablet ? v * 1.25 : v);

const HistoryScreen = ({ navigation }) => {
  const [agentCode, setAgentCode] = useState(null);
  const [ordersGroup, setOrdersGroup] = useState({ today: [], previous: [] });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const insets = useSafeAreaInsets();

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editItems, setEditItems] = useState([]);
  const [updating, setUpdating] = useState(false);
  const [deletingItem, setDeletingItem] = useState(null);

  const [showPrevious, setShowPrevious] = useState(false);
  const cartItems = useSelector(state => state.cart?.items || []);
  const cartCount = cartItems.length;

  // 🔐 JWT Token
  const [jwtToken, setJwtToken] = useState(null);

  // ⭐ FORMAT TIME: convert ISO (UTC) → IST (HH:MM AM/PM)
  const formatTime = iso => {
    if (!iso) return '';
    const date = new Date(iso);
    if (isNaN(date.getTime())) return '';

    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  };

  // 🔐 Load agentCode + jwt_token
  useEffect(() => {
    const loadAgentAndToken = async () => {
      try {
        let savedCode =
          (await AsyncStorage.getItem('saved_agent_code')) ||
          (await AsyncStorage.getItem('agentCode'));

        const token = await AsyncStorage.getItem('jwt_token');
        setJwtToken(token);

        if (savedCode) {
          console.log('DEBUG: HistoryScreen loaded agent code =', savedCode);
          setAgentCode(savedCode);
        } else {
          setError('Agent code missing. Please login again.');
        }
      } catch (e) {
        console.log('Load agent/token error:', e);
        setError('Failed to load agent details');
      }
    };

    loadAgentAndToken();
  }, []);

  // When both agentCode and token are available → fetch orders
  useEffect(() => {
    if (agentCode && jwtToken) {
      fetchOrders(agentCode);
    }
  }, [agentCode, jwtToken]);

  const fetchOrders = async code => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.get(`${BASE_URL}/api/orders/`, {
        params: { agentCode: code },
        headers: {
          Authorization: `Bearer ${jwtToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.data?.success && Array.isArray(response.data.data)) {
        const filtered = response.data.data.filter(
          o => String(o.agentCode) === String(code),
        );

        const list = filtered.map(order => ({
          ...order,
          _id: order._id,
          orderNumber: order.orderNumber || order._id,
          status: order.status || 'Pending',
          createdAt: order.createdAt,
          totalValue:
            order.totalValue ||
            order.itemInfo.reduce(
              (sum, item) => sum + item.price * (item.quantity || 1),
              0,
            ),
          itemsCount: order.itemInfo.length,
        }));

        groupOrders(list);
      } else {
        setOrdersGroup({ today: [], previous: [] });
        setError('No orders found');
      }
    } catch (err) {
      console.log('FETCH ORDERS ERROR:', err?.response?.data || err.message);
      setError(
        'Failed to load orders. Please check your connection and try again.',
      );
      setOrdersGroup({ today: [], previous: [] });
    }

    setLoading(false);
    setRefreshing(false);
  };

  // Group into Today's and Previous (sorted latest → oldest)
  const groupOrders = list => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayList = [];
    const prevList = [];

    list.forEach(order => {
      const created = new Date(order.createdAt);
      const compareDate = new Date(
        created.getFullYear(),
        created.getMonth(),
        created.getDate(),
      );

      if (compareDate.getTime() === today.getTime()) {
        todayList.push(order);
      } else {
        prevList.push(order);
      }
    });

    todayList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    prevList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    setOrdersGroup({ today: todayList, previous: prevList });
  };

  const onRefresh = () => {
    setRefreshing(true);
    if (agentCode) {
      fetchOrders(agentCode).catch(() => {
        Alert.alert(
          'Refresh Failed',
          'Unable to refresh orders. Please try again.',
        );
      });
    }
  };

  const openDetails = order => {
    const allOrders = [...ordersGroup.today, ...ordersGroup.previous];
    const latestOrder = allOrders.find(o => o._id === order._id) || order;
    setSelectedOrder(latestOrder);
    setModalVisible(true);
  };

  const deleteOrder = async (id, status) => {
    if (status !== 'Pending') {
      Alert.alert('Not Allowed', 'Accepted orders cannot be deleted.');
      return;
    }

    if (!jwtToken) {
      Alert.alert('Error', 'Authentication token missing');
      return;
    }

    Alert.alert('Delete Order', 'Are you sure you want to delete this order?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const url = `${BASE_URL}/api/orders/${id}`;
            await axios.delete(url, {
              headers: {
                Authorization: `Bearer ${jwtToken}`,
                'Content-Type': 'application/json',
              },
            });

            Alert.alert('Deleted', 'Order deleted successfully!');
            fetchOrders(agentCode);
          } catch (err) {
            console.log('DELETE ERROR:', err?.response?.data || err.message);
            Alert.alert('Error', 'Failed to delete order');
          }
        },
      },
    ]);
  };
  const deleteOrderItem = itemCode => {
    if (deletingItem === itemCode) return; 

    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to remove this item from the order?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingItem(itemCode);
            try {
              const url = `${BASE_URL}/api/orders/${selectedOrder._id}/items`;

              await axios.delete(url, {
                headers: {
                  Authorization: `Bearer ${jwtToken}`,
                  'Content-Type': 'application/json',
                },
                data: {
                  itemCodes: [String(itemCode)],
                },
              });

            
              const updated = editItems.filter(
                item => String(item.itemCode) !== String(itemCode),
              );

              setEditItems(updated);

              Alert.alert('Success', 'Item removed successfully');
            } catch (err) {
              console.log(
                'DELETE ITEM ERROR:',
                err?.response?.data || err.message,
              );
              Alert.alert('Error', 'Failed to remove item');
            } finally {
              setDeletingItem(null);
            }
          },
        },
      ],
    );
  };

  const updateOrder = async () => {
    if (updating) return;

    setUpdating(true);

    try {

      const checkUrl = `${BASE_URL}/api/orders/${selectedOrder._id}`;

      const checkResponse = await axios.get(checkUrl, {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
          'Content-Type': 'application/json',
        },
      });

      const latestStatus = checkResponse.data?.data?.status;

   
      if (latestStatus !== 'Pending') {
        Alert.alert(
          'ऑर्डर लॉक आहे',
          'ही ऑर्डर आधीच स्वीकारलेली आहे. त्यामुळे त्यामध्ये बदल करता येणार नाही. कृपया तुम्ही नवीन ऑर्डर टाकावी.',
        );

        setEditModalVisible(false);
        setModalVisible(false);
        setEditItems([...selectedOrder.itemInfo]); 
        fetchOrders(agentCode);
        return;
      }

    
      const formattedItems = editItems.map(it => ({
        itemCode: it.itemCode,
        quantity: it.quantity,
        price: it.price,
        status: it.status || 'Pending', 
      }));

      // 🔹 Step 3: Update order
      const url = `${BASE_URL}/api/orders/${selectedOrder._id}`;

      await axios.put(
        url,
        { items: formattedItems },
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      Alert.alert('Updated', 'Order updated successfully!');

      setEditModalVisible(false);
      setModalVisible(false);

      fetchOrders(agentCode);
    } catch (err) {
      console.log('UPDATE ERROR:', err?.response?.data || err.message);

      const backendMsg = err.response?.data?.message;

      if (backendMsg) {
        Alert.alert('Update Failed', backendMsg);
      } else {
        Alert.alert('Error', 'Failed to update order');
      }

      // Reset editItems to original on any error
      setEditItems([...selectedOrder.itemInfo]);
    } finally {
      setUpdating(false);
    }
  };
  const renderOrder = ({ item, index }) => (
    <TouchableOpacity
      style={styles.orderCard}
      activeOpacity={0.8}
      onPress={() => openDetails(item)}
    >
      <View style={styles.cardHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Ionicons name="receipt-outline" size={scale(22)} color="#007AFF" />
          <Text style={styles.orderNumber}>Order {index + 1}</Text>
        </View>

        {item.status === 'Pending' && (
          <TouchableOpacity
            onPress={() => deleteOrder(item._id, item.status)}
            style={styles.deleteButton}
          >
            <Ionicons name="trash" size={scale(20)} color="#262626" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.cardBody}>
        <View style={styles.row}>
          <Text style={styles.label}>Date:</Text>
          <Text style={styles.value}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Time:</Text>
          <Text style={styles.value}>{formatTime(item.createdAt)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Status:</Text>
          <Text
            style={[
              styles.value,
              item.status === 'Accepted'
                ? styles.delivered
                : item.status === 'Rejected'
                ? styles.accepted
                : styles.pending,
            ]}
          >
            {item.status}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Items:</Text>
          <Text style={styles.value}>{item.itemsCount}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Total:</Text>
          <Text style={styles.value}>₹{item.totalValue.toFixed(2)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#4A90E2" barStyle="light-content" />

      {/* HEADER */}
      <View style={styles.header}>
        <Image
          source={require('../Images/logoto.png')}
          style={styles.headerLogo}
        />

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Yalgud</Text>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('AddToCartScreen', { agentCode })}
          style={{ position: 'relative' }} // 🔴 only addition
        >
          <Ionicons name="cart" size={scale(28)} color="#fff" />

          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>
                {cartCount > 99 ? '99+' : cartCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.screenTitle}>Your Orders</Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.helpText}>Pull down to refresh</Text>
        </View>
      ) : ordersGroup.today.length === 0 &&
        ordersGroup.previous.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.noOrdersText}>No orders found</Text>
          <Text style={styles.helpText}>Pull down to refresh</Text>
        </View>
      ) : (
        <ScrollView
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* TODAY'S ORDERS – ALWAYS AT TOP */}
          {ordersGroup.today.length > 0 && (
            <>
              <Text style={styles.sectionHeader}>
                ────────── Today’s Orders ──────────
              </Text>

              <FlatList
                data={ordersGroup.today}
                renderItem={renderOrder}
                keyExtractor={item => item._id}
                scrollEnabled={false}
                contentContainerStyle={{ padding: wp(3) }}
              />
            </>
          )}

          {/* PREVIOUS ORDERS – BLUE BOX DROPDOWN HEADER */}
          {ordersGroup.previous.length > 0 && (
            <>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowPrevious(!showPrevious)}
                style={styles.previousHeaderBox}
              >
                <Text style={styles.previousHeaderText}>
                  {showPrevious ? '▲ Previous Orders' : '▼ Previous Orders'}
                </Text>
              </TouchableOpacity>

              {showPrevious && (
                <FlatList
                  data={ordersGroup.previous}
                  renderItem={renderOrder}
                  keyExtractor={item => item._id}
                  scrollEnabled={false}
                  contentContainerStyle={{
                    padding: wp(3),
                    paddingBottom: hp(12),
                  }}
                />
              )}
            </>
          )}
        </ScrollView>
      )}

      {/* FOOTER */}
      {/* FOOTER */}
      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, 4),
          },
        ]}
      >
        {[
          { label: 'Home', icon: 'home', screen: 'home' },
          { label: 'History', icon: 'time', screen: 'HistoryScreen' },

          // 🔍 NEW QUICK SEARCH ICON
          {
            label: 'Quick Search',
            icon: 'search',
            screen: 'SearchItemsScreen',
          },

          { label: 'Template', icon: 'layers', screen: 'TemplateScreen' },
          { label: 'Profile', icon: 'person', screen: 'ProfileScreen' },
        ].map(({ label, icon, screen }) => (
          <TouchableOpacity
            key={label}
            style={styles.footerItem}
            onPress={() => navigation.navigate(screen, { agentCode })}
          >
            <Ionicons name={icon} size={20} color="#fff" />
            <Text style={styles.footerText}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* DETAILS MODAL */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Order Details</Text>

            <ScrollView style={{ maxHeight: hp(55) }}>
              <Text style={styles.modalLabel}>
                Date: {new Date(selectedOrder?.createdAt).toLocaleDateString()}
              </Text>

              <Text style={styles.modalLabel}>
                Time: {formatTime(selectedOrder?.createdAt)}
              </Text>

              <Text style={styles.modalLabel}>
                Status: {selectedOrder?.status}
              </Text>

              <Text style={styles.modalLabel}>
                Total: ₹{selectedOrder?.totalValue?.toFixed(2)}
              </Text>

              <View style={styles.divider} />

              <Text style={styles.itemsHeading}>Items</Text>

              {selectedOrder?.itemInfo?.map((item, index) => (
                <View key={index} style={styles.itemRow}>
                  <Text style={styles.itemName}>
                    {item.itemName || item.name}
                  </Text>

                  <Text style={styles.itemCode}>Code: {item.itemCode}</Text>
                  <Text style={styles.itemSub}>
                    Qty: {item.quantity} × ₹{item.price}
                  </Text>
                  <Text style={styles.itemTotal}>
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </Text>
                </View>
              ))}
            </ScrollView>

            {selectedOrder?.status === 'Pending' && (
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => {
                  // Deep clone to avoid mutating the original order items
                  const clonedItems = (selectedOrder.itemInfo || []).map(
                    item => ({
                      ...item,
                    }),
                  );
                  setEditItems(clonedItems);
                  setEditModalVisible(true);  
                }}
              >
                <Text style={styles.editBtnText}>Edit Order</Text>       
              </TouchableOpacity>
            )}

            <TouchableOpacity      
              style={styles.closeBtn}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal> 

      {/* EDIT MODAL */}
      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.editBox}>
            <Text style={styles.modalTitle}>Edit Quantities</Text>       

            <ScrollView style={{ maxHeight: hp(50) }}>
              {editItems.map((item, index) => (
                <View key={item.itemCode} style={styles.editItemCard}>   
                  {/* TOP ROW */}
                  <View style={styles.itemHeader}> 
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle} numberOfLines={2}>
                        {item.itemName}
                      </Text>

                      <Text style={styles.itemCode}>Code: {item.itemCode}</Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => deleteOrderItem(item.itemCode)}
                      style={[
                        styles.deleteIcon,
                        deletingItem === item.itemCode && styles.disabledBtn,
                      ]}
                      disabled={deletingItem === item.itemCode}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color={
                          deletingItem === item.itemCode ? '#ccc' : '#000000'
                        }
                      />
                    </TouchableOpacity>
                  </View>

                  {/* QUANTITY + PRICE ROW */}
                  <View style={styles.qtyRow}>
                    <TextInput
                      value={String(item.quantity)}
                      keyboardType="numeric"
                      onChangeText={txt => {
                        const updated = [...editItems];
                        updated[index].quantity = Number(txt);
                        updated[index].total =
                          updated[index].price * updated[index].quantity;
                        setEditItems(updated);
                      }}
                      style={styles.qtyInput}
                    />

                    <Text style={styles.priceText}>
                      ₹ {(item.price * item.quantity).toFixed(2)}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.saveBtn, updating && styles.disabledBtn]}
              onPress={updateOrder}
              disabled={updating}
            >
              <Text style={styles.saveBtnText}>
                {updating ? 'Updating...' : 'Save Changes'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => {
                // Restore any unsaved changes by resetting editItems to the latest order data
                setEditItems(
                  (selectedOrder?.itemInfo || []).map(item => ({
                    ...item,
                  })),
                );
                setEditModalVisible(false);
              }}
            >
              <Text style={styles.closeText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default HistoryScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6F8' },

  header: {
    flexDirection: 'row',
    backgroundColor: '#4A90E2',
    paddingVertical: hp(4),
    paddingHorizontal: wp(4),
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLogo: { width: wp(10), height: hp(5), borderRadius: scale(8) },
  headerCenter: { alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: scale(wp(5)), fontWeight: '700' },

  screenTitle: {
    fontSize: scale(wp(5)),
    fontWeight: '700',
    color: '#007AFF',
    textAlign: 'center',
    marginVertical: hp(1.5),
  },

  sectionHeader: {
    textAlign: 'center',
    marginTop: hp(1.5),
    marginBottom: hp(0.5),
    fontSize: scale(15),
    color: '#444',
    fontWeight: '600',
  },

  previousHeaderBox: {
    backgroundColor: '#4A90E2',
    marginHorizontal: wp(6),
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(4),
    borderRadius: scale(20),
    marginTop: hp(2),
    marginBottom: hp(1),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  previousHeaderText: {
    color: '#fff',
    fontSize: scale(14),
    fontWeight: '700',
    textAlign: 'center',
  },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: hp(1), color: '#007AFF' },
  errorText: { color: 'red', fontSize: scale(wp(4)) },
  noOrdersText: { color: '#666', fontSize: scale(wp(4)) },
  helpText: { color: '#777', marginTop: hp(1) },

  orderCard: {
    backgroundColor: '#fff',
    borderRadius: scale(12),
    padding: wp(4),
    marginBottom: hp(2),
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  orderNumber: {
    marginLeft: wp(2),
    fontSize: scale(wp(4)),
    fontWeight: '700',
    color: '#007AFF',
  },

  deleteButton: {
    backgroundColor: '#fff',
    borderRadius: 50,
    padding: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },

  cardBody: {
    marginTop: hp(0.5),
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(0.8),
  },

  label: { fontSize: scale(wp(3.8)), fontWeight: '500', color: '#444' },
  value: { fontSize: scale(wp(3.8)), fontWeight: '600', color: '#007AFF' },

  delivered: { color: '#28A745' },
  accepted: { color: 'red' },
  pending: { color: '#FF9500' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    width: '88%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: wp(5),
  },
  modalTitle: {
    fontSize: scale(20),
    fontWeight: '700',
    color: '#007AFF',
    textAlign: 'center',
    marginBottom: hp(1),
  },
  modalLabel: {
    fontSize: scale(14),
    color: '#444',
    marginBottom: 5,
  },
  divider: { height: 1, backgroundColor: '#ccc', marginVertical: 10 },

  itemsHeading: {
    fontSize: scale(16),
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: 5,
  },

  itemRow: {
    backgroundColor: '#F1F6FF',
    borderRadius: 6,
    padding: 10,
    marginBottom: 8,
  },

  itemSub: { color: '#444', marginTop: 4 },
  itemTotal: {
    color: '#007AFF',
    fontWeight: '700',
    marginTop: 2,
  },

  editBtn: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  editBtnText: { color: '#fff', textAlign: 'center', fontWeight: '700' },

  editBox: {
    width: '88%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: wp(5),
  },

  editItemRow: {
    backgroundColor: '#F1F6FF',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },

  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 8,
    marginBottom: 6,
  },

  itemName: {
    fontSize: scale(15),
    fontWeight: '700',
    color: '#333',
    marginBottom: 5,
  },

  itemTotalText: {
    fontSize: scale(15),
    fontWeight: '700',
    color: '#007AFF',
    marginTop: 3,
  },

  saveBtn: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  disabledBtn: {
    backgroundColor: '#ccc',
  },
  saveBtnText: { color: '#fff', fontWeight: '700', textAlign: 'center' },

  closeBtn: {
    backgroundColor: '#007AFF',
    marginTop: hp(2),
    paddingVertical: 10,
    borderRadius: 8,
  },
  closeText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: scale(16),
    fontWeight: '700',
  },

  footer: {
    width: '100%',
    backgroundColor: '#2380FB',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 0.5,
    borderTopColor: '#ccc',
  },

  footerItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  footerText: {
    fontSize: 11,
    color: '#fff',
    marginTop: 3,
    textAlign: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: '#E53935',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },

  cartBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  editTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  editItemCard: {
    backgroundColor: '#f1f5f9',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
  },

  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },

  itemTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginRight: 10,
  },

  deleteIcon: {
    padding: 4,
  },

  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  qtyInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    width: 90,
    backgroundColor: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },

  priceText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563eb',
  },
  itemCode: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
});
