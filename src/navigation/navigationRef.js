import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

export function navigate(name, params) {
  if (navigationRef.isReady()) {
    console.log('✅ Root navigating to:', name);
    navigationRef.navigate(name, params);
  } else {
    console.log('❌ Navigation not ready');
  }
}
