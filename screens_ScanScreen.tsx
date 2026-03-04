import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ref, update } from 'firebase/database';
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
} from 'firebase/firestore';
import { auth, db, rtdb } from '../config/firebase';
import { theme } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface QRData {
  vehicleId: string;
  type: string;
}

export default function ScanScreen({ route }: any) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const cameraRef = useRef(null);

  useEffect(() => {
    (async () => {
      if (!permission?.granted) {
        await requestPermission();
      }
    })();
  }, []);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    setScanned(true);
    setLoading(true);

    try {
      const qrData: QRData = JSON.parse(data);
      const userId = auth.currentUser?.uid;

      if (!userId) {
        Alert.alert('Error', 'User not authenticated');
        setLoading(false);
        setScanned(false);
        return;
      }

      // Verify vehicle exists
      const vehicleQuery = query(
        collection(db, 'vehicles'),
        where('__name__', '==', qrData.vehicleId)
      );
      const vehicleSnap = await getDocs(vehicleQuery);

      if (vehicleSnap.empty) {
        Alert.alert('Error', 'Vehicle not found');
        setLoading(false);
        setScanned(false);
        return;
      }

      // Create ride record
      const rideData = {
        userId,
        vehicleId: qrData.vehicleId,
        startTime: new Date(),
        endTime: null,
        totalCost: 0,
        status: 'active',
        startLocation: {
          latitude: 0,
          longitude: 0,
        },
      };

      const rideRef = await addDoc(collection(db, 'rides'), rideData);

      // Update vehicle status
      const vehicleRef = doc(db, 'vehicles', qrData.vehicleId);
      await updateDoc(vehicleRef, {
        status: 'in-use',
        currentRideId: rideRef.id,
      });

      // Update user active ride
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        activeRide: rideRef.id,
      });

      // Send unlock signal to IoT
      const iotRef = ref(rtdb, `vehicles/${qrData.vehicleId}/lock`);
      await update(iotRef, { status: 'unlocked' });

      Alert.alert('Success', 'Vehicle unlocked! Your ride has started.', [
        {
          text: 'OK',
          onPress: () => {
            // Navigation to ride tracking would go here
          },
        },
      ]);
    } catch (error) {
      console.error('QR Scan Error:', error);
      Alert.alert('Error', 'Invalid QR code or scanning failed');
    } finally {
      setLoading(false);
    }
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>We need camera permission to scan QR codes</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={requestPermission}
        >
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      >
        <View style={styles.scannerOverlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanText}>Align QR code in frame</Text>
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.loadingText}>Unlocking vehicle...</Text>
          </View>
        )}
      </CameraView>

      {scanned && !loading && (
        <View style={styles.rescannContainer}>
          <TouchableOpacity
            style={styles.rescannButton}
            onPress={() => setScanned(false)}
          >
            <Ionicons name="refresh" size={24} color="#fff" />
            <Text style={styles.rescannText}>Tap to Scan Again</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  scannerOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  scanText: {
    marginTop: theme.spacing.lg,
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  loadingText: {
    color: '#fff',
    marginTop: theme.spacing.md,
    fontSize: 16,
    fontWeight: '600',
  },
  rescannContainer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rescannButton: {
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.large,
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  rescannText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  message: {
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
    fontSize: 16,
  },
  button: {
    backgroundColor: theme.colors.primary,
    marginHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 16,
  },
});