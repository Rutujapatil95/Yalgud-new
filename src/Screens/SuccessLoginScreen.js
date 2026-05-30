import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Dimensions,
  StatusBar,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

const scale = size => (width / 375) * size;
const vScale = size => (height / 812) * size;

const SuccessLoginScreen = () => {
  const navigation = useNavigation();
  const [agentData, setAgentData] = useState(null);
  const [AgentType, setAgentType] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getData = async () => {
      try {
        const stored = await AsyncStorage.getItem('agentData');
        const storedType = await AsyncStorage.getItem('AgentType');
        console.log('Loaded from AsyncStorage - agentData:', stored);
        console.log('Loaded from AsyncStorage - AgentType:', storedType);

        if (stored) setAgentData(JSON.parse(stored));
        if (storedType) setAgentType(Number(storedType));
      } catch (e) {
        console.error('Error loading agent data:', e);
      } finally {
        setLoading(false);
      }
    };
    getData();
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator
          size="large"
          color="#007bff"
          style={{ marginTop: height * 0.45 }}
        />
      </SafeAreaView>
    );
  }

  let agentTypeSentence = 'Recognized Yalgud Partner';
  if (AgentType === 0) agentTypeSentence = 'Agent Type  Retailer';
  else if (AgentType === 1) agentTypeSentence = 'Agent Type Wholesaler';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        backgroundColor="transparent"
        barStyle="dark-content"
        translucent
      />

      <Image
        source={require('../Images/headerimage.jpg')}
        style={styles.headerImage}
        resizeMode="cover"
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ConfettiCannon count={140} origin={{ x: width / 2, y: 0 }} fadeOut />

        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>Welcome to</Text>
          <Text style={styles.familyText}>Yalgud Family</Text>

          <View style={styles.divider} />

          <Text style={styles.userWelcomeText}>
            We are happy to have you with us,
          </Text>
        </View>

        <View style={styles.profileCard}>
          {/* ⭐ Agent Type ABOVE Shop Name */}
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{agentTypeSentence}</Text>
          </View>

          <Text style={styles.shopName}>
            {agentData?.AgentName || 'No Name Available'}
          </Text>

          <Text style={styles.shopAddress}>
            {agentData?.Address1
              ? `${agentData?.Address1}, ${agentData?.Address2 || ''}`
              : 'Address not available'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.continueButton}
          activeOpacity={0.85}
          onPress={() =>
            navigation.navigate('UserDetailsScreen', {
              agentCode: agentData?.AgentCode,
            })
          }
        >
          <Text style={styles.continueText}>Continue</Text>
        </TouchableOpacity>
      </ScrollView>

      <Image
        source={require('../Images/footerimage.png')}
        style={styles.footerImage}
        resizeMode="cover"
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },

  headerImage: {
    width: width,
    height: height * 0.16,
  },

  footerImage: {
    width: width,
    height: height * 0.15,
    marginTop: vScale(10),
  },

  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: scale(16),
    paddingBottom: vScale(60),
  },

  welcomeCard: {
    width: width * 0.9,
    backgroundColor: '#eef2ff',
    paddingVertical: vScale(30),
    paddingHorizontal: scale(20),
    borderRadius: scale(20),
    marginTop: vScale(30),
    alignItems: 'center',
    elevation: 4,
  },

  welcomeTitle: {
    fontSize: scale(20),
    color: '#555',
  },

  familyText: {
    fontSize: scale(30),
    fontWeight: '900',
    color: '#2e2e8b',
    marginTop: vScale(5),
    letterSpacing: 1,
  },

  divider: {
    width: '70%',
    height: 1.8,
    backgroundColor: '#2e2e8b',
    marginVertical: vScale(15),
  },

  userWelcomeText: {
    fontSize: scale(15),
    color: '#333',
  },

  profileCard: {
    backgroundColor: '#f8f8f8',
    width: width * 0.9,
    borderRadius: scale(16),
    padding: scale(20),
    alignItems: 'center',
    elevation: 5,
    marginTop: vScale(25),
  },

  // ⭐ NEW BADGE STYLE ABOVE SHOP NAME
  typeBadge: {
    backgroundColor: '#007bff',
    paddingVertical: scale(6),
    paddingHorizontal: scale(16),
    borderRadius: 30,
    marginBottom: scale(10),
    elevation: 4,
  },

  typeBadgeText: {
    color: '#fff',
    fontSize: scale(14),
    fontWeight: '700',
    textAlign: 'center',
  },

  shopName: {
    fontSize: scale(18),
    fontWeight: 'bold',
    color: '#111',
    textAlign: 'center',
  },

  shopAddress: {
    fontSize: scale(14),
    color: '#444',
    marginTop: scale(6),
    textAlign: 'center',
  },

  continueButton: {
    backgroundColor: '#007bff',
    borderRadius: scale(12),
    paddingVertical: vScale(14),
    paddingHorizontal: width * 0.3,
    marginTop: vScale(48),
  },

  continueText: {
    color: '#fff',
    fontSize: scale(18),
    fontWeight: '700',
  },
});

export default SuccessLoginScreen;
