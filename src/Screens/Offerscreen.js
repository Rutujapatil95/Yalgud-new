// import React, { useRef, useState, useEffect } from 'react';
// import {
//   SafeAreaView,
//   View,
//   Text,
//   Image,
//   StyleSheet,
//   TouchableOpacity,
//   FlatList,
//   Dimensions,
//   StatusBar,
//   Animated,
//   ImageBackground,
//   ActivityIndicator,
// } from 'react-native';
// import { useNavigation, useRoute } from '@react-navigation/native';

// const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
// const MAX_CONTENT_WIDTH = 650;

// import { BASE_URL } from '@env';

// // const BASE_URL = 'http://192.168.1.4:8002';
// import AsyncStorage from '@react-native-async-storage/async-storage';

// const wp = p => SCREEN_WIDTH * (p / 100);
// const hp = p => SCREEN_HEIGHT * (p / 100);

// const Offerscreen = () => {
//   const navigation = useNavigation();
//   const route = useRoute();

//   const flatListRef = useRef(null);
//   const [offers, setOffers] = useState([]);
//   const [currentIndex, setCurrentIndex] = useState(0);
//   const [loading, setLoading] = useState(true);

//   const { agentCode } = route.params || {};
//   const [jwtToken, setJwtToken] = useState(null);

//   useEffect(() => {
//     const loadToken = async () => {
//       const token = await AsyncStorage.getItem('jwt_token');
//       setJwtToken(token);
//     };
//     loadToken();
//   }, []);

//   useEffect(() => {
//     if (!jwtToken) return;

//     const fetchOffers = async () => {
//       try {
//         const response = await fetch(`${BASE_URL}/api/advertisements/`, {
//           method: 'GET',
//           headers: {
//             'Content-Type': 'application/json',
//             ...(jwtToken && { Authorization: `Bearer ${jwtToken}` }),
//           },
//         });

//         const data = await response.json();
//         setOffers(data);
//       } catch (error) {
//         console.log('❌ Error fetching advertisements:', error);
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchOffers();
//   }, [jwtToken]);

//   useEffect(() => {
//     if (offers.length === 0) return;

//     const interval = setInterval(() => {
//       const nextIndex = (currentIndex + 1) % offers.length;
//       flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
//       setCurrentIndex(nextIndex);
//     }, 3000);

//     return () => clearInterval(interval);
//   }, [currentIndex, offers]);

//   const handleScroll = event => {
//     const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
//     setCurrentIndex(index);
//   };

//   const renderOfferItem = ({ item, index }) => {
//     const isActive = index === currentIndex;

//     return (
//       <Animated.View
//         style={[
//           styles.offerContainer,
//           isActive && { transform: [{ scale: 1.05 }] },
//         ]}
//       >
//         <Image
//           source={{ uri: item.image }}
//           style={styles.offerImage}
//           resizeMode="cover"
//         />
//       </Animated.View>
//     );
//   };

//   if (loading) {
//     return (
//       <View
//         style={[
//           styles.background,
//           { justifyContent: 'center', alignItems: 'center' },
//         ]}
//       >
//         <ActivityIndicator size="large" color="#2563EB" />
//       </View>
//     );
//   }

//   return (
//     <ImageBackground
//       source={require('../Images/bgimage.jpg')}
//       style={styles.background}
//       resizeMode="cover"
//     >
//       <SafeAreaView style={styles.container}>
//         <StatusBar
//           translucent
//           backgroundColor="transparent"
//           barStyle="light-content"
//         />

//         <View style={styles.header}>
//           <Image
//             source={require('../Images/logoto.png')}
//             style={styles.logo}
//             resizeMode="contain"
//           />
//           <Text style={styles.title}>Yalgud Dairy</Text>
//         </View>

//         {offers.length > 0 ? (
//           <>
//             <FlatList
//               ref={flatListRef}
//               data={offers}
//               keyExtractor={(_, i) => i.toString()}
//               renderItem={renderOfferItem}
//               horizontal
//               pagingEnabled
//               showsHorizontalScrollIndicator={false}
//               onScroll={handleScroll}
//               style={{ flexGrow: 0 }}
//             />

