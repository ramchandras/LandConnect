
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  getIncomingCalls,
  respondToCall,
} from '../services/api';

type Invitation = {
  callId: string;
  roomName: string;
  callerIdentity: string;
  receiverIdentity: string;
  mode: 'audio' | 'video';
  status: string;
};

export default function IncomingCallsScreen() {
  const router = useRouter();
  const [calls, setCalls] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  const receiverIdentity = 'seller-101';

  async function loadCalls() {
    try {
      const result = await getIncomingCalls(receiverIdentity);
      setCalls(result.data || []);
    } catch (error) {
      console.log('Incoming calls error:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCalls();

    const interval = setInterval(loadCalls, 3000);
    return () => clearInterval(interval);
  }, []);

  async function handleResponse(
    call: Invitation,
    action: 'accept' | 'reject'
  ) {
    try {
      setProcessing(call.callId);

      await respondToCall(call.callId, action);

      setCalls(current =>
        current.filter(item => item.callId !== call.callId)
      );

      if (action === 'accept') {
        router.push({
          pathname: '/call/[id]',
          params: {
            id: call.callId,
            roomName: call.roomName,
            mode: call.mode,
            identity: receiverIdentity,
          },
        });
      } else {
        Alert.alert('Call rejected', 'The incoming call was rejected.');
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to respond to this call.');
      console.log(error);
    } finally {
      setProcessing(null);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Incoming Calls</Text>
      <Text style={styles.subtitle}>
        Your LandConnect call invitations
      </Text>

      {loading ? (
        <ActivityIndicator size="large" />
      ) : calls.length === 0 ? (
        <Text style={styles.empty}>
          No incoming calls. Waiting for calls...
        </Text>
      ) : (
        calls.map(call => (
          <View key={call.callId} style={styles.card}>
            <Text style={styles.caller}>
              {call.callerIdentity}
            </Text>

            <Text style={styles.details}>
              {call.mode === 'video' ? 'Video call' : 'Audio call'}
            </Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.button, styles.reject]}
                disabled={processing !== null}
                onPress={() => handleResponse(call, 'reject')}
              >
                <Text style={styles.buttonText}>Reject</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.accept]}
                disabled={processing !== null}
                onPress={() => handleResponse(call, 'accept')}
              >
                <Text style={styles.buttonText}>Accept</Text>
              </TouchableOpacity>
            </View>

            {processing === call.callId && (
              <ActivityIndicator style={{ marginTop: 10 }} />
            )}
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#172554',
  },
  subtitle: {
    color: '#64748B',
    marginTop: 8,
    marginBottom: 28,
  },
  empty: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 60,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 14,
    marginBottom: 16,
  },
  caller: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#172554',
  },
  details: {
    marginTop: 8,
    color: '#64748B',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  button: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  accept: {
    backgroundColor: '#15803D',
  },
  reject: {
    backgroundColor: '#DC2626',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
