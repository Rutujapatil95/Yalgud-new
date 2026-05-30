import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Alert,
  ScrollView,
  Linking,
} from 'react-native';

import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { launchImageLibrary } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { BASE_URL } from '@env';

/* ================= CONSTANTS ================= */
const PROFILE_IMAGE_KEY = 'PROFILE_IMAGE_URI';

/* ================= UPI DETAILS (NO PAYMENT) ================= */
const UPI_ID = 'mswipe.1400170822001376@kotak';
const PAYEE_NAME = 'MSwipe';
const CURRENCY = 'INR';

/* ================= UPI APPS ================= */
const UPI_APPS = [
  {
    name: 'PhonePe',
    icon: require('../Images/phonepay.png'),
    package: 'com.phonepe.app',
  },
  {
    name: 'GPay',
    icon: require('../Images/gpay.png'),
    package: 'com.google.android.apps.nbu.paisa.user',
  },
  {
    name: 'Paytm',
    icon: require('../Images/paytm.png'),
    package: 'net.one97.paytm',
  },
  {
    name: 'Amazon',
    icon: require('../Images/amazon.png'),
    package: 'in.amazon.mShop.android.shopping',
  },
];

const { width, height } = Dimensions.get('window');
const wp = p => (width * p) / 100;
const hp = p => (height * p) / 100;
const scaleFont = size => (width / 375) * size;

