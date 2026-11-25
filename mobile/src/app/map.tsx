import React, { useEffect, useMemo, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  Alert,
  Platform,
} from 'react-native';

import * as Location from 'expo-location';
import { useRouter } from 'expo-router';

import { getProperties } from '@/services/api';

// Load WebView only on native platforms.
// This prevents the web export from loading a native-only component.
const NativeWebView =
  Platform.OS === 'web'
    ? null
    : require('react-native-webview').WebView;

type Property = {
  id: number;
  title: string;
  location: string;
  price: number;
  area: string;
  type: string;
};

type MapProperty = Property & {
  latitude: number;
  longitude: number;
};

const DEFAULT_LATITUDE = 20.5937;
const DEFAULT_LONGITUDE = 78.9629;

const formatPrice = (price: number) =>
  '₹' + Number(price).toLocaleString('en-IN');

function createMapHtml(properties: MapProperty[]) {
  const markerData = properties.map((property) => ({
    id: property.id,
    title: property.title,
    location: property.location,
    price: formatPrice(property.price),
    latitude: property.latitude,
    longitude: property.longitude,
  }));

  const safeMarkerData = JSON.stringify(markerData).replace(
    /</g,
    '\\u003c'
  );

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">

        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        />

        <style>
          html, body, #map {
            height: 100%;
            width: 100%;
            margin: 0;
            padding: 0;
          }

          .leaflet-popup-content {
            font-family: Arial, sans-serif;
            line-height: 1.5;
          }

          .leaflet-popup-content button {
            cursor: pointer;
          }
        </style>
      </head>

      <body>
        <div id="map"></div>

        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

        <script>
          const map = L.map('map').setView(
            [${DEFAULT_LATITUDE}, ${DEFAULT_LONGITUDE}],
            5
          );

          L.tileLayer(
            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            {
              maxZoom: 19,
              attribution: '&copy; OpenStreetMap contributors'
            }
          ).addTo(map);

          const properties = ${safeMarkerData};

          const bounds = [];

          properties.forEach((property) => {
            const marker = L.marker([
              property.latitude,
              property.longitude
            ]).addTo(map);

            const popup = document.createElement('div');

            const title = document.createElement('strong');
            title.textContent = property.title;

            const location = document.createElement('div');
            location.textContent = property.location;

            const price = document.createElement('div');
            price.textContent = property.price;

            const openButton = document.createElement('button');

            openButton.textContent = 'View Property';

            openButton.style.cssText =
              'margin-top:8px;padding:7px 12px;background:#176B45;color:white;border:0;border-radius:5px;';

            openButton.onclick = () => {
              window.ReactNativeWebView.postMessage(
                String(property.id)
              );
            };

            popup.appendChild(title);
            popup.appendChild(location);
            popup.appendChild(price);
            popup.appendChild(openButton);

            marker.bindPopup(popup);

            bounds.push([
              property.latitude,
              property.longitude
            ]);
          });

          if (bounds.length > 1) {
            map.fitBounds(bounds, { padding: [35, 35] });
          } else if (bounds.length === 1) {
            map.setView(bounds[0], 12);
          }

          window.centerOn = function(latitude, longitude) {
            map.setView([latitude, longitude], 15);
          };
        </script>
      </body>
    </html>
  `;
}

export default function PropertyMapScreen() {
  const router = useRouter();

  const webViewRef = useRef<any>(null);

  const [properties, setProperties] = useState<MapProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);

  const mapHtml = useMemo(
    () => createMapHtml(properties),
    [properties]
  );

  useEffect(() => {
    loadMapData();
  }, []);

  const loadMapData = async () => {
    try {
      setLoading(true);

      // Request permission required by Android geocoding.
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'Location permission required',
          'Please allow location access to find property coordinates.'
        );
        return;
      }

      const data: Property[] = await getProperties();
      const mapped: MapProperty[] = [];

      for (const property of data) {
        try {
          const locationText = String(
            property.location || ''
          ).trim();

          if (!locationText) continue;

          let results = await Location.geocodeAsync(
            locationText
          );

          if (results.length === 0) {
            results = await Location.geocodeAsync(
              `${locationText}, India`
            );
          }

          if (results.length > 0) {
            mapped.push({
              ...property,
              latitude: results[0].latitude,
              longitude: results[0].longitude,
            });

            console.log(
              'Mapped property:',
              property.title,
              results[0].latitude,
              results[0].longitude
            );
          } else {
            console.log(
              'Location not found:',
              locationText
            );
          }
        } catch (error) {
          console.log(
            'Geocoding failed:',
            property.location,
            error
          );
        }
      }

      setProperties(mapped);
    } catch (error) {
      console.log('Map loading error:', error);

      Alert.alert(
        'Map error',
        'Unable to load properties. Check your backend connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getCurrentLocation = async () => {
    try {
      setLocating(true);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'Permission required',
          'Allow location access to show your current location.'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      webViewRef.current?.injectJavaScript(`
        if (window.centerOn) {
          window.centerOn(
            ${location.coords.latitude},
            ${location.coords.longitude}
          );
        }
        true;
      `);
    } catch (error) {
      Alert.alert(
        'Location error',
        'Unable to get your current location.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleMapMessage = (event: any) => {
    const propertyId = event.nativeEvent.data;

    if (!propertyId) return;

    router.push({
      pathname: '/property/[id]',
      params: { id: String(propertyId) },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </Pressable>

        <Text style={styles.heading}>Property Map</Text>

        <Text style={styles.subtitle}>
          Discover land locations around you
        </Text>
      </View>

      <View style={styles.mapContainer}>
        {NativeWebView ? (
          <>
            <NativeWebView
              ref={webViewRef}
              source={{ html: mapHtml }}
              style={styles.map}
              originWhitelist={['*']}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              onMessage={handleMapMessage}
              onError={() =>
                Alert.alert(
                  'Map error',
                  'Unable to load the map. Check your internet connection.'
                )
              }
            />

            <Pressable
              style={styles.locationButton}
              onPress={getCurrentLocation}
              disabled={locating}
            >
              {locating ? (
                <ActivityIndicator color="#176B45" />
              ) : (
                <Text style={styles.locationIcon}>◎</Text>
              )}
            </Pressable>
          </>
        ) : (
          <View style={styles.webFallback}>
            <Text style={styles.webFallbackText}>
              The interactive property map is available in the Android app.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.bottom}>
        <Text style={styles.count}>
          {properties.length} mapped properties
        </Text>

        {loading && (
          <View style={styles.loading}>
            <ActivityIndicator color="#176B45" />
            <Text style={styles.loadingText}>
              Finding property locations...
            </Text>
          </View>
        )}

        {!loading && properties.length === 0 && (
          <Text style={styles.empty}>
            No property coordinates found.
          </Text>
        )}

        <Pressable
          style={styles.refreshButton}
          onPress={loadMapData}
          disabled={loading}
        >
          <Text style={styles.refreshText}>
            Refresh Map
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F7',
  },

  header: {
    padding: 20,
    paddingTop: 25,
  },

  back: {
    color: '#176B45',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 18,
  },

  heading: {
    color: '#176B45',
    fontSize: 27,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#777',
    marginTop: 6,
  },

  mapContainer: {
    flex: 1,
    overflow: 'hidden',
    marginHorizontal: 12,
    borderRadius: 15,
  },

  map: {
    flex: 1,
  },

  webFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#EAF1EC',
  },

  webFallbackText: {
    color: '#176B45',
    fontSize: 16,
    textAlign: 'center',
  },

  locationButton: {
    position: 'absolute',
    right: 15,
    top: 15,
    backgroundColor: '#FFFFFF',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },

  locationIcon: {
    color: '#176B45',
    fontSize: 30,
  },

  bottom: {
    padding: 18,
  },

  count: {
    color: '#172B21',
    fontSize: 16,
    fontWeight: 'bold',
  },

  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },

  loadingText: {
    color: '#777',
  },

  empty: {
    color: '#777',
    marginTop: 10,
  },

  refreshButton: {
    backgroundColor: '#176B45',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 14,
  },

  refreshText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});