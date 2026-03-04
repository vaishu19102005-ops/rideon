import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { theme } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface Vehicle {
  id: string;
  type: string;
  status: string;
  latitude: number;
  longitude: number;
  batteryLevel: number;
  price: number;
}

export default function HomeScreen({ navigation }: any) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'vehicles'),
      where('status', '==', 'available')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const vehiclesList: Vehicle[] = [];
      snapshot.forEach((doc) => {
        vehiclesList.push({
          id: doc.id,
          ...doc.data(),
        } as Vehicle);
      });
      setVehicles(vehiclesList);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: 28.7041,
          longitude: 77.1025,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
      >
        {vehicles.map((vehicle) => (
          <Marker
            key={vehicle.id}
            coordinate={{
              latitude: vehicle.latitude,
              longitude: vehicle.longitude,
            }}
            onPress={() => setSelectedVehicle(vehicle)}
          >
            <View style={styles.markerContainer}>
              <Ionicons
                name={vehicle.type === 'cycle' ? 'bicycle' : 'flash'}
                size={24}
                color={theme.colors.primary}
              />
            </View>
          </Marker>
        ))}
      </MapView>

      {selectedVehicle && (
        <View style={styles.vehicleCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.vehicleType}>
              {selectedVehicle.type === 'cycle' ? '🚴 Cycle' : '⚡ E-Scooter'}
            </Text>
            <TouchableOpacity
              onPress={() => setSelectedVehicle(null)}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.cardDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Vehicle ID:</Text>
              <Text style={styles.value}>{selectedVehicle.id}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.label}>Battery:</Text>
              <View
                style={[
                  styles.batteryBar,
                  {
                    backgroundColor:
                      selectedVehicle.batteryLevel > 50
                        ? theme.colors.success
                        : selectedVehicle.batteryLevel > 20
                        ? theme.colors.warning
                        : theme.colors.error,
                  },
                ]}
              >
                <View
                  style={[
                    styles.batteryFill,
                    { width: `${selectedVehicle.batteryLevel}%` },
                  ]}
                />
              </View>
              <Text style={styles.batteryText}>{selectedVehicle.batteryLevel}%</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.label}>Price:</Text>
              <Text style={styles.priceValue}>₹{selectedVehicle.price}/hour</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.rentBtn}
            onPress={() =>
              navigation.navigate('Scan', { vehicleId: selectedVehicle.id })
            }
          >
            <Text style={styles.rentBtnText}>Rent Now</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    width: 40,
    height: 40,
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  vehicleCard: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.large,
    padding: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  vehicleType: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  closeBtn: {
    padding: theme.spacing.sm,
  },
  cardDetails: {
    marginBottom: theme.spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  label: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  value: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 14,
    color: theme.colors.secondary,
    fontWeight: 'bold',
  },
  batteryBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    marginHorizontal: theme.spacing.sm,
    overflow: 'hidden',
  },
  batteryFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  batteryText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    minWidth: 35,
    textAlign: 'right',
  },
  rentBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  rentBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});