/* ================= SCREEN ================= */
const ProfileScreen = () => {
  const navigation = useNavigation();

  const [agentData, setAgentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileImage, setProfileImage] = useState(null);
  const [agentCode, setAgentCode] = useState('');
  const [agentType, setAgentType] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');

  useEffect(() => {
    loadStoredData();
  }, []);

  const loadStoredData = async () => {
    const token = await AsyncStorage.getItem('jwt_token');
    if (!token) {
      navigation.replace('LoginScreen');
      return;
    }

    const code =
      (await AsyncStorage.getItem('saved_agent_code')) ||
      (await AsyncStorage.getItem('agentCode'));

    if (code) {
      setAgentCode(code);
      fetchAgentData(code);
    }

    const img = await AsyncStorage.getItem(PROFILE_IMAGE_KEY);
    if (img) setProfileImage(img);

    setAgentType(await AsyncStorage.getItem('AgentType'));

    // ✅ LOAD PHONE + MOBILE
    const savedPhone = await AsyncStorage.getItem('Phone');
    const savedMobileNo = await AsyncStorage.getItem('MobileNo');

    setPhone(savedPhone);
    setWhatsappNumber(savedMobileNo);
  };

  const fetchAgentData = async code => {
    try {
      const token = await AsyncStorage.getItem('jwt_token');
      const res = await axios.get(`${BASE_URL}/api/agent/${code}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) setAgentData(res.data.data);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const selectProfileImage = async () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.7 }, async res => {
      if (!res?.assets?.length) return;
      const uri = res.assets[0].uri;
      setProfileImage(uri);
      await AsyncStorage.setItem(PROFILE_IMAGE_KEY, uri);
    });
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        onPress: async () => {
          await AsyncStorage.clear();
          navigation.reset({ index: 0, routes: [{ name: 'LoginScreen' }] });
        },
      },
    ]);
  };

  /* ================= SAFE UPI OPEN (NO MONEY) ================= */
  const openUpiApp = async app => {
    const transactionRef = `REF${Date.now()}`;

    const params =
      `pa=${UPI_ID}` +
      `&pn=${encodeURIComponent(PAYEE_NAME)}` +
      `&cu=${CURRENCY}` +
      `&tr=${transactionRef}`;

    const intentUrl =
      `intent://pay?${params}` +
      `#Intent;scheme=upi;package=${app.package};end`;

    const genericUrl = `upi://pay?${params}`;

    try {
      await Linking.openURL(intentUrl);
    } catch {
      try {
        await Linking.openURL(genericUrl);
      } catch {
        Alert.alert('UPI Not Available', 'No UPI app found on this device.');
      }
    }
  };

  let agentTypeSentence = 'Recognized Yalgud Partner';
  if (agentType === '0') agentTypeSentence = 'Agent Type Retailer';
  if (agentType === '1') agentTypeSentence = 'Agent Type Wholesaler';

  if (loading || !agentData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>My Profile</Text>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <TouchableOpacity
            onPress={selectProfileImage}
            style={styles.profileImageWrapper}
          >
            {profileImage ? (
              <Image
                source={{ uri: profileImage }}
                style={styles.profileImage}
              />
            ) : (
              <Ionicons name="person-outline" size={64} color="#9aa6b2" />
            )}
            <View style={styles.cameraIcon}>
              <Ionicons name="camera" size={16} color="#fff" />
            </View>
          </TouchableOpacity>

          <Text style={styles.name} numberOfLines={2} ellipsizeMode="tail">
            {agentData.AgentName}
          </Text>
          <Text style={styles.subText}>{agentTypeSentence}</Text>
          <Text style={styles.subText}>Code: {agentCode}</Text>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Agent Information</Text>

          <InfoRow label="Agent Code" value={agentData.AgentCode} />
          <InfoBlock label="Agent Name" value={agentData.AgentName} />

          {/* ✅ PHONE NUMBER */}
          <InfoRow label="Phone" value={phone} />

          {/* ✅ WHATSAPP NUMBER */}
          <InfoRow label="WhatsApp" value={whatsappNumber} />

          <InfoRow label="Route Name" value={agentData.RouteName} />
          <InfoRow label="Vehicle No" value={agentData.VehichleNo} />
          <InfoRow label="Sales Route Code" value={agentData.SalesRouteCode} />
        </View>

        <TouchableOpacity
          style={styles.buyNowButton}
          onPress={() => setShowPayment(!showPayment)}
        >
          <Ionicons name="wallet-outline" size={18} color="#fff" />
          <Text style={styles.buyNowText}>
            {showPayment ? 'Hide UPI' : 'Open UPI'}
          </Text>
        </TouchableOpacity>

        {showPayment && (
          <View style={styles.paymentCard}>
            <Image
              source={require('../Images/scanner.jpeg')}
              style={styles.qr}
            />
            <Text style={styles.upiText}>Open any UPI app</Text>

            <View style={styles.upiGrid}>
              {UPI_APPS.map(app => (
                <TouchableOpacity
                  key={app.name}
                  style={styles.upiItem}
                  onPress={() => openUpiApp(app)}
                >
                  <Image source={app.icon} style={styles.upiIcon} />
                  <Text style={styles.upiLabel}>{app.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color="#fff" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <View style={{ height: hp(6) }} />
      </ScrollView>
    </View>
  );
};

/* ================= SMALL COMPONENTS ================= */
const InfoRow = ({ label, value }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>

    <Text style={styles.detailValue} numberOfLines={2} ellipsizeMode="tail">
      {value || 'N/A'}
    </Text>
  </View>
);

const InfoBlock = ({ label, value }) => (
  <View style={styles.detailBlock}>
    <Text style={styles.detailLabel}>{label}</Text>

    <Text style={styles.detailBlockValue}>{value || 'N/A'}</Text>
  </View>
);

export default ProfileScreen;

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC', paddingTop: hp(4) },
  headerTitle: {
    textAlign: 'center',
    fontSize: scaleFont(22),
    fontWeight: '700',
    marginTop: hp(2),
  },
  profileCard: {
    backgroundColor: '#fff',
    marginHorizontal: wp(5),
    borderRadius: wp(4),
    alignItems: 'center',
    paddingVertical: hp(3.5),
    elevation: 3,
    marginTop: hp(2),
  },
  profileImageWrapper: {
    width: wp(28),
    height: wp(28),
    borderRadius: wp(14),
    backgroundColor: '#eef2f5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: wp(14),
  },

  name: {
    fontSize: scaleFont(17),
    fontWeight: '700',
    marginTop: hp(1),
    textAlign: 'center',
    paddingHorizontal: wp(4),
  },

  subText: {
    fontSize: scaleFont(13),
    color: '#444',
    textAlign: 'center',
    marginTop: 4,
  },
  detailsCard: {
    backgroundColor: '#fff',
    marginHorizontal: wp(5),
    marginTop: hp(2),
    borderRadius: wp(4),
    padding: wp(4),
    elevation: 2,
  },
  sectionTitle: {
    fontSize: scaleFont(16),
    fontWeight: '700',
    marginBottom: hp(1),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: hp(1.2),
    borderBottomWidth: 1,
    borderColor: '#ECF0F1',
  },

  detailLabel: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#444',
    flex: 0.45,
  },

  detailValue: {
    fontSize: scaleFont(14),
    color: '#555',
    flex: 0.55,
    textAlign: 'right',
    flexWrap: 'wrap',
  },

  detailBlock: {
    paddingVertical: hp(1.2),
    borderBottomWidth: 1,
    borderColor: '#ECF0F1',
  },

  detailBlockValue: {
    marginTop: hp(0.5),
    fontSize: scaleFont(14),
    color: '#555',
    flexWrap: 'wrap',
  },
  buyNowButton: {
    flexDirection: 'row',
    backgroundColor: '#1BA94C',
    marginHorizontal: wp(15),
    marginTop: hp(3),
    paddingVertical: hp(1.8),
    borderRadius: wp(8),
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  buyNowText: {
    color: '#fff',
    fontWeight: '700',
    marginLeft: wp(2),
    fontSize: 16,
  },
  paymentCard: {
    backgroundColor: '#fff',
    marginHorizontal: wp(5),
    marginTop: hp(2),
    borderRadius: wp(4),
    padding: wp(4),
    elevation: 2,
    alignItems: 'center',
  },
  qr: { width: wp(50), height: wp(50), resizeMode: 'contain' },
  upiText: { fontSize: 16, fontWeight: 'bold', color: '#333', marginTop: 10 },
  upiIdLabel: {
    textAlign: 'center',
    marginVertical: hp(0.5),
    color: '#777',
    fontSize: 12,
  },
  upiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: hp(2),
    width: '100%',
  },
  upiItem: { alignItems: 'center', width: wp(20), marginBottom: hp(1) },
  upiIcon: { width: 45, height: 45, resizeMode: 'contain' },
  upiLabel: { fontSize: 10, marginTop: 4, fontWeight: '500' },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: '#3498db',
    marginHorizontal: wp(15),
    marginTop: hp(0.5),
    paddingVertical: hp(1.8),
    borderRadius: wp(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutText: {
    color: '#fff',
    fontWeight: '700',
    marginLeft: wp(2),
    fontSize: 16,
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
