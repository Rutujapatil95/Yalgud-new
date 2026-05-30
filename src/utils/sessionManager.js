import AsyncStorage from '@react-native-async-storage/async-storage';

const SESSION_KEYS = {
  FIRST_TIME_LOGIN: 'first_time_login',
  LAST_LOGIN_TIMESTAMP: 'last_login_timestamp',
  PIN_CREATED: 'pin_created',
  JWT_TOKEN: 'jwt_token',
  USER_DATA: 'user_data',
  SESSION_STATUS: 'session_status',
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

/**
 * Initialize a new session after successful login
 */
export const initializeSession = async (userData, jwtToken) => {
  try {
    const timestamp = Date.now();

    await AsyncStorage.multiSet([
      [SESSION_KEYS.JWT_TOKEN, jwtToken],
      [SESSION_KEYS.USER_DATA, JSON.stringify(userData)],
      [SESSION_KEYS.LAST_LOGIN_TIMESTAMP, timestamp.toString()],
      [SESSION_KEYS.SESSION_STATUS, 'active'],
    ]);

    console.log('✅ Session Initialized');
    return true;
  } catch (error) {
    console.error('❌ Session Initialize Error:', error);
    return false;
  }
};

/**
 * Mark that user has created PIN for first time
 */
export const markPinCreated = async () => {
  try {
    await AsyncStorage.setItem(SESSION_KEYS.PIN_CREATED, 'true');
    await AsyncStorage.setItem(SESSION_KEYS.FIRST_TIME_LOGIN, 'false');
    console.log('✅ PIN Created - First Time Login Complete');
    return true;
  } catch (error) {
    console.error('❌ Mark PIN Created Error:', error);
    return false;
  }
};

/**
 * Check if user is on first-time login
 */
export const isFirstTimeLogin = async () => {
  try {
    const pinCreated = await AsyncStorage.getItem(SESSION_KEYS.PIN_CREATED);
    return !pinCreated;
  } catch (error) {
    console.error('❌ Check First Time Login Error:', error);
    return false;
  }
};

/**
 * Check if PIN has been created by user
 */
export const isPinCreated = async () => {
  try {
    const pinCreated = await AsyncStorage.getItem(SESSION_KEYS.PIN_CREATED);
    return pinCreated === 'true';
  } catch (error) {
    console.error('❌ Check PIN Created Error:', error);
    return false;
  }
};

/**
 * Check if session has expired (7 days)
 */
export const isSessionExpired = async () => {
  try {
    const lastLoginStr = await AsyncStorage.getItem(
      SESSION_KEYS.LAST_LOGIN_TIMESTAMP,
    );
    if (!lastLoginStr) {
      return true; // No session found
    }

    const lastLogin = parseInt(lastLoginStr, 10);
    const now = Date.now();
    const timeDiff = now - lastLogin;

    const isExpired = timeDiff > SEVEN_DAYS_MS;

    if (isExpired) {
      console.log('⏱️ Session Expired - 7 days passed');
    }

    return isExpired;
  } catch (error) {
    console.error('❌ Check Session Expiry Error:', error);
    return true;
  }
};

/**
 * Update last login timestamp (when user enters PIN)
 */
export const updateLastLoginTimestamp = async () => {
  try {
    const timestamp = Date.now();
    await AsyncStorage.setItem(
      SESSION_KEYS.LAST_LOGIN_TIMESTAMP,
      timestamp.toString(),
    );
    console.log('✅ Login Timestamp Updated');
    return true;
  } catch (error) {
    console.error('❌ Update Login Timestamp Error:', error);
    return false;
  }
};

/**
 * Get current session status
 */
export const getSessionStatus = async () => {
  try {
    const status = {
      isAuthenticated: false,
      isPinCreated: false,
      isSessionExpired: false,
      needsLogin: true,
      showPinEntry: false,
      showLoginScreen: true,
    };

    const jwtToken = await AsyncStorage.getItem(SESSION_KEYS.JWT_TOKEN);
    status.isAuthenticated = !!jwtToken;

    if (status.isAuthenticated) {
      const pinCreated = await isPinCreated();
      status.isPinCreated = pinCreated;

      const sessionExpired = await isSessionExpired();
      status.isSessionExpired = sessionExpired;

      if (sessionExpired) {
        status.showLoginScreen = true;
        status.showPinEntry = false;
        status.needsLogin = true;
      } else if (pinCreated) {
        status.showPinEntry = true;
        status.showLoginScreen = false;
        status.needsLogin = false;
      } else {
        status.showLoginScreen = true;
        status.showPinEntry = false;
        status.needsLogin = true;
      }
    }

    return status;
  } catch (error) {
    console.error('❌ Get Session Status Error:', error);
    return {
      isAuthenticated: false,
      isPinCreated: false,
      isSessionExpired: false,
      needsLogin: true,
      showPinEntry: false,
      showLoginScreen: true,
    };
  }
};

/**
 * Logout and clear session
 */
export const clearSession = async () => {
  try {
    await AsyncStorage.multiRemove([
      SESSION_KEYS.JWT_TOKEN,
      SESSION_KEYS.USER_DATA,
      SESSION_KEYS.LAST_LOGIN_TIMESTAMP,
      SESSION_KEYS.PIN_CREATED,
      SESSION_KEYS.SESSION_STATUS,
    ]);

    console.log('✅ Session Cleared');
    return true;
  } catch (error) {
    console.error('❌ Clear Session Error:', error);
    return false;
  }
};

/**
 * Get saved user data
 */
export const getSavedUserData = async () => {
  try {
    const userData = await AsyncStorage.getItem(SESSION_KEYS.USER_DATA);
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('❌ Get User Data Error:', error);
    return null;
  }
};

/**
 * Get saved JWT token
 */
export const getSavedJwtToken = async () => {
  try {
    return await AsyncStorage.getItem(SESSION_KEYS.JWT_TOKEN);
  } catch (error) {
    console.error('❌ Get JWT Token Error:', error);
    return null;
  }
};

/**
 * Check if user was previously logged in
 */
export const hasValidSession = async () => {
  try {
    const jwtToken = await getSavedJwtToken();
    if (!jwtToken) return false;

    const isExpired = await isSessionExpired();
    return !isExpired;
  } catch (error) {
    console.error('❌ Check Valid Session Error:', error);
    return false;
  }
};

export default {
  initializeSession,
  markPinCreated,
  isFirstTimeLogin,
  isPinCreated,
  isSessionExpired,
  updateLastLoginTimestamp,
  getSessionStatus,
  clearSession,
  getSavedUserData,
  getSavedJwtToken,
  hasValidSession,
};
