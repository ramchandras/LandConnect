import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function PropertyMapScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← Back</Text>
      </Pressable>

      <Text style={styles.heading}>Property Map</Text>

      <Text style={styles.message}>
        The interactive property map is available in the Android app.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 25,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7F9F7',
  },
  back: {
    color: '#176B45',
    fontSize: 16,
    marginBottom: 30,
  },
  heading: {
    color: '#176B45',
    fontSize: 27,
    fontWeight: 'bold',
  },
  message: {
    color: '#777',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
});