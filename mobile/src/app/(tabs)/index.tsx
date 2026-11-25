
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>LandConnect</Text>

      <Text style={styles.title}>
        Welcome to the Community!
      </Text>

      <Text style={styles.subtitle}>
        Discover your perfect piece of land.
      </Text>

      <Pressable
        style={styles.button}
        onPress={() => router.push('/explore')}
      >
        <Text style={styles.buttonText}>
          Explore Properties
        </Text>
      </Pressable>

      <Pressable
  style={styles.incomingButton}
  onPress={() => router.push('/map')}
>
  <Text style={styles.buttonText}>
    📍 View Property Map
  </Text>
</Pressable>

      <Pressable
        style={styles.incomingButton}
        onPress={() => router.push('/add-property')}
      >
        <Text style={styles.buttonText}>
          + Add Property
        </Text>
      </Pressable>

      <Pressable
        style={styles.incomingButton}
        onPress={() => router.push('/my-properties')}
      >
        <Text style={styles.buttonText}>
          🏡 My Listings
        </Text>
      </Pressable>
<Pressable
  style={styles.incomingButton}
  onPress={() => router.push('/messages')}
>
  <Text style={styles.buttonText}>
    💬 Messages
  </Text>
</Pressable>
      <Pressable
        style={styles.incomingButton}
        onPress={() => router.push('/incoming-call')}
      >
        <Text style={styles.buttonText}>
          📞 Incoming Calls
        </Text>
      </Pressable>

      <Text style={styles.note}>
        Find land, connect with sellers and explore opportunities.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F7',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  brand: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#176B45',
    marginBottom: 35,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#172B21',
    textAlign: 'center',
  },
  subtitle: {
    color: '#777',
    marginTop: 12,
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#176B45',
    padding: 17,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  incomingButton: {
    backgroundColor: '#254F3B',
    padding: 17,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
    marginTop: 15,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  note: {
    color: '#777',
    fontSize: 12,
    marginTop: 20,
    textAlign: 'center',
  },
});
