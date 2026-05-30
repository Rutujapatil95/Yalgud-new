import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ImageBackground,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import axios from 'axios';
import Toast from 'react-native-toast-message';
import { BASE_URL } from '@env';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const wp = p => SCREEN_WIDTH * (p / 100);
const hp = p => SCREEN_HEIGHT * (p / 100);

export default function ReportPhoneIssueScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    agentCode,
    phone,
    mobile,
    reason: initialReason,
  } = route.params || {};

  const [reason, setReason] = useState(initialReason || '');
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitReport = async () => {
    if (!reason.trim()) {
      Toast.show({
        type: 'info',
        text1: 'Please select or describe the issue',
        visibilityTime: 2000,
      });
      return;
    }

    setSubmitting(true);

    try {
      console.log(`🚨 Submitting issue report for agent ${agentCode}`);

      const response = await axios.post(
        `${BASE_URL}/api/whatsapp-otp/report-issue`,
        {
          agentCode: String(agentCode),
          phone: String(phone || 'N/A'),
          mobile: String(mobile || 'N/A'),
          reason: reason,
          additionalDetails: additionalDetails,
        },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000,
        },
      );

      console.log('✅ Report Submitted:', response.data);

      if (response.data.success) {
        Alert.alert(
          'Issue Reported Successfully',
          `Ticket ID: ${response.data.data.ticketId}\n\nYalgud records team will contact you within ${response.data.data.expectedResponse}.`,
          [
            {
              text: 'OK',
              onPress: () => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'LoginScreen' }],
                });
              },
            },
          ],
        );
      } else {
        throw new Error(response.data.message);
      }
    } catch (error) {
      console.error('❌ Report Submission Error:', error.message);

      Toast.show({
        type: 'error',
        text1: 'Failed to Submit Report',
        text2: error.response?.data?.message || error.message,
        visibilityTime: 3000,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const reasonOptions = [
    { id: 1, label: 'Not receiving OTP', emoji: '📵' },
    { id: 2, label: 'Number not WhatsApp enabled', emoji: '❌' },
    { id: 3, label: 'Wrong number on file', emoji: '🔴' },
    { id: 4, label: 'Changed my number', emoji: '📱' },
    { id: 5, label: 'Other issue', emoji: '❓' },
  ];

  return (
    <ImageBackground
      source={require('../Images/bgimage.jpg')}
      style={styles.bg}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safe}>
        <StatusBar translucent backgroundColor="transparent" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Image
            source={require('../Images/logoto.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.title}>Report Phone Number Issue</Text>
          <Text style={styles.subtitle}>
            Help Yalgud records team verify your phone number
          </Text>

          {/* Agent Code Display */}
          <View style={styles.agentCard}>
            <Text style={styles.agentLabel}>Agent Code:</Text>
            <Text style={styles.agentCode}>{agentCode}</Text>
            {phone && (
              <>
                <Text style={styles.agentLabel}>Phone on File:</Text>
                <Text style={styles.agentValue}>{phone}</Text>
              </>
            )}
            {mobile && (
              <>
                <Text style={styles.agentLabel}>Mobile on File:</Text>
                <Text style={styles.agentValue}>{mobile}</Text>
              </>
            )}
          </View>

          {/* Reason Selection */}
          <Text style={styles.sectionTitle}>What is the issue? *</Text>
          <View style={styles.reasonContainer}>
            {reasonOptions.map(option => (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.reasonBtn,
                  reason.includes(option.label) && styles.reasonBtnSelected,
                ]}
                onPress={() => setReason(option.label)}
              >
                <Text style={styles.reasonEmoji}>{option.emoji}</Text>
                <Text style={styles.reasonLabel}>{option.label}</Text>
                {reason.includes(option.label) && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Additional Details */}
          <Text style={styles.sectionTitle}>Additional Details</Text>
          <TextInput
            style={styles.detailsInput}
            placeholder="Please provide any additional information..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={4}
            value={additionalDetails}
            onChangeText={setAdditionalDetails}
            editable={!submitting}
          />

          {/* Info Box */}
          <View style={styles.infoBox}>
            <Text style={styles.infoBoxTitle}>📌 What Happens Next?</Text>
            <Text style={styles.infoBoxText}>
              • Our records team will review your report{'\n'}• We'll verify
              your phone number{'\n'}• You'll receive updates via WhatsApp{'\n'}
              • Expected response: 24-48 hours
            </Text>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
            onPress={handleSubmitReport}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.submitBtnText}>Submit Report</Text>
            )}
          </TouchableOpacity>

          {/* Cancel Button */}
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => navigation.goBack()}
            disabled={submitting}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: wp(6),
    paddingVertical: hp(2),
  },

  logo: {
    width: wp(28),
    height: wp(28),
    alignSelf: 'center',
    marginBottom: hp(2),
  },

  title: {
    fontSize: hp(2.5),
    fontWeight: '700',
    color: '#000',
    textAlign: 'center',
    marginBottom: hp(0.5),
  },

  subtitle: {
    fontSize: hp(1.7),
    color: '#666',
    textAlign: 'center',
    marginBottom: hp(2),
  },

  agentCard: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: wp(4),
    marginBottom: hp(2),
    borderLeftWidth: 4,
    borderLeftColor: '#ff9800',
  },

  agentLabel: {
    fontSize: hp(1.5),
    color: '#666',
    fontWeight: '500',
    marginTop: hp(0.8),
  },

  agentCode: {
    fontSize: hp(2.2),
    color: '#000',
    fontWeight: '700',
    marginBottom: hp(1),
  },

  agentValue: {
    fontSize: hp(1.8),
    color: '#000',
    fontWeight: '600',
    marginBottom: hp(1),
  },

  sectionTitle: {
    fontSize: hp(1.9),
    fontWeight: '600',
    color: '#000',
    marginBottom: hp(1.2),
    marginTop: hp(1.5),
  },

  reasonContainer: {
    marginBottom: hp(2),
  },

  reasonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(3),
    marginBottom: hp(1),
    elevation: 2,
  },

  reasonBtnSelected: {
    borderColor: '#ff9800',
    backgroundColor: '#fff8e1',
  },

  reasonEmoji: {
    fontSize: hp(2.2),
    marginRight: wp(3),
  },

  reasonLabel: {
    flex: 1,
    fontSize: hp(1.7),
    color: '#333',
    fontWeight: '500',
  },

  checkmark: {
    fontSize: hp(2),
    color: '#ff9800',
    fontWeight: '700',
  },

  detailsInput: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: wp(3),
    fontSize: hp(1.6),
    color: '#000',
    textAlignVertical: 'top',
    marginBottom: hp(2),
    minHeight: hp(10),
  },

  infoBox: {
    backgroundColor: '#e3f2fd',
    borderRadius: 10,
    padding: wp(4),
    marginBottom: hp(2),
    borderLeftWidth: 4,
    borderLeftColor: '#2196f3',
  },

  infoBoxTitle: {
    fontSize: hp(1.8),
    fontWeight: '700',
    color: '#1565c0',
    marginBottom: hp(1),
  },

  infoBoxText: {
    fontSize: hp(1.6),
    color: '#1976d2',
    lineHeight: hp(2.2),
  },

  submitBtn: {
    backgroundColor: '#ff9800',
    paddingVertical: hp(1.8),
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: hp(1),
    elevation: 5,
  },

  submitBtnDisabled: {
    backgroundColor: '#ccc',
  },

  submitBtnText: {
    color: '#fff',
    fontSize: hp(2),
    fontWeight: '700',
  },

  cancelBtn: {
    borderWidth: 1.5,
    borderColor: '#999',
    paddingVertical: hp(1.5),
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#fff',
    marginBottom: hp(3),
  },

  cancelBtnText: {
    color: '#666',
    fontSize: hp(1.8),
    fontWeight: '600',
  },
});
