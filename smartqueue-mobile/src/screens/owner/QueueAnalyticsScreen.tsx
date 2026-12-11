import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { ArrowLeft, Users, Clock, UserPlus, XCircle, RefreshCw } from 'lucide-react-native';
import { LineChart, PieChart, BarChart } from 'react-native-chart-kit';
import { getMyBusiness, getAnalyticsDashboard } from '../../api/services';
import { BusinessResponse } from '../../types';

const { width } = Dimensions.get('window');

const chartConfig = {
  backgroundGradientFrom: '#131929',
  backgroundGradientTo: '#131929',
  color: (opacity = 1) => `rgba(124, 58, 237, ${opacity})`, // purple
  labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`, // slate-400
  strokeWidth: 2,
  barPercentage: 0.6,
  useShadowColorFromDataset: false,
};

const pieColors = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

const QueueAnalyticsScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<BusinessResponse | null>(null);
  const [analytics, setAnalytics] = useState<any>(null);

  const fetchAnalytics = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const biz = await getMyBusiness();
      if (biz) {
        setBusiness(biz);
        const data = await getAnalyticsDashboard(biz.id);
        setAnalytics(data);
      }
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(true);
  }, []);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#7c3aed" size="large" />
        <Text style={styles.loadingText}>Fetching analytics data...</Text>
      </View>
    );
  }

  if (!business || !analytics) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Failed to load analytics data or business not found.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { 
    overview = { totalCustomersServed: 0, averageWaitTimeMinutes: 0, walkInPercentage: 0, cancellationRate: 0 }, 
    dailyTrends = [], 
    statusDistribution = {}, 
    customerTypeDistribution = {} 
  } = analytics || {};

  const hasDailyTrends = Array.isArray(dailyTrends) && dailyTrends.length > 0;
  const hasCustomerTypes = customerTypeDistribution && Object.keys(customerTypeDistribution).length > 0;
  const hasStatusDist = statusDistribution && Object.keys(statusDistribution).length > 0;

  // Prepare line chart data
  const lineChartData = {
    labels: hasDailyTrends ? dailyTrends.map((d: any) => (d.date ? d.date.split('-').slice(1).join('/') : '')) : ['Today'],
    datasets: [
      {
        data: hasDailyTrends ? dailyTrends.map((d: any) => Number(d.customerCount) || 0) : [0],
        color: (opacity = 1) => `rgba(139, 92, 246, ${opacity})`,
        strokeWidth: 2
      },
      {
        data: hasDailyTrends ? dailyTrends.map((d: any) => Number(d.avgWaitTime) || 0) : [0],
        color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
        strokeWidth: 2
      }
    ],
    legend: ["Customers", "Avg Wait (min)"]
  };

  // Prepare pie chart data
  const pieChartData = hasCustomerTypes ? Object.keys(customerTypeDistribution).map((key, index) => ({
    name: key,
    population: Number(customerTypeDistribution[key]) || 0,
    color: pieColors[index % pieColors.length],
    legendFontColor: '#94a3b8',
    legendFontSize: 12
  })) : [{ name: 'No Data', population: 1, color: '#334155', legendFontColor: '#94a3b8', legendFontSize: 12 }];

  // Prepare bar chart data
  const barChartData = {
    labels: hasStatusDist ? Object.keys(statusDistribution).map(k => k.length > 8 ? k.substring(0, 8) + '...' : k) : ['None'],
    datasets: [
      {
        data: hasStatusDist ? Object.keys(statusDistribution).map(k => Number(statusDistribution[k]) || 0) : [0]
      }
    ]
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={20} color="#94a3b8" />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Queue Analytics</Text>
          <Text style={styles.headerSubtitle}>Performance Overview</Text>
        </View>
        <TouchableOpacity style={styles.headerBtn} onPress={() => fetchAnalytics(true)}>
          <RefreshCw size={20} color="#94a3b8" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Top Stat Cards */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <View style={[styles.iconBg, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
              <Users size={20} color="#8b5cf6" />
            </View>
            <View>
              <Text style={styles.statTitle}>Total Served</Text>
              <Text style={styles.statValue}>{overview.totalCustomersServed}</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.iconBg, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Clock size={20} color="#10b981" />
            </View>
            <View>
              <Text style={styles.statTitle}>Avg Wait Time</Text>
              <Text style={styles.statValue}>{overview.averageWaitTimeMinutes}m</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.iconBg, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
              <UserPlus size={20} color="#3b82f6" />
            </View>
            <View>
              <Text style={styles.statTitle}>Walk-Ins</Text>
              <Text style={styles.statValue}>{overview.walkInPercentage}%</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.iconBg, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
              <XCircle size={20} color="#ef4444" />
            </View>
            <View>
              <Text style={styles.statTitle}>Cancellations</Text>
              <Text style={styles.statValue}>{overview.cancellationRate}%</Text>
            </View>
          </View>
        </View>

        {/* Daily Trends Line Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Daily Customer Traffic</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <LineChart
              data={lineChartData}
              width={Math.max(width - 48, dailyTrends.length * 50)}
              height={220}
              chartConfig={chartConfig}
              bezier
              style={styles.chartStyle}
            />
          </ScrollView>
        </View>

        {/* Customer Types Pie Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Customer Types</Text>
          <PieChart
            data={pieChartData}
            width={width - 48}
            height={220}
            chartConfig={chartConfig}
            accessor={"population"}
            backgroundColor={"transparent"}
            paddingLeft={"15"}
            center={[10, 0]}
            absolute
          />
        </View>

        {/* Status Distribution Bar Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Token Outcomes</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <BarChart
              data={barChartData}
              width={Math.max(width - 48, Object.keys(statusDistribution).length * 60)}
              height={220}
              yAxisLabel=""
              yAxisSuffix=""
              chartConfig={{
                ...chartConfig,
                color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
              }}
              style={styles.chartStyle}
              showValuesOnTopOfBars
            />
          </ScrollView>
        </View>

      </ScrollView>
    </View>
  );
};

export default QueueAnalyticsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#090d16',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  backBtn: {
    marginTop: 20,
    backgroundColor: '#1e293b',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backBtnText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderColor: '#131929',
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#131929',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 60,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#131929',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBg: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  statTitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  statValue: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  chartCard: {
    backgroundColor: '#131929',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 16,
    marginBottom: 20,
    overflow: 'hidden',
  },
  chartTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  chartStyle: {
    borderRadius: 16,
  }
});
