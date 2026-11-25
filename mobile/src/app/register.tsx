
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { registerUser } from '@/services/api';

type UserRole = 'Buyer' | 'Seller' | 'Broker';

export default function RegisterScreen() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Buyer');
  const [registering, setRegistering] = useState(false);

  const roles: UserRole[] = ['Buyer', 'Seller', 'Broker'];

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Required', 'Please fill in all fields');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    if (password.length < 8) {
      Alert.alert(
        'Weak Password',
        'Password must be at least 8 characters'
      );
      return;
    }

    try {
      setRegistering(true);

      const result = await registerUser(
        name.trim(),
        email.trim(),
        password,
        role
      );

      Alert.alert(
        'Registration Successful',
        `Welcome ${result.user.name}!\nRole: ${result.user.role}`,
        [
          {
            text: 'Continue',
            onPress: () => router.replace('/'),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        'Registration Failed',
        error instanceof Error
          ? error.message
          : 'Please try again'
      );
    } finally {
      setRegistering(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.brand}>LandConnect</Text>

        <Text style={styles.heading}>Create Account</Text>

        <Text style={styles.subtitle}>
          Join our land marketplace community.
        </Text>

        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Create password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Text style={styles.label}>Select Your Role</Text>

        <View style={styles.roles}>
          {roles.map((item) => (
            <Pressable
              key={item}
              onPress={() => setRole(item)}
              style={[
                styles.roleButton,
                role === item && styles.selectedRole,
              ]}
            >
              <Text
                style={[
                  styles.roleText,
                  role === item && styles.selectedText,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={[
            styles.button,
            registering && styles.disabledButton,
          ]}
          onPress={handleRegister}
          disabled={registering}
        >
          {registering ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Create Account</Text>
          )}
        </Pressable>

        <Pressable
          style={styles.backButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.backText}>
            Already registered? Sign In
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F7F9F7',
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  brand: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#176B45',
    marginBottom: 30,
  },
  heading: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#172B21',
  },
  subtitle: {
    color: '#777',
    marginTop: 8,
    marginBottom: 28,
  },
  label: {
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#DDE5DE',
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 20,
    backgroundColor: '#FFF',
  },
  roles: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 25,
  },
  roleButton: {
    flex: 1,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#DDE5DE',
    borderRadius: 10,
    alignItems: 'center',
  },
  selectedRole: {
    backgroundColor: '#176B45',
    borderColor: '#176B45',
  },
  roleText: {
    color: '#333',
    fontWeight: '600',
  },
  selectedText: {
    color: '#FFF',
  },
  button: {
    backgroundColor: '#176B45',
    height: 54,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  backButton: {
    marginTop: 25,
    alignItems: 'center',
  },
  backText: {
    color: '#176B45',
    fontWeight: '600',
  },
});
