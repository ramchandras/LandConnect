import { View, Text, StyleSheet } from 'react-native';

export default function CallFallback() {
  return (
    <View style={styles.container}>
      <Text>Calling is supported in the Android app.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});