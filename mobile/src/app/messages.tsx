
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';

import { getConversations } from '@/services/api';

type Conversation = {
  id: string;
  propertyId: number;
  propertyTitle: string;
  lastMessage: {
    message: string;
    senderName: string;
    createdAt: string;
  } | null;
  messageCount: number;
};

export default function MessagesScreen() {
  const router = useRouter();

  const [conversations, setConversations] =
    useState<Conversation[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadConversations = async () => {
    try {
      const data = await getConversations();
      setConversations(data || []);
    } catch (error: any) {
      Alert.alert(
        'Messages',
        error.message || 'Unable to load conversations'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [])
  );

  const openConversation = (conversation: Conversation) => {
    router.push({
      pathname: '/chat/[id]',
      params: {
        id: conversation.id,
        propertyTitle: conversation.propertyTitle,
      },
    });
  };

  const formatDate = (date: string) => {
    if (!date) return '';

    return new Date(date).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderConversation = ({
    item,
  }: {
    item: Conversation;
  }) => (
    <Pressable
      style={styles.card}
      onPress={() => openConversation(item)}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>🏡</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.propertyTitle}>
          {item.propertyTitle}
        </Text>

        <Text style={styles.lastMessage} numberOfLines={1}>
          {item.lastMessage?.message || 'Start a conversation'}
        </Text>

        <Text style={styles.messageCount}>
          {item.messageCount} message(s)
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={styles.date}>
          {item.lastMessage
            ? formatDate(item.lastMessage.createdAt)
            : ''}
        </Text>
        <Text style={styles.arrow}>›</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>LandConnect</Text>
        <Text style={styles.heading}>Messages</Text>
        <Text style={styles.subtitle}>
          Your property conversations
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#176B45"
          style={{ marginTop: 40 }}
        />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={item => item.id}
          renderItem={renderConversation}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadConversations();
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={styles.emptyTitle}>
                No messages yet
              </Text>
              <Text style={styles.emptyText}>
                Open a property and contact its seller
                to start a conversation.
              </Text>

              <Pressable
                style={styles.exploreButton}
                onPress={() => router.push('/explore')}
              >
                <Text style={styles.buttonText}>
                  Explore Properties
                </Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F7',
  },
  header: {
    padding: 24,
    paddingTop: 35,
  },
  brand: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#176B45',
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#172B21',
    marginTop: 20,
  },
  subtitle: {
    color: '#777',
    marginTop: 7,
  },
  list: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E2EEE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 23,
  },
  content: {
    flex: 1,
    marginLeft: 12,
  },
  propertyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#172B21',
  },
  lastMessage: {
    color: '#666',
    marginTop: 6,
    fontSize: 13,
  },
  messageCount: {
    color: '#176B45',
    fontSize: 11,
    marginTop: 5,
  },
  right: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  date: {
    color: '#888',
    fontSize: 10,
  },
  arrow: {
    fontSize: 25,
    color: '#176B45',
    marginTop: 5,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingTop: 65,
  },
  emptyIcon: {
    fontSize: 55,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#172B21',
    marginTop: 15,
  },
  emptyText: {
    color: '#777',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 21,
  },
  exploreButton: {
    backgroundColor: '#176B45',
    padding: 15,
    borderRadius: 9,
    marginTop: 22,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
