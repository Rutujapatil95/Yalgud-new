import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Alert,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../../redux/cartSlice';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '@env';
import { canViewField } from '../utils/dashboardUtils';
import { getDeptCodeFromCategory } from '../utils/dashboardUtils';

// const BASE_URL = 'http://192.168.1.4:8002';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const wp = p => (SCREEN_WIDTH * p) / 100;
const hp = p => (SCREEN_HEIGHT * p) / 100;
const scale = size => (SCREEN_WIDTH / 375) * size;
const scaleFont = size => (SCREEN_WIDTH / 375) * size;
const { width, height } = Dimensions.get('window');

const PRIMARY = '#2380FB';
const PAGE_BG = '#F9FAFB';
const CARD_BG = '#FFFFFF';
const FOOTER_HEIGHT = hp(8);

const CategoryProductsScreen = ({ route }) => {
  const { ItemCategoryCode, ItemCategoryNameEng, DeptCode, AgentCode } =
    route.params || {};

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [grandTotal, setGrandTotal] = useState(0);
  const [agentType, setAgentType] = useState(undefined);
  const [entryNo, setEntryNo] = useState(undefined);
  const [token, setToken] = useState(null);
  const insets = useSafeAreaInsets();

  const dispatch = useDispatch();
  const navigation = useNavigation();
  const cartItems = useSelector(state => state.cart.items || []);
  const cartCount = cartItems.length;

  const getRateForItem = item => {
    const isRetailer = Number(agentType) === 0;
    const isWholesale = Number(agentType) === 1;

    if (isRetailer) {
      return Number(item.AgentRate) || 0;
    }

    if (isWholesale) {
      if (Number(item.AgentRate1) > 0) {
        return Number(item.AgentRate1) || 0;
      }
      return Number(item.AgentRate) || 0;
    }

    return Number(item.AgentRate) || 0;
  };

  useEffect(() => {
    const loadLocalStorageValues = async () => {
      try {
        const storedAgentType = await AsyncStorage.getItem('AgentType');
        const storedEntryNo = await AsyncStorage.getItem('EntryNo');

        console.log('Stored EntryNo:', storedEntryNo);

        setAgentType(storedAgentType ? Number(storedAgentType) : 0);
        setEntryNo(storedEntryNo ? Number(storedEntryNo) : 0);
      } catch (err) {
        setAgentType(0);
        setEntryNo(null);
      }
    };

    loadLocalStorageValues();
  }, []);
  useEffect(() => {
    const loadToken = async () => {
      try {
        const jwt = await AsyncStorage.getItem('jwt_token');
        console.log('TOKEN:', jwt);
        setToken(jwt);
      } catch (err) {
        console.log('Token error', err);
      }
    };

    loadToken();
  }, []);
  // useEffect(() => {
  //   const loadLocalStorageValues = async () => {
  //     try {
  //       const storedAgentType = await AsyncStorage.getItem('AgentType');

  //       const storedEntryNo = await AsyncStorage.getItem(
  //         'SalesRateChartEntryNo',
  //       );

  //       setAgentType(storedAgentType ? Number(storedAgentType) : 0);
  //       setEntryNo(storedEntryNo ? Number(storedEntryNo) : 1);
  //     } catch (err) {
  //       setAgentType(0);
  //       setEntryNo(1);
  //     }
  //   };

  //   loadLocalStorageValues();
  // }, []);

  useEffect(() => {
    if (
      !ItemCategoryCode ||
      agentType === undefined ||
      entryNo === undefined ||
      !token
    )
      return;

    const loadProducts = async () => {
      setLoading(true);

      try {
        const res = await axios.get(
          `${BASE_URL}/api/items/category/${ItemCategoryCode}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );

        const items = (res.data || []).filter(item => item.Status === 0);

        const processed = await Promise.all(
          items.map(async item => {
            try {
              const priceRes = await axios.post(
                `${BASE_URL}/api/data/filter?collection=SalesRateChart`,
                { ItemCode: item.ItemCode },
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                },
              );

              const allRows = priceRes?.data?.data || [];

              const row = allRows.find(
                r => Number(r.EntryNo) === Number(entryNo),
              );

              if (!row) return null;

              const agentRate = Number(row?.AgentRate) || 0;

              if (agentRate <= 0) return null;

              return {
                ...item,
                EntryNo: row.EntryNo,
                AgentRate: agentRate,
                AgentRate1: Number(row?.AgentRate1) || 0,
                SalesRate: Number(row?.SalesRate) || 0,
                Commission:
                  Number(
                    row?.Commission ||
                      row?.commission ||
                      row?.COMMISSION ||
                      row?.Comission ||
                      row?.comission,
                  ) || 0,
                Rate: agentRate,
                Qty: 0,
                Total: 0,
              };
            } catch (err) {
              return null;
            }
          }),
        );

        // 🔥 Remove null + zero rate items
        const filtered = processed
          .filter(item => item !== null)
          .sort((a, b) => Number(a.ItemCode) - Number(b.ItemCode));

        const synced = filtered.map(p => {
          const cartItem = cartItems.find(ci => ci.ItemCode === p.ItemCode);
          const qty = Number(cartItem?.Qty) || 0;
          const rate = getRateForItem(p);

          return {
            ...p,
            Qty: qty,
            Total: qty * rate,
          };
        });

        setProducts(synced);
        setGrandTotal(
          synced
            .filter(i => i.Qty > 0)
            .reduce((acc, i) => acc + (i.Total || 0), 0),
        );
      } catch (e) {
        console.log('API ERROR:', e);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [ItemCategoryCode, agentType, entryNo, token]);

  // Keep product qty in sync with Redux cart when cart changes (e.g., after adding from another screen)
  useEffect(() => {
    if (products.length === 0) return;

    setProducts(prev => {
      const updated = prev.map(p => {
        const cartItem = cartItems.find(ci => ci.ItemCode === p.ItemCode);
        if (!cartItem) return p;

        const qty = Number(cartItem.Qty) || 0;
        const rate = getRateForItem(p);

        return {
          ...p,
          Qty: qty,
          Total: qty * rate,
        };
      });

      const sum = updated
        .filter(i => i.Qty > 0)
        .reduce((acc, i) => acc + (i.Total || 0), 0);

      setGrandTotal(sum);
      return updated;
    });
  }, [cartItems, agentType]);

  const handleQtyChange = (item, val) => {
    const qty = parseFloat(val) || 0;

    const updated = products.map(p => {
      if (p.ItemCode !== item.ItemCode) return p;

      const isRetailer = Number(agentType) === 0;
      const isWholesale = Number(agentType) === 1;

      let rate = 0;

      if (isRetailer) {
        rate = Number(p.AgentRate) || 0;
      } else if (isWholesale) {
        if (Number(p.AgentRate1) > 0) {
          rate = Number(p.AgentRate1) || 0;
        } else {
          rate = Number(p.AgentRate) || 0;
        }
      }

      return {
        ...p,
        Qty: qty,
        Total: qty * rate,
      };
    });

    setProducts(updated);

    const sum = updated
      .filter(i => i.Qty > 0)
      .reduce((acc, i) => acc + (i.Total || 0), 0);

    setGrandTotal(sum);
  };

  const handleAddAllToCart = () => {
    const toAdd = products.filter(p => p.Qty > 0);

    if (toAdd.length === 0) {
      Alert.alert('No items', 'Please enter quantity before adding to cart');
      return;
    }

    console.log('🟢 CategoryProductsScreen ADDING:', {
      categoryCode: ItemCategoryCode,
      categoryName: ItemCategoryNameEng,
      itemCount: toAdd.length,
    });

    toAdd.forEach(item => {
      // Try to get dept from multiple sources
      let finalDept = item.DeptCode ?? item.deptCode;

      // If item doesn't have dept code, try to compute from category
      if (!finalDept) {
        // Check if category name contains bakery keyword
        if ((ItemCategoryNameEng || '').toLowerCase().includes('bakery')) {
          finalDept = 6; // Bakery
        } else if (
          (ItemCategoryNameEng || '').toLowerCase().includes('sumangal')
        ) {
          finalDept = 8; // Sumangal
        } else if (
          (ItemCategoryNameEng || '').toLowerCase().includes('hand made') ||
          (ItemCategoryNameEng || '').toLowerCase().includes('audhyogik')
        ) {
          finalDept = 16; // Audhyogik
        } else {
          // Fall back to category code mapping
          finalDept = getDeptCodeFromCategory(
            ItemCategoryCode,
            item.ItemNameEnglish,
          );
        }
      }

      console.log('🔵 Item deptCode assignment:', {
        itemName: item.ItemNameEnglish,
        itemDeptCode: item.DeptCode ?? item.deptCode,
        categoryCode: ItemCategoryCode,
        categoryName: ItemCategoryNameEng,
        finalDept,
      });

      dispatch(
        addToCart({
          ...item,
          deptCode: finalDept ?? DeptCode,
          agentCode: AgentCode,
        }),
      );
    });

    console.log('✅ Items added to cart');
    navigation.goBack();
  };

  if (loading || agentType === undefined || entryNo === undefined || !token) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text>Loading…</Text>
      </View>
    );
  }

  if (products.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar backgroundColor={PRIMARY} barStyle="light-content" />

        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={scale(25)} color="#fff" />
            </TouchableOpacity>
            <View style={styles.storeInfoContainer}>
              <Text style={[styles.storeName, { fontSize: scaleFont(18) }]}>
                Yalgud
              </Text>
            </View>
            <View style={{ width: wp(10) }} />
          </View>
        </View>

        <View
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="alert-circle" size={60} color="#999" />
          <Text style={{ fontSize: 20, marginTop: 10, color: '#666' }}>
            No products found
          </Text>
        </View>
        <View
          style={[
            styles.footer,
            {
              paddingBottom: Math.max(insets.bottom, 4),
            },
          ]}
        >
          {[
            { tab: 'home', icon: 'home', label: 'Home' },
            { tab: 'HistoryScreen', icon: 'time', label: 'History' },
            { tab: 'SearchItemsScreen', icon: 'search', label: 'Search' },
            { tab: 'TemplateScreen', icon: 'albums', label: 'Template' },
            { tab: 'ProfileScreen', icon: 'person', label: 'Profile' },
          ].map(({ tab, icon, label }) => (
            <TouchableOpacity
              key={tab}
              style={styles.navButton}
              onPress={() =>
                navigation.navigate(tab, {
                  agentCode: AgentCode,
                  deptCode: DeptCode,
                })
              }
            >
              <Ionicons name={icon} size={scale(21)} color="#fff" />
              <Text style={styles.navText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar backgroundColor={PRIMARY} barStyle="light-content" />

      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={scale(25)} color="#fff" />
          </TouchableOpacity>

          <View style={styles.storeInfoContainer}>
            <Text style={[styles.storeName, { fontSize: scaleFont(18) }]}>
              Yalgud
            </Text>
          </View>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate('AddToCartScreen', {
                agentCode: AgentCode,
                deptCode: DeptCode,
              })
            }
          >
            <Ionicons name="cart" size={scale(24)} color="#fff" />

            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text
                  style={[styles.cartBadgeText, { fontSize: scaleFont(10) }]}
                >
                  {cartCount > 99 ? '99+' : cartCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.headerTitleContainer}>
        <Text style={[styles.title, { fontSize: scaleFont(18) }]}>
          {ItemCategoryNameEng}
        </Text>

        <Text style={[styles.subtitle, { fontSize: scaleFont(13) }]}>
          {products.length} products
        </Text>
      </View>

      <FlatList
        data={products}
        keyExtractor={item => item.ItemCode.toString()}
        contentContainerStyle={{ paddingBottom: FOOTER_HEIGHT + hp(10) }}
        renderItem={({ item }) => {
          const isActive = item.Qty > 0;

          // 🔥 Disable if rate = 0 OR rateMissing
          const isDisabled = item.Rate === 0 || item.rateMissing;

          const isRetailer = Number(agentType) === 0;
          const isWholesale = Number(agentType) === 1;

          const commissionValue = item.Commission ?? item.Comission ?? 0;

          let gstRate = 0;
          let agentRate = 0;

          // ✅ RETAILER
          if (isRetailer) {
            gstRate = Number(item.SalesRate) || 0;
            agentRate = Number(item.AgentRate) || 0;
          }

          // ✅ WHOLESALE
          else if (isWholesale) {
            if (Number(item.AgentRate1) > 0) {
              gstRate = Number(commissionValue) || 0;
              agentRate = Number(item.AgentRate1) || 0;
            } else {
              gstRate = Number(item.SalesRate) || 0;
              agentRate = Number(item.AgentRate) || 0;
            }
          }

          const qty = Number(item.Qty) || 0;
          const totalAmount = qty * agentRate;

          return (
            <View style={[styles.card, isActive && styles.activeCard]}>
              {/* Product Name */}
              <View style={styles.nameRow}>
                <Text
                  style={[styles.name, { fontSize: scaleFont(12), flex: 1 }]}
                >
                  {item.ItemNameEnglish}
                </Text>

                <Text style={[styles.codeText, { fontSize: scaleFont(12) }]}>
                  {item.ItemCode}
                </Text>
              </View>

              {/* Sub Name */}
              <Text style={[styles.sub, { fontSize: scaleFont(13) }]}>
                {item.ItemName}
              </Text>

              {/* RATE SECTION */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', flex: 1 }}>
                <Text style={styles.rateText}>
                  Agent Rate: ₹{gstRate.toFixed(2)}
                </Text>

                <Text style={styles.rateText}>
                  {'  /  '}Gst Rate: ₹{agentRate.toFixed(2)}
                </Text>
              </View>

              {item.rateMissing && (
                <Text
                  style={{
                    color: 'red',
                    marginTop: 4,
                    fontWeight: '600',
                  }}
                >
                  Rate not available for this Entry No
                </Text>
              )}

              {/* Qty + Total */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: hp(1),
                }}
              >
                <View style={styles.qtyContainer}>
                  <Text style={[styles.qtyLabel, { fontSize: scaleFont(14) }]}>
                    Qty:
                  </Text>

                  <TextInput
                    style={[
                      styles.qtyInput,
                      isDisabled && {
                        backgroundColor: '#ddd',
                        borderColor: '#999',
                      },
                    ]}
                    value={qty ? String(qty) : ''}
                    onChangeText={val => handleQtyChange(item, val, agentRate)}
                    editable={!isDisabled}
                    placeholder={isDisabled ? 'N/A' : '0'}
                    placeholderTextColor="#000"
                    keyboardType="numeric"
                  />
                </View>

                <Text style={[styles.total, { fontSize: scaleFont(13) }]}>
                  Total: ₹{totalAmount.toFixed(2)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.totalLabel}>Grand Total</Text>
          <Text style={styles.totalAmount}>₹{grandTotal.toFixed(2)}</Text>
        </View>

        <TouchableOpacity
          style={styles.addAllButton}
          onPress={handleAddAllToCart}
        >
          <Text style={styles.addAllText}>Add to Cart</Text>
        </TouchableOpacity>
      </View>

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
          { tab: 'home', icon: 'home', label: 'Home' },
          { tab: 'HistoryScreen', icon: 'time', label: 'History' },

          // 🔍 Quick Search Added
          {
            tab: 'SearchItemsScreen',
            icon: 'search',
            label: SCREEN_WIDTH < 360 ? 'Search' : 'Quick Search',
          },

          { tab: 'TemplateScreen', icon: 'albums', label: 'Template' },
          { tab: 'ProfileScreen', icon: 'person', label: 'Profile' },
        ].map(({ tab, icon, label }) => (
          <TouchableOpacity
            key={tab}
            style={styles.navButton}
            onPress={() =>
              navigation.navigate(tab, {
                agentCode: AgentCode,
                deptCode: DeptCode,
              })
            }
          >
            <Ionicons name={icon} size={20} color="#fff" />

            <Text style={[styles.navText, { fontSize: scaleFont(10) }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
};

export default CategoryProductsScreen;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PAGE_BG },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: PRIMARY,
    paddingTop: hp(5),
    paddingBottom: hp(1.5),
    paddingHorizontal: wp(5),
    elevation: 5,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  storeInfoContainer: { flex: 1, alignItems: 'center' },
  storeName: { fontWeight: 'bold', color: '#fff' },

  cartBadge: {
    position: 'absolute',
    right: -8,
    top: -5,
    backgroundColor: 'red',
    borderRadius: wp(2),
    width: wp(5),
    height: wp(5),
    justifyContent: 'center',
    alignItems: 'center',
  },

  cartBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  headerTitleContainer: {
    alignItems: 'center',
    marginVertical: hp(1.5),
  },

  title: {
    fontWeight: '700',
    color: '#0A2540',
  },

  subtitle: {
    color: '#777',
  },

  card: {
    backgroundColor: CARD_BG,
    marginHorizontal: wp(3),
    marginVertical: hp(0.5),
    padding: wp(3),
    borderRadius: scale(10),
    elevation: 2,
  },

  activeCard: {
    borderWidth: 2,
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
  },

  name: { fontWeight: '700', color: '#111' },
  sub: { color: '#666' },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: hp(0.5),
  },

  rate: {
    color: '#007AFF',
    fontWeight: '600',
  },

  total: {
    fontWeight: '600',
  },

  qtyContainer: {
    flexDirection: 'row',
    marginTop: hp(1),
    alignItems: 'center',
  },

  qtyLabel: {
    marginRight: wp(1),
    fontWeight: '600',
  },

  qtyInput: {
    minWidth: wp(24),
    maxWidth: wp(32),
    minHeight: hp(4.5),
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.8),
    borderWidth: 1,
    borderColor: '#bbb',
    borderRadius: scale(10),
    backgroundColor: '#fff',
    textAlign: 'center',
    fontSize: scaleFont(15),
    color: '#000',
  },

  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: FOOTER_HEIGHT + 4,
    backgroundColor: '#fff',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: '#ddd',
    elevation: 12,
  },

  totalLabel: { color: '#777' },
  totalAmount: { fontWeight: '700' },

  addAllButton: {
    backgroundColor: PRIMARY,
    paddingHorizontal: wp(5),
    paddingVertical: hp(1),
    borderRadius: scale(10),
  },

  addAllText: {
    color: '#fff',
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#2380FB',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 0.5,
    borderTopColor: '#ccc',
  },

  navButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navText: {
    color: '#fff',
    fontSize: scaleFont(11),
    marginTop: 3,
    textAlign: 'center',
  },

  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  codeText: {
    color: '#444',
    fontWeight: '600',
  },
  agentRate: {
    color: '#000000',
    fontWeight: '600',
  },

  salesRate: {
    color: '#000000',
    fontWeight: '600',
  },
  commissionRate: {
    color: '#000000',
    fontWeight: '600',
  },
  rateText: {
    fontSize: scaleFont(13),
    color: '#000',
    fontWeight: '600',
    marginTop: 3,
  },
});
