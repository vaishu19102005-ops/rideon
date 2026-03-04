import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { theme } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface Ride {
  id: string;
  vehicleId: string;
  startTime: Timestamp;
  endTime: Timestamp | null;
  totalCost: number;
  status: string;
}

export default function RidesScreen() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');

  useEffect(() => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    const q = query(collection(db, 'rides'), where('userId', '==', userId));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ridesList: Ride[] = [];
      snapshot.forEach((doc) => {
        ridesList.push({
          id: doc.id,
          ...doc.data(),
        } as Ride);
      });
      setRides(ridesList.sort((a, b) => b.startTime.toMillis() - a.startTime.toMillis()));
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const activeRides = rides.filter((r) => r.status === 'active');
  const pastRides = rides.filter((r) => r.status === 'completed');

  const renderRideCard = (ride: Ride) => {
    const startDate = ride.startTime.toDate();
    const endDate = ride.endTime?.toDate();

    return (
      <TouchableOpacity style={styles.rideCard} key={ride.id}>
        <View style={styles.cardHeader}>
          <View style={styles.headerContent}>
            <Text style={styles.vehicleId}>Vehicle: {ride.vehicleId}</Text>
            <Text style={styles.dateText}>
              {startDate.toLocaleDateString()} {startDate.toLocaleTimeString()}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  ride.status === 'active'
                    ? theme.colors.warning
                    : theme.colors.success,
              },
            ]}
          >
            <Text style={styles.statusText}>
              {ride.status === 'active' ? 'In Progress' : 'Completed'}
            </Text>
          </View>
        </View>

        {endDate && (
          <View style={styles.cardBody}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Duration:</Text>
              <Text style={styles.detailValue}>
                {Math.round(
                  (endDate.getTime() - startDate.getTime()) / 60000
                )} mins
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Cost:</Text>
              <Text style={styles.detailValue}>₹{ride.totalCost}</Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const displayRides = activeTab === 'active' ? activeRides : pastRides;

  return (
    <View style={styles.container}>
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'active' && styles.activeTab,
          ]}
          onPress={() => setActiveTab('active')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'active' && styles.activeTabText,
            ]}
          >
            Active Rides ({activeRides.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'history' && styles.activeTab,
          ]}
          onPress={() => setActiveTab('history')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'history' && styles.activeTabText,
            ]}
          >
            History ({pastRides.length})
          </Text>
        </TouchableOpacity>
      </View>

      {displayRides.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons
            name="bicycle"
            size={64}
            color={theme.colors.gray}
            style={styles.emptyIcon}
          />
          <Text style={styles.emptyText}>
            {activeTab === 'active'
              ? 'No active rides'
              : 'No ride history yet'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={displayRides}
          renderItem={({ item }) => renderRideCard(item)}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: theme.colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  activeTabText: {
    color: theme.colors.primary,
  },
  rideCard: {
    backgroundColor: theme.colors.surface,
    marginHorizontal: theme.spacing.md,
    marginVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  headerContent: {
    flex: 1,
  },
  vehicleId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  dateText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.small,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  cardBody: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  detailLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
  },
  listContainer: {
    paddingVertical: theme.spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyIcon: {
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});