//             <View style={styles.pagination}>
//               {offers.map((_, index) => (
//                 <View
//                   key={index}
//                   style={[
//                     styles.dot,
//                     {
//                       backgroundColor:
//                         currentIndex === index ? '#8000ff' : '#ccc',
//                     },
//                   ]}
//                 />
//               ))}
//             </View>
//           </>
//         ) : (
//           <Text style={styles.noOfferText}>No offers available</Text>
//         )}

//         <TouchableOpacity
//           style={styles.skipButton}
//           onPress={() => navigation.navigate('home', { agentCode })}
//         >
//           <Text style={styles.skipText}>Skip</Text>
//         </TouchableOpacity>
//       </SafeAreaView>
//     </ImageBackground>
//   );
// };

// const styles = StyleSheet.create({
//   background: {
//     flex: 1,
//     width: '100%',
//     height: '100%',
//   },

//   container: {
//     flex: 1,
//     alignItems: 'center',
//     paddingTop: hp(12),
//   },

//   header: {
//     alignItems: 'center',
//     marginBottom: hp(3),
//     marginTop: hp(5),
//     width: '90%',
//     maxWidth: MAX_CONTENT_WIDTH,
//   },

//   logo: {
//     width: wp(35),
//     height: wp(35),
//     marginTop: -hp(9),
//   },

//   title: {
//     fontSize: hp(3.2),
//     fontWeight: '700',
//     color: '#000',
//     marginTop: hp(4),
//     textAlign: 'center',
//   },

//   offerContainer: {
//     width: SCREEN_WIDTH,
//     justifyContent: 'center',
//     alignItems: 'center',
//     height: hp(45),
//   },

//   offerImage: {
//     width: wp(80),
//     height: hp(45),
//     borderRadius: 22,
//     backgroundColor: '#f0f0f0',
//   },

//   pagination: {
//     flexDirection: 'row',
//     marginVertical: hp(2.5),
//     justifyContent: 'center',
//     width: '100%',
//     maxWidth: MAX_CONTENT_WIDTH,
//   },

//   dot: {
//     width: 12,
//     height: 12,
//     borderRadius: 6,
//     marginHorizontal: 5,
//   },

//   skipButton: {
//     borderWidth: 1.5,
//     borderColor: '#000',
//     paddingVertical: hp(1.5),
//     paddingHorizontal: wp(25),
//     borderRadius: 10,
//     backgroundColor: '#2563EB',
//   },

//   skipText: {
//     color: '#fff',
//     fontSize: hp(2.2),
//     fontWeight: '600',
//     textAlign: 'center',
//   },

//   noOfferText: {
//     color: '#000',
//     fontSize: wp(4.5),
//     marginTop: hp(2),
//   },
// });

// export default Offerscreen;

import React, { useRef, useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  StatusBar,
  Animated,
  ImageBackground,
  ActivityIndicator,
} from 'react-native';
// use navigation/route from props to avoid hook call outside navigator
import AsyncStorage from '@react-native-async-storage/async-storage';
// import { BASE_URL } from '@env';
import { BASE_URL } from '@env';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MAX_CONTENT_WIDTH = 650;

const wp = p => SCREEN_WIDTH * (p / 100);
const hp = p => SCREEN_HEIGHT * (p / 100);

