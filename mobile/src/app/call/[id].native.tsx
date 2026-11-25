
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AudioSession,
  LiveKitRoom,
  useTracks,
  VideoTrack,
  isTrackReference,
  useRoomContext,
} from '@livekit/react-native';
import { Track } from 'livekit-client';
import { getCallToken } from '@/services/api';

export default function CallScreen() {
  const params = useLocalSearchParams<{
    id: string;
    mode?: string;
    roomName?: string;
    identity?: string;
  }>();

  const router = useRouter();

  const mode = params.mode === 'video' ? 'video' : 'audio';

  // Incoming calls provide their existing room name.
  // Outgoing calls can use the property ID as a fallback.
  const roomName =
    params.roomName || `property-${params.id}`;

  // Each participant must have a different, stable identity.
  const identity = params.identity || 'buyer-101';

  const [connection, setConnection] = useState<{
    serverUrl: string;
    token: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function connectCall() {
      try {
        await AudioSession.startAudioSession();

        const result = await getCallToken(
          roomName,
          identity
        );

        if (active) {
          setConnection(result);
        }
      } catch (err) {
        console.error('Call connection error:', err);

        if (active) {
          setError('Unable to connect to the call.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    connectCall();

    return () => {
      active = false;
      AudioSession.stopAudioSession().catch(console.error);
    };
  }, [roomName, identity]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#176B45" />
        <Text style={styles.status}>
          Connecting to LiveKit...
        </Text>
      </View>
    );
  }

  if (error || !connection) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>
          {error || 'Connection unavailable'}
        </Text>

        <Pressable
          style={styles.endButton}
          onPress={() => router.back()}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <LiveKitRoom
      serverUrl={connection.serverUrl}
      token={connection.token}
      connect={true}
      audio={true}
      video={mode === 'video'}
      options={{
        adaptiveStream: { pixelDensity: 'screen' },
      }}
      onDisconnected={() => router.back()}
    >
      <CallRoom mode={mode} />
    </LiveKitRoom>
  );
}

function CallRoom({ mode }: { mode: 'audio' | 'video' }) {
  const router = useRouter();
  const room = useRoomContext();

  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(
    mode === 'video'
  );

  const tracks = useTracks([Track.Source.Camera]);

  const toggleMicrophone = async () => {
    try {
      const next = !micEnabled;

      await room.localParticipant.setMicrophoneEnabled(next);
      setMicEnabled(next);
    } catch (err) {
      console.error(err);
      Alert.alert(
        'Microphone error',
        'Unable to change microphone state.'
      );
    }
  };

  const toggleCamera = async () => {
    try {
      const next = !cameraEnabled;

      await room.localParticipant.setCameraEnabled(next);
      setCameraEnabled(next);
    } catch (err) {
      console.error(err);
      Alert.alert(
        'Camera error',
        'Unable to change camera state.'
      );
    }
  };

  const endCall = async () => {
    try {
      await room.disconnect();
      await AudioSession.stopAudioSession();
    } catch (err) {
      console.error('End call error:', err);
    } finally {
      router.back();
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>
        {mode === 'video' ? 'Video Call' : 'Audio Call'}
      </Text>

      <Text style={styles.status}>
        Connected to room: {room.name}
      </Text>

      {mode === 'video' ? (
        <View style={styles.videoContainer}>
          {tracks.map((track, index) =>
            isTrackReference(track) ? (
              <VideoTrack
                key={`${track.participant.identity}-${index}`}
                trackRef={track}
                style={styles.video}
              />
            ) : null
          )}
        </View>
      ) : (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>LC</Text>
          <Text style={styles.status}>Audio call</Text>
        </View>
      )}

      <View style={styles.controls}>
        <Pressable
          style={[
            styles.controlButton,
            !micEnabled && styles.disabledButton,
          ]}
          onPress={toggleMicrophone}
        >
          <Text style={styles.buttonText}>
            {micEnabled ? '🎙 Mute' : '🔇 Unmute'}
          </Text>
        </Pressable>

        {mode === 'video' && (
          <Pressable
            style={[
              styles.controlButton,
              !cameraEnabled && styles.disabledButton,
            ]}
            onPress={toggleCamera}
          >
            <Text style={styles.buttonText}>
              {cameraEnabled ? '📷 Camera Off' : '📷 Camera On'}
            </Text>
          </Pressable>
        )}

        <Pressable
          style={styles.endButton}
          onPress={endCall}
        >
          <Text style={styles.buttonText}>End Call</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#10251B',
    padding: 24,
    alignItems: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: 'bold',
    marginTop: 50,
  },
  status: {
    color: '#B9D5C2',
    marginTop: 12,
  },
  error: {
    color: '#D32F2F',
    marginBottom: 20,
  },
  avatar: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 54,
    fontWeight: 'bold',
    backgroundColor: '#176B45',
    overflow: 'hidden',
    padding: 35,
    borderRadius: 80,
  },
  videoContainer: {
    flex: 1,
    width: '100%',
    marginTop: 25,
  },
  video: {
    flex: 1,
    width: '100%',
    borderRadius: 18,
  },
  controls: {
    width: '100%',
    gap: 12,
    paddingVertical: 20,
  },
  controlButton: {
    backgroundColor: '#176B45',
    padding: 15,
    borderRadius: 30,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#555555',
  },
  endButton: {
    backgroundColor: '#D62828',
    paddingVertical: 16,
    paddingHorizontal: 35,
    borderRadius: 30,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
