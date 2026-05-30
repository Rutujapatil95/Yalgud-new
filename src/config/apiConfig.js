// API Configuration for Testing
// Update this file with your local IP address
import { BASE_URL } from '@env';
export const API_CONFIG = {
  // Your machine IP address
  DEVICE_IP: BASE_URL.replace(/https?:\/\//, '').split(':')[0],

  // Backend port (Node.js/Express)
  BACKEND_PORT: 8002,

  // Frontend port (React)
  FRONTEND_PORT: 3000,

  // Build URLs
  get BACKEND_URL() {
    return `http://${this.DEVICE_IP}:${this.BACKEND_PORT}`;
  },

  get FRONTEND_URL() {
    return `http://${this.DEVICE_IP}:${this.FRONTEND_PORT}`;
  },

  // API Endpoints
  AGENT_LOGIN: '/api/agent/login',
  AGENT_DATA: '/api/agent/',
  SEND_OTP: '/api/whatsapp-otp/send-otp',
  VERIFY_OTP: '/api/whatsapp-otp/verify-otp',
  RESEND_OTP: '/api/whatsapp-otp/resend-otp',
  REPORT_ISSUE: '/api/whatsapp-otp/report-issue',
};

// Log configuration for debugging
console.log('🔧 API Configuration Loaded:');
console.log(`   Backend URL: ${API_CONFIG.BACKEND_URL}`);
console.log(`   Frontend URL: ${API_CONFIG.FRONTEND_URL}`);
