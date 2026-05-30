# Notification Badge Fix - Implementation Summary

## Problem

The notification badge on the home screen was displaying even after notifications were marked as "seen" (read). The user wanted the badge to only show the count of **unread** notifications, and disappear when all notifications are marked as read.

## Root Cause

1. **Missing JWT Authentication**: The `fetchNotificationCount` function in `home.js` was not passing JWT authentication headers to the API, which could cause inconsistent data.
2. **No Socket.IO Event Communication**: When notifications were marked as read in `NotificationScreen.js`, the `home.js` component had no way to immediately refresh its badge count.
3. **Stale Data**: Even though `useFocusEffect` was in place to call `fetchNotificationCount` when returning to home, there was a delay in the API response and state update.

## Solution Implemented

### 1. Enhanced Home Screen Badge Fetching (`home.js`)

**File**: [src/Screens/home.js](src/Screens/home.js)

#### Change 1: Updated `fetchNotificationCount` function

```javascript
const fetchNotificationCount = async () => {
  if (!agentCode) return;
  try {
    const jwtToken = await AsyncStorage.getItem('jwt_token');
    const res = await axios.get(`${BASE_URL}/api/notifications/${agentCode}`, {
      headers: jwtToken ? { Authorization: `Bearer ${jwtToken}` } : {},
    });
    const unread = (res.data?.notifications || []).filter(
      n => !n.isRead,
    ).length;
    console.log(
      `[home.js] Badge count updated: ${unread} unread notifications`,
    );
    setNotificationCount(unread);
  } catch (error) {
    console.log('[home.js] Error fetching notification count:', error.message);
  }
};
```

**Key Changes**:

- ✅ Added JWT token retrieval from AsyncStorage
- ✅ Included `Authorization: Bearer {token}` header in API request
- ✅ Added console logging for debugging badge updates
- ✅ Ensures API response is properly authenticated (prevents 401 errors)

#### Change 2: Added Socket.IO Event Listener

```javascript
socketRef.current.on('notification-read', data => {
  console.log('[home.js] Notification marked as read, refetching count');
  // Refetch count when a notification is marked as read
  fetchNotificationCount();
});
```

**Key Benefits**:

- ✅ Home screen listens for `notification-read` events from NotificationScreen
- ✅ Immediately refetches badge count when any notification is marked as read
- ✅ Real-time badge update without delay

### 2. Enhanced Notification Screen Marking (`NotificationScreen.js`)

**File**: [src/Screens/NotificationScreen.js](src/Screens/NotificationScreen.js)

#### Change 1: Added Socket.IO Client Import

```javascript
import io from 'socket.io-client';
```

#### Change 2: Added Socket Reference

```javascript
const socketRef = useRef(null);
```

#### Change 3: Created Direct Socket Connection

Instead of using the `initializeSocket` service, created a direct socket connection to emit events:

```javascript
useEffect(() => {
  if (!agentCode) {
    console.log('⚠️  [Socket] No agentCode, skipping Socket setup');
    return;
  }

  // Initialize direct socket connection for emitting events
  socketRef.current = io(BASE_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  socketRef.current.on('connect', () => {
    console.log('🔌 [Socket] Connected to server');
    socketRef.current.emit('join-agent', String(agentCode));
  });

  // ... rest of socket setup
}, [agentCode]);
```

#### Change 4: Emit Socket Event on Mark as Read

```javascript
const markAsRead = async notificationId => {
  // ... existing optimistic UI update code ...

  try {
    await markSingleNotificationAsRead(notificationId);
    console.log('✅ [markAsRead] Backend confirmed read status');

    // ADDED: Emit socket event to notify home screen and other listeners
    if (socketRef.current && socketRef.current.connected) {
      console.log('📡 [markAsRead] Emitting notification-read event');
      socketRef.current.emit('notification-read', {
        notificationId,
        agentCode,
      });
    }
  } catch (error) {
    // ... error handling ...
  }
};
```

**Key Benefits**:

- ✅ After marking notification as read, emits `notification-read` event
- ✅ Home screen listener catches this event and refetches badge count
- ✅ Badge count updates in real-time without delay
- ✅ Multiple mark operations (mark single) supported

## How It Works - Data Flow

### When User Marks Notification as Read:

1. **User clicks notification** in NotificationScreen
   ↓
2. **markAsRead(id) is called**
   ↓
3. **Optimistic UI update**: Sets `isRead: true` locally (instant UI feedback)
   ↓
