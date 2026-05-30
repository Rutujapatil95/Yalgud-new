import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  SafeAreaView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import axios from 'axios';
import * as sessionManager from '../utils/sessionManager';
import { API_CONFIG } from '../config/apiConfig';

const { width, height } = Dimensions.get('window');
const scale = size => (width / 375) * size;

const EnterPinScreen = () => {
  const navigation = useNavigation();
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const PIN_LENGTH = 4;

  // Keypad numbers
  const keypadNumbers = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
    ['', 0, 'backspace'],
  ];

  const handleNumberPress = number => {
    if (pin.length < PIN_LENGTH) {
      setPin(pin + number.toString());
      setErrorMessage('');
    }
  };

  const handleBackspace = () => {
    setPin(pin.slice(0, -1));
    setErrorMessage('');
  };

  const handleContinue = async () => {
    if (pin.length !== PIN_LENGTH) {
      setErrorMessage('Please enter a 4-digit PIN');
      return;
    }

    console.log('📌 PIN Verification Started');
    console.log('   Entered PIN length:', pin.length);

    setLoading(true);
    try {
      // Get agent code and device ID from storage
      const agentCode = await AsyncStorage.getItem('saved_agent_code');
      const deviceId = await AsyncStorage.getItem('saved_device_id');

      console.log('   Agent Code:', agentCode);
      console.log('   Device ID:', deviceId);

      if (!agentCode || !deviceId) {
        console.log('❌ Missing agent code or device ID');
        throw new Error('Agent code or device ID not found');
      }

      // Call backend API to verify PIN
      console.log('🔄 Calling verify-pin-login API...');
      const response = await axios.post(
        `${API_CONFIG.BACKEND_URL}/api/user/verify-pin-login`,
        {
          AgentCode: String(agentCode),
          DeviceId: String(deviceId),
          pin: String(pin),
        },
        { timeout: 15000 },
      );

      console.log('✅ API Response:', response.data);

      if (response.data.success) {
        console.log('✅ PIN verified - Update login timestamp');

        // PIN is correct - Update login timestamp
        await sessionManager.updateLastLoginTimestamp();

        console.log('✅ Login timestamp updated');

        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: 'PIN verified successfully',
          duration: 2000,
        });

        // Navigate to home
        setTimeout(() => {
          console.log('🔄 Navigating to EnterScreen...');
          navigation.reset({
            index: 0,
            routes: [{ name: 'EnterScreen' }],
          });
        }, 1000);
      } else {
        console.log('❌ PIN verification failed');
        setErrorMessage(response.data?.message || 'Incorrect PIN');
        setPin('');

        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: response.data?.message || 'Incorrect PIN',
          duration: 2000,
        });
      }
    } catch (error) {
      console.error('❌ PIN Verification Error:', error.message);
      console.error('   Status:', error.response?.status);
      console.error('   Data:', error.response?.data);

      const errorMessage =
        error.response?.data?.message || 'Failed to verify PIN';

      setErrorMessage(errorMessage);
      setPin('');

      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: errorMessage,
        duration: 2000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {
        text: 'Cancel',
        onPress: () => {},
        style: 'cancel',
      },
      {
        text: 'Logout',
        onPress: async () => {
          await sessionManager.clearSession();
          navigation.reset({
            index: 0,
            routes: [{ name: 'EnhancedLogin' }],
          });
        },
        style: 'destructive',
      },
    ]);
  };

  const handleForgotPin = async () => {
    Alert.alert('Reset PIN', 'Your existing PIN will be deleted. Continue?', [
      {
        text: 'CANCEL',
        onPress: () => {},
        style: 'cancel',
      },
      {
        text: 'YES',
        onPress: async () => {
          try {
            console.log('🔄 Starting PIN reset - Clearing session...');
            setLoading(true);

            // Clear all session data
            await sessionManager.clearSession();

            console.log('✅ Session cleared - Navigating to OTP screen...');

            // Delay slightly to ensure state is cleared
            setTimeout(() => {
              navigation.reset({
                index: 0,
                routes: [
                  {
                    name: 'EnhancedLogin',
                    params: { fromForgotPin: true },
                  },
                ],
              });
            }, 300);

            Toast.show({
              type: 'info',
              text1: 'PIN Reset Started',
              text2: 'Verify with OTP to create a new PIN',
              duration: 3000,
            });
          } catch (error) {
            console.error('❌ Error starting PIN reset:', error);
            setLoading(false);
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: 'Failed to start PIN reset',
            });
          }
        },
        style: 'destructive',
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Enter Your PIN</Text>
        <Text style={styles.headerSubtitle}>Welcome back!</Text>
      </View>

      {/* PIN Display */}
      <View style={styles.pinDisplayContainer}>
        <View style={styles.pinCirclesContainer}>
          {Array.from({ length: PIN_LENGTH }).map((_, index) => (
            <View
              key={index}
              style={[
                styles.pinCircle,
                pin.length > index && styles.pinCircleActive,
                errorMessage && styles.pinCircleError,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Error Message */}
      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      {/* Forgot PIN Link */}
      <View style={styles.forgotPinContainer}>
        <TouchableOpacity onPress={handleForgotPin}>
          <Text style={styles.forgotPinText}>Forgot PIN?</Text>
        </TouchableOpacity>
      </View>

      {/* Keypad */}
      <View style={styles.keypadContainer}>
        {keypadNumbers.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.keypadRow}>
            {row.map((number, colIndex) => (
              <TouchableOpacity
                key={`${rowIndex}-${colIndex}`}
                style={styles.keypadButton}
                onPress={() => {
                  if (number === 'backspace') {
                    handleBackspace();
                  } else if (number !== '') {
                    handleNumberPress(number);
                  }
                }}
              >
                {number === 'backspace' ? (
                  <Text style={styles.backspaceIcon}>⌫</Text>
                ) : number === '' ? (
                  <View />
                ) : (
                  <Text style={styles.keypadButtonText}>{number}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {/* Continue Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.continueButton, loading && styles.buttonDisabled]}
          onPress={handleContinue}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.continueButtonText}>Continue</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={loading}
        >
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: scale(20),
  },
  header: {
    marginTop: scale(40),
    marginBottom: scale(60),
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: scale(28),
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: scale(8),
  },
  headerSubtitle: {
    fontSize: scale(14),
    color: '#666',
    fontWeight: '400',
  },
  pinDisplayContainer: {
    alignItems: 'center',
    marginBottom: scale(80),
  },
  pinCirclesContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: scale(20),
  },
  pinCircle: {
    width: scale(50),
    height: scale(50),
    borderRadius: scale(25),
    borderWidth: 2,
    borderColor: '#ddd',
    backgroundColor: '#f5f5f5',
  },
  pinCircleActive: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  pinCircleError: {
    borderColor: '#FF0000',
    backgroundColor: '#FFE0E0',
  },
  errorText: {
    color: '#FF0000',
    fontSize: scale(14),
    textAlign: 'center',
    marginBottom: scale(20),
    fontWeight: '600',
  },
  keypadContainer: {
    marginBottom: scale(40),
    alignItems: 'center',
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: scale(15),
    gap: scale(20),
  },
  keypadButton: {
    width: scale(70),
    height: scale(70),
    borderRadius: scale(35),
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  keypadButtonText: {
    fontSize: scale(24),
    fontWeight: '600',
    color: '#1a1a1a',
  },
  backspaceIcon: {
    fontSize: scale(24),
    color: '#FF6B6B',
  },
  buttonContainer: {
    gap: scale(12),
    marginBottom: scale(20),
  },
  continueButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: scale(16),
    borderRadius: scale(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    color: '#fff',
    fontSize: scale(16),
    fontWeight: '700',
  },
  logoutButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: scale(14),
    borderRadius: scale(12),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  logoutButtonText: {
    color: '#666',
    fontSize: scale(14),
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  forgotPinContainer: {
    alignItems: 'center',
    marginBottom: scale(20),
  },
  forgotPinText: {
    color: '#FF6B6B',
    fontSize: scale(14),
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});

export default EnterPinScreen;
