import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../config/firebase';
import { theme } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface UserData {
  name: string;
  email: string;
  phone: string;
  collegeId: string;
  subscriptionStatus: string;
  totalRides: number;
  totalSpent: number;
}

export default function ProfileScreen({ navigation }: any) {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userId = auth.currentUser?.uid;
        if (!userId) return;

        const userRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          setUserData(userSnap.data() as UserData);
        }
      } catch (error) {
        console.error('Fetch User Data Error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await signOut(auth);
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={50} color={theme.colors.primary} />
        </View>
        <Text style={styles.name}>{userData?.name || 'User'}</Text>
        <Text style={styles.email}>{userData?.email}</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Ionicons name="bicycle" size={32} color={theme.colors.primary} />
          <Text style={styles.statValue}>{userData?.totalRides || 0}</Text>
          <Text style={styles.statLabel}>Total Rides</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="wallet" size={32} color={theme.colors.secondary} />
          <Text style={styles.statValue}>₹{userData?.totalSpent || 0}</Text>
          <Text style={styles.statLabel}>Total Spent</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons
            name={
              userData?.subscriptionStatus === 'active'
                ? 'checkmark-circle'
                : 'close-circle'
            }
            size={32}
            color={
              userData?.subscriptionStatus === 'active'
                ? theme.colors.success
                : theme.colors.gray
            }
          />
          <Text style={styles.statValue}>
            {userData?.subscriptionStatus === 'active' ? 'Active' : 'Inactive'}
          </Text>
          <Text style={styles.statLabel}>Subscription</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>

        <View style={styles.infoCard}>
          <Ionicons name="call" size={20} color={theme.colors.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Phone</Text>
            <Text style={styles.infoValue}>{userData?.phone}</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Ionicons name="school" size={20} color={theme.colors.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>College ID</Text>
            <Text style={styles.infoValue}>{userData?.collegeId}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Subscription Plans</Text>

        <TouchableOpacity style={styles.planCard}>
          <View style={styles.planHeader}>
            <Text style={styles.planName}>Monthly Pass</Text>
            <Text style={styles.planPrice}>₹299/month</Text>
          </View>
          <Text style={styles.planDescription}>
            Unlimited rides • 20% discount on hourly rates
          </Text>
          <TouchableOpacity
            style={[
              styles.upgradeBtn,
              userData?.subscriptionStatus === 'active' && {
                backgroundColor: theme.colors.success,
              },
            ]}
          >
            <Text style={styles.upgradeBtnText}>
              {userData?.subscriptionStatus === 'active'
                ? 'Active'
                : 'Upgrade'}
            </Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <TouchableOpacity
          style={styles.settingsCard}
          onPress={() => {
            // Settings navigation
          }}
        >
          <Ionicons name="settings" size={20} color={theme.colors.primary} />
          <Text style={styles.settingsText}>Settings</Text>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.gray} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingsCard}
          onPress={() => {
            // Help navigation
          }}
        >
          <Ionicons name="help-circle" size={20} color={theme.colors.primary} />
          <Text style={styles.settingsText}>Help & Support</Text>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.gray} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.settingsCard, styles.dangerCard]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out" size={20} color={theme.colors.error} />
          <Text style={[styles.settingsText, styles.dangerText]}>Logout</Text>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.gray} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  profileHeader: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.md,
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: theme.spacing.xs,
  },
  email: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  statsContainer: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginVertical: theme.spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  planCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  planName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  planPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  planDescription: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  upgradeBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.small,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  upgradeBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  settingsCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  settingsText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  dangerCard: {
    marginBottom: theme.spacing.xl,
  },
  dangerText: {
    color: theme.colors.error,
  },
});