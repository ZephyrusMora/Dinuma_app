import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { CameraView } from "expo-camera";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import NotificationsPanel from "@/components/NotificationsPanel";
import { Ticket } from "@/src/models/Ticket";
import { User } from "@/src/models/User";
import { QRScannerService } from "@/src/services/QRScannerService";
import { SupabaseDatabaseService } from "@/src/services/SupabaseDatabaseService";
import { getLotteryBoard, getLotteryLogo } from "@/src/lib/lotteryAssets";
import { LotteryManager } from "@/src/singletons/LotteryManager";
import { Validator } from "@/src/singletons/Validator";

const { width } = Dimensions.get("window");

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useUser();
  const [isScannerVisible, setIsScannerVisible] = useState(false);
  const [timeLeft, setTimeLeft] = useState({
    hours: "00",
    minutes: "00",
    seconds: "00",
  });
  const [isNotificationsVisible, setIsNotificationsVisible] = useState(false);
  const [scannedTicket, setScannedTicket] = useState<Ticket | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const scannerService = useRef(new QRScannerService()).current;
  const lotteryManager = useRef(LotteryManager.getInstance()).current;
  const slideAnim = useRef(new Animated.Value(width)).current;

  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    await loadRecentTickets(user.id);
    setRefreshing(false);
  };

  // Sync user with Supabase on mount/load
  useEffect(() => {
    if (user) {
      const syncUserAndFetch = async () => {
        try {
          const primaryEmail = user.emailAddresses.find(
            (e) => e.id === user.primaryEmailAddressId,
          )?.emailAddress;

          const dbUser = new User(
            user.id,
            user.fullName || user.firstName || "User",
            primaryEmail || "",
          );

          await SupabaseDatabaseService.getInstance().saveUser(dbUser);
          console.log("User synced with Supabase successfully");

          // Initial fetch of recent tickets
          loadRecentTickets(user.id);
        } catch (error) {
          console.error("Failed to sync user or fetch tickets:", error);
        }
      };
      syncUserAndFetch();
    }
  }, [user]);

  const loadRecentTickets = async (userId: string) => {
    try {
      setIsLoadingTickets(true);
      const tickets = await lotteryManager.getUserTickets(userId);
      setRecentTickets(tickets.slice(0, 5)); // Show only last 5
    } catch (error) {
      console.error("Error loading tickets:", error);
    } finally {
      setIsLoadingTickets(false);
    }
  };

  const getLotteryDisplayInfo = (type: string) => {
    return {
      name: t(`lotteries.${type.toLowerCase().replace(/ /g, "_")}`, {
        defaultValue: type,
      }),
      image: getLotteryLogo(type),
      board: getLotteryBoard(type),
    };
  };

  // Compute a default avatar if the user doesn't have an image uploaded to Clerk
  const avatarUrl = user?.hasImage
    ? user.imageUrl
    : "https://cdn-icons-png.freepik.com/512/180/180658.png";

  // Compute a display name prioritizing firstName, then email prefix, then fallback
  const primaryEmail = user?.emailAddresses?.find(
    (e) => e.id === user.primaryEmailAddressId,
  )?.emailAddress;
  const displayName = user?.firstName || primaryEmail?.split("@")[0] || "User";

  const openScanner = async () => {
    const granted = await scannerService.requestPermission();
    if (!granted) {
      Alert.alert(
        "Permission Denied",
        "Camera access is required to scan lottery tickets.",
      );
      return;
    }
    setScannedTicket(null);
    setIsSaving(false);

    scannerService.setOnError((error) => {
      Alert.alert("Scan Error", error.message);
    });

    if (!user?.id) {
      Alert.alert("Authentication Required", "Please sign in to scan tickets.");
      return;
    }

    scannerService.startScanning(async (ticket) => {
      try {
        setIsSaving(true);
        // Validate ticket (which handles saving appropriately)
        await Validator.getInstance().validate(ticket);

        setScannedTicket(ticket);
        scannerService.stopScanning();

        // Refresh recent tickets
        loadRecentTickets(user.id);
      } catch (error: any) {
        const errorMessage = error.message.toLowerCase();
        if (errorMessage.includes("expired_ticket")) {
          // Alert is already handled by Validator
          return;
        } else if (errorMessage.includes("barcode")) {
          Alert.alert(
            "Invalid Ticket",
            "This does not appear to be a valid lottery ticket.",
          );
        } else {
          Alert.alert("Error", "An error occurred: " + error.message);
        }
      } finally {
        setIsSaving(false);
      }
    }, user.id);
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
        hours: hours.toString().padStart(2, "0"),
        minutes: minutes.toString().padStart(2, "0"),
        seconds: seconds.toString().padStart(2, "0"),
      });
    };

    calculateTimeLeft();

    const timerInterval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timerInterval);
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header Section */}
      <View style={styles.header}>
        <View style={styles.userGreeting}>
          <TouchableOpacity
            style={styles.avatarContainer}
            activeOpacity={0.8}
            onPress={() => router.push("/profile")}
          >
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          </TouchableOpacity>
          <View style={styles.greetingTextContainer}>
            <Text style={styles.greetingTitle}>
              {t("home.hello")} {displayName}!
            </Text>
            <Text style={styles.greetingSubtitle}>
              {t("home.feelingLucky")}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.notifBtn}
          activeOpacity={0.7}
          onPress={openNotifications}
        >
          <Ionicons name="notifications-outline" size={22} color="#F8FAFC" />
          <View style={styles.notifBadge} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#10B981"
            colors={["#10B981"]}
          />
        }
      >
        {/* Hero Card - Premium Scan CTA */}
        <View
          style={[
            {
              backgroundColor: "#1A1A1A",
              borderRadius: 24,
              padding: 24,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.5,
              shadowRadius: 15,
              elevation: 10,
              position: "relative",
              overflow: "hidden",
              marginTop: 10,
              borderWidth: 1,
              borderColor: "rgba(162, 164, 36, 0.15)",
            },
          ]}
        >
          {/* Abstract background shapes */}
          <View
            style={{
              position: "absolute",
              top: -80,
              right: -60,
              width: 250,
              height: 250,
              borderRadius: 125,
              backgroundColor: "rgba(103, 105, 104, 0.15)",
              zIndex: 0,
            }}
          />
          <View
            style={{
              position: "absolute",
              bottom: -100,
              left: -60,
              width: 200,
              height: 200,
              borderRadius: 100,
              backgroundColor: "rgba(103, 105, 104, 0.21)",
              zIndex: 0,
            }}
          />

          <View
            style={{
              zIndex: 1,
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                color: "#10B981",
                textTransform: "uppercase",
                letterSpacing: 1.5,
                fontWeight: "700",
              }}
            >
              {t("home.checkLuck", "Checking Results?")}
            </Text>
          </View>

          <Text
            style={{
              zIndex: 1,
              fontSize: 28,
              fontWeight: "800",
              color: "#FFFFFF",
              marginBottom: 8,
            }}
          >
            {t("home.heroTitle", "Scan & Win Today!")}
          </Text>
          <Text
            style={{
              zIndex: 1,
              fontSize: 14,
              color: "#A3A3A3",
              marginBottom: 25,
              lineHeight: 22,
              paddingRight: 20,
            }}
          >
            {t(
              "home.heroSubtitle",
              "Easily verify your lottery tickets to discover if you've won the jackpot.",
            )}
          </Text>

          <View
            style={{
              zIndex: 1,
              backgroundColor: "#262626",
              borderRadius: 18,
              padding: 16,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.03)",
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 10,
                  color: "#A3A3A3",
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  fontWeight: "600",
                  marginBottom: 8,
                }}
              >
                {t("home.resultsUpdateIn", "Results Update In")}
              </Text>
              <View
                style={{ flexDirection: "row", gap: 12, alignItems: "center" }}
              >
                <View style={{ alignItems: "center", minWidth: 32 }}>
                  <Text
                    style={{
                      fontSize: 22,
                      fontWeight: "700",
                      color: "#F5F5F5",
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {timeLeft.hours}
                  </Text>
                  <Text
                    style={{
                      fontSize: 10,
                      color: "#64748B",
                      marginTop: 2,
                      fontWeight: "600",
                    }}
                  >
                    {t("home.hrs")}
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: "700",
                    color: "#334155",
                    marginTop: -14,
                  }}
                >
                  :
                </Text>
                <View style={{ alignItems: "center", minWidth: 32 }}>
                  <Text
                    style={{
                      fontSize: 22,
                      fontWeight: "700",
                      color: "#F5F5F5",
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {timeLeft.minutes}
                  </Text>
                  <Text
                    style={{
                      fontSize: 10,
                      color: "#64748B",
                      marginTop: 2,
                      fontWeight: "600",
                    }}
                  >
                    {t("home.min")}
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: "700",
                    color: "#334155",
                    marginTop: -14,
                  }}
                >
                  :
                </Text>
                <View style={{ alignItems: "center", minWidth: 32 }}>
                  <Text
                    style={{
                      fontSize: 22,
                      fontWeight: "700",
                      color: "#10B981",
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {timeLeft.seconds}
                  </Text>
                  <Text
                    style={{
                      fontSize: 10,
                      color: "#64748B",
                      marginTop: 2,
                      fontWeight: "600",
                    }}
                  >
                    {t("home.sec")}
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: "rgba(16, 185, 129, 0.1)",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Ionicons name="timer-outline" size={24} color="#10B981" />
            </View>
          </View>
        </View>

        {/* Action Grid */}
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={openScanner}
          >
            <View style={styles.iconBox}>
              <Ionicons name="scan" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.actionText}>{t("home.scanTicket")}</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Scans Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t("home.recentScans")}</Text>
          <TouchableOpacity onPress={() => router.push("/history")}>
            <Text style={styles.seeAll}>{t("home.seeAll")}</Text>
          </TouchableOpacity>
        </View>

        {/* Results List */}
        <View style={styles.resultsList}>
          {isLoadingTickets ? (
            <ActivityIndicator
              size="small"
              color="#10B981"
              style={{ marginVertical: 20 }}
            />
          ) : recentTickets.length > 0 ? (
            recentTickets.map((ticket) => {
              const info = getLotteryDisplayInfo(ticket.getLotteryType());
              const status = ticket.getStatus();
              return (
                <View key={ticket.getId()} style={styles.resultItem}>
                  <View style={styles.lotteryInfo}>
                    <View style={styles.lotteryLogo}>
                      <Image
                        source={info.image}
                        style={{
                          width: "100%",
                          height: "100%",
                          borderRadius: 12,
                          resizeMode: "cover",
                        }}
                      />
                    </View>
                    <View style={styles.lotteryMeta}>
                      <Text style={styles.lotteryName}>{info.name}</Text>
                      <View style={styles.lotterySubRow}>
                        <View style={styles.boardBadge}>
                          <Text style={styles.boardBadgeText}>{info.board}</Text>
                        </View>
                        <Text style={styles.lotteryDate}>
                          {t("home.drawNum")}
                          {ticket.getDrawNumber()}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      status === "WIN"
                        ? styles.statusWin
                        : status === "PENDING"
                          ? styles.statusPending
                          : styles.statusLost,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        status === "WIN"
                          ? styles.statusWinText
                          : status === "PENDING"
                            ? styles.statusPendingText
                            : styles.statusLostText,
                      ]}
                    >
                      {status === "WIN"
                        ? `${t("home.youWon")} රු.${ticket.getWinAmount()}!`
                        : status === "PENDING"
                          ? t("home.pending")
                          : t("home.noLuck")}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={{ padding: 20, alignItems: "center" }}>
              <Text style={{ color: "#64748B", fontSize: 14 }}>
                {t("home.noRecentScans")}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* QR Scanner Overlay */}
      <Modal visible={isScannerVisible} transparent={true} animationType="fade">
        <View style={styles.scanOverlay}>
          {!scannedTicket ? (
            <>
              <Text style={styles.scanInstruction}>
                Align QR code within frame
              </Text>
              <View style={styles.scanFrame}>
                <CameraView
                  style={StyleSheet.absoluteFill}
                  barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                  onBarcodeScanned={(result) => {
                    if (result.raw) {
                      scannerService.handleBarcodeScan(result.raw);
                    }
                  }}
                />
                <View style={styles.scanLine} />
              </View>
            </>
          ) : null}

          {scannedTicket && (
            <View style={styles.scanResultContainer}>
              {isSaving ? (
                <>
                  <ActivityIndicator size="large" color="#10B981" />
                  <Text style={styles.scanResultTitle}>Saving Ticket...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={64} color="#10B981" />
                  <Text style={styles.scanResultTitle}>Ticket Scanned!</Text>
                  <Text style={styles.scanResultDetail}>
                    {scannedTicket.getLotteryType()}
                  </Text>
                  <Text style={styles.scanResultDetail}>
                    Draw #{scannedTicket.getDrawNumber()}
                  </Text>
                  <Text style={styles.scanResultDetail}>
                    Numbers: {scannedTicket.getScannedNumbers().join(", ")}
                  </Text>
                  {scannedTicket.getScannedLetter() && (
                    <Text style={styles.scanResultDetail}>
                      Letter: {scannedTicket.getScannedLetter()}
                    </Text>
                  )}
                  {scannedTicket.getScannedSpecialComponent() && (
                    <Text style={styles.scanResultDetail}>
                      Special: {scannedTicket.getScannedSpecialComponent()}
                    </Text>
                  )}
                </>
              )}
            </View>
          )}
          <TouchableOpacity style={styles.closeScan} onPress={closeScanner}>
            <Text style={styles.closeScanText}>
              {scannedTicket ? "Done" : "Cancel"}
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
    backgroundColor: "#121212",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#121212",
    zIndex: 100,
  },
  userGreeting: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarContainer: {
    width: 45,
    height: 45,
    backgroundColor: "#334155",
    borderRadius: 22.5,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#10B981",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  greetingTextContainer: {
    justifyContent: "center",
  },
  greetingTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F8FAFC",
    lineHeight: 20,
  },
  greetingSubtitle: {
    fontSize: 12,
    color: "#94A3B8",
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  notifBadge: {
    position: "absolute",
    top: 8,
    right: 10,
    width: 8,
    height: 8,
    backgroundColor: "#EF4444",
    borderRadius: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  heroCard: {
    backgroundColor: "#3a3939",
    borderRadius: 24,
    padding: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 8,
    position: "relative",
    overflow: "hidden",
    borderColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    marginTop: 10,
  },
  heroCardShape: {
    position: "absolute",
    top: -100,
    right: -40,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255,255,255,0.05)",
    zIndex: -1,
  },
  drawLabel: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    marginBottom: 5,
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: "600",
  },
  jackpotAmount: {
    fontSize: 32,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 20,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  timerContainer: {
    flexDirection: "row",
    gap: 15,
    backgroundColor: "rgba(0,0,0,0.2)",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 16,
    alignSelf: "flex-start",
  },
  timeBox: {
    alignItems: "center",
  },
  timeVal: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  timeSeparator: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
    marginTop: 0,
  },
  timeLabel: {
    fontSize: 10,
    color: "rgba(255,255,255,0.8)",
  },
  actionGrid: {
    marginTop: 25,
  },
  actionCard: {
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    padding: 50,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#10B981",
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#10B981",
    justifyContent: "center",
    alignItems: "center",
  },
  actionText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F8FAFC",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    marginTop: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  seeAll: {
    fontSize: 13,
    color: "#10B981",
    fontWeight: "500",
  },
  resultsList: {
    gap: 15,
  },
  resultItem: {
    backgroundColor: "#1E293B",
    padding: 16,
    borderRadius: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  lotteryInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  lotteryLogo: {
    width: 42,
    height: 42,
    backgroundColor: "#334155",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  lotteryMeta: {
    justifyContent: "center",
  },
  lotteryName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#F8FAFC",
    marginBottom: 2,
  },
  lotteryDate: {
    fontSize: 12,
    color: "#94A3B8",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  statusWin: {
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  statusWinText: {
    color: "#10B981",
  },
  statusPending: {
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  statusPendingText: {
    color: "#FBBF24",
  },
  statusLost: {
    backgroundColor: "#334155",
    borderColor: "transparent",
  },
  statusLostText: {
    color: "#94A3B8",
  },
  scanOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  scanInstruction: {
    color: "white",
    marginBottom: 20,
    fontWeight: "600",
    fontSize: 16,
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.05)",
    position: "relative",
    overflow: "hidden",
  },
  scanLine: {
    width: "100%",
    height: 2,
    backgroundColor: "#10B981",
    position: "absolute",
    top: "50%",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 5,
  },
  scanResultContainer: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 30,
  },
  scanResultTitle: {
    color: "#10B981",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 10,
  },
  scanResultDetail: {
    color: "#CBD5E1",
    fontSize: 15,
    fontWeight: "500",
  },
  closeScan: {
    marginTop: 40,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  closeScanText: {
    color: "white",
    fontWeight: "500",
    fontSize: 16,
  },
  lotterySubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  boardBadge: {
    backgroundColor: "rgba(148, 163, 184, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.35)",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  boardBadgeText: {
    color: "#CBD5E1",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
