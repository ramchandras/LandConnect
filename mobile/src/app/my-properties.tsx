
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from 'expo-router';

import {
  getMyProperties,
  updateProperty,
  deleteProperty,
} from '../services/api';

type Property = {
  id: number;
  title: string;
  location: string;
  price: number;
  area: string;
  type: string;
  description: string;
};

export default function MyPropertiesScreen() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedProperty, setSelectedProperty] =
    useState<Property | null>(null);

  const [form, setForm] = useState({
    title: '',
    location: '',
    price: '',
    area: '',
    type: '',
    description: '',
  });

  const loadProperties = async () => {
    try {
      setLoading(true);
      const data = await getMyProperties();
      setProperties(data || []);
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Unable to load your listings.'
      );
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadProperties();
    }, [])
  );

  const openEdit = (property: Property) => {
    setSelectedProperty(property);

    setForm({
      title: property.title || '',
      location: property.location || '',
      price: String(property.price || ''),
      area: String(property.area || ''),
      type: property.type || '',
      description: property.description || '',
    });
  };

  const saveChanges = async () => {
    if (!selectedProperty) return;

    if (
      !form.title.trim() ||
      !form.location.trim() ||
      !form.price.trim() ||
      !form.area.trim() ||
      !form.type.trim()
    ) {
      Alert.alert('Validation', 'Please fill in all required fields.');
      return;
    }

    const price = Number(form.price);

    if (!Number.isFinite(price) || price <= 0) {
      Alert.alert('Invalid price', 'Enter a valid property price.');
      return;
    }

    try {
      setSaving(true);

      await updateProperty(selectedProperty.id, {
        title: form.title.trim(),
        location: form.location.trim(),
        price,
        area: form.area.trim(),
        type: form.type.trim(),
        description: form.description.trim(),
      });

      setSelectedProperty(null);

      Alert.alert('Success', 'Property updated successfully.');

      await loadProperties();
    } catch (error: any) {
      Alert.alert('Update failed', error.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (property: Property) => {
    Alert.alert(
      'Delete Property',
      `Are you sure you want to delete "${property.title}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeProperty(property.id),
        },
      ]
    );
  };

  const removeProperty = async (id: number) => {
    try {
      await deleteProperty(id);

      setProperties(current =>
        current.filter(property => property.id !== id)
      );

      Alert.alert('Success', 'Property deleted successfully.');
    } catch (error: any) {
      Alert.alert('Delete failed', error.message);
    }
  };

  const renderProperty = ({ item }: { item: Property }) => (
    <View style={styles.card}>
      <Text style={styles.propertyTitle}>{item.title}</Text>

      <Text style={styles.location}>📍 {item.location}</Text>

      <Text style={styles.price}>
        ₹ {Number(item.price).toLocaleString('en-IN')}
      </Text>

      <Text style={styles.detail}>
        Area: {item.area}
      </Text>

      <Text style={styles.detail}>
        Type: {item.type}
      </Text>

      <Text style={styles.description}>
        {item.description}
      </Text>

      <View style={styles.actions}>
        <Pressable
          style={styles.editButton}
          onPress={() => openEdit(item)}
        >
          <Text style={styles.actionText}>Edit</Text>
        </Pressable>

        <Pressable
          style={styles.deleteButton}
          onPress={() => confirmDelete(item)}
        >
          <Text style={styles.actionText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Listings</Text>

      <Text style={styles.subtitle}>
        Manage the properties you have published.
      </Text>

      <Pressable
        style={styles.refreshButton}
        onPress={loadProperties}
      >
        <Text style={styles.refreshText}>↻ Refresh Listings</Text>
      </Pressable>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#176B45"
          style={{ marginTop: 40 }}
        />
      ) : (
        <FlatList
          data={properties}
          keyExtractor={item => String(item.id)}
          renderItem={renderProperty}
          contentContainerStyle={styles.list}
          refreshing={loading}
          onRefresh={loadProperties}
          ListEmptyComponent={
            <Text style={styles.empty}>
              You haven't listed any properties yet.
            </Text>
          }
        />
      )}

      <Modal
        visible={selectedProperty !== null}
        animationType="slide"
        onRequestClose={() => setSelectedProperty(null)}
      >
        <ScrollView
          style={styles.modalContainer}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          <Text style={styles.heading}>Edit Property</Text>

          <Text style={styles.label}>Property Title</Text>
          <TextInput
            style={styles.input}
            value={form.title}
            onChangeText={value =>
              setForm({ ...form, title: value })
            }
          />

          <Text style={styles.label}>Location</Text>
          <TextInput
            style={styles.input}
            value={form.location}
            onChangeText={value =>
              setForm({ ...form, location: value })
            }
          />

          <Text style={styles.label}>Price (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={form.price}
            onChangeText={value =>
              setForm({ ...form, price: value })
            }
          />

          <Text style={styles.label}>Area</Text>
          <TextInput
            style={styles.input}
            value={form.area}
            onChangeText={value =>
              setForm({ ...form, area: value })
            }
          />

          <Text style={styles.label}>Property Type</Text>
          <TextInput
            style={styles.input}
            value={form.type}
            onChangeText={value =>
              setForm({ ...form, type: value })
            }
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.descriptionInput]}
            multiline
            value={form.description}
            onChangeText={value =>
              setForm({ ...form, description: value })
            }
          />

          <Pressable
            style={styles.saveButton}
            onPress={saveChanges}
            disabled={saving}
          >
            <Text style={styles.actionText}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.cancelButton}
            onPress={() => setSelectedProperty(null)}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F7',
    padding: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F7F9F7',
    padding: 22,
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#176B45',
    marginTop: 15,
  },
  subtitle: {
    color: '#777',
    marginTop: 8,
    marginBottom: 15,
  },
  refreshButton: {
    backgroundColor: '#E1EEE6',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  refreshText: {
    color: '#176B45',
    fontWeight: 'bold',
  },
  list: {
    paddingBottom: 30,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 17,
    marginBottom: 15,
    elevation: 2,
  },
  propertyTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#172B21',
  },
  location: {
    color: '#666',
    marginTop: 8,
  },
  price: {
    color: '#176B45',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 12,
  },
  detail: {
    color: '#444',
    marginTop: 7,
  },
  description: {
    color: '#777',
    marginTop: 10,
  },
  actions: {
    flexDirection: 'row',
    marginTop: 18,
    gap: 12,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#176B45',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#B83232',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  empty: {
    textAlign: 'center',
    color: '#777',
    marginTop: 50,
    fontSize: 16,
  },
  label: {
    color: '#26382D',
    fontWeight: '600',
    marginTop: 17,
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5DDD7',
    borderRadius: 9,
    padding: 14,
    fontSize: 16,
  },
  descriptionInput: {
    height: 110,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#176B45',
    padding: 16,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 25,
  },
  cancelButton: {
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelText: {
    color: '#555',
    fontWeight: 'bold',
  },
});
