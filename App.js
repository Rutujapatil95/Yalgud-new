import React, { createContext, useState, useEffect } from 'react';
import { Alert, Linking, AppState } from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Provider } from 'react-redux';
import { store } from './redux/store';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import VersionCheck from 'react-native-version-check';

import GlobalNotificationListener from './src/components/GlobalNotificationListener';
import Toast from 'react-native-toast-message';
import * as sessionManager from './src/utils/sessionManager';

// Screens
import LoginScreen from './src/Screens/LoginScreen';
import EnhancedLoginScreen from './src/Screens/EnhancedLoginScreen';
import HomeScreen from './src/Screens/home';
import CreatePinScreen from './src/Screens/CreatePinScreen';
import EnterPinScreen from './src/Screens/EnterPinScreen';
import SuccessLoginScreen from './src/Screens/SuccessLoginScreen';
import UserDetailsScreen from './src/Screens/UserDetailsScreen';
import Offerscreen from './src/Screens/Offerscreen';
import ProductScreen from './src/Screens/ProductScreen';
import AddToCartScreen from './src/Screens/AddToCartScreen';
import CheckoutScreen from './src/Screens/CheckoutScreen';
import EnterScreen from './src/Screens/EnterScreen';
import ProfileScreen from './src/Screens/ProfileScreen';
import CategoryProductsScreen from './src/Screens/CategoryProductsScreen';
import HistoryScreen from './src/Screens/HistoryScreen';
import TemplateScreen from './src/Screens/TemplateScreen';
import CategoryTemplatesScreen from './src/Screens/CategoryTemplatesScreen';
import WhatsAppNumberScreen from './src/Screens/WhatsAppNumberScreen';
import WhatsAppPhoneSelectionScreen from './src/Screens/WhatsAppPhoneSelection';
import WhatsAppOtpVerificationScreen from './src/Screens/WhatsAppOtpVerificationScreen';
import ReportPhoneIssueScreen from './src/Screens/ReportPhoneIssueScreen';
import NotificationScreen from './src/Screens/NotificationScreen';
import SearchItemsScreen from './src/Screens/SearchItemsScreen';
import ArchiveScreen from './src/Screens/ArchiveScreen';
import SmartOrderScreen from './src/Screens/SmartOrderScreen';

export const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState('en');

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
};

const Stack = createNativeStackNavigator();

export default function App() {
  const [initialRouteName, setInitialRouteName] = useState('LoginScreen');
  const [appLoaded, setAppLoaded] = useState(false);
  const appState = React.useRef(AppState.currentState);

  useEffect(() => {
    checkInitialRoute();
    checkAppUpdate();

    // Setup app state listener for background/foreground
    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );

    return () => {
      subscription.remove();
    };
  }, []);

  const handleAppStateChange = async state => {
    appState.current = state;

    if (state === 'active') {
      // App has come to foreground - check if session expired
      console.log('📱 App came to foreground');
      const isExpired = await sessionManager.isSessionExpired();
      if (isExpired) {
        console.log(
          '⏱️ Session expired while app was backgrounded - forcing logout',
        );
        // Session has expired - can be handled by checking on each navigation
      }
    }
  };

  const checkInitialRoute = async () => {
    try {
      const sessionStatus = await sessionManager.getSessionStatus();

      console.log('🔍 Session Status:', sessionStatus);

      let route = 'LoginScreen';

      if (sessionStatus.isAuthenticated && !sessionStatus.isSessionExpired) {
        if (sessionStatus.isPinCreated && sessionStatus.showPinEntry) {
          // User has PIN and session is valid - show PIN entry
          route = 'EnterPinScreen';
        } else {
          // First time after login - show PIN creation
          route = 'CreatePinScreen';
        }
      } else if (sessionStatus.isSessionExpired) {
        // Session expired - show login
        console.log('⏱️ Session Expired - Forcing Re-login');
        route = 'LoginScreen';
      } else {
        // Not authenticated - show login
        route = 'LoginScreen';
      }

      setInitialRouteName(route);
      console.log('✅ Initial Route Set:', route);
    } catch (error) {
      console.log('Error checking initial route:', error);
      setInitialRouteName('EnhancedLogin');
    } finally {
      setAppLoaded(true);
    }
  };

  const checkAppUpdate = async () => {
    try {
      const update = await VersionCheck.needUpdate();

      if (update.isNeeded) {
        Alert.alert(
          'Update Available',
          'A new version of the app is available. Please update from Play Store.',
          [
            {
              text: 'Update',
              onPress: () =>
                Linking.openURL(
                  'https://play.google.com/store/apps/details?id=com.yalgud',
                ),
            },
          ],
          { cancelable: false },
        );
      }
    } catch (error) {
      console.log('Version check error:', error);
    }
  };

  if (!appLoaded) {
    return null; // Show loading state while checking session
  }

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <LanguageProvider>
          <NavigationContainer>
            <Stack.Navigator
              initialRouteName={initialRouteName}
              screenOptions={{ headerShown: false }}
            >
              <Stack.Screen
                name="EnhancedLogin"
                component={EnhancedLoginScreen}
              />
              <Stack.Screen name="LoginScreen" component={LoginScreen} />
              <Stack.Screen name="EnterPinScreen" component={EnterPinScreen} />
              <Stack.Screen
                name="WhatsAppPhoneSelection"
                component={WhatsAppPhoneSelectionScreen}
              />
              <Stack.Screen
                name="WhatsAppOtpVerification"
                component={WhatsAppOtpVerificationScreen}
              />
              <Stack.Screen
                name="ReportPhoneIssue"
                component={ReportPhoneIssueScreen}
              />
              <Stack.Screen name="home" component={HomeScreen} />
              <Stack.Screen
                name="CreatePinScreen"
                component={CreatePinScreen}
              />
              <Stack.Screen
                name="SuccessLoginScreen"
                component={SuccessLoginScreen}
              />
              <Stack.Screen
                name="UserDetailsScreen"
                component={UserDetailsScreen}
              />
              <Stack.Screen name="Offerscreen" component={Offerscreen} />
              <Stack.Screen name="ProductScreen" component={ProductScreen} />
              <Stack.Screen
                name="AddToCartScreen"
                component={AddToCartScreen}
              />
              <Stack.Screen name="CheckoutScreen" component={CheckoutScreen} />
              <Stack.Screen name="EnterScreen" component={EnterScreen} />
              <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
              <Stack.Screen
                name="CategoryProductsScreen"
                component={CategoryProductsScreen}
              />
              <Stack.Screen name="HistoryScreen" component={HistoryScreen} />
              <Stack.Screen name="TemplateScreen" component={TemplateScreen} />
              <Stack.Screen
                name="CategoryTemplatesScreen"
                component={CategoryTemplatesScreen}
              />
              <Stack.Screen
                name="WhatsAppNumberScreen"
                component={WhatsAppNumberScreen}
              />
              <Stack.Screen
                name="SearchItemsScreen"
                component={SearchItemsScreen}
              />
              <Stack.Screen
                name="NotificationScreen"
                component={NotificationScreen}
              />
              <Stack.Screen name="ArchiveScreen" component={ArchiveScreen} />
              <Stack.Screen
                name="SmartOrderScreen"
                component={SmartOrderScreen}
              />
            </Stack.Navigator>

            {/* Global Notification Listener */}
            <GlobalNotificationListener />

            {/* Toast */}
            <Toast />
          </NavigationContainer>
        </LanguageProvider>
      </SafeAreaProvider>
    </Provider>
  );
}
