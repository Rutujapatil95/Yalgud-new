import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
} from 'react-native';

import { NitroSound } from 'react-native-nitro-sound';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { BASE_URL } from '@env';

const SmartOrderScreen = () => {
  const [recording, setRecording] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [loading, setLoading] = useState(false);

  const [agentCode, setAgentCode] = useState(null);
  const [routeCode, setRouteCode] = useState(null);
  const [entryNo, setEntryNo] = useState(null);

  let audioPath = '';

  useEffect(() => {
    const loadAgentData = async () => {
      const savedAgent = await AsyncStorage.getItem('saved_agent_code');
      const savedRoute = await AsyncStorage.getItem('SalesRouteCode');
      const savedEntryNo = await AsyncStorage.getItem('EntryNo');

      if (savedAgent) setAgentCode(savedAgent);
      if (savedRoute) setRouteCode(Number(savedRoute));
      if (savedEntryNo) setEntryNo(savedEntryNo);
    };

    loadAgentData();
  }, []);

  const requestPermission = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }

    return true;
  };

  const startRecording = async () => {
    try {
      const permission = await requestPermission();

      if (!permission) return;

      console.log('Starting recorder...');

      const path = await NitroSound.startRecorder();

      console.log('Recording path:', path);

      audioPath.current = path;

      setRecording(true);
    } catch (error) {
      console.log('Start recording error:', error);
    }
  };

  const stopRecording = async () => {
    try {
      console.log('Stopping recorder...');

      const result = await NitroSound.stopRecorder();

      console.log('Recorder stopped:', result);

      setRecording(false);

      if (result) {
        sendAudioToBackend(result);
      }
    } catch (error) {
      console.log('Stop recording error:', error);
    }
  };

  const sendAudioToBackend = async audioFile => {
    try {
      setLoading(true);

      const formData = new FormData();
      const entryNoValue = entryNo != null ? String(entryNo) : '';

      formData.append('audio', {
        uri: audioFile,
        type: 'audio/wav',
        name: 'speech.wav',
      });

      formData.append('agentCode', agentCode);
      formData.append('routeCode', routeCode);
      formData.append('entryNo', entryNoValue);

      const response = await axios.post(
        `${BASE_URL}/api/voice-orders/process`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      );

      const text = response.data.result;

      setVoiceText(text);

      console.log('Voice text:', text);

      setLoading(false);
    } catch (error) {
      console.log('Backend error:', error);

      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Smart Voice Order</Text>

      <TouchableOpacity
        style={[styles.mic, recording && styles.micActive]}
        onPress={recording ? stopRecording : startRecording}
      >
        <Text style={styles.micText}>
          {recording ? 'Stop Recording' : '🎤 Speak Order'}
        </Text>
      </TouchableOpacity>

      {voiceText !== '' && (
        <Text style={styles.voiceText}>You Said: {voiceText}</Text>
      )}

      {loading && <ActivityIndicator size="large" color="#007bff" />}
    </View>
  );
};

export default SmartOrderScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 50,
    marginTop: 60,
  },

  mic: {
    backgroundColor: '#007bff',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 50,
  },

  micActive: {
    backgroundColor: 'red',
  },

  micText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  voiceText: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: '600',
  },
});
