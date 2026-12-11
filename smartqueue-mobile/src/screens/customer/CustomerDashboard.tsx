import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, TouchableOpacity, 
  TextInput, FlatList, ActivityIndicator, Image, Dimensions, Linking, Alert,
  RefreshControl
} from 'react-native';
import { Compass, Clock, Ticket, MapPin, Search, LogOut, User, Navigation, RotateCw } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { getCustomerTokens, getNearbyBusinesses } from '../../api/services';
import { CustomerActiveTokenDTO, NearbyBusinessDTO } from '../../types';

const { width } = Dimensions.get('window');

const CustomerDashboard = ({ navigation }: any) => {
  const [user, setUser] = useState<any>(null);
  const [activeTokens, setActiveTokens] = useState<CustomerActiveTokenDTO[]>([]);
  const [nearbyBusinesses, setNearbyBusinesses] = useState<NearbyBusinessDTO[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    }
    try {
      const userStr = await AsyncStorage.getItem('customerUser');
      if (userStr) {
        const u = JSON.parse(userStr);
        setUser(u);

        // Fetch active tokens (requires auth) and nearby businesses (public) in parallel
        // If token fetch fails with 401, redirect to login
        const [tokens, businesses] = await Promise.allSettled([
          getCustomerTokens(u.userId),
          getNearbyBusinesses()
        ]);

        if (tokens.status === 'fulfilled') {
          setActiveTokens(tokens.value);
        } else {
          const err = tokens.reason;
          if (err?.response?.status === 401) {
            // Token expired - clear and redirect to login
            await SecureStore.deleteItemAsync('customerToken');
            await AsyncStorage.removeItem('customerUser');
            navigation.reset({ index: 0, routes: [{ name: 'RoleSelection' }] });
            return;
          }
          console.warn('Error fetching customer tokens:', err?.message);
        }

        if (businesses.status === 'fulfilled') {
          setNearbyBusinesses(businesses.value);
        } else {
          console.warn('Error fetching nearby businesses:', businesses.reason?.message);
        }
      }
    } catch (err: any) {
      console.warn('Error fetching customer dashboard:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Refresh dashboard data when screen focuses
    const unsubscribe = navigation.addListener('focus', () => {
      setLoading(true);
      fetchDashboardData();
    });
    return unsubscribe;
  }, [navigation]);

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Logout', 
        style: 'destructive',
        onPress: async () => {
          await SecureStore.deleteItemAsync('customerToken');
          await AsyncStorage.removeItem('customerUser');
          navigation.reset({
            index: 0,
            routes: [{ name: 'RoleSelection' }],
          });
        }
      }
    ]);
  };

  const getStatusStyle = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'SERVING':
        return { bg: 'rgba(34, 197, 94, 0.1)', text: '#22c55e', border: 'rgba(34, 197, 94, 0.2)' };
      case 'CALLED':
        return { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981', border: 'rgba(16, 185, 129, 0.3)' };
      case 'HOLD':
        return { bg: 'rgba(234, 179, 8, 0.1)', text: '#eab308', border: 'rgba(234, 179, 8, 0.2)' };
      case 'RECOVERY':
        return { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b', border: 'rgba(245, 158, 11, 0.2)' };
      default:
        return { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6', border: 'rgba(59, 130, 246, 0.2)' };
    }
  };

  const filteredShops = nearbyBusinesses.filter(shop => 
    shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    shop.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* Header bar */}
      <View style={styles.header}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text style={styles.welcome}>Welcome back,</Text>
          <Text style={styles.userName} numberOfLines={1}>
            {user?.name || user?.username || user?.email?.split('@')[0] || 'Customer'}
          </Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity 
            style={[styles.iconButton, styles.refreshBtn]} 
            onPress={() => fetchDashboardData(true)}
            activeOpacity={0.7}
            disabled={refreshing}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color="#3b82f6" />
            ) : (
              <RotateCw size={18} color="#3b82f6" />
            )}
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.iconButton, styles.profileBtn]} 
            onPress={() => navigation.navigate('CustomerProfile')}
          >
            <User size={20} color="#94a3b8" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.iconButton, styles.logoutBtn]} 
            onPress={handleLogout}
          >
            <LogOut size={20} color="#f87171" />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#3b82f6" size="large" />
          <Text style={styles.loadingText}>Syncing queues...</Text>
        </View>
      ) : (
        <ScrollView 
          contentContainerStyle={styles.scrollContainer} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchDashboardData(true)}
              colors={['#3b82f6']}
              tintColor="#3b82f6"
            />
          }
        >
          
          {/* Quick Scanner Action */}
          <TouchableOpacity 
            style={styles.scanBanner}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('ScanQr')}
          >
            <View style={styles.scanInfo}>
              <Compass size={28} color="#ffffff" style={styles.scanIcon} />
              <View>
                <Text style={styles.scanTitle}>Scan QR Code</Text>
                <Text style={styles.scanSubtitle}>Join any business queue instantly</Text>
              </View>
            </View>
            <View style={styles.scanBadge}>
              <Text style={styles.scanBadgeText}>Open</Text>
            </View>
          </TouchableOpacity>

          {/* Active Tokens Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeader}>
                <Ticket size={20} color="#3b82f6" />
                <Text style={styles.sectionTitle}>My Active Tokens</Text>
              </View>
              <TouchableOpacity 
                style={styles.refreshBadgeBtn}
                onPress={() => fetchDashboardData(true)}
                activeOpacity={0.7}
                disabled={refreshing}
              >
                {refreshing ? (
                  <ActivityIndicator size="small" color="#3b82f6" style={{ marginRight: 4 }} />
                ) : (
                  <RotateCw size={13} color="#3b82f6" style={{ marginRight: 5 }} />
                )}
                <Text style={styles.refreshBadgeText}>Refresh</Text>
              </TouchableOpacity>
            </View>

            {activeTokens.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>You haven't joined any queues yet.</Text>
                <TouchableOpacity 
                  style={styles.emptyScanBtn}
                  onPress={() => navigation.navigate('ScanQr')}
                >
                  <Text style={styles.emptyScanText}>Scan to Join</Text>
                </TouchableOpacity>
              </View>
            ) : (
              activeTokens.map((token) => {
                const stylesBadge = getStatusStyle(token.status);
                return (
                  <TouchableOpacity 
                    key={token.id}
                    style={styles.tokenCard}
                    activeOpacity={0.95}
                    onPress={() => navigation.navigate('LiveToken', { tokenId: token.tokenId })}
                  >
                    <View style={styles.tokenTop}>
                      <View style={styles.tokenBizContainer}>
                        <Text style={styles.tokenBizName}>{token.businessName}</Text>
                        <Text style={styles.tokenQueueName}>{token.queueName}</Text>
                      </View>
                      <View style={[
                        styles.statusBadge, 
                        { backgroundColor: stylesBadge.bg, borderColor: stylesBadge.border }
                      ]}>
                        <Text style={[styles.statusText, { color: stylesBadge.text }]}>
                          {token.status}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.tokenStats}>
                      <View style={styles.tokenStatBox}>
                        <Text style={styles.statLabel}>Your Position</Text>
                        <Text style={styles.statVal}>#{token.myTokenNumber}</Text>
                      </View>
                      <View style={styles.tokenStatBox}>
                        <Text style={styles.statLabel}>Est. Wait Time</Text>
                        <Text style={[styles.statVal, styles.waitVal]}>{token.estWaitTime}m</Text>
                      </View>
                    </View>

                    <Text style={styles.viewDetailsText}>Tap to view live tracking</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>

          {/* Explore Shops Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MapPin size={20} color="#a78bfa" />
              <Text style={styles.sectionTitle}>Nearby Businesses</Text>
            </View>

            {/* Search inputs */}
            <View style={styles.searchWrapper}>
              <Search size={18} color="#475569" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search shops or categories..."
                placeholderTextColor="#475569"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {filteredShops.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No businesses found matching your query.</Text>
              </View>
            ) : (
              filteredShops.map((shop) => (
                <View key={shop.id} style={styles.shopCard}>
                  <View style={styles.shopTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.shopName}>{shop.name}</Text>
                      <Text style={styles.shopCategory}>{shop.category}</Text>
                    </View>
                    <View style={[
                      styles.shopStatusBadge, 
                      { backgroundColor: shop.isActive ? 'rgba(34, 197, 94, 0.1)' : 'rgba(100, 116, 139, 0.1)' }
                    ]}>
                      <Text style={[
                        styles.shopStatusText, 
                        { color: shop.isActive ? '#22c55e' : '#94a3b8' }
                      ]}>
                        {shop.isActive ? 'Active' : 'Closed'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.shopDetailsRow}>
                    <MapPin size={14} color="#475569" style={styles.shopDetailsIcon} />
                    <Text style={styles.shopAddress} numberOfLines={1}>{shop.address}</Text>
                  </View>

                  <View style={styles.shopMetaRow}>
                    <View style={styles.shopTiming}>
                      <Clock size={12} color="#64748b" style={{ marginRight: 4 }} />
                      <Text style={styles.shopMetaText}>{shop.openingTime} - {shop.closingTime}</Text>
                    </View>
                    <Text style={styles.shopDistance}>{shop.distance}</Text>
                  </View>

                  <View style={styles.shopActions}>
                    <View style={styles.queuesCount}>
                      <Ticket size={14} color="#22c55e" style={{ marginRight: 4 }} />
                      <Text style={styles.queuesCountText}>{shop.openQueues} open queues</Text>
                    </View>

                    {shop.googleMapsUrl ? (
                      <TouchableOpacity 
                        style={styles.routeBtn}
                        onPress={() => Linking.openURL(shop.googleMapsUrl)}
                      >
                        <Navigation size={14} color="#3b82f6" style={{ marginRight: 4 }} />
                        <Text style={styles.routeBtnText}>Directions</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              ))
            )}
          </View>

        </ScrollView>
      )}
    </View>
  );
};

