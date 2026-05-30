import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Dimensions,
  Image,
  ImageBackground,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';

import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '@env';

// const BASE_URL = 'http://192.168.1.4:8002';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width, height } = Dimensions.get('window');
const RF = size => Math.round((size * width) / 375);

export default function UserDetailsScreen({ route }) {
  const navigation = useNavigation();

  const [storeOpen, setStoreOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [agent, setAgent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [agentCode, setAgentCode] = useState(route?.params?.agentCode || null);

  const [jwtToken, setJwtToken] = useState(null);
  const [address1, setAddress1] = useState('');

  useEffect(() => {
    const loadStoredData = async () => {
      const token = await AsyncStorage.getItem('jwt_token');
      const savedAddress = await AsyncStorage.getItem('agentAddress1');
      const storedAgentData = await AsyncStorage.getItem('agentData');

      if (token) setJwtToken(token);
      if (savedAddress) setAddress1(savedAddress);

      if (!agentCode && storedAgentData) {
        try {
          const parsed = JSON.parse(storedAgentData);
          if (parsed?.AgentCode) {
            setAgentCode(parsed.AgentCode);
          }
        } catch (e) {
          console.log('Failed to parse stored agentData', e);
        }
      }

      setIsReady(true);
    };

    loadStoredData();
  }, []);

  useEffect(() => {
    if (!isReady) return;

    if (!agentCode) {
      Alert.alert('Error', 'Agent code not provided');
      setLoading(false);
      return;
    }

    if (!jwtToken) {
      setLoading(false);
      return;
    }

    const fetchAgent = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/api/agent/${agentCode}`, {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (res.data.success) {
          const data = res.data.data;
          setAgent(data);

          await AsyncStorage.setItem('agentAddress1', data.Address || '');
          setAddress1(data.Address || '');
        } else {
          Alert.alert('Error', res.data.message || 'Agent not found');
        }
      } catch (err) {
        Alert.alert('Error', 'Failed to fetch agent details.');
      } finally {
        setLoading(false);
      }
    };

    fetchAgent();
  }, [agentCode, jwtToken, isReady]);

  const toggleDropdown = key => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (key === 'store') setStoreOpen(!storeOpen);
    if (key === 'address') setAddressOpen(!addressOpen);
  };

  const handleContinue = () => {
    navigation.navigate('Offerscreen', {
      agentCode: agent?.AgentCode,
      selectedAddress: address1,
    });
  };

  if (!isReady || loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  if (!jwtToken) {
    return (
      <View style={styles.loaderContainer}>
        <Text style={{ color: '#333', fontSize: RF(16), textAlign: 'center' }}>
          Authentication missing. Please login again.
        </Text>
      </View>
    );
  }

  if (!agent) {
    return (
      <View style={styles.loaderContainer}>
        <Text style={{ color: '#333', fontSize: RF(16) }}>Agent not found</Text>
      </View>
    );
  }

  return (
    <ImageBackground
      source={require('../Images/bgimage.jpg')}
      style={styles.bgImage}
      resizeMode="cover"
    >
      <View style={styles.overlay} />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.label}>
            ID: <Text style={styles.value}>{agent.AgentCode}</Text>
          </Text>

          <Text style={styles.label}>
            Name: <Text style={styles.value}>{agent.AgentName}</Text>
          </Text>

          <Text style={styles.label}>
            Contact: <Text style={styles.value}>{agent.Mobile || 'N/A'}</Text>
          </Text>

          <Text style={styles.label}>
            Email: <Text style={styles.value}>{agent.Email || 'N/A'}</Text>
          </Text>

          {/* SHOP DETAILS */}
          <TouchableOpacity
            style={styles.dropdownHeader}
            onPress={() => toggleDropdown('store')}
            activeOpacity={0.8}
          >
            <Text style={styles.dropdownTitle}>Shop Details</Text>
            <Ionicons
              name={storeOpen ? 'chevron-up' : 'chevron-down'}
              size={RF(22)}
              color="#333"
            />
          </TouchableOpacity>

          <View style={styles.dropdownBox}>
            {storeOpen && (
              <View style={styles.dropdownInner}>
                <Text style={styles.dropdownItem}>
                  Shop Name: {agent.AgentName}
                </Text>
                <Text style={styles.dropdownItem}>
                  Route: {agent.RouteName}
                </Text>
                <Text style={styles.dropdownItem}>
                  Vehicle No: {agent.VehichleNo}
                </Text>
              </View>
            )}
          </View>

          {/* ADDRESS */}
          <TouchableOpacity
            style={styles.dropdownHeader}
            onPress={() => toggleDropdown('address')}
            activeOpacity={0.8}
          >
            <Text style={styles.dropdownTitle}>Delivery Address</Text>
            <Ionicons
              name={addressOpen ? 'chevron-up' : 'chevron-down'}
              size={RF(22)}
              color="#333"
            />
          </TouchableOpacity>

          <View style={styles.dropdownBox}>
            {addressOpen && (
              <View style={styles.dropdownInner}>
                <Text style={styles.dropdownItem}>
                  {address1 || 'No Address Available'}
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity style={styles.button} onPress={handleContinue}>
            <Text style={styles.buttonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bgImage: { flex: 1, width: '100%', height: '100%' },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },

  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 40,
  },

  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  card: {
    width: width * 0.92,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 22,
    borderRadius: 18,
    marginTop: 180,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },

  label: {
    fontSize: RF(16),
    fontWeight: '600',
    color: '#222',
    marginVertical: 4,
  },
  value: { color: '#444' },

  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    width: '100%',
    backgroundColor: '#f7f7f7',
    marginTop: 20,
    borderRadius: 12,
    paddingHorizontal: 12,
    elevation: 2,
  },

  dropdownTitle: {
    fontSize: RF(15),
    fontWeight: '700',
    color: '#222',
  },

  dropdownBox: { width: '100%', overflow: 'hidden' },

  dropdownInner: {
    backgroundColor: '#fff',
    padding: 14,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    marginTop: 6,
  },

  dropdownItem: {
    fontSize: RF(14),
    color: '#444',
    marginBottom: 6,
  },

  button: {
    backgroundColor: '#007bff',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 30,
    width: '100%',
    elevation: 3,
  },

  buttonText: {
    fontSize: RF(17),
    color: '#fff',
    fontWeight: '700',
    textAlign: 'center',
  },
});
