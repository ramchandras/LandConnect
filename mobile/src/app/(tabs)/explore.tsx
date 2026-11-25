
import React, { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import { getProperties } from '@/services/api';

type Property = {
  id: number;
  title: string;
  location: string;
  price: number;
  area: string;
  type: string;
  description: string;
};

const FILTERS = [
  'All',
  'Residential',
  'Agricultural',
  'Commercial',
];

export default function ExploreScreen() {
  const router = useRouter();

  const [properties, setProperties] = useState<Property[]>([]);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [sortOrder, setSortOrder] = useState('default');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Fetch properties from backend
  const loadProperties = async () => {
    try {
      setError('');

      const data = await getProperties();
      setProperties(data || []);
    } catch (err) {
      console.error('Property loading error:', err);
      setError(
        'Unable to load properties. Check your backend connection.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  // Refresh properties
  const handleRefresh = () => {
    setRefreshing(true);
    loadProperties();
  };

  // Search, category filtering and sorting
  const filteredProperties = properties
    .filter((property) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        property.title?.toLowerCase().includes(searchText) ||
        property.location?.toLowerCase().includes(searchText) ||
        property.description?.toLowerCase().includes(searchText);

      const matchesType =
        selectedType === 'All' ||
        property.type?.toLowerCase() === selectedType.toLowerCase();

      return matchesSearch && matchesType;
    })
    .sort((a, b) => {
      if (sortOrder === 'low-high') {
        return Number(a.price) - Number(b.price);
      }

      if (sortOrder === 'high-low') {
        return Number(b.price) - Number(a.price);
      }

      return 0;
    });

  // Clear all filters
  const clearFilters = () => {
    setSearch('');
    setSelectedType('All');
    setSortOrder('default');
  };

  // Indian currency formatting
  const formatPrice = (price: number) => {
    return '₹' + Number(price).toLocaleString('en-IN');
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.brand}>LandConnect</Text>

          <Text style={styles.heading}>
            Explore Properties
          </Text>

          <Text style={styles.subtitle}>
            Find land that matches your dreams.
          </Text>
        </View>

        {/* Search */}
        <TextInput
          style={styles.search}
          placeholder="Search location or property..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
        />

        {/* Category filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filters}
        >
          {FILTERS.map((type) => (
            <Pressable
              key={type}
              onPress={() => setSelectedType(type)}
              style={[
                styles.filter,
                selectedType === type && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedType === type && styles.activeFilterText,
                ]}
              >
                {type}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Price sorting */}
        <View style={styles.sortContainer}>
          <Text style={styles.sortLabel}>
            Sort by price:
          </Text>

          <View style={styles.sortButtons}>
            <Pressable
              style={[
                styles.sortButton,
                sortOrder === 'low-high' && styles.activeSort,
              ]}
              onPress={() => setSortOrder('low-high')}
            >
              <Text
                style={[
                  styles.sortText,
                  sortOrder === 'low-high' && styles.activeSortText,
                ]}
              >
                Low to High
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.sortButton,
                sortOrder === 'high-low' && styles.activeSort,
              ]}
              onPress={() => setSortOrder('high-low')}
            >
              <Text
                style={[
                  styles.sortText,
                  sortOrder === 'high-low' && styles.activeSortText,
                ]}
              >
                High to Low
              </Text>
            </Pressable>

            <Pressable
              style={styles.clearButton}
              onPress={clearFilters}
            >
              <Text style={styles.clearText}>
                Clear
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Properties heading */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Available Properties ({filteredProperties.length})
          </Text>

          <Pressable onPress={handleRefresh}>
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>

        {/* Loading */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color="#176B45"
            />
            <Text style={styles.statusText}>
              Loading properties...
            </Text>
          </View>
        )}

        {/* Error */}
        {!loading && error !== '' && (
          <View style={styles.center}>
            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={loadProperties}
            >
              <Text style={styles.buttonText}>
                Try Again
              </Text>
            </Pressable>
          </View>
        )}

        {/* Property cards */}
        {!loading && error === '' &&
          filteredProperties.map((property) => (
            <View
              key={property.id}
              style={styles.card}
            >
              <View style={styles.propertyImage}>
                <Text style={styles.emoji}>🏡</Text>
                <Text style={styles.imageLabel}>
                  {property.type} Land
                </Text>
              </View>

              <View style={styles.cardContent}>
                <Text style={styles.propertyTitle}>
                  {property.title}
                </Text>

                <Text style={styles.location}>
                  📍 {property.location}
                </Text>

                <Text style={styles.area}>
                  Land area: {property.area}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.price}>
                    {formatPrice(property.price)}
                  </Text>

                  <Pressable
                    style={styles.detailsButton}
                    onPress={() =>
                      router.push({
                        pathname: '/property/[id]',
                        params: {
                          id: String(property.id),
                        },
                      })
                    }
                  >
                    <Text style={styles.detailsText}>
                      View Details
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))
        }

        {/* Empty state */}
        {!loading &&
          error === '' &&
          filteredProperties.length === 0 && (
            <View style={styles.center}>
              <Text style={styles.empty}>
                No properties found.
              </Text>

              <Pressable
                style={styles.retryButton}
                onPress={clearFilters}
              >
                <Text style={styles.buttonText}>
                  Clear Filters
                </Text>
              </Pressable>
            </View>
          )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

// Styles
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
    fontSize: 27,
    fontWeight: 'bold',
    color: '#176B45',
  },

  heading: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#172B21',
    marginTop: 22,
  },

  subtitle: {
    color: '#777',
    marginTop: 8,
  },

  search: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDE5DE',
    color: '#222',
  },

  filters: {
    marginTop: 20,
    paddingLeft: 20,
    maxHeight: 48,
  },

  filter: {
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: '#FFF',
    marginRight: 9,
  },

  activeFilter: {
    backgroundColor: '#176B45',
  },

  filterText: {
    color: '#333',
    fontSize: 12,
  },

  activeFilterText: {
    color: '#FFF',
    fontWeight: 'bold',
  },

  sortContainer: {
    marginHorizontal: 20,
    marginTop: 15,
  },

  sortLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#172B21',
    marginBottom: 10,
  },

  sortButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  sortButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE5DE',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },

  activeSort: {
    backgroundColor: '#176B45',
    borderColor: '#176B45',
  },

  sortText: {
    color: '#333333',
    fontSize: 12,
  },

  activeSortText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
  },

  clearText: {
    color: '#B83232',
    fontWeight: 'bold',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginVertical: 20,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#172B21',
  },

  refreshText: {
    color: '#176B45',
    fontWeight: 'bold',
  },

  card: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    marginBottom: 18,
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 2,
  },

  propertyImage: {
    height: 145,
    backgroundColor: '#E2EEE5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  emoji: {
    fontSize: 65,
  },

  imageLabel: {
    color: '#176B45',
    fontWeight: '600',
  },

  cardContent: {
    padding: 16,
  },

  propertyTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#172B21',
  },

  location: {
    color: '#777',
    marginTop: 8,
  },

  area: {
    color: '#777',
    marginTop: 8,
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
  },

  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#176B45',
  },

  detailsButton: {
    backgroundColor: '#176B45',
    padding: 11,
    borderRadius: 8,
  },

  detailsText: {
    color: '#FFF',
    fontWeight: 'bold',
  },

  center: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 35,
  },

  statusText: {
    marginTop: 12,
    color: '#777',
  },

  errorText: {
    color: '#D32F2F',
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: '#176B45',
    padding: 12,
    borderRadius: 8,
    marginTop: 15,
  },

  buttonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },

  empty: {
    color: '#777',
    fontSize: 16,
  },
});