4. **API call**: Sends request to backend to persist the change
   ↓
5. **Socket event emission**: On API success, emits `notification-read` event to Socket.IO server
   ↓
6. **Home screen listener**: Receives `notification-read` event
   ↓
7. **Badge refetch**: Calls `fetchNotificationCount()` to get updated unread count
   ↓
8. **Badge update**: Badge count decreases or disappears (if all notifications are now read)

### When User Returns to Home Screen:

1. **useFocusEffect hook** triggers when app focus returns to home
   ↓
2. **fetchNotificationCount()** is called (existing behavior)
   ↓
3. **API request** made with JWT authentication
   ↓
4. **Unread filter**: `response.data.notifications.filter(n => !n.isRead).length`
   ↓
5. **Badge state updated**: `setNotificationCount(unread)`

## Advantages of This Solution

### 1. **Real-Time Updates**

- Badge count updates immediately when notifications are marked as read
- No need to wait for app focus or manual screen refresh

### 2. **Fallback Mechanism**

- Even if Socket.IO event is missed, `useFocusEffect` ensures refresh on app focus
- Multiple layers of data synchronization prevent stale data

### 3. **Proper Authentication**

- JWT tokens are now properly passed to badge count API
- Prevents authentication errors when fetching notification count

### 4. **Unread-Only Display**

- Badge explicitly filters for `!n.isRead` (unread notifications only)
- Seen notifications are NOT counted in badge

### 5. **Consistent with NotificationScreen UI**

- Home badge count matches NotificationScreen "NEW" tab count
- Both filter for unread notifications only

## Testing Steps

1. ✅ **Navigate to NotificationScreen**

   - See "NEW (X)" and "SEEN (Y)" tabs
   - X = unread count, Y = read count

2. ✅ **Mark notification as read**

   - Click notification → image viewer opens or just mark as read
   - Notification moves from NEW to SEEN tab
   - NEW count decreases by 1

3. ✅ **Check home screen badge**

   - Badge count should decrease immediately (via Socket.IO event)
   - If all notifications marked as read, badge should disappear entirely

4. ✅ **Navigate away and back**

   - Go to different screen, return to home
   - Badge count should match current unread count
   - `useFocusEffect` provides fallback refresh

5. ✅ **Verify no badge when unread = 0**
   - Mark all notifications as read
   - Badge should be completely hidden (not visible on screen)
   - "0" should not appear

## Technical Details

### API Response Format

```json
{
  "success": true,
  "notifications": [
    {
      "_id": "...",
      "title": "...",
      "message": "...",
      "isRead": false,
      "createdAt": "2024-01-01T12:00:00Z"
    }
  ]
}
```

### Filter Logic

```javascript
const unread = (res.data?.notifications || []).filter(n => !n.isRead).length;
```

### Socket.IO Events

- **Event Name**: `notification-read`
- **Emitted From**: NotificationScreen.js (markAsRead function)
- **Received By**: home.js (socket listener)
- **Payload**: `{ notificationId, agentCode }`
- **Action**: Triggers fetchNotificationCount() refresh

## Files Modified

1. **[src/Screens/home.js](src/Screens/home.js)**

   - Enhanced `fetchNotificationCount` with JWT auth
   - Added `notification-read` socket event listener

2. **[src/Screens/NotificationScreen.js](src/Screens/NotificationScreen.js)**
   - Added Socket.IO client import
   - Added direct socket connection in NotificationScreen
   - Added `notification-read` event emission in markAsRead function

## Debugging Logs

All changes include comprehensive console logging for debugging:

### Home Screen Logs

```
[home.js] Badge count updated: 5 unread notifications
[home.js] Notification marked as read, refetching count
[home.js] Error fetching notification count: ...
```

### NotificationScreen Logs

```
📡 [markAsRead] Emitting notification-read event
✅ [markAsRead] Backend confirmed read status
```

## Rollback Instructions (if needed)

To revert these changes:

1. **Remove Socket.IO listener from home.js** (notification-read event handler)
2. **Remove Socket.IO emission from NotificationScreen.js** (in markAsRead function)
3. **Badge will still work** via `useFocusEffect` refetch mechanism (just slower)

## Conclusion

The badge now displays **ONLY unread notification count** and updates in real-time when notifications are marked as read. The solution uses Socket.IO events for immediate updates with a fallback mechanism via `useFocusEffect` for reliability across various scenarios.
