
import { Stack } from 'expo-router';
import { registerGlobals } from '@livekit/react-native';

registerGlobals();

export default function NativeLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="register" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