export default CustomerDashboard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderColor: '#131929',
  },
  welcome: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '500',
  },
  userName: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  headerButtons: {
    flexDirection: 'row',
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginLeft: 10,
  },
  profileBtn: {
    backgroundColor: '#131929',
    borderColor: '#1e293b',
  },
  refreshBtn: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: 'rgba(59, 130, 246, 0.25)',
  },
  logoutBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderColor: 'rgba(239, 68, 68, 0.1)',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 12,
    fontWeight: '500',
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  scanBanner: {
    backgroundColor: '#3b82f6',
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 3,
  },
  scanInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scanIcon: {
    marginRight: 16,
  },
  scanTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  scanSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  scanBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  scanBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    marginBottom: 28,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refreshBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: 'rgba(59, 130, 246, 0.25)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  refreshBadgeText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginLeft: 10,
  },
  emptyCard: {
    backgroundColor: '#131929',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 30,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
  },
  emptyScanBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  emptyScanText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: '700',
  },
  tokenCard: {
    backgroundColor: '#131929',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 20,
    marginBottom: 14,
  },
  tokenTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderColor: '#1e293b',
    paddingBottom: 16,
  },
  tokenBizContainer: {
    flex: 1,
    marginRight: 10,
  },
  tokenBizName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  tokenQueueName: {
    color: '#3b82f6',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tokenStats: {
    flexDirection: 'row',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: '#1e293b',
  },
  tokenStatBox: {
    flex: 1,
  },
  statLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
  },
  statVal: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  waitVal: {
    color: '#3b82f6',
  },
  viewDetailsText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    paddingTop: 12,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131929',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
  },
  shopCard: {
    backgroundColor: '#131929',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 20,
    marginBottom: 14,
  },
  shopTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  shopName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  shopCategory: {
    color: '#a78bfa',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  shopStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  shopStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  shopDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  shopDetailsIcon: {
    marginRight: 8,
  },
  shopAddress: {
    color: '#64748b',
    fontSize: 13,
    flex: 1,
  },
  shopMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: '#1e293b',
  },
  shopTiming: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopMetaText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '500',
  },
  shopDistance: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  shopActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  queuesCount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  queuesCountText: {
    color: '#22c55e',
    fontSize: 13,
    fontWeight: '700',
  },
  routeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  routeBtnText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '700',
  },
});
