import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
  Image,
  Alert,
  Dimensions,
  FlatList,
  SafeAreaView,
} from 'react-native';

import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '@env';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// const BASE_URL = 'http://192.168.1.4:8002';
const { width, height } = Dimensions.get('window');

const wp = p => (width * p) / 100;
const hp = p => (height * p) / 100;

const rs = size => {
  const scale = width / 375;
  return Math.round(size * scale);
};

const rf = size => {
  const scale = width / 380;
  return Math.round(size * scale);
};

const ProductScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const flatListRef = useRef(null);

  const deptCode = route.params?.DeptCode ?? route.params?.deptCode ?? null;
  const agentCode = route.params?.AgentCode ?? route.params?.agentCode ?? null;
  const groupTitle = route.params?.GroupTitle ?? '';

  const API_URL = `${BASE_URL}/api/newcategories/by-dept/${deptCode}`;

  const [agentType, setAgentType] = useState(null);
  const [categories, setCategories] = useState([]);
  const [jwtToken, setJwtToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const insets = useSafeAreaInsets();

  const cartItems = useSelector(state => state.cart.items || []);
  const cartCount = cartItems.length;

  // 🔥 TEXT TRUNCATION
  const truncateText = (text, maxLength) => {
    if (!text) return '';
    return text.length > maxLength
      ? text.substring(0, maxLength) + '...'
      : text;
  };

  // 🔥 Load Agent Type & JWT Token
  useEffect(() => {
    const loadData = async () => {
      const type = await AsyncStorage.getItem('AgentType');
      const token = await AsyncStorage.getItem('jwt_token');
      setAgentType(type ? Number(type) : 0);
      setJwtToken(token);
    };
    loadData();
  }, []);

  useEffect(() => {
    if (!jwtToken) return;

    const loadCategories = async () => {
      setLoading(true);

      try {
        const response = await axios.get(API_URL, {
          headers: {
            'Content-Type': 'application/json',
            ...(jwtToken && { Authorization: `Bearer ${jwtToken}` }),
          },
        });

        let data = [];
        if (Array.isArray(response.data)) data = response.data;
        else if (Array.isArray(response.data.data)) data = response.data.data;
        else if (Array.isArray(response.data.categories))
          data = response.data.categories;

        data = data.filter(item => Number(item.Status) === 0);

        if (deptCode) {
          data = data.filter(cat => String(cat.DeptCode) === String(deptCode));
        }

        data.sort((a, b) => Number(a.SeqNo) - Number(b.SeqNo));   
        setCategories(data);
      } catch (err) {
        Alert.alert('Error', 'Failed to load categories.');
      } finally {
        setLoading(false);
      }
    };

    loadCategories();
  }, [deptCode, jwtToken]);

  const fixImageUrl = url => {
    if (!url) return null;
    if (url.startsWith('http')) return url;

    const SERVER_IP = BASE_URL.replace('http://', '')
      .replace('https://', '')
      .split(':')[0];

    if (url.includes('localhost')) {
      return url.replace('localhost', SERVER_IP);
    }
    return url;
  };

  const goToCategoryProducts = item => {
     console.log("ITEM CLICKED:", item);
    navigation.navigate('CategoryProductsScreen', {
      ItemCategoryCode: item.ItemCategoryCode,
      ItemCategoryNameEng: item.ItemCategoryNameEng,
      ItemCategoryName: item.ItemCategoryName,
      DeptCode: deptCode,
      AgentCode: agentCode,
    });
  };

  const ITEMS_PER_PAGE = 5;
  const totalPages = Math.ceil(categories.length / ITEMS_PER_PAGE);

  const PageRenderer = ({ index }) => {
    const start = index * ITEMS_PER_PAGE;
    const items = categories.slice(start, start + ITEMS_PER_PAGE);

    return (
      <View style={{ width, paddingHorizontal: wp(3) }}>
        {items.map(item => (
          <TouchableOpacity
            key={item.ItemCategoryCode}
            style={styles.categoryCard}
            activeOpacity={0.85}
            onPress={() => goToCategoryProducts(item)}
          >
            <View style={styles.cardInner}>
              <Image
                source={{
                  uri:
                    fixImageUrl(item.imagePath) ||
                    'https://via.placeholder.com/150',
                }}
                style={styles.cardImage}
                resizeMode="cover"
              />

              <View style={styles.cardTextArea}>
                <Text style={styles.cardCode}>{item.ItemCategoryCode}</Text>

                {/* ⭐ Truncated Names */}
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {truncateText(item.ItemCategoryNameEng, 25)}
                </Text>

                <Text style={styles.cardSubtitle} numberOfLines={1}>
                  {truncateText(item.ItemCategoryName, 18)}
                </Text>
              </View>

              {/* <Ionicons
                name="chevron-forward"
                size={rs(24)}
                color="#2380FB"
                style={styles.arrowIcon}
              /> */}
            </View>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const scrollToPage = page => {
    flatListRef.current?.scrollToOffset({
      offset: (page - 1) * width,
      animated: true,
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar backgroundColor="#2380FB" barStyle="light-content" />
        <View
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        >
          <ActivityIndicator size="large" color="#2380FB" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar backgroundColor="#2380FB" barStyle="light-content" />

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Image source={require('../Images/logoto.png')} style={styles.logo} />

          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.storeName}>Yalgud</Text>
          </View>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate('AddToCartScreen', {
                agentCode,
                deptCode,
              })
            }
          >
            <Ionicons name="cart" size={rs(26)} color="#fff" />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>
                  {cartCount > 99 ? '99+' : cartCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* TITLE */}
      <View style={styles.titleContainer}>
        <Text style={styles.pageTitle}>Categories</Text>
        <Text style={styles.pageSubtitle}>{groupTitle}</Text>
      </View>

      {/* PAGINATION + CONTENT */}
      <FlatList  
        ref={flatListRef}
        data={Array.from({ length: totalPages })}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(i, idx) => String(idx)}
        renderItem={({ index }) => <PageRenderer index={index} />}
        onMomentumScrollEnd={e => {
          const page = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentPage(page + 1);
        }}
      />

      {/* ARROWS */}
      <View style={styles.arrowRow}>
        <TouchableOpacity
          onPress={() => {
            if (currentPage > 1) {
              scrollToPage(currentPage - 1);
              setCurrentPage(currentPage - 1);
            }
          }}
        >
          <Ionicons
            name="chevron-back"
            size={rs(26)}
            color={currentPage === 1 ? '#ccc' : '#2380FB'}
          />
        </TouchableOpacity> 

        <Text style={styles.pageNumber}>
          {currentPage} / {totalPages}
        </Text>

        <TouchableOpacity
          onPress={() => {
            if (currentPage < totalPages) {
              scrollToPage(currentPage + 1);
              setCurrentPage(currentPage + 1);
            }
          }}
        >
          <Ionicons
            name="chevron-forward"
            size={rs(26)}
            color={currentPage === totalPages ? '#ccc' : '#2380FB'}
          />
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
    { tab: 'Home', icon: 'home', screen: 'home' },
    { tab: 'History', icon: 'time', screen: 'HistoryScreen' },

    // 🔍 QUICK SEARCH ADDED
    { tab: 'Quick Search', icon: 'search', screen: 'SearchItemsScreen' },

    { tab: 'Template', icon: 'albums', screen: 'TemplateScreen' },
    { tab: 'Profile', icon: 'person', screen: 'ProfileScreen' },
  ].map(({ tab, icon, screen }) => (
    <TouchableOpacity
      key={tab}
      style={styles.navButton}
      onPress={() =>
        navigation.navigate(screen, {
          agentCode,
          deptCode,
        })
      }
    >
      <Ionicons name={icon} size={rs(20)} color="#fff" />
      <Text style={styles.navText}>{tab}</Text>
    </TouchableOpacity>
  ))}
</View>


    </SafeAreaView>
  );
};

export default ProductScreen;



const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9FAFB' },

  header: {
    backgroundColor: '#2380FB',
    paddingTop: hp(5),
    paddingBottom: hp(1.5),
    paddingHorizontal: wp(4),
    elevation: 4,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  logo: {
    width: rs(46),
    height: rs(46),
    resizeMode: 'contain',
  },

  storeName: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#fff',
  },

  cartBadge: {
    position: 'absolute',
    right: -5,
    top: -5,
    backgroundColor: 'red',
    borderRadius: rs(10),
    width: rs(18),
    height: rs(18),
    justifyContent: 'center',
    alignItems: 'center',
  },

  cartBadgeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: rf(10),
  },

  titleContainer: {
    alignItems: 'center',
    marginVertical: hp(1.5),
  },

  pageTitle: {
    fontSize: rf(22),
    fontWeight: '700',
    color: '#0A2540',
  },

  pageSubtitle: {
    fontSize: rf(15),
    color: '#444',
    marginTop: hp(0.3),
  },

  categoryCard: {
    backgroundColor: '#fff',
    borderRadius: rs(14),
    padding: wp(3),
    marginVertical: hp(0.6),
    elevation: 3,
  },

  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  cardImage: {
    width: rs(70),
    height: rs(70),
    borderRadius: rs(12),
    backgroundColor: '#eee',
    marginRight: wp(4),
  },

  cardTextArea: {
    flex: 1,
    paddingLeft: rs(15),
  },

  cardTitle: {
    fontSize: rf(16),
    fontWeight: '600',
    color: '#0A2540',
    marginRight: 0,
    paddingRight: 0,
  },

  cardSubtitle: {
    marginTop: hp(0.2),
    fontSize: rf(15),
    color: '#555',
  },

  arrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: hp(1),
  },

  pageNumber: {
    fontSize: rf(16),
    fontWeight: '700',
    marginHorizontal: wp(3),
    color: '#2380FB',
  },

  footer: {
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
  fontSize: rf(11),
  color: '#fff',
  marginTop: hp(0.3),
  textAlign: 'center',
},
  arrowIcon: {
    position: 'absolute',
    right: rs(14),
    top: '50%',
    transform: [{ translateY: -rs(12) }],
  },
});
