
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  getProperty,
  createCallInvitation,
  sendMessage,
} from '@/services/api';

type Property = {
  id: number;
  title: string;
  location: string;
  price: number;
  area: string;
  type: string;
  description: string;
};

export default function PropertyDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [calling, setCalling] = useState(false);

  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const loadProperty = async () => {
      try {
        const data = await getProperty(String(id));
        setProperty(data);
      } catch (err) {
        setError('Unable to load property details.');
      } finally {
        setLoading(false);
      }
    };

    if (id) loadProperty();
  }, [id]);

  // Send message to property owner
  const contactSeller = async () => {
    if (!property || sending) return;

    if (!message.trim()) {
      Alert.alert('Message required', 'Please enter a message.');
      return;
    }

    try {
      setSending(true);

      const result = await sendMessage(
        property.id,
        message.trim()
      );

      setMessage('');

      router.push({
        pathname: '/chat/[id]',
        params: {
          id: String(result.conversationId),
          propertyTitle: property.title,
        },
      });
    } catch (err: any) {
      Alert.alert(
        'Unable to send message',
        err.message || 'Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  // Audio and video calls
  const startCall = async (mode: 'audio' | 'video') => {
    if (!property || calling) return;

    try {
      setCalling(true);

      const roomName = `property-${property.id}`;

      await createCallInvitation(
        roomName,
        'buyer-101',
        'seller-101',
        mode
      );

      router.push({
        pathname: '/call/[id]',
        params: {
          id: String(property.id),
          roomName,
          mode,
          identity: 'buyer-101',
        },
      });
    } catch (err) {
      console.error('Unable to start call:', err);

      Alert.alert(
        'Call failed',
        'Unable to create the call invitation. Please try again.'
      );
    } finally {
      setCalling(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#176B45" />
        <Text>Loading property...</Text>
      </View>
    );
  }

  if (error || !property) {
    return (
      <View style={styles.center}>
        <Text>{error || 'Property not found'}</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable onPress={() => router.back()}>
        <Text style={styles.backText}>← Back to Properties</Text>
      </Pressable>

      <View style={styles.image}>
        <Text style={styles.imageEmoji}>🏡</Text>
        <Text style={styles.imageLabel}>
          {property.type} Land
        </Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>{property.title}</Text>

        <Text style={styles.location}>
          📍 {property.location}
        </Text>

        <Text style={styles.price}>
          ₹{Number(property.price).toLocaleString('en-IN')}
        </Text>

        <View style={styles.infoContainer}>
          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Land Area</Text>
            <Text style={styles.infoValue}>{property.area}</Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Property Type</Text>
            <Text style={styles.infoValue}>{property.type}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Property Description
        </Text>

        <Text style={styles.description}>
          {property.description}
        </Text>

        <Text style={styles.sectionTitle}>
          Location Details
        </Text>

        <Text style={styles.description}>
          {property.location}
        </Text>

        {/* Contact Seller */}
        <View style={styles.messageSection}>
          <Text style={styles.sectionTitle}>
            Contact Seller
          </Text>

          <Text style={styles.messageHint}>
            Interested in this property? Send an enquiry
            to the property owner.
          </Text>

          <TextInput
            style={styles.messageInput}
            placeholder="Write your message here..."
            placeholderTextColor="#888"
            multiline
            value={message}
            onChangeText={setMessage}
            textAlignVertical="top"
          />

          <Pressable
            style={[
              styles.messageButton,
              sending && styles.disabledButton,
            ]}
            disabled={sending}
            onPress={contactSeller}
          >
            <Text style={styles.messageButtonText}>
              {sending ? 'Sending...' : '💬 Send Message'}
            </Text>
          </Pressable>
        </View>

        {/* Audio Call */}
        <Pressable
          style={[
            styles.callButton,
            calling && styles.disabledButton,
          ]}
          disabled={calling}
          onPress={() => startCall('audio')}
        >
          <Text style={styles.callText}>
            {calling ? 'Starting call...' : '📞 Audio Call'}
          </Text>
        </Pressable>

        {/* Video Call */}
        <Pressable
          style={[
            styles.callButton,
            calling && styles.disabledButton,
          ]}
          disabled={calling}
          onPress={() => startCall('video')}
        >
          <Text style={styles.callText}>
            {calling ? 'Starting call...' : '📹 Video Call'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F7',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  backText: {
    color: '#176B45',
    fontWeight: 'bold',
    padding: 20,
  },
  image: {
    height: 240,
    backgroundColor: '#E2EEE5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageEmoji: {
    fontSize: 85,
  },
  imageLabel: {
    color: '#176B45',
    fontWeight: 'bold',
  },
  content: {
    padding: 22,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#172B21',
  },
  location: {
    color: '#777',
    marginTop: 10,
    fontSize: 15,
  },
  price: {
    color: '#176B45',
    fontSize: 27,
    fontWeight: 'bold',
    marginTop: 20,
  },
  infoContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 25,
  },
  infoBox: {
    flex: 1,
    backgroundColor: '#E7F0E9',
    padding: 16,
    borderRadius: 12,
  },
  infoLabel: {
    color: '#777',
    fontSize: 12,
  },
  infoValue: {
    color: '#172B21',
    fontWeight: 'bold',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    marginTop: 28,
    marginBottom: 12,
    color: '#172B21',
  },
  description: {
    color: '#666',
    fontSize: 15,
    lineHeight: 24,
  },
  messageSection: {
    marginTop: 10,
  },
  messageHint: {
    color: '#777',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 12,
  },
  messageInput: {
    minHeight: 110,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE5DE',
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: '#172B21',
  },
  messageButton: {
    backgroundColor: '#176B45',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  messageButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  callButton: {
    borderColor: '#176B45',
    borderWidth: 1,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 10,
  },
  disabledButton: {
    opacity: 0.5,
  },
  callText: {
    color: '#176B45',
    fontWeight: 'bold',
  },
});
