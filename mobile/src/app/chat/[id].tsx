
import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  getConversation,
  replyToMessage,
  getCurrentUser,
} from '@/services/api';

type Message = {
  id: number;
  senderId: number;
  senderName: string;
  message: string;
  createdAt: string;
};

type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export default function ChatScreen() {
  const router = useRouter();

  const { id, propertyTitle } = useLocalSearchParams<{
    id: string;
    propertyTitle: string;
  }>();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Load logged-in user
  useEffect(() => {
    const loadUser = async () => {
      try {
        const user = await getCurrentUser();
        setCurrentUser(user);
      } catch (error) {
        console.error('User loading error:', error);
      }
    };

    loadUser();
  }, []);

  // Load conversation messages
  const loadMessages = useCallback(async () => {
    if (!id) return;

    try {
      const data = await getConversation(String(id));
      setMessages(data.messages || []);
    } catch (error: any) {
      console.error('Chat loading error:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Initial load and automatic refresh
  useEffect(() => {
    loadMessages();

    const interval = setInterval(() => {
      loadMessages();
    }, 3000);

    return () => clearInterval(interval);
  }, [loadMessages]);

  // Send reply
  const handleSend = async () => {
    if (!input.trim() || sending) return;

    try {
      setSending(true);

      await replyToMessage(String(id), input.trim());

      setInput('');

      await loadMessages();
    } catch (error: any) {
      Alert.alert(
        'Message failed',
        error.message || 'Unable to send message'
      );
    } finally {
      setSending(false);
    }
  };

  // Format message time
  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Render individual message
  const renderMessage = ({ item }: { item: Message }) => {
    const isMine =
      currentUser &&
      String(item.senderId) === String(currentUser.id);

    return (
      <View
        style={[
          styles.messageRow,
          isMine ? styles.myRow : styles.otherRow,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isMine ? styles.myBubble : styles.otherBubble,
          ]}
        >
          {!isMine && (
            <Text style={styles.senderName}>
              {item.senderName}
            </Text>
          )}

          <Text
            style={[
              styles.messageText,
              isMine && styles.myMessageText,
            ]}
          >
            {item.message}
          </Text>

          <Text
            style={[
              styles.time,
              isMine && styles.myTime,
            ]}
          >
            {formatTime(item.createdAt)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>‹</Text>
        </Pressable>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            {propertyTitle || 'Property Chat'}
          </Text>

          <Text style={styles.headerSubtitle}>
            {currentUser?.role || 'Conversation'} · #{id}
          </Text>
        </View>
      </View>

      {/* Messages */}
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator
            size="large"
            color="#176B45"
          />
          <Text style={styles.loadingText}>
            Loading messages...
          </Text>
        </View>
      ) : (
        <FlatList
          data={messages}
          keyExtractor={item => String(item.id)}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          onRefresh={loadMessages}
          refreshing={false}
          ListEmptyComponent={
            <Text style={styles.empty}>
              No messages yet. Start the conversation!
            </Text>
          }
        />
      )}

      {/* Message input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#888"
          value={input}
          onChangeText={setInput}
          multiline
        />

        <Pressable
          style={[
            styles.sendButton,
            (!input.trim() || sending) && styles.disabled,
          ]}
          onPress={handleSend}
          disabled={!input.trim() || sending}
        >
          <Text style={styles.sendText}>
            {sending ? '...' : '➤'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F7',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#176B45',
    padding: 16,
    paddingTop: 25,
  },

  back: {
    color: '#FFFFFF',
    fontSize: 35,
    marginRight: 15,
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },

  headerSubtitle: {
    color: '#D8E9DE',
    fontSize: 12,
    marginTop: 4,
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 10,
    color: '#777',
  },

  messageList: {
    padding: 16,
    paddingBottom: 25,
    flexGrow: 1,
  },

  messageRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },

  myRow: {
    justifyContent: 'flex-end',
  },

  otherRow: {
    justifyContent: 'flex-start',
  },

  messageBubble: {
    maxWidth: '82%',
    padding: 12,
    borderRadius: 14,
  },

  myBubble: {
    backgroundColor: '#176B45',
    borderBottomRightRadius: 3,
  },

  otherBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 3,
    elevation: 1,
  },

  senderName: {
    color: '#176B45',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5,
  },

  messageText: {
    color: '#172B21',
    fontSize: 15,
    lineHeight: 21,
  },

  myMessageText: {
    color: '#FFFFFF',
  },

  time: {
    color: '#888888',
    fontSize: 10,
    textAlign: 'right',
    marginTop: 6,
  },

  myTime: {
    color: '#D8E9DE',
  },

  empty: {
    color: '#777',
    textAlign: 'center',
    marginTop: 50,
  },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: '#E0E5E0',
    gap: 10,
  },

  input: {
    flex: 1,
    maxHeight: 100,
    backgroundColor: '#F2F5F2',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#172B21',
  },

  sendButton: {
    backgroundColor: '#176B45',
    width: 45,
    height: 45,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },

  sendText: {
    color: '#FFFFFF',
    fontSize: 21,
  },

  disabled: {
    opacity: 0.5,
  },
});
