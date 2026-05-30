// import React, { useState, useRef, useEffect } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   Image,
//   TouchableOpacity,
//   StyleSheet,
//   SafeAreaView,
//   KeyboardAvoidingView,
//   Platform,
//   StatusBar,
//   Dimensions,
//   Alert,
//   ScrollView,
// } from 'react-native';

// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { useNavigation, useRoute } from '@react-navigation/native';
// import axios from 'axios';
// import { BASE_URL } from '@env';
// // const BASE_URL = 'http://192.168.1.4:8002';

// const { width, height } = Dimensions.get('window');
// const baseWidth = 375;
// const baseHeight = 812;

// const scale = size => (width / baseWidth) * size;
// const verticalScale = size => (height / baseHeight) * size;
// const moderateScale = (size, factor = 0.5) =>
//   size + (scale(size) - size) * factor;

// const CreatePinScreen = () => {
//   const navigation = useNavigation();
//   const route = useRoute();

//   const [agentCode, setAgentCode] = useState('');
//   const [deviceId, setDeviceId] = useState('');
//   const [jwtToken, setJwtToken] = useState(null);

//   const [pin, setPin] = useState(['', '', '', '']);
//   const [confirmPin, setConfirmPin] = useState(['', '', '', '']);

//   const pinRefs = useRef([]);
//   const confirmPinRefs = useRef([]);

//   // -----------------------------
//   // ⭐ Load AsyncStorage values
//   // -----------------------------
//   useEffect(() => {
//     const loadData = async () => {
//       const a =
//         route?.params?.agentCode ||
//         (await AsyncStorage.getItem('saved_agent_code'));
//       const d =
//         route?.params?.deviceId ||
//         (await AsyncStorage.getItem('saved_device_id'));
//       const token = await AsyncStorage.getItem('jwt_token');

//       console.log('📥 Loaded = ', { a, d, token });

//       setAgentCode(a);
//       setDeviceId(d);
//       setJwtToken(token);
//     };

//     loadData();
//   }, []);

//   const handleSubmit = async () => {
//     if (pin.includes('') || confirmPin.includes('')) {
//       Alert.alert('Error', 'Enter all 4 digits');
//       return;
//     }

//     if (pin.join('') !== confirmPin.join('')) {
//       Alert.alert('Error', 'PINs do not match');
//       return;
//     }

//     if (!jwtToken) {
//       Alert.alert('Error', 'Authentication token missing');
//       return;
//     }

//     const finalPin = pin.join('');

//     const payload = {
//       pin: finalPin,
//       AgentCode: agentCode,
//       DeviceId: deviceId,
//     };

//     console.log('📤 RAW JSON Sending =', payload);

//     try {
//       const response = await axios.post(
//         `${BASE_URL}/api/user/create-pin`,
//         payload,
//         {
//           headers: {
//             Authorization: `Bearer ${jwtToken}`,
//             'Content-Type': 'application/json',
//           },
//         },
//       );

//       console.log('✅ Backend Response:', response.data);

//       Alert.alert('Success', 'PIN Created', [
//         {
//           text: 'OK',
//           onPress: () => navigation.navigate('SuccessLoginScreen'),
//         },
//       ]);
//     } catch (e) {
//       console.log('❌ ERROR:', e?.response?.data || e);
//       Alert.alert('Error', 'Failed to create PIN');
//     }
//   };

//   const renderPinInputs = (values, setValues, refs) => (
//     <View style={styles.pinRow}>
//       {values.map((digit, index) => (
//         <TextInput
//           key={index}
//           ref={r => (refs.current[index] = r)}
//           style={styles.pinInput}
//           maxLength={1}
//           keyboardType="number-pad"
//           value={digit ? '●' : ''}
//           onChangeText={text => {
//             if (!/^\d?$/.test(text)) return;

//             const updated = [...values];
//             updated[index] = text;
//             setValues(updated);

//             if (text && index < values.length - 1) {
//               refs.current[index + 1]?.focus();
//             }
//           }}
//         />
//       ))}
//     </View>
//   );

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar backgroundColor="#fff" barStyle="dark-content" />

//       <KeyboardAvoidingView
//         behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//         style={{ flex: 1 }}
//       >
//         <ScrollView
//           contentContainerStyle={styles.scrollContainer}
//           showsVerticalScrollIndicator={false}
//         >
//           <Image
//             source={require('../Images/headerimage.jpg')}
//             style={styles.headerImage}
//             resizeMode="cover"
//           />

