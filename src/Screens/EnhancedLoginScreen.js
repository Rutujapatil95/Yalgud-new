import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  StatusBar,
  ScrollView,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useNavigation, useRoute } from '@react-navigation/native';
import DeviceInfo from 'react-native-device-info';
import Toast from 'react-native-toast-message';
import { API_CONFIG } from '../config/apiConfig';
import * as sessionManager from '../utils/sessionManager';

const { width, height } = Dimensions.get('window');
const scale = size => (width / 375) * size;
const verticalScale = size => (height / 812) * size;
const moderateScale = (size, factor = 0.5) =>
  size + (scale(size) - size) * factor;

const STEPS = {
  AGENT_CODE: 'agent_code',
  PHONE_SELECTION: 'phone_selection',
  OTP_VERIFICATION: 'otp_verification',
};

const EnhancedLoginScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [step, setStep] = useState(STEPS.AGENT_CODE);
  const [agentCode, setAgentCode] = useState('');
  const [loading, setLoading] = useState(false);

  // Agent Data
  const [agentData, setAgentData] = useState(null);
  const [selectedPhone, setSelectedPhone] = useState(null);

  // OTP
  const [otp, setOtp] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [timer, setTimer] = useState(600);
  const [canResend, setCanResend] = useState(false);

  const progressAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Check if this is from Forgot PIN flow
    const fromForgotPin = route?.params?.fromForgotPin;
    console.log(
      '🎯 EnhancedLoginScreen mounted - fromForgotPin:',
      fromForgotPin,
    );

    if (!fromForgotPin) {
      checkSavedLogin();
    }
  }, []);

  useEffect(() => {
    // Reset state when screen is focused (e.g., coming back from Forgot PIN)
    const unsubscribe = navigation.addListener('focus', () => {
      console.log(
        '🎯 EnhancedLoginScreen focused - Resetting to agent code step',
      );
      setStep(STEPS.AGENT_CODE);
      setAgentCode('');
      setOtp('');
      setSelectedPhone(null);
      setAgentData(null);
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (step === STEPS.OTP_VERIFICATION) {
      const interval = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [step]);

  const checkSavedLogin = async () => {
    try {
      const savedToken = await AsyncStorage.getItem('jwt_token');
      if (savedToken) {
        console.log('✅ Auto Login → JWT Found');
        navigation.reset({
          index: 0,
          routes: [{ name: 'EnterScreen' }],
        });
      }
    } catch (error) {
      console.log('Check Auto Login Error:', error);
    }
  };

  const animateProgress = toValue => {
    Animated.timing(progressAnim, {
      toValue,
      duration: 500,
      useNativeDriver: false,
    }).start();
  };

  // ==================== STEP 1: AGENT CODE ====================
  const handleAgentCodeSubmit = async () => {
    if (!agentCode.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please enter your agent code',
        visibilityTime: 2000,
      });
      return;
    }

    setLoading(true);
    animateProgress(0.33);

    try {
      console.log(`🔍 Fetching agent data for code: ${agentCode}`);
      const response = await axios.get(
        `${API_CONFIG.BACKEND_URL}${API_CONFIG.AGENT_DATA}${agentCode}`,
        { timeout: 15000 },
      );

      if (response.data.success && response.data.data) {
        setAgentData(response.data.data);
        setStep(STEPS.PHONE_SELECTION);

        Toast.show({
          type: 'success',
          text1: 'Agent Found',
          text2: 'Select a phone number for verification',
          visibilityTime: 2000,
        });
      } else {
        throw new Error(response.data.message || 'Agent not found');
      }
    } catch (error) {
      console.error('❌ Error:', error.message);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to fetch agent data',
        visibilityTime: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  // ==================== STEP 2: PHONE SELECTION ====================
  const handleSendOtp = async phoneNumber => {
    if (!phoneNumber) {
      Toast.show({
        type: 'info',
        text1: 'Invalid',
        text2: 'Phone number not available',
        visibilityTime: 2000,
      });
      return;
    }

    setSelectedPhone(phoneNumber);
    setOtpSending(true);
    animateProgress(0.66);

    try {
      console.log(`📱 Sending OTP to: ${phoneNumber}`);
      const response = await axios.post(
        `${API_CONFIG.BACKEND_URL}${API_CONFIG.SEND_OTP}`,
        {
          agentCode: String(agentCode),
          selectedPhone: String(phoneNumber),
        },
        { timeout: 15000 },
      );

      if (response.data.success) {
        setStep(STEPS.OTP_VERIFICATION);
        setTimer(600);
        setCanResend(false);
        setOtp('');

        Toast.show({
          type: 'success',
          text1: 'OTP Sent',
          text2: `Code sent to ${response.data.data.maskedPhone}`,
          visibilityTime: 3000,
        });
      } else {
        throw new Error(response.data.message);
      }
    } catch (error) {
      console.error(
        '❌ Error sending OTP:',
        error.response?.data || error.message,
      );
      Toast.show({
        type: 'error',
        text1: 'Failed',
        text2:
          error?.response?.data?.message ||
          error.message ||
          'Could not send OTP',
        visibilityTime: 3000,
      });
    } finally {
      setOtpSending(false);
    }
  };

  // ==================== STEP 3: OTP VERIFICATION ====================
  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      Toast.show({
        type: 'info',
        text1: 'Invalid OTP',
        text2: 'Please enter 6-digit code',
        visibilityTime: 2000,
      });
      return;
    }

    setOtpVerifying(true);
    animateProgress(1);

    try {
      const response = await axios.post(
        `${API_CONFIG.BACKEND_URL}${API_CONFIG.VERIFY_OTP}`,
        {
          agentCode: String(agentCode),
          selectedPhone: String(selectedPhone),
          otp: String(otp),
        },
        { timeout: 15000 },
      );

      console.log('VERIFY RESPONSE:', response.data);

      if (response.data.success) {
        const deviceId = await DeviceInfo.getUniqueId();
        const jwtToken = response.data.data.jwtToken;

        console.log('✅ JWT Token received:', jwtToken ? 'Yes' : 'No');

        const userData = {
          agentCode: String(agentCode),
          selectedPhone: String(selectedPhone),
          deviceId: String(deviceId),
          agentData: agentData,
        };

        // Store user data and JWT token
        await AsyncStorage.setItem('userData', JSON.stringify(userData));

        await AsyncStorage.setItem('jwt_token', String(jwtToken));

        await AsyncStorage.setItem('otp_verified', 'true');

        await AsyncStorage.setItem('saved_agent_code', String(agentCode));

        await AsyncStorage.setItem('saved_device_id', String(deviceId));

        await AsyncStorage.setItem('verifiedPhone', String(selectedPhone));

        await AsyncStorage.setItem('agentData', JSON.stringify(agentData));

        console.log('Data Stored Successfully');

        Toast.show({
          type: 'success',
          text1: 'OTP Verified',
          text2: 'Please create your PIN',
          visibilityTime: 2000,
        });

        setTimeout(() => {
          console.log('🎯 Navigating to CreatePinScreen');
          console.log('   userData:', userData);
          console.log('   jwtToken:', jwtToken ? 'Present' : 'Missing');

          navigation.reset({
            index: 0,
            routes: [
              {
                name: 'CreatePinScreen',
                params: {
                  userData,
                  jwtToken,
                },
              },
            ],
          });
        }, 1500);
      } else {
        Toast.show({
          type: 'error',
          text1: response.data.message,
        });
      }
    } catch (error) {
      console.log('VERIFY ERROR:', error?.response?.data || error);

      Toast.show({
        type: 'error',
        text1: 'Verification Failed',
        text2: error?.response?.data?.message || 'Something went wrong',
      });

      setOtp('');
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend) return;

    setOtpSending(true);
    setCanResend(false);
    setOtp('');
    setTimer(600);

    try {
      const response = await axios.post(
        `${API_CONFIG.BACKEND_URL}${API_CONFIG.RESEND_OTP}`,
        {
          agentCode: String(agentCode),
          selectedPhone: String(selectedPhone),
        },
        { timeout: 15000 },
      );

      if (response.data.success) {
        Toast.show({
          type: 'success',
          text1: 'New OTP Sent',
          text2: 'Check your WhatsApp',
          visibilityTime: 2000,
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Failed',
        text2: error.message || 'Resend failed',
        visibilityTime: 2000,
      });
      setCanResend(true);
    } finally {
      setOtpSending(false);
    }
  };

  const formatTime = seconds => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <Image
            source={require('../Images/headerimage.jpg')}
            style={styles.headerImage}
            resizeMode="cover"
          />

          {/* Logo */}
          <Image
            source={require('../Images/logoto.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          {/* Progress Bar */}
          <View style={styles.progressBarContainer}>
            <Animated.View
              style={[styles.progressBar, { width: progressWidth }]}
            />
          </View>

          {/* Progress Text */}
          <Text style={styles.progressText}>
            Step{' '}
            {step === STEPS.AGENT_CODE
              ? 1
              : step === STEPS.PHONE_SELECTION
              ? 2
              : 3}{' '}
            of 3
          </Text>

          {/* Main Content Card */}
          <View style={styles.contentCard}>
            {/* STEP 1: AGENT CODE */}
            {step === STEPS.AGENT_CODE && (
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Welcome to Yalgud OMS</Text>
                <Text style={styles.stepSubtitle}>
                  Enter your Agent Code to get started
                </Text>

                <Text style={styles.label}>Agent Code</Text>
                <TextInput
                  placeholder="Enter your agent code"
                  value={agentCode}
                  onChangeText={setAgentCode}
                  style={styles.input}
                  keyboardType="numeric"
                  placeholderTextColor="#999"
                  editable={!loading}
                />

                <TouchableOpacity
                  onPress={handleAgentCodeSubmit}
                  disabled={loading}
                  style={styles.submitBtn}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Text style={styles.submitText}>Next</Text>
                      <Text style={styles.submitArrow}>→</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => navigation.navigate('CreatePinScreen')}
                  style={styles.continueBtn}
                >
                  <Text style={styles.continueBtnText}>Continue to Create PIN</Text>
                </TouchableOpacity>

                <Text style={styles.infoText}>
                  💡 Your agent code is required to verify your identity
                </Text>
              </View>
            )}

            {/* STEP 2: PHONE SELECTION */}
            {step === STEPS.PHONE_SELECTION && agentData && (
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Select Phone Number</Text>
                <Text style={styles.stepSubtitle}>
                  Choose which number to receive the OTP
                </Text>

                {/* Agent Info */}
                <View style={styles.agentInfoBox}>
                  <Text style={styles.agentLabel}>👤 Agent:</Text>
                  <Text style={styles.agentName}>
                    {agentData.AgentNameEng || agentData.AgentName || 'Agent'}
                  </Text>
                  <Text style={styles.agentCode}>Code: {agentCode}</Text>
                </View>

                {/* Phone Options */}
                <View style={styles.phoneOptions}>
                  {/* Mobile */}
                  {agentData.Mobile && (
                    <TouchableOpacity
                      style={styles.phoneOptionBtn}
                      onPress={() => handleSendOtp(agentData.Mobile)}
                      disabled={otpSending}
                    >
                      {otpSending ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <>
                          <Text style={styles.phoneIcon}>📱</Text>
                          <Text style={styles.phoneLabel}>
                            Mobile (Primary)
                          </Text>
                          <Text style={styles.phoneNumber}>
                            {agentData.Mobile}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}

                  {/* Phone */}
                  {agentData.Phone && agentData.Phone !== agentData.Mobile && (
                    <TouchableOpacity
                      style={styles.phoneOptionBtn}
                      onPress={() => handleSendOtp(agentData.Phone)}
                      disabled={otpSending}
                    >
                      {otpSending ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <>
                          <Text style={styles.phoneIcon}>☎️</Text>
                          <Text style={styles.phoneLabel}>
                            Phone (Secondary)
                          </Text>
                          <Text style={styles.phoneNumber}>
                            {agentData.Phone}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>

                {/* Back Button */}
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => setStep(STEPS.AGENT_CODE)}
                >
                  <Text style={styles.backBtnText}>← Back</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* STEP 3: OTP VERIFICATION */}
            {step === STEPS.OTP_VERIFICATION && (
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Verify Your Number</Text>
                <Text style={styles.stepSubtitle}>
                  Enter the 6-digit code from WhatsApp
                </Text>

                {/* Timer Badge */}
                <View
                  style={[
                    styles.timerBadge,
                    timer < 120 && styles.timerBadgeWarning,
                  ]}
                >
                  <Text
                    style={[
                      styles.timerText,
                      timer < 120 && styles.timerTextWarning,
                    ]}
                  >
                    ⏱️ {formatTime(timer)}
                  </Text>
                </View>

                {/* OTP Input */}
                <Text style={styles.otpLabel}>Enter 6-Digit Code</Text>
                <TextInput
                  style={styles.otpInput}
                  placeholder="000000"
                  placeholderTextColor="#ccc"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={text => setOtp(text.replace(/[^0-9]/g, ''))}
                  editable={!otpVerifying}
                  textAlign="center"
                />

                {/* Verify Button */}
                <TouchableOpacity
                  style={[
                    styles.verifyBtn,
                    (otp.length !== 6 || otpVerifying) &&
                      styles.verifyBtnDisabled,
                  ]}
                  onPress={handleVerifyOtp}
                  disabled={otp.length !== 6 || otpVerifying}
                >
                  {otpVerifying ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.verifyBtnText}>Verify OTP</Text>
                  )}
                </TouchableOpacity>

                {/* Resend Button */}
                <TouchableOpacity
                  style={[
                    styles.resendBtn,
                    (!canResend || otpSending) && styles.resendBtnDisabled,
                  ]}
                  onPress={handleResendOtp}
                  disabled={!canResend || otpSending}
                >
                  <Text
                    style={[
                      styles.resendBtnText,
                      !canResend && styles.resendBtnTextDisabled,
                    ]}
                  >
                    {otpSending
                      ? 'Sending...'
                      : canResend
                      ? 'Resend OTP'
                      : `Resend in ${formatTime(timer)}`}
                  </Text>
                </TouchableOpacity>

                {/* Back Button */}
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => setStep(STEPS.PHONE_SELECTION)}
                >
                  <Text style={styles.backBtnText}>← Back</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Footer */}
          <Text style={styles.footerText}>
            🔒 Your data is secure and encrypted
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <Toast />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  scrollContainer: { flexGrow: 1, justifyContent: 'space-between' },

  headerImage: { width: '100%', height: verticalScale(140) },

  logo: {
    width: scale(120),
    height: scale(120),
    alignSelf: 'center',
    marginVertical: verticalScale(15),
  },

  progressBarContainer: {
    height: 4,
    backgroundColor: '#e0e0e0',
    marginHorizontal: scale(20),
    borderRadius: 2,
    overflow: 'hidden',
  },

  progressBar: {
    height: '100%',
    backgroundColor: '#25D366',
  },

  progressText: {
    fontSize: moderateScale(12),
    color: '#999',
    textAlign: 'center',
    marginTop: verticalScale(8),
    fontWeight: '600',
  },

  contentCard: {
    marginHorizontal: scale(16),
    marginVertical: verticalScale(15),
    borderRadius: 16,
    padding: scale(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },

  stepContent: {
    width: '100%',
  },

  stepTitle: {
    fontSize: moderateScale(22),
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: verticalScale(8),
  },

  stepSubtitle: {
    fontSize: moderateScale(14),
    color: '#666',
    marginBottom: verticalScale(20),
  },

  label: {
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#333',
    marginBottom: verticalScale(8),
  },

  input: {
    width: '100%',
    height: verticalScale(50),
    borderWidth: 1.5,
    borderColor: '#25D366',
    borderRadius: 10,
    paddingHorizontal: scale(15),
    fontSize: moderateScale(16),
    color: '#000',
    backgroundColor: '#f9f9f9',
    marginBottom: verticalScale(16),
  },

  submitBtn: {
    width: '100%',
    backgroundColor: '#25D366',
    height: verticalScale(50),
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    elevation: 3,
    marginBottom: verticalScale(12),
  },

  submitText: {
    color: '#fff',
    fontSize: moderateScale(16),
    fontWeight: '700',
  },

  submitArrow: {
    color: '#fff',
    fontSize: moderateScale(18),
    marginLeft: scale(8),
  },

  infoText: {
    fontSize: moderateScale(12),
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },

  agentInfoBox: {
    backgroundColor: '#e8f5e9',
    borderRadius: 10,
    padding: scale(12),
    marginBottom: verticalScale(16),
    borderLeftWidth: 4,
    borderLeftColor: '#25D366',
  },

  agentLabel: {
    fontSize: moderateScale(12),
    color: '#666',
    marginBottom: verticalScale(4),
  },

  agentName: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#000',
  },

  agentCode: {
    fontSize: moderateScale(12),
    color: '#25D366',
    fontWeight: '600',
  },

  phoneOptions: {
    marginBottom: verticalScale(12),
  },

  phoneOptionBtn: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#25D366',
    borderRadius: 12,
    padding: scale(14),
    marginBottom: verticalScale(10),
    alignItems: 'center',
  },

  phoneIcon: {
    fontSize: moderateScale(28),
    marginBottom: verticalScale(6),
  },

  phoneLabel: {
    fontSize: moderateScale(13),
    fontWeight: '600',
    color: '#666',
  },

  phoneNumber: {
    fontSize: moderateScale(16),
    fontWeight: '700',
    color: '#25D366',
    marginTop: verticalScale(4),
  },

  timerBadge: {
    backgroundColor: '#e8f5e9',
    paddingVertical: verticalScale(8),
    paddingHorizontal: scale(16),
    borderRadius: 20,
    alignSelf: 'center',
    marginBottom: verticalScale(16),
  },

  timerBadgeWarning: {
    backgroundColor: '#ffebee',
  },

  timerText: {
    fontSize: moderateScale(14),
    fontWeight: '700',
    color: '#25D366',
  },

  timerTextWarning: {
    color: '#d32f2f',
  },

  otpLabel: {
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#333',
    marginBottom: verticalScale(8),
    textAlign: 'center',
  },

  otpInput: {
    width: '100%',
    height: verticalScale(60),
    borderWidth: 2,
    borderColor: '#25D366',
    borderRadius: 12,
    fontSize: moderateScale(32),
    fontWeight: '700',
    letterSpacing: scale(12),
    backgroundColor: '#f9f9f9',
    marginBottom: verticalScale(16),
    paddingHorizontal: scale(15),
  },

  verifyBtn: {
    width: '100%',
    backgroundColor: '#25D366',
    height: verticalScale(50),
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    marginBottom: verticalScale(10),
  },

  verifyBtnDisabled: {
    backgroundColor: '#ccc',
  },

  verifyBtnText: {
    color: '#fff',
    fontSize: moderateScale(16),
    fontWeight: '700',
  },

  resendBtn: {
    borderWidth: 1.5,
    borderColor: '#25D366',
    borderRadius: 10,
    paddingVertical: verticalScale(12),
    marginBottom: verticalScale(12),
  },

  resendBtnDisabled: {
    borderColor: '#ccc',
  },

  resendBtnText: {
    color: '#25D366',
    fontSize: moderateScale(14),
    fontWeight: '600',
    textAlign: 'center',
  },

  resendBtnTextDisabled: {
    color: '#ccc',
  },

  backBtn: {
    paddingVertical: verticalScale(10),
  },

  backBtnText: {
    color: '#666',
    fontSize: moderateScale(14),
    fontWeight: '600',
    textAlign: 'center',
  },

  footerText: {
    fontSize: moderateScale(12),
    color: '#999',
    textAlign: 'center',
    marginBottom: verticalScale(20),
    fontStyle: 'italic',
  },
});

export default EnhancedLoginScreen;