const Offerscreen = ({ navigation, route }) => {
  const flatListRef = useRef(null);

  const [offers, setOffers] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [jwtToken, setJwtToken] = useState(null);
  const [isReady, setIsReady] = useState(false);

  const { agentCode } = route.params || {};

  /** ---------------- LOAD TOKEN ---------------- */
  useEffect(() => {
    const loadToken = async () => {
      const token = await AsyncStorage.getItem('jwt_token');
      setJwtToken(token);
      setIsReady(true);

      if (!token) {
        // no token -> stop loader and let UI show message or navigate
        setLoading(false);
      }
    };
    loadToken();
  }, []);

  /** ---------------- FETCH ADS ---------------- */
  useEffect(() => {
    if (!isReady) return;

    if (!jwtToken) return;

    const fetchOffers = async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/advertisement`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${jwtToken}`,
          },
        });

        const data = await response.json();

        const formattedAds = data.map(ad => ({
          ...ad,
          image: `http://193.203.161.210:8002${ad.advertisementBanner}`,
        }));

        setOffers(formattedAds);
      } catch (error) {
        console.log('❌ Error fetching advertisements:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOffers();
  }, [jwtToken, isReady]);

  /** ---------------- AUTO SCROLL ---------------- */
  useEffect(() => {
    if (offers.length === 0) return;

    const interval = setInterval(() => {
      const nextIndex = (currentIndex + 1) % offers.length;
      flatListRef.current?.scrollToIndex({
        index: nextIndex,
        animated: true,
      });
      setCurrentIndex(nextIndex);
    }, 3000);

    return () => clearInterval(interval);
  }, [currentIndex, offers]);

  const handleScroll = event => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setCurrentIndex(index);
  };

  /** ---------------- RENDER ITEM ---------------- */
  const renderOfferItem = ({ item, index }) => {
    const isActive = index === currentIndex;

    return (
      <Animated.View
        style={[
          styles.offerContainer,
          isActive && { transform: [{ scale: 1.05 }] },
        ]}
      >
        <Image
          source={{ uri: item.image }}
          style={styles.offerImage}
          resizeMode="cover"
        />
      </Animated.View>
    );
  };

  /** ---------------- LOADER / FALLBACK ---------------- */
  if (!isReady || loading) {
    return (
      <View
        style={[
          styles.background,
          { justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  if (!jwtToken) {
    return (
      <View
        style={[
          styles.background,
          { justifyContent: 'center', alignItems: 'center', padding: 20 },
        ]}
      >
        <Text style={{ color: '#000', textAlign: 'center' }}>
          Authentication missing. Please login again.
        </Text>
      </View>
    );
  }

  return (
    <ImageBackground
      source={require('../Images/bgimage.jpg')}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container}>
        <StatusBar translucent backgroundColor="transparent" />

        <View style={styles.header}>
          <Image
            source={require('../Images/logoto.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Yalgud Dairy</Text>
        </View>

        {offers.length > 0 ? (
          <>
            <FlatList
              ref={flatListRef}
              data={offers}
              horizontal
              pagingEnabled
              keyExtractor={(item, index) => index.toString()}
              renderItem={renderOfferItem}
              showsHorizontalScrollIndicator={false}
              onScroll={handleScroll}
            />

            <View style={styles.pagination}>
              {offers.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        currentIndex === index ? '#8000ff' : '#ccc',
                    },
                  ]}
                />
              ))}
            </View>
          </>
        ) : (
          <Text style={styles.noOfferText}>No offers available</Text>
        )}

        <TouchableOpacity
          style={styles.skipButton}
          onPress={() => navigation.navigate('home', { agentCode })}
        >
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: { flex: 1 },
  container: { flex: 1, alignItems: 'center', paddingTop: hp(12) },

  header: {
    alignItems: 'center',
    marginBottom: hp(3),
    marginTop: hp(5),
    width: '90%',
    maxWidth: MAX_CONTENT_WIDTH,
  },

  logo: {
    width: wp(35),
    height: wp(35),
    marginTop: -hp(9),
  },

  title: {
    fontSize: hp(3.2),
    fontWeight: '700',
    color: '#000',
    marginTop: hp(4),
  },

  offerContainer: {
    width: SCREEN_WIDTH,
    height: hp(45),
    justifyContent: 'center',
    alignItems: 'center',
  },

  offerImage: {
    width: wp(80),
    height: hp(45),
    borderRadius: 22,
    backgroundColor: '#f0f0f0',
  },

  pagination: {
    flexDirection: 'row',
    marginVertical: hp(2.5),
    justifyContent: 'center',
  },

  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginHorizontal: 5,
  },

  skipButton: {
    borderWidth: 1.5,
    borderColor: '#000',
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(25),
    borderRadius: 10,
    backgroundColor: '#2563EB',
    marginBottom: hp(7),
  },

  skipText: {
    color: '#fff',
    fontSize: hp(2.2),
    fontWeight: '600',
  },

  noOfferText: {
    color: '#000',
    fontSize: wp(4.5),
    marginTop: hp(2),
  },
});

export default Offerscreen;
