
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const API_URL =
  Platform.OS === 'web'
    ? 'http://localhost:5000/api'
    : 'http://192.168.1.10:5000/api';

// ---------------- AUTH TOKEN STORAGE ----------------

async function saveToken(token: string) {
  if (Platform.OS !== 'web') {
    await SecureStore.setItemAsync('authToken', token);
  }
}

async function saveUser(user: any) {
  if (Platform.OS !== 'web' && user) {
    await SecureStore.setItemAsync(
      'currentUser',
      JSON.stringify(user)
    );
  }
}

export async function getCurrentUser() {
  if (Platform.OS !== 'web') {
    const user = await SecureStore.getItemAsync('currentUser');
    return user ? JSON.parse(user) : null;
  }

  return null;
}

async function getToken() {
  if (Platform.OS !== 'web') {
    return await SecureStore.getItemAsync('authToken');
  }

  return null;
}

export async function logoutUser() {
  if (Platform.OS !== 'web') {
    await SecureStore.deleteItemAsync('authToken');
    await SecureStore.deleteItemAsync('currentUser');
  }
}

async function authHeaders() {
  const token = await getToken();

  if (!token) {
    throw new Error('Please log in again.');
  }

  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

// ---------------- PROPERTY APIs ----------------

export async function getProperties() {
  const response = await fetch(`${API_URL}/properties`);

  if (!response.ok) {
    throw new Error('Failed to fetch properties');
  }

  const result = await response.json();
  return result.data;
}

export async function getProperty(id: string) {
  const response = await fetch(`${API_URL}/properties/${id}`);

  if (!response.ok) {
    throw new Error('Property not found');
  }

  const result = await response.json();
  return result.data;
}

// Create property
export async function createProperty(property: {
  title: string;
  location: string;
  price: number;
  area: string;
  type: string;
  description: string;
}) {
  const response = await fetch(`${API_URL}/properties`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(property),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to create property');
  }

  return result.data;
}

// Get my properties
export async function getMyProperties() {
  const response = await fetch(`${API_URL}/my-properties`, {
    headers: await authHeaders(),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to fetch your properties');
  }

  return result.data;
}

// Update property
export async function updateProperty(
  id: number,
  property: Partial<{
    title: string;
    location: string;
    price: number;
    area: string;
    type: string;
    description: string;
  }>
) {
  const response = await fetch(`${API_URL}/properties/${id}`, {
    method: 'PUT',
    headers: await authHeaders(),
    body: JSON.stringify(property),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to update property');
  }

  return result.data;
}

// Delete property
export async function deleteProperty(id: number) {
  const response = await fetch(`${API_URL}/properties/${id}`, {
    method: 'DELETE',
    headers: await authHeaders(),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to delete property');
  }

  return result;
}

// ---------------- LIVEKIT CALL APIs ----------------

export async function getCallToken(
  roomName: string,
  participantIdentity: string
) {
  const response = await fetch(`${API_URL}/calls/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      roomName,
      participantIdentity,
    }),
  });

  if (!response.ok) {
    throw new Error('Unable to generate call token');
  }

  const result = await response.json();

  return {
    serverUrl: result.serverUrl,
    token: result.token,
  };
}

export async function createCallInvitation(
  roomName: string,
  callerIdentity: string,
  receiverIdentity: string,
  mode: 'audio' | 'video'
) {
  const response = await fetch(`${API_URL}/calls/invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      roomName,
      callerIdentity,
      receiverIdentity,
      mode,
    }),
  });

  if (!response.ok) {
    throw new Error('Unable to create call invitation');
  }

  return response.json();
}

export async function getIncomingCalls(identity: string) {
  const response = await fetch(
    `${API_URL}/calls/incoming/${encodeURIComponent(identity)}`
  );

  if (!response.ok) {
    throw new Error('Unable to fetch incoming calls');
  }

  return response.json();
}

export async function respondToCall(
  callId: string,
  action: 'accept' | 'reject'
) {
  const response = await fetch(`${API_URL}/calls/${callId}/respond`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });

  if (!response.ok) {
    throw new Error('Unable to respond to call');
  }

  return response.json();
}

// ---------------- REGISTRATION ----------------

export async function registerUser(
  name: string,
  email: string,
  password: string,
  role: 'Buyer' | 'Seller' | 'Broker'
) {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      email,
      password,
      role,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Registration failed');
  }

  if (result.token) {
  await saveToken(result.token);

  return result;
}

await saveUser(result.user || result.data?.user);
}

// ---------------- LOGIN ----------------

export async function loginUser(
  email: string,
  password: string
) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Login failed');
  }

 if (result.token) {
  await saveToken(result.token);
}

await saveUser(result.user || result.data?.user);
return result;
}

// ---------------- MESSAGING APIs ----------------

// Send the first message to a property's owner
export async function sendMessage(
  propertyId: number,
  message: string
) {
  const response = await fetch(`${API_URL}/messages`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({ propertyId, message }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to send message');
  }

  return result.data;
}

// Get conversations for logged-in user
export async function getConversations() {
  const response = await fetch(
    `${API_URL}/messages/conversations`,
    {
      headers: await authHeaders(),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to load conversations');
  }

  return result.data;
}

// Get messages in a conversation
export async function getConversation(
  conversationId: string
) {
  const response = await fetch(
    `${API_URL}/messages/${encodeURIComponent(conversationId)}`,
    {
      headers: await authHeaders(),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to load messages');
  }

  return result.data;
}

// Reply to a conversation
export async function replyToMessage(
  conversationId: string,
  message: string
) {
  const response = await fetch(
    `${API_URL}/messages/${encodeURIComponent(conversationId)}/reply`,
    {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ message }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to send reply');
  }

  return result.data;
}
