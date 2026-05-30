import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  TextInput,
  Alert,
  StatusBar,
  Image,
  SafeAreaView,
  Modal,
  ScrollView,
} from 'react-native';

import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import { addToCart, clearCart } from '../../redux/cartSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { BASE_URL } from '@env';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getDeptCodeFromCategory,
  getDeptCodeFromItem,
} from '../utils/dashboardUtils';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const wp = p => (SCREEN_WIDTH * p) / 100;
const hp = p => (SCREEN_HEIGHT * p) / 100;
const scaleFont = size => (SCREEN_WIDTH / 375) * size;

const headerBackgroundColor = '#4A90E2';
const footerHeight = hp(8);

const CategoryTemplatesScreen = ({ route }) => {
  const {
    templates = [],  
    templateName = 'Templates',
    templateType = null,   
    deptCode,
  } = route.params || {}; 
  const navigation = useNavigation(); 
  const dispatch = useDispatch();     
  const insets = useSafeAreaInsets();
  const [agentCode, setAgentCode] = useState(null);
  const [jwtToken, setJwtToken] = useState(null);
  const [agentType, setAgentType] = useState(null);
  const [entryNo, setEntryNo] = useState(null);
  const [uniqueItems, setUniqueItems] = useState([]);
  const [items, setItems] = useState([]);
  const [notFoundItemsToShow, setNotFoundItemsToShow] = useState([]);
  const [showNotFoundModal, setShowNotFoundModal] = useState(false);
  const alertShownRef = useRef(false);

  useEffect(() => {
    const flattened = templates.flatMap(t => { 
      if (!Array.isArray(t.items)) return [];

      return t.items.map(it => {
        const explicitDept = Number(it.deptCode ?? it.DeptCode ?? 0) || 0;

        if (explicitDept && [3, 6, 8, 16].includes(explicitDept)) { 
          return {
            ...it,
            templateId: t._id,
            templateName: t.templateName, 
            templateType: t.templateType,  
            deptCode: explicitDept,
          };
        }

        const categoryDept = getDeptCodeFromCategory(
          it.CatCode || it.ItemCategoryCode,
          it.ItemNameEnglish || it.ItemName,
        );

        const fallbackDept = Number(t.deptCode ?? deptCode ?? 0) || 0;          
 
        return {
          ...it,
          templateId: t._id,
          templateName: t.templateName,
          templateType: t.templateType,
          deptCode:
            categoryDept && [3, 6, 8, 16].includes(categoryDept) 
              ? categoryDept
              : fallbackDept || 3,
        };
      });
    });

    const uniqueMap = new Map();
    flattened.forEach(it => {
      const key = it.itemCode || it.ItemCode || it.id || it._id;
      if (!uniqueMap.has(key)) uniqueMap.set(key, it);
    });

    const uniques = Array.from(uniqueMap.values());
    setUniqueItems(uniques);
    setNotFoundItemsToShow([]);
    alertShownRef.current = false;
  }, [templates, deptCode]);

  useEffect(() => {
    const loadSession = async () => {
      const agent =
        (await AsyncStorage.getItem('saved_agent_code')) ||
        (await AsyncStorage.getItem('agentCode'));

      const token = await AsyncStorage.getItem('jwt_token');
      const agentTypeStored = await AsyncStorage.getItem('agentType');
      const entryNoStored = await AsyncStorage.getItem('entryNo');

      setAgentCode(agent);
      setJwtToken(token);
      setAgentType(agentTypeStored ? Number(agentTypeStored) : null);
      setEntryNo(entryNoStored ? Number(entryNoStored) : null);
    };

    loadSession();
  }, []);

  const hydrateItems = useCallback(list => {                      
    return list.map(it => ({
      ...it,
      quantity: it.quantity || 1,
      price: it.price || 0,
      selected: true,
      total: (it.price || 0) * (it.quantity || 1),
    }));
  }, []);

  useEffect(() => {
    if (!uniqueItems.length) {
      setItems([]);
      return;
    }

    if (!jwtToken) {
      setItems(hydrateItems(uniqueItems));
      return;
    } 

    validateItems();
  }, [uniqueItems, jwtToken, agentType, entryNo, validateItems, hydrateItems]);

  const validateItems = useCallback(async () => {
    const promises = uniqueItems.map(async item => {
      const itemCode =
        item.itemCode ||
        item.ItemCode ||
        item.id ||
        item._id ||
        (item.itemNameEnglish && item.itemNameEnglish.toString());

      if (!itemCode) {
        return item;
      }

      const params = { ItemCode: itemCode }; 
      if (agentType !== null && agentType !== undefined)
        params.agentType = Number(agentType);
      if (entryNo !== null && entryNo !== undefined)
        params.entryNo = Number(entryNo);

      try {
        const res = await axios.get(`${BASE_URL}/api/items/search`, {
          params,
          headers: {
            Authorization: `Bearer ${jwtToken}`,
            'Content-Type': 'application/json',
          },
        });

        return res.data && res.data.data && res.data.data.length > 0
          ? { ...item, found: true }
          : { ...item, found: false };
      } catch (e) {           
        console.log('Validation error for item:', itemCode, e.message);    
        return { ...item, found: false };
      }            
    });

    const results = await Promise.all(promises);
    const notFoundItems = results.filter(item => !item.found);
    const validatedItems = results.filter(item => item.found);

    console.log('🔍 Validation complete:', {
      total: results.length,
      notFound: notFoundItems.length,
      notFoundNames: notFoundItems.map(i => i.itemNameEnglish || i.itemName),
    });

    setNotFoundItemsToShow(notFoundItems);
    setItems(hydrateItems(validatedItems));
  }, [uniqueItems, jwtToken, agentType, entryNo, hydrateItems]);

  useEffect(() => {
    if (notFoundItemsToShow.length > 0 && !alertShownRef.current) {
      alertShownRef.current = true;
      setShowNotFoundModal(true);
    }
  }, [notFoundItemsToShow]);

  const updateItemQuantityAPI = async (itemsArray, templateId) => {
    try {
      const payload = itemsArray.map(i => ({
        itemCode: Number(i.itemCode),
        quantity: Number(i.quantity),
      }));

      await axios.put(
        `${BASE_URL}/api/templates/${templateId}/items/quantity`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      console.log('Quantity Updated:', payload);
    } catch (err) {
      console.log('Quantity Update Error:', err?.response?.data || err.message);
    }
  };
  const deleteTemplateItemsAPI = async (itemCodes, templateId) => {
    try {
      const normalizedCodes = itemCodes
        .map(code => String(code).trim())
        .filter(code => code);

      const payload = {
        itemCodes: normalizedCodes,
      };

      console.log('DELETE PAYLOAD:', payload);
      console.log('Template ID:', templateId);

      await axios.delete(`${BASE_URL}/api/templates/${templateId}/items`, {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
          'Content-Type': 'application/json',
        },
        data: payload,
      });

      console.log('Items deleted successfully');
    } catch (err) {
      console.log('Delete error:', err?.response?.data || err.message);
      throw err;
    }
  };
  const handleQuantityChange = (index, value) => {
    let qty = parseInt(value, 10);
    if (isNaN(qty) || qty < 0) qty = 0;

    const item = items[index];

    // Update UI first
    setItems(prev =>
      prev.map((it, i) =>
        i === index
          ? {
              ...it,
              quantity: qty,
              total: qty * it.price,
            }
          : it,
      ),
    );

    updateItemQuantityAPI(
      [
        {
          itemCode: item.itemCode,
          quantity: qty,
        },
      ],
      item.templateId,
    );
  };
  const toggleSelect = index => {
    setItems(prev =>
      prev.map((it, i) =>
        i === index ? { ...it, selected: !it.selected } : it,
      ),
    );
  };

  const grandTotal = items.reduce(
    (sum, it) => sum + (it.selected ? it.total : 0),
    0,
  );

  const handleBuyNow = () => {
    const selected = items.filter(it => it.selected);

    if (!selected.length) {
      Alert.alert('Select Items', 'Please select at least one item.');
      return;
    }

    dispatch(clearCart());

    selected.forEach(it => {
      console.log('🟡 RAW ITEM (before addToCart):', it);
      console.log('🟡 RAW templateId:', it?.templateId);

      dispatch(
        addToCart({
          ItemNameEnglish: it.itemNameEnglish || it.itemName,
          ItemNameMarathi:
            it.itemNameMarathi ||
            it.MarathiName ||
            it.itemName_mr ||
            it.mrName ||
            it.localName ||
            it.itemNameLocal ||
            it.itemName,
          ItemCode: it.itemCode || it.id || it._id,

          Qty: Number(it.quantity),
          Rate: Number(it.price),

          fromTemplate: true,
          templateId: it.templateId || null,
          deptCode:
            it.DeptCode ??
            it.deptCode ??
            getDeptCodeFromCategory(
              it.CatCode || it.ItemCategoryCode,
              it.itemNameEnglish || it.itemName,
            ),
        }),
      );

      console.log('🟢 SENT TO CART → templateId:', it?.templateId || null);
    });
    navigation.navigate('AddToCartScreen', {
      deptCode: deptCode,
    });
  };
  const getTemplateId = () => {
    return (
      templates?.[0]?._id ||
      items?.[0]?.templateId ||
      route?.params?.templateId ||
      null
    );
  };

  const handleDeleteNotFoundItem = async item => {
    const templateId = getTemplateId();
    if (!templateId) {
      Alert.alert(
        'Error',
        'Template ID missing. Please refresh and try again.',
      );
      return;
    }

    const itemCode =
      item.itemCode ||
      item.ItemCode ||
      item.id ||
      item._id ||
      item.ItemCode?.toString();

    if (!itemCode) {
      Alert.alert('Error', 'Item code is missing for deletion.');
      return;
    }

    try {
      await deleteTemplateItemsAPI([itemCode], templateId);
      setNotFoundItemsToShow(prev =>
        prev.filter(
          i =>
            (i.itemCode || i.ItemCode || i.id || i._id) !==
            (item.itemCode || item.ItemCode || item.id || item._id),
        ),
      );
      setItems(prev =>
        prev.filter(
          i =>
            (i.itemCode || i.ItemCode || i.id || i._id) !==
            (item.itemCode || item.ItemCode || item.id || item._id),
        ),
      );
      Alert.alert('Success', 'Item deleted successfully.');
    } catch (e) {
      Alert.alert('Error', 'Failed to delete item. Please try again.');
      console.log('Delete not found item error:', e);
    }
  };

  const deleteItem = async index => {
    const item = items[index];
    const templateId = getTemplateId();

    if (!item || !templateId) {
      Alert.alert(
        'Error',
        'Unable to determine template ID. Please reopen the template.',
      );
      return;
    }

    const itemCodeToDelete =
      item.itemCode ||
      item.id ||
      item._id ||
      item.ItemCode ||
      item.ItemCode?.toString() ||
      item?.itemCode?.toString();

    if (!itemCodeToDelete) {
      Alert.alert('Error', 'Unable to determine itemCode for delete.');
      return;
    }

    // Optimistically remove from UI
    setItems(prev => prev.filter((_, i) => i !== index));

    try {
      await deleteTemplateItemsAPI([itemCodeToDelete], templateId);
    } catch (err) {
      // restore on failure
      setItems(prev => {
        const restored = [...prev];
        restored.splice(index, 0, item);
        return restored;
      });

      const errorMessage =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message ||
        'Failed to delete item. Please try again.';

      Alert.alert('Error', errorMessage);
    }
  };

  /* =========================
   SAVE TEMPLATE
========================= */

  const handleSaveTemplate = async () => {
    try {
      if (!items?.length) {
        Alert.alert('Error', 'Template not found');
        return;
      }

      if (!jwtToken) {
        Alert.alert(
          'Authentication Error',
          'Missing token. Please login again.',
        );
        return;
      }

      const templateId = items?.[0]?.templateId;
      if (!templateId) {
        Alert.alert(
          'Template Error',
          'Template ID is missing. Please reopen the template and try again.',
        );
        return;
      }

      const filteredItems = items.filter(i => i.selected && i.quantity > 0);
      if (!filteredItems.length) {
        Alert.alert('Select Items', 'Please select at least one item to save.');
        return;
      }

      const finalTemplateId =
        templateType && templates[0]?._id
          ? templates[0]._id
          : items?.[0]?.templateId;

      const normalizeTemplateType = t => {
        const val = String(t || '')
          .trim()
          .toLowerCase();
        if (!val) return 'template';
        if (val.includes('add')) return 'add on';
        return 'template';
      };

      const finalTemplateName = templateName || items?.[0]?.templateName || '';
      const finalTemplateType = normalizeTemplateType(
        templateType || items?.[0]?.templateType,
      );

      const payload = {
        agentCode: Number(agentCode) || 0,
        deptCode: Number(deptCode) || 0,
        templateName: finalTemplateName,
        templateType: finalTemplateType,
        items: filteredItems.map(i => {
          const itemName = i.itemNameEnglish || i.itemName || '';
          const resolvedDeptCode =
            Number(i.deptCode || i.DeptCode || i.department || i.dept) ||
            getDeptCodeFromItem(
              i,
              i.CatCode || i.ItemCategoryCode,
              i.itemNameEnglish || i.itemName,
            ) ||
            Number(deptCode) ||
            0;

          return {
            itemCode: i.itemCode || i.id || i._id,
            itemName,
            itemNameEnglish: i.itemNameEnglish || i.itemName || itemName,
            itemNameMarathi: i.itemNameMarathi,
            quantity: i.quantity,
            price: i.price,
            deptCode: resolvedDeptCode,
          };
        }),
        itemInfo: filteredItems.map(i => {
          const itemName = i.itemNameEnglish || i.itemName || '';
          return {
            itemCode: i.itemCode || i.id || i._id,
            itemName,
            itemNameEnglish: i.itemNameEnglish || i.itemName || itemName,
            itemNameMarathi: i.itemNameMarathi,
            quantity: i.quantity,
            price: i.price,
            deptCode: Number(i.deptCode) || Number(deptCode) || 0,
          };
        }),
      };

      console.log('UPDATE TEMPLATE:', payload);

      const authHeader = {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
          'Content-Type': 'application/json',
        },
      };

      const endpointId =
        templates?.[0]?._id || items?.[0]?.templateId || templateId;

      if (!endpointId) {
        Alert.alert(
          'Template Error',
          'Unable to find template ID for update. Please reopen the template.',
        );
        return;
      }

      const response = await axios.put(
        `${BASE_URL}/api/templates/${endpointId}`,
        payload,
        authHeader,
      );

      console.log('Template Updated Successfully:', response.data);
      Alert.alert('Success', 'Template updated successfully');
    } catch (err) {
      const serverError = err?.response?.data;
      console.log('Template Update Error:', serverError || err.message);

      Alert.alert(
        'Template Error',
        serverError?.message ||
          (typeof serverError === 'string'
            ? serverError
            : 'Template update failed'),
      );
    }
  };
  const renderItem = ({ item, index }) => {
    const marathiName =
      item.itemNameMarathi ||
      item.MarathiName ||
      item.itemName_mr ||
      item.mrName ||
      item.localName ||
      item.itemNameLocal ||
      null;

    return (
      <View style={styles.itemCard}>
        <View style={styles.itemRow}>
          <TouchableOpacity
            onPress={() => toggleSelect(index)}
            style={[
              styles.checkboxBox,
              item.selected && styles.checkboxChecked,
            ]}
          >
            {item.selected && (
              <Ionicons name="checkmark" size={scaleFont(17)} color="#fff" />
            )}
          </TouchableOpacity>

          <View style={{ flex: 1, marginLeft: wp(4) }}>
            {/* NAME + DELETE ICON ROW */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, { fontSize: scaleFont(15) }]}>
                  {item.itemNameEnglish || item.itemName}
                </Text>

                {marathiName && (
                  <Text style={styles.itemNameMarathi}>{marathiName}</Text>
                )}
              </View>

              {/* DELETE ICON */}
              <TouchableOpacity
                onPress={() => {
                  Alert.alert(
                    'Delete Item',
                    'Are you sure you want to delete this item?',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => deleteItem(index),
                      },
                    ],
                    { cancelable: true },
                  );
                }}
              >
                <Ionicons name="trash-outline" size={22} color="#000" />
              </TouchableOpacity>
            </View>

            <View style={styles.rowBetween}>
              <View style={styles.qtyRow}>
                <Text style={styles.itemDetail}>Qty:</Text>

                <TextInput
                  style={styles.qtyInput}
                  value={String(item.quantity)}
                  onChangeText={text => handleQuantityChange(index, text)}
                  keyboardType="numeric"
                />
              </View>

              <Text style={styles.itemPrice}>₹{item.price.toFixed(2)}</Text>
            </View>

            <Text style={styles.totalText}>
              Total: ₹{item.total.toFixed(2)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar
        backgroundColor={headerBackgroundColor}
        barStyle="light-content"
      />

      <View style={styles.headerContainer}>
        <View style={styles.headerRow}>
          <Image source={require('../Images/logoto.png')} style={styles.logo} />
          <Text style={styles.storeName}>Yalgud</Text>
          <View style={{ width: wp(10) }} />
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={it => (it.itemCode || it._id).toString()}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingBottom: footerHeight + hp(12),
        }}
      />

      <View
        style={[
          styles.bottomBar,
          {
            bottom: footerHeight + insets.bottom,
          },
        ]}
      >
        <View style={styles.bottomRow}>
          <View>
            <Text style={styles.totalLabel}>Selected Total:</Text>
            <Text style={styles.totalValue}>₹{grandTotal.toFixed(2)}</Text>
          </View>

          <View style={{ flexDirection: 'row' }}>
            <TouchableOpacity
              style={[
                styles.buyNowBtn,
                { marginRight: 10, backgroundColor: '#34C759' },
              ]}
              onPress={handleSaveTemplate}
            >
              <Text style={styles.btnText}>Save Template</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.buyNowBtn} onPress={handleBuyNow}>
              <Text style={styles.btnText}>Buy Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, 6),
          },
        ]}
      >
        {[
          { name: 'Home', icon: 'home', screen: 'home' },
          { name: 'History', icon: 'time', screen: 'HistoryScreen' },

          // 🔍 NEW QUICK SEARCH ICON
          { name: 'Quick Search', icon: 'search', screen: 'SearchItemsScreen' },

          { name: 'Template', icon: 'albums', screen: 'TemplateScreen' },
          { name: 'Profile', icon: 'person', screen: 'ProfileScreen' },
        ].map(({ name, icon, screen }) => (
          <TouchableOpacity
            key={name}
            style={styles.navButton}
            onPress={() => navigation.navigate(screen)}
          >
            <Ionicons name={icon} size={scaleFont(20)} color="#fff" />
            <Text style={styles.navText}>{name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Modal
        visible={showNotFoundModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNotFoundModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>
              हा आयटम कंपनीकडून बंद करण्यात आला आहे.
            </Text>
            {/* <Text style={styles.modalSubtitle}>
             हा आयटम सध्या उपलब्ध नाही. लवकरच उपलब्ध होईल.
            </Text> */}
            <ScrollView style={styles.modalTable}>
              <View style={styles.tableHeader}>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>
                  आयटम
                </Text>
              </View>
              {notFoundItemsToShow.map((item, idx) => (
                <View key={idx} style={styles.tableRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tableCell}>
                      {item.itemNameEnglish || item.itemName || 'Unknown'}
                    </Text>
                    {/* <Text style={styles.unavailableText}>
                      हे आयटम आता उपलब्ध नाही. तुम्ही तयार केलेल्या टेम्पलेटमधून
                      हटवू शकता.
                    </Text> */}
                  </View>

                  <Text style={styles.tableCell}>{item.quantity || 1}</Text>

                  <TouchableOpacity
                    style={styles.tableDeleteBtn}
                    onPress={() =>
                      Alert.alert(
                        'तपासा',
                        'हा आयटम तुमच्या टेम्पलेटमधून काढून टाकू इच्छिता?',
                        [
                          { text: 'रद्द करा', style: 'cancel' },
                          {
                            text: 'हटवा',
                            style: 'destructive',
                            onPress: () => handleDeleteNotFoundItem(item),
                          },
                        ],
                        { cancelable: true },
                      )
                    }
                  >
                    <Ionicons name="trash-outline" size={18} color="#000" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowNotFoundModal(false)}
            >
              <Text style={styles.modalButtonText}>ठीक आहे</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default CategoryTemplatesScreen;

/* =========================
   STYLES (UNCHANGED)
========================== */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#EAF4FF' },
  headerContainer: {
    backgroundColor: headerBackgroundColor,
    paddingVertical: hp(3),
    paddingHorizontal: wp(6),
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  logo: { width: wp(10), height: wp(10), resizeMode: 'contain', marginTop: 20 },
  storeName: {
    color: '#fff',
    fontWeight: '700',
    fontSize: scaleFont(20),
    marginTop: 20,
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: wp(3),
    marginHorizontal: wp(5),
    marginVertical: hp(1),
  },
  itemRow: { flexDirection: 'row' },
  checkboxBox: {
    width: wp(6),
    height: wp(6),
    borderWidth: 2,
    borderRadius: 6,
    borderColor: '#555',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: { backgroundColor: '#4A90E2', borderColor: '#4A90E2' },
  itemName: { fontWeight: '600', color: '#333' },
  itemNameMarathi: { color: '#666', marginTop: hp(0.3) },
  qtyRow: { flexDirection: 'row', alignItems: 'center' },
  qtyInput: {
    minWidth: wp(24),
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: 10,
    textAlign: 'center',
    marginLeft: wp(2),
  },
  itemPrice: { fontWeight: '700', color: '#007AFF' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  totalText: { marginTop: hp(1), fontWeight: '700', color: '#4A90E2' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalContainer: {
    width: '100%',
    maxHeight: '75%',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    elevation: 10,
  },
  modalTitle: {
    fontWeight: '700',
    fontSize: scaleFont(17),
    marginBottom: 8,
    color: '#2A2A2A',
  },
  modalSubtitle: {
    color: '#555',
    marginBottom: 12,
    fontSize: scaleFont(14),
  },
  modalTable: {
    marginBottom: 14,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: '#ccc',
    paddingBottom: 8,
    marginBottom: 6,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: '#f2f2f2',
  },
  tableCell: {
    flex: 1,
    color: '#333',
    fontSize: scaleFont(14),
  },
  tableHeaderText: {
    fontWeight: '700',
    color: '#1a73e8',
  },
  modalButton: {
    backgroundColor: '#1a73e8',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: scaleFont(16),
    fontWeight: '700',
  },
  tableDeleteBtn: {
    minWidth: wp(16),
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unavailableText: {
    color: '#9e9e9e',
    marginTop: 2,
    fontSize: scaleFont(12),
  },
  tableDeleteText: {
    color: '#fff',
    fontSize: scaleFont(12),
    fontWeight: '700',
  },

  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingVertical: hp(1.8),
    paddingHorizontal: wp(4),
    borderTopWidth: 1,
    borderColor: '#ddd',
    elevation: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: { color: '#444', fontWeight: '600' },
  totalValue: { color: '#007AFF', fontWeight: '800', fontSize: scaleFont(18) },
  buyNowBtn: {
    backgroundColor: '#2380FB',
    paddingHorizontal: wp(7),
    paddingVertical: hp(1.4),
    borderRadius: 12,
    elevation: 3,
  },
  btnText: { color: '#fff', fontWeight: '700' },
  footer: {
    position: 'absolute',
    bottom: 0,
    width: SCREEN_WIDTH,
    backgroundColor: '#2380FB',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 6,
  },
  navButton: { alignItems: 'center' },
  navText: { color: '#fff', fontWeight: '700', fontSize: scaleFont(11) },
});
