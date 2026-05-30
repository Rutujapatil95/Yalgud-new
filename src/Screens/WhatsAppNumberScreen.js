import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ImageBackground,                                                                                                              
} from "react-native";
import { useNavigation } from "@react-navigation/native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const wp = p => SCREEN_WIDTH * (p / 100);
const hp = p => SCREEN_HEIGHT * (p / 100);

export default function WhatsAppNumberScreen() {
  const navigation = useNavigation();
  const [number, setNumber] = useState("");

  const isValid = number.length === 10;

  const handleContinue = () => {
    navigation.navigate("offerscreen", { agentCode: number });
  };

  return (
    <ImageBackground
      source={require("../Images/bgimage.jpg")}
      style={styles.bg}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safe}>
        <StatusBar translucent backgroundColor="transparent" />
 
        {/* CONTENT SECTION */}
        <KeyboardAvoidingView
          style={styles.contentWrapper}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Image
            source={require("../Images/logoto.png")}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.title}>Enter Your WhatsApp Number</Text>

          <TextInput
            keyboardType="number-pad"
            maxLength={10}
            placeholder="Enter 10 Digit Number"
            value={number}
            onChangeText={setNumber}
            style={styles.input}
          />

         
        </KeyboardAvoidingView>

        {/* FIXED BOTTOM CONTINUE BUTTON */}
        <View style={styles.footer}>
          <TouchableOpacity
            disabled={!isValid}
            onPress={handleContinue}
            style={[
              styles.btn,
              { backgroundColor: isValid ? "#25D366" : "#9AC7AA" },
            ]}
          >
            <Text style={styles.btnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },

  contentWrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: wp(8),
    marginTop: hp(5),
  },

  logo: {
    width: wp(40),
    height: wp(40),
    marginBottom: hp(4),
  },

  title: {
    color: "#000",
    fontSize: hp(3),
    fontWeight: "700",
    marginBottom: hp(2.5),
  },

  input: {
    width: "100%",
    height: hp(6.5),
    backgroundColor: "#fff",
    borderRadius: 12,
    fontSize: hp(2.4),
    paddingHorizontal: 20,
    elevation: 5,
    marginBottom: hp(2),
  },

  bottomText: {
    fontSize: hp(1.9),
    color: "#555",
    marginBottom: hp(1),
  },

  footer: {
    width: "100%",
    paddingVertical: hp(2),
    paddingHorizontal: wp(8),
    backgroundColor: "transparent",
  },

  btn: {
    width: "100%",
    paddingVertical: hp(1.8),
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
     marginBottom: hp(21),
  },

  btnText: {
    color: "#fff",
    fontSize: hp(2.4),
    fontWeight: "700",

  },
});
