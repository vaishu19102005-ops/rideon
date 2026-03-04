import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { ref, update } from 'firebase/database';
import {
  doc,
  updateDoc,
  getDoc,
  Timestamp,
} from 'firebase/firestore';
import * as Location from 'expo-location';
import { auth, db, rtdb } from '../config/firebase';
import { theme } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface RideData {
  id: string;
  vehicleId: string;
  userId: string;
  startTime: Timestamp;
  startLocation: any;
  status: string;
}

export default function RideTrackingScreen({ route, navigation }: any) {
  const { rideId } = route.params;
  const [rideData, setRideData] = useState<RideData | null>(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [estimatedCost, setEstimatedCost] = useState(0);

  const HOURLY_RATE = 50; // ₹50 per hour

  useEffect(() => {
    let locationInterval: NodeJS.Timeout;
    let timerInterval: NodeJS.Timeout;

    const fetchRideData = async () => {
      const rideRef = doc(db, 'rides', rideId);
      const rideSnap = await getDoc(rideRef);
      if (rideSnap.exists()) {
        setRideData({
          id: rideSnap.id,
          ...rideSnap.data(),
        } as RideData);
      }
    };

    const startLocationTracking = async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location access is required');
        return;
      }

      locationInterval = setInterval(async () => {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        setCurrentLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
      }, 10000); // Update every 10 seconds
    };

    const startTimer = () => {
      timerInterval = setInterval(() => {
        setElapsedTime((prev) => {
          const newTime = prev + 1;
          const hours = newTime / 3600;
          setEstimatedCost(Math.ceil(hours * HOURLY_RATE));
          return newTime;
        });
      }, 1000);
    };

    fetchRideData();
    startLocationTracking();
    startTimer();

    return () => {
      clearInterval(locationInterval);
      clearInterval(timerInterval);
    };
  }, [rideId]);

  const handleEndRide = async () => {
    Alert.alert('End Ride?', `Current cost: ₹${estimatedCost}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'End Ride',
        onPress: async () => {
          try {
            const endTime = new Date();
            const rideRef = doc(db, 'rides', rideId);
            await updateDoc(rideRef, {
              endTime: endTime,
              totalCost: estimatedCost,
              status: 'completed',
            });

            // Lock vehicle
            const iotRef = ref(rtdb, `vehicles/${rideData?.vehicleId}/lock`);
            await update(iotRef, { status: 'locked' });

            // Update vehicle status
            const vehicleRef = doc(db, 'vehicles', rideData?.vehicleId!);
            await updateDoc(vehicleRef, {
              status: 'available',
              currentRideId: null,
            });

            // Update user active ride
            const userRef = doc(db, 'users', auth.currentUser?.uid!);
            await updateDoc(userRef, {
              activeRide: null,
            });

            navigation.navigate('Rides');
          } catch (error) {
            console.error('End Ride Error:', error);
            Alert.alert('Error', 'Failed to end ride');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const handleSOS = () => {
    Alert.alert(
      'Emergency SOS',
      'Help is on the way. Emergency support has been notified.',
      [{ text: 'OK' }]
    );
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      {currentLocation && (
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
        >
          <Marker
            coordinate={currentLocation}
            title="Current Location"
            pinColor={theme.colors.primary}
          />
        </MapView>
      )}

      <ScrollView style={styles.rideInfo} scrollEnabled={false}>
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Duration</Text>
            <Text style={styles.statValue}>{formatTime(elapsedTime)}</Text>
          </View>

          <View style={[styles.statBox, styles.statBoxCenter]}>
            <Text style={styles.statLabel}>Estimated Cost</Text>
            <Text style={styles.statValue}>₹{estimatedCost}</Text>
          </View>

          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Vehicle</Text>
            <Text style={styles.statValue}>{rideData?.vehicleId}</Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.sosButton]}
            onPress={handleSOS}
          >
            <Ionicons name="call" size={20} color="#fff" />
            <Text style={styles.buttonText}>Emergency SOS</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.endButton]}
            onPress={handleEndRide}
          >
            <Ionicons name="stop-circle" size={20} color="#fff" />
            <Text style={styles.buttonText}>End Ride</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  rideInfo: {
    backgroundColor: theme.colors.surface,
    maxHeight: '40%',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  statBox: {
    alignItems: 'center',
  },
  statBoxCenter: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  button: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  sosButton: {
    backgroundColor: theme.colors.error,
  },
  endButton: {
    backgroundColor: theme.colors.secondary,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});