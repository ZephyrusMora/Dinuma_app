import { Ionicons } from '@expo/vector-icons';
import { CameraView } from 'expo-camera';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Dimensions, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import NotificationsPanel from '@/components/NotificationsPanel';
import { Ticket } from '@/src/models/Ticket';
import { QRScannerService } from '@/src/services/QRScannerService';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const [isScannerVisible, setIsScannerVisible] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ hours: '00', minutes: '00', seconds: '00' });
  const [isNotificationsVisible, setIsNotificationsVisible] = useState(false);
  const [scannedTicket, setScannedTicket] = useState<Ticket | null>(null);

  const scannerService = useRef(new QRScannerService()).current;
  const slideAnim = useRef(new Animated.Value(width)).current;

  const openScanner = async () => {
    const granted = await scannerService.requestPermission();
    if (!granted) {
      Alert.alert('Permission Denied', 'Camera access is required to scan lottery tickets.');
      return;
    }
    setScannedTicket(null);
    scannerService.setOnError((error) => {
      Alert.alert('Scan Error', error.message);
    });
    scannerService.startScanning((ticket) => {
      setScannedTicket(ticket);
      scannerService.stopScanning();
    }, 'current-user');
    setIsScannerVisible(true);
  };

  const closeScanner = () => {
    scannerService.stopScanning();
    setScannedTicket(null);
    setIsScannerVisible(false);
  };

  const openNotifications = () => {
    setIsNotificationsVisible(true);
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 0,
      speed: 14,
    }).start();
  };

  const closeNotifications = () => {
    Animated.timing(slideAnim, {
      toValue: width,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setIsNotificationsVisible(false);
    });
  };

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const targetTime = new Date(now);
      targetTime.setHours(22, 0, 0, 0);

      if (now.getTime() > targetTime.getTime()) {
        targetTime.setDate(targetTime.getDate() + 1);
      }

      const difference = targetTime.getTime() - now.getTime();

      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / 1000 / 60) % 60);
      const seconds = Math.floor((difference / 1000) % 60);

      setTimeLeft({
        hours: hours.toString().padStart(2, '0'),
        minutes: minutes.toString().padStart(2, '0'),
        seconds: seconds.toString().padStart(2, '0')
      });
    };


    calculateTimeLeft();

    const timerInterval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timerInterval);
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header Section */}
      <View style={styles.header}>
        <View style={styles.userGreeting}>
          <TouchableOpacity
            style={styles.avatarContainer}
            activeOpacity={0.8}
            onPress={() => router.push('/profile')}
          >
            <Image
              source={{ uri: 'https://cdn-icons-png.freepik.com/512/180/180658.png' }}
              style={styles.avatar}
            />
          </TouchableOpacity>
          <View style={styles.greetingTextContainer}>
            <Text style={styles.greetingTitle}>Hello, Nethul!</Text>
            <Text style={styles.greetingSubtitle}>Feeling lucky today?</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.notifBtn} activeOpacity={0.7} onPress={openNotifications}>
          <Ionicons name="notifications-outline" size={22} color="#F8FAFC" />
          <View style={styles.notifBadge} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Hero Card - Next Draw */}
        <View style={styles.heroCard}>
          <Text style={styles.drawLabel}>NEXT MEGA DRAW</Text>
          <Text style={styles.jackpotAmount}>රු.12,500,000</Text>

          <View style={styles.timerContainer}>
            <View style={styles.timeBox}>
              <Text style={styles.timeVal}>{timeLeft.hours}</Text>
              <Text style={styles.timeLabel}>Hrs</Text>
            </View>
            <View style={styles.timeBox}>
              <Text style={styles.timeSeparator}>:</Text>
            </View>
            <View style={styles.timeBox}>
              <Text style={styles.timeVal}>{timeLeft.minutes}</Text>
              <Text style={styles.timeLabel}>Min</Text>
            </View>
            <View style={styles.timeBox}>
              <Text style={styles.timeSeparator}>:</Text>
            </View>
            <View style={styles.timeBox}>
              <Text style={styles.timeVal}>{timeLeft.seconds}</Text>
              <Text style={styles.timeLabel}>Sec</Text>
            </View>
          </View>

          {/* Abstract background shapes */}
          <View style={styles.heroCardShape} />
        </View>

        {/* Action Grid */}
        <View style={styles.actionGrid}>
          <TouchableOpacity style={styles.actionCard} activeOpacity={0.8} onPress={openScanner}>
            <View style={styles.iconBox}>
              <Ionicons name="scan" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.actionText}>Scan Ticket</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Scans Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Scans</Text>
          <TouchableOpacity>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {/* Results List */}
        <View style={styles.resultsList}>
          {/* Result 1 - Win */}
          <View style={styles.resultItem}>
            <View style={styles.lotteryInfo}>
              <View style={styles.lotteryLogo}>
                <Text style={{ fontSize: 20 }}>💰</Text>
              </View>
              <View style={styles.lotteryMeta}>
                <Text style={styles.lotteryName}>Power Ball</Text>
                <Text style={styles.lotteryDate}>Jan 25, 2026</Text>
              </View>
            </View>
            <View style={[styles.statusBadge, styles.statusWin]}>
              <Text style={[styles.statusText, styles.statusWinText]}>You Won රු.50!</Text>
            </View>
          </View>

          {/* Result 2 - Pending */}
          <View style={styles.resultItem}>
            <View style={styles.lotteryInfo}>
              <View style={styles.lotteryLogo}>
                <Text style={{ fontSize: 20 }}>🎫</Text>
              </View>
              <View style={styles.lotteryMeta}>
                <Text style={styles.lotteryName}>මහජන සම්පත</Text>
                <Text style={styles.lotteryDate}>Today, 2:00 PM</Text>
              </View>
            </View>
            <View style={[styles.statusBadge, styles.statusPending]}>
              <Text style={[styles.statusText, styles.statusPendingText]}>Results Pending</Text>
            </View>
          </View>

          {/* Result 3 - No Luck */}
          <View style={[styles.resultItem, { opacity: 0.6 }]}>
            <View style={styles.lotteryInfo}>
              <View style={styles.lotteryLogo}>
                <Text style={{ fontSize: 20 }}>🎲</Text>
              </View>
              <View style={styles.lotteryMeta}>
                <Text style={styles.lotteryName}>ගොවිසෙත</Text>
                <Text style={styles.lotteryDate}>Jan 24, 2026</Text>
              </View>
            </View>
            <View style={[styles.statusBadge, styles.statusLost]}>
              <Text style={[styles.statusText, styles.statusLostText]}>No Luck</Text>
            </View>
          </View>
        </View>

      </ScrollView>

      {/* QR Scanner Overlay */}
      <Modal visible={isScannerVisible} transparent={true} animationType="fade">
        <View style={styles.scanOverlay}>
          {!scannedTicket ? (
            <>
              <Text style={styles.scanInstruction}>Align QR code within frame</Text>
              <View style={styles.scanFrame}>
                <CameraView
                  style={StyleSheet.absoluteFillObject}
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={(result) => {
                    if (result.data) {
                      scannerService.handleBarcodeScan(result.data);
                    }
                  }}
                />
                <View style={styles.scanLine} />
              </View>
            </>
          ) : (
            <View style={styles.scanResultContainer}>
              <Ionicons name="checkmark-circle" size={64} color="#10B981" />
              <Text style={styles.scanResultTitle}>Ticket Scanned!</Text>
              <Text style={styles.scanResultDetail}>
                {scannedTicket.getLotteryType()}
              </Text>
              <Text style={styles.scanResultDetail}>
                Draw #{scannedTicket.getDrawNumber()}
              </Text>
              <Text style={styles.scanResultDetail}>
                Numbers: {scannedTicket.getScannedNumbers().join(', ')}
              </Text>
              {scannedTicket.getScannedLetter() && (
                <Text style={styles.scanResultDetail}>
                  Letter: {scannedTicket.getScannedLetter()}
                </Text>
              )}
            </View>
          )}
          <TouchableOpacity style={styles.closeScan} onPress={closeScanner}>
            <Text style={styles.closeScanText}>
              {scannedTicket ? 'Done' : 'Cancel'}
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <NotificationsPanel
        isVisible={isNotificationsVisible}
        onClose={closeNotifications}
        slideAnim={slideAnim}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#121212',
    zIndex: 100,
  },
  userGreeting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarContainer: {
    width: 45,
    height: 45,
    backgroundColor: '#262626',
    borderRadius: 22.5,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  greetingTextContainer: {
    justifyContent: 'center',
  },
  greetingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F5F5F5',
    lineHeight: 20,
  },
  greetingSubtitle: {
    fontSize: 12,
    color: '#A3A3A3',
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#262626',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: 8,
    right: 10,
    width: 8,
    height: 8,
    backgroundColor: '#EF4444',
    borderRadius: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: '#262626',
    borderRadius: 24,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
    position: 'relative',
    overflow: 'hidden',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    marginTop: 10,
  },
  heroCardShape: {
    position: 'absolute',
    top: -100,
    right: -40,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.05)',
    zIndex: -1,
  },
  drawLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  jackpotAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 20,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  timerContainer: {
    flexDirection: 'row',
    gap: 15,
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  timeBox: {
    alignItems: 'center',
  },
  timeVal: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  timeSeparator: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 0,
  },
  timeLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
  },
  actionGrid: {
    marginTop: 25,
  },
  actionCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    padding: 50,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F5F5F5',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    marginTop: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F5F5F5',
  },
  seeAll: {
    fontSize: 13,
    color: '#10B981',
    fontWeight: '500',
  },
  resultsList: {
    gap: 15,
  },
  resultItem: {
    backgroundColor: '#262626',
    padding: 16,
    borderRadius: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  lotteryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  lotteryLogo: {
    width: 42,
    height: 42,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lotteryMeta: {
    justifyContent: 'center',
  },
  lotteryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F5F5F5',
    marginBottom: 2,
  },
  lotteryDate: {
    fontSize: 12,
    color: '#A3A3A3',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  statusWin: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  statusWinText: {
    color: '#10B981',
  },
  statusPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  statusPendingText: {
    color: '#FBBF24',
  },
  statusLost: {
    backgroundColor: '#121212',
    borderColor: 'transparent',
  },
  statusLostText: {
    color: '#A3A3A3',
  },
  scanOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanInstruction: {
    color: 'white',
    marginBottom: 20,
    fontWeight: '600',
    fontSize: 16,
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.05)',
    position: 'relative',
    overflow: 'hidden',
  },
  scanLine: {
    width: '100%',
    height: 2,
    backgroundColor: '#10B981',
    position: 'absolute',
    top: '50%',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 5,
  },
  scanResultContainer: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 30,
  },
  scanResultTitle: {
    color: '#10B981',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 10,
  },
  scanResultDetail: {
    color: '#CBD5E1',
    fontSize: 15,
    fontWeight: '500',
  },
  closeScan: {
    marginTop: 40,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  closeScanText: {
    color: 'white',
    fontWeight: '500',
    fontSize: 16,
  },
});
