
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
import { useRouter } from 'expo-router';
import { createProperty } from '@/services/api';

export default function AddPropertyScreen() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [area, setArea] = useState('');
  const [type, setType] = useState('Residential');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const propertyTypes = [
    'Residential',
    'Agricultural',
    'Commercial',
  ];

  const handleSubmit = async () => {
    if (
      !title.trim() ||
      !location.trim() ||
      !price.trim() ||
      !area.trim() ||
      !description.trim()
    ) {
      Alert.alert('Required', 'Please fill in all fields.');
      return;
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      Alert.alert('Invalid Price', 'Enter a valid property price.');
      return;
    }

    try {
      setLoading(true);

      await createProperty({
        title: title.trim(),
        location: location.trim(),
        price: numericPrice,
        area: area.trim(),
        type,
        description: description.trim(),
      });

      Alert.alert(
        'Success',
        'Your property has been listed successfully.',
        [
          {
            text: 'Continue',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        'Listing Failed',
        error instanceof Error
          ? error.message
          : 'Unable to create property.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← Back</Text>
      </Pressable>

      <Text style={styles.heading}>Add Your Property</Text>

      <Text style={styles.subtitle}>
        Share your land listing with the LandConnect community.
      </Text>

      <Text style={styles.label}>Property Title</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Premium Residential Plot"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Location</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Whitefield, Bangalore"
        value={location}
        onChangeText={setLocation}
      />

      <Text style={styles.label}>Price (₹)</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter property price"
        value={price}
        onChangeText={setPrice}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Land Area</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 1200 sq.ft or 1 Acre"
        value={area}
        onChangeText={setArea}
      />

      <Text style={styles.label}>Property Type</Text>

      <View style={styles.types}>
        {propertyTypes.map((item) => (
          <Pressable
            key={item}
            style={[
              styles.typeButton,
              type === item && styles.selectedType,
            ]}
            onPress={() => setType(item)}
          >
            <Text
              style={[
                styles.typeText,
                type === item && styles.selectedTypeText,
              ]}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.description]}
        placeholder="Describe your property..."
        value={description}
        onChangeText={setDescription}
        multiline
        textAlignVertical="top"
      />

      <Pressable
        style={[styles.submitButton, loading && styles.disabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.submitText}>
            Publish Property
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F7',
  },
  content: {
    padding: 22,
    paddingBottom: 45,
  },
  back: {
    color: '#176B45',
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 25,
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
    lineHeight: 21,
  },
  label: {
    color: '#333',
    fontWeight: '600',
    marginBottom: 9,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE5DE',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    color: '#222',
    fontSize: 15,
  },
  types: {
    gap: 9,
    marginBottom: 22,
  },
  typeButton: {
    padding: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DDE5DE',
    backgroundColor: '#FFFFFF',
  },
  selectedType: {
    backgroundColor: '#176B45',
    borderColor: '#176B45',
  },
  typeText: {
    textAlign: 'center',
    color: '#333',
    fontWeight: '600',
  },
  selectedTypeText: {
    color: '#FFFFFF',
  },
  description: {
    height: 120,
  },
  submitButton: {
    backgroundColor: '#176B45',
    padding: 17,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  disabled: {
    opacity: 0.6,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
