import io from 'socket.io-client';

/**
 * Socket.IO Service
 * Manages real-time notification communication with the backend
 */
import { BASE_URL } from '@env';
let socket = null;

/**
 * Initialize Socket.IO connection for the agent
 * @param {string} agentCode - The agent code to join
 * @param {Function} onNewNotification - Callback when new notification arrives
 * @returns {Object} - Socket instance
 */
export const initializeSocket = (agentCode, onNewNotification) => {
  if (!agentCode) {
    console.warn(
      '❌ [socketService] Cannot initialize socket: agentCode is required',
    );
    return null;
  }

  try {
    console.log('🔌 [socketService] Closing existing socket if any');
    // Close existing socket if any
    if (socket) {
      socket.disconnect();
    }

    console.log(
      '🔌 [socketService] Creating new socket connection to:',
      BASE_URL,
    );
    // Create new socket connection
    socket = io(BASE_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    console.log('📍 [socketService] Emitting join-agent with code:', agentCode);
    // Join agent room
    socket.emit('join-agent', agentCode);

    // Listen for new notifications
    socket.on('new-notification', notification => {
      console.log(
        '🔔 [socketService] Received new-notification event:',
        notification,
      );
      if (typeof onNewNotification === 'function') {
        console.log('📢 [socketService] Calling onNewNotification callback');
        onNewNotification(notification);
      }
    });

    // Connection handlers
    socket.on('connect', () => {
      console.log('✅ [socketService] Socket connected to server');
      socket.emit('join-agent', agentCode);
    });

    socket.on('disconnect', () => {
      console.log('❌ [socketService] Socket disconnected from server');
    });

    socket.on('error', error => {
      console.error('❌ [socketService] Socket error:', error);
    });

    console.log('✅ [socketService] Socket initialization complete');
    return socket;
  } catch (error) {
    console.error('❌ [socketService] Error initializing socket:', error);
    return null;
  }
};

/**
 * Get the current socket instance
 * @returns {Object|null} - Socket instance or null
 */
export const getSocket = () => {
  return socket;
};

/**
 * Disconnect the socket
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

/**
 * Re-join agent room (useful for reconnection)
 * @param {string} agentCode - The agent code
 */
export const rejoinAgentRoom = agentCode => {
  if (socket && socket.connected) {
    socket.emit('join-agent', agentCode);
    console.log(`Rejoined room for agent: ${agentCode}`);
  }
};

/**
 * Check if socket is connected
 * @returns {boolean}
 */
export const isSocketConnected = () => {
  return socket && socket.connected;
};

/**
 * Set up reconnection listener
 * @param {Function} onReconnect - Callback when reconnected
 */
export const onSocketReconnect = onReconnect => {
  if (socket) {
    socket.on('connect', onReconnect);
  }
};

/**
 * Remove specific event listener
 * @param {string} eventName - Event name
 */
export const removeSocketListener = eventName => {
  if (socket) {
    socket.off(eventName);
  }
};

/**
 * Listen to custom socket event
 * @param {string} eventName - Event name
 * @param {Function} callback - Event callback
 */
export const onSocketEvent = (eventName, callback) => {
  if (socket) {
    socket.on(eventName, callback);
  }
};