//           <Image
//             source={require('../Images/logoto.png')}
//             style={styles.logo}
//             resizeMode="contain"
//           />

//           <Text style={styles.title}>Create Your PIN</Text>

//           <View style={styles.pinContainer}>
//             <Text style={styles.label}>Enter PIN</Text>
//             {renderPinInputs(pin, setPin, pinRefs)}

//             <Text style={styles.label}>Confirm PIN</Text>
//             {renderPinInputs(confirmPin, setConfirmPin, confirmPinRefs)}
//           </View>

//           <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
//             <Text style={styles.submitText}>Submit</Text>
//           </TouchableOpacity>

//           <Image
//             source={require('../Images/footerimage.png')}
//             style={styles.footerImage}
//             resizeMode="cover"
//           />
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// };

// // Styles (unchanged)
// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: '#fff' },
//   scrollContainer: { alignItems: 'center', paddingBottom: verticalScale(40) },
//   headerImage: { width: '100%', height: verticalScale(140) },
//   logo: {
//     width: scale(160),
//     height: verticalScale(110),
//     marginBottom: verticalScale(20),
//   },
//   title: { fontSize: moderateScale(24), fontWeight: 'bold', marginBottom: 20 },
//   pinContainer: { width: '100%', paddingHorizontal: width * 0.15 },
//   label: { fontSize: moderateScale(16), fontWeight: '600', marginVertical: 10 },
//   pinRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     width: '100%',
//   },
//   pinInput: {
//     width: scale(50),
//     height: scale(50),
//     borderWidth: 1,
//     borderColor: '#ccc',
//     borderRadius: 8,
//     backgroundColor: '#fff',
//     textAlign: 'center',
//     fontSize: moderateScale(22),
//     elevation: 3,
//   },
//   submitButton: {
//     backgroundColor: '#6A5ACD',
//     paddingVertical: verticalScale(12),
//     borderRadius: 10,
//     marginTop: 25,
//     paddingHorizontal: scale(100),
//   },
//   submitText: {
//     color: '#fff',
//     fontSize: moderateScale(18),
//     fontWeight: 'bold',
//   },
//   footerImage: { width: '100%', height: verticalScale(140), marginTop: 30 },
// });

// export default CreatePinScreen;

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions,
  ScrollView,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import axios from 'axios';
import Toast from 'react-native-toast-message';
// import { BASE_URL } from '@env';
import { BASE_URL } from '@env';

const { width, height } = Dimensions.get('window');
const baseWidth = 375;
const baseHeight = 812;

const scale = size => (width / baseWidth) * size;
const verticalScale = size => (height / baseHeight) * size;
const moderateScale = (size, factor = 0.5) =>
  size + (scale(size) - size) * factor;

const CreatePinScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const [agentCode, setAgentCode] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [jwtToken, setJwtToken] = useState(null);

  const [pin, setPin] = useState(['', '', '', '']);
  const [confirmPin, setConfirmPin] = useState(['', '', '', '']);

  const pinRefs = useRef([]);
  const confirmPinRefs = useRef([]);

  useEffect(() => {
    const loadData = async () => {
      // Get agent code from params or storage
      const a =
        route?.params?.agentCode ||
        (await AsyncStorage.getItem('saved_agent_code'));

      // Get device ID from params or storage
      const d =
        route?.params?.deviceId ||
        (await AsyncStorage.getItem('saved_device_id'));

      // Get JWT token from params (passed after OTP verification) or storage
      const token =
        route?.params?.jwtToken || (await AsyncStorage.getItem('jwt_token'));

      console.log(
        '✅ Loaded data - AgentCode:',
        a,
        'DeviceID:',
        d,
        'Token:',
        token ? 'Yes' : 'No',
      );

      setAgentCode(a);
      setDeviceId(d);
      setJwtToken(token);
    };

    loadData();
  }, []);

  const handleSubmit = async () => {
    if (pin.includes('') || confirmPin.includes('')) {
      Toast.show({
        type: 'error',
        text1: 'Enter all 4 digits',
        visibilityTime: 3000,
      });
      return;
    }

    if (pin.join('') !== confirmPin.join('')) {
      Toast.show({
        type: 'error',
        text1: 'PINs do not match',
        visibilityTime: 3000,
      });
      return;
    }

    if (!jwtToken) {
      console.log(
        '❌ JWT Token missing. Agent Code:',
        agentCode,
        'Device ID:',
        deviceId,
      );
      Toast.show({
        type: 'error',
        text1: 'Authentication token expired',
        text2: 'Please verify OTP again',
        visibilityTime: 2000,
      });
      return;
    }

    const finalPin = pin.join('');

    const payload = {
      pin: finalPin,
      AgentCode: agentCode,
      DeviceId: deviceId,
    };

    console.log(
      '📤 Sending create-pin request with JWT token (length:',
      jwtToken?.length,
      ')',
    );

    try {
      const response = await axios.post(
        `${BASE_URL}/api/user/create-pin`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      console.log('✅ API Response:', response.data);

      if (response.data?.success === true) {
        console.log('✅ PIN created and verified securely on backend');

        Toast.show({
          type: 'success',
          text1: 'PIN Created Successfully',
          visibilityTime: 2000,
        });

        setTimeout(() => {
          navigation.replace('SuccessLoginScreen');
        }, 2000);
      } else {
        Toast.show({
          type: 'error',
          text1: response.data?.message || 'PIN creation failed',
          visibilityTime: 3000,
        });
      }
    } catch (e) {
      console.log('❌ Create PIN Error:', e?.response?.data || e.message);
      console.log('   Error Status:', e?.response?.status);
      console.log('   Error Message:', e?.response?.data?.message);

      Toast.show({
        type: 'error',
        text1: e?.response?.data?.message || 'Failed to create PIN',
        text2:
          e?.response?.status === 401
            ? 'Authentication failed - verify OTP again'
            : undefined,
        visibilityTime: 3000,
      });
    }
  };

  const renderPinInputs = (values, setValues, refs) => (
    <View style={styles.pinRow}>
      {values.map((digit, index) => (
        <TextInput
          key={index}
          ref={r => (refs.current[index] = r)}
          style={styles.pinInput}
          maxLength={1}
          keyboardType="number-pad"
          value={digit ? '●' : ''}
          onChangeText={text => {
            if (!/^\d?$/.test(text)) return;

            const updated = [...values];
            updated[index] = text;
            setValues(updated);

            if (text && index < values.length - 1) {
              refs.current[index + 1]?.focus();
            }
          }}
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#fff" barStyle="dark-content" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          <Image
            source={require('../Images/headerimage.jpg')}
            style={styles.headerImage}
            resizeMode="cover"
          />

          <Image
            source={require('../Images/logoto.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.title}>Create Your PIN</Text>

          <View style={styles.pinContainer}>
            <Text style={styles.label}>Enter PIN</Text>
            {renderPinInputs(pin, setPin, pinRefs)}

            <Text style={styles.label}>Confirm PIN</Text>
            {renderPinInputs(confirmPin, setConfirmPin, confirmPinRefs)}
          </View>

          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
            <Text style={styles.submitText}>Submit</Text>
          </TouchableOpacity>

          <Image
            source={require('../Images/footerimage.png')}
            style={styles.footerImage}
            resizeMode="cover"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContainer: { alignItems: 'center', paddingBottom: verticalScale(40) },
  headerImage: { width: '100%', height: verticalScale(140) },
  logo: {
    width: scale(160),
    height: verticalScale(110),
    marginBottom: verticalScale(20),
  },
  title: { fontSize: moderateScale(24), fontWeight: 'bold', marginBottom: 20 },
  pinContainer: { width: '100%', paddingHorizontal: width * 0.15 },
  label: { fontSize: moderateScale(16), fontWeight: '600', marginVertical: 10 },
  pinRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  pinInput: {
    width: scale(50),
    height: scale(50),
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    backgroundColor: '#fff',
    textAlign: 'center',
    fontSize: moderateScale(22),
    elevation: 3,
  },
  submitButton: {
    backgroundColor: '#6A5ACD',
    paddingVertical: verticalScale(12),
    borderRadius: 10,
    marginTop: 25,
    paddingHorizontal: scale(100),
  },
  submitText: {
    color: '#fff',
    fontSize: moderateScale(18),
    fontWeight: 'bold',
  },
  footerImage: { width: '100%', height: verticalScale(140), marginTop: 30 },
});

export default CreatePinScreen;
