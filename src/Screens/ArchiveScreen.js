import React, { useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

import {
  removeFromArchive,
  updateArchiveQty,
  clearArchive,
} from '../../redux/archiveSlice';

import { addToCart } from '../../redux/cartSlice';

import { BASE_URL } from '@env';
import { getDeptCodeFromCategory } from '../utils/dashboardUtils';

export default function ArchiveScreen({ navigation }) {
  const dispatch = useDispatch();
  const archiveItems = useSelector(state => state.archive.items);

  const grandTotal = useMemo(() => {
    return archiveItems.reduce(
      (sum, it) => sum + Number(it.Qty || 0) * Number(it.Rate || 0),
      0,
    );
  }, [archiveItems]);

  const updateQty = (ItemCode, value) => {
    let cleaned = value.replace(/[^0-9]/g, '');
    if (cleaned === '') cleaned = '0';
    dispatch(updateArchiveQty({ ItemCode, Qty: cleaned }));
  };

  const addAllToCart = async () => {
    const validItems = archiveItems.filter(it => Number(it.Qty) > 0);

    if (validItems.length === 0) {
      Alert.alert('No Items', 'Please add quantity first');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('jwt_token');
      const agentCode = await AsyncStorage.getItem('saved_agent_code');
      let deptCode = await AsyncStorage.getItem('deptCode');

      if (!token || !agentCode) {
        Alert.alert('Session expired', 'Please login again.');
        return;
      }

      if (!deptCode) {
        console.log('Fetching DeptCode...');

        const response = await axios.post(
          `${BASE_URL}/api/data/filter?collection=SalesRateChart`,
          { AgentCode: agentCode },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );

        console.log('API Response:', response.data);

        const firstRow = response.data?.data?.[0] || response.data?.[0];

        deptCode = firstRow?.DeptCode;

        if (!deptCode) {
          Alert.alert('Error', 'Department code not found from API.');
          return;
        }

        await AsyncStorage.setItem('deptCode', String(deptCode));

        console.log('DeptCode Saved:', deptCode);
      }

      validItems.forEach(it => {
        dispatch(
          addToCart({
            ItemCode: it.ItemCode,
            ItemNameEnglish: it.ItemNameEnglish,
            Qty: Number(it.Qty),
            Rate: it.Rate || 0,
            deptCode:
              it.DeptCode ??
              it.deptCode ??
              getDeptCodeFromCategory(
                it.CatCode || it.ItemCategoryCode,
                it.ItemNameEnglish,
              ),
          }),
        );
      });

      dispatch(clearArchive());

      navigation.replace('AddToCartScreen', {
        agentCode,
        deptCode,
      });
    } catch (error) {
      console.log('Error:', error.response?.data || error);
      Alert.alert('Error', 'Something went wrong.');
    }
  };

  const renderItem = ({ item }) => {
    const qty = Number(item.Qty) || 0;
    const total = qty * (item.Rate || 0);

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={2}>
            {item.ItemNameEnglish}
          </Text>

          <TouchableOpacity
            onPress={() => dispatch(removeFromArchive(item.ItemCode))}
          >
            <Ionicons name="trash-outline" size={22} color="#000" />
          </TouchableOpacity>
        </View>

        <View style={styles.rateRow}>
          <Text style={styles.agentRate}>
            Agent Rate: ₹{Number(item.Rate || 0).toFixed(2)}
          </Text>

          <Text style={styles.gstRate}>
            {' | '}Gst Rate: ₹{Number(item.Rate || 0).toFixed(2)}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <TextInput
            value={String(item.Qty)}
            keyboardType="numeric"
            onChangeText={val => updateQty(item.ItemCode, val)}
            style={styles.qtyInput}
          />

          <Text style={styles.total}>₹{total.toFixed(2)}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {archiveItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={70} color="#ccc" />
          <Text style={styles.emptyText}>No items in preview</Text>
        </View>
      ) : (
        <FlatList
          data={archiveItems}
          keyExtractor={it => it.ItemCode.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 160 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {archiveItems.length > 0 && (
        <View style={styles.bottomBar}>
          <View style={styles.totalSection}>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.grandTotal}>₹{grandTotal.toFixed(2)}</Text>
          </View>

          <TouchableOpacity style={styles.addBtn} onPress={addAllToCart}>
            <Text style={styles.btnText}>Add All To Cart</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EAF2FB',
    paddingHorizontal: 16,
    marginTop: 50,
  },

  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 18,
    marginTop: 14,
    elevation: 4,
  },

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  name: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    color: '#333',
  },

  rateRow: {
    flexDirection: 'row',
    marginTop: 6,
  },

  agentRate: {
    color: '#007AFF',
    fontWeight: '600',
    fontSize: 13,
  },

  gstRate: {
    color: '#007AFF',
    fontWeight: '600',
    fontSize: 13,
  },

  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },

  qtyInput: {
    width: 90,
    height: 46,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
  },

  total: {
    fontWeight: '800',
    fontSize: 16,
    color: '#007AFF',
  },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#ddd',
  },

  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  totalLabel: {
    fontSize: 15,
    color: '#555',
  },

  grandTotal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#007AFF',
  },

  addBtn: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },

  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyText: {
    marginTop: 12,
    fontSize: 15,
    color: '#999',
  },
});
