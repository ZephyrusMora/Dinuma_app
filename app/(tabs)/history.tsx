import { Ticket } from "@/src/models/Ticket";
import { LotteryManager } from "@/src/singletons/LotteryManager";
import { useUser } from "@clerk/clerk-expo";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  TouchableOpacity,
  View,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HistoryScreen() {
  const { t } = useTranslation();
  const { user } = useUser();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    await loadTickets();
    setRefreshing(false);
  };

  const filters = [
    t("history.filterAll"),
    t("history.filterWins"),
    t("history.filterPending"),
    t("history.filterLoss"),
  ];
  // we must also map active filter logic

  const lotteryManager = LotteryManager.getInstance();

  useEffect(() => {
    if (user) {
      loadTickets();
    }
  }, [user]);

  const loadTickets = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const fetchedTickets = await lotteryManager.getUserTickets(user.id);
      setTickets(fetchedTickets);
    } catch (error) {
      console.error("Error loading tickets:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteTicket = async (ticketId: string) => {
    try {
      setIsLoading(true);
      await lotteryManager.deleteTicket(ticketId);
      setTickets((prev) => prev.filter((t) => t.getId() !== ticketId));
      if (Platform.OS === 'android') {
        ToastAndroid.show(t('history.ticketDeleted', 'Ticket deleted successfully'), ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error("Delete failed:", error);
      Alert.alert(t('common.error', 'Error'), t('history.deleteError', 'Failed to delete ticket. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const confirmDelete = (ticketId: string, drawNo: string) => {
    Alert.alert(
      t('history.deleteConfirmTitle', 'Delete Ticket'),
      t('history.deleteConfirmMessage', 'Are you sure you want to delete draw #{{drawNo}} from your history?', { drawNo }),
      [
        { text: t('history.cancel', 'Cancel'), style: 'cancel' },
        {
          text: t('history.delete', 'Delete'),
          style: 'destructive',
          onPress: () => deleteTicket(ticketId)
        }
      ]
    );
  };

  const getLotteryDisplayInfo = (type: string) => {
    const infoMap: Record<string, { image: any }> = {
      MAHAJANA_SAMPATHA: {
        image: require("../../assets/images/mahajana-sampatha-logo.png"),
      },
      GOVISETHA: {
        image: require("../../assets/images/govisetha-logo.png"),
      },
      DHANA_NIDHANAYA: {
        // Fixed spelling: your file is dhana-nidanaya-logo.png (missing 'h')
        image: require("../../assets/images/dhana-nidanaya-logo.png"),
      },
      MEGA_POWER: {
        image: require("../../assets/images/mega-power-logo.png"),
      },
      SUBA_DAWASAK: {
        // I noticed this file is missing in assets/images, so using a string fallback to prevent crash
        image: { uri: "https://via.placeholder.com/40x40/F43F5E/000000?text=SD" },
      },
    };
    const info = infoMap[type] || {
      image: require("../../assets/images/nlb-jaya-logo.png"), 
    };
    return {
      name: t(`lotteries.${type.toLowerCase().replace(/ /g, "_")}`, {
        defaultValue: type,
      }),
      ...info,
    };
  };

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // Filter by status
      if (
        activeFilter === t("history.filterWins") &&
        ticket.getStatus() !== "WIN"
      )
        return false;
      if (
        activeFilter === t("history.filterPending") &&
        ticket.getStatus() !== "PENDING"
      )
        return false;
      if (
        activeFilter === t("history.filterLoss") &&
        ticket.getStatus() !== "NO_WIN"
      )
        return false;

      // Filter by search query (draw number)
      if (
        searchQuery &&
        !ticket.getDrawNumber().toString().includes(searchQuery)
      )
        return false;

      return true;
    });
  }, [tickets, activeFilter, searchQuery]);

  const renderIcon = (info: any) => {
    return (
      <Image
        source={info.image}
        style={{ width: "100%", height: "100%", borderRadius: 12, resizeMode: "cover" }}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t("history.myScans")}</Text>

        <View style={styles.searchBox}>
          <Ionicons
            name="search"
            size={18}
            color="#A3A3A3"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder={t("history.searchPlaceholder")}
            placeholderTextColor="#A3A3A3"
            value={searchQuery}
            onChangeText={setSearchQuery}
            keyboardType="number-pad"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {filters.map((f) => (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterPill,
                activeFilter === f && styles.filterPillActive,
              ]}
              onPress={() => setActiveFilter(f)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterPillText,
                  activeFilter === f && styles.filterPillTextActive,
                ]}
              >
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.mainContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#10B981"
            colors={["#10B981"]}
          />
        }
      >
        {isLoading ? (
          <ActivityIndicator
            size="large"
            color="#10B981"
            style={{ marginTop: 50 }}
          />
        ) : filteredTickets.length > 0 ? (
          filteredTickets.map((ticket) => {
            const info = getLotteryDisplayInfo(ticket.getLotteryType());
            const status = ticket.getStatus();
            const date = ticket.getScannedAt();

            return (
              <TouchableOpacity
                key={ticket.getId()}
                style={styles.historyItem}
                activeOpacity={0.8}
                onLongPress={() => confirmDelete(ticket.getId(), ticket.getDrawNumber().toString())}
              >
                <View style={styles.historyItemTop}>
                  <View style={styles.hLeft}>
                    <View style={styles.hIcon}>{renderIcon(info)}</View>
                    <View style={styles.hInfo}>
                      <Text style={styles.hName}>{info.name}</Text>
                      <Text style={styles.hMeta}>
                        #{ticket.getDrawNumber()} • {date.toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.hRight}>
                    {status === "WIN" ? (
                      <>
                        <Text style={styles.winAmount}>
                          Rs. {ticket.getWinAmount()}
                        </Text>
                        <Text style={styles.statusWinner}>
                          {t("history.winner")}
                        </Text>
                      </>
                    ) : status === "PENDING" ? (
                      <View style={styles.statusPendingBg}>
                        <Text style={styles.statusPending}>
                          {t("history.filterPending")}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.statusLoss}>{t("history.noWin")}</Text>
                    )}
                  </View>
                </View>

                {/* Scanned Numbers Display */}
                <View style={styles.ballsRow}>
                  {ticket.getScannedLetter() ? (
                    <View style={[styles.ball, styles.ballLetter]}>
                      <Text style={styles.ballLetterText}>
                        {ticket.getScannedLetter()}
                      </Text>
                    </View>
                  ) : null}
                  {(ticket.getScannedNumbers() || []).map((num: any, i: number) => (
                    <View
                      key={`num-${ticket.getId()}-${i}`}
                      style={[styles.ball, styles.ballNumber]}
                    >
                      <Text style={styles.ballNumberText}>{num}</Text>
                    </View>
                  ))}
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={{ alignItems: "center", marginTop: 100 }}>
            <Ionicons name="receipt-outline" size={64} color="#334155" />
            <Text style={{ color: "#64748B", marginTop: 16, fontSize: 16 }}>
              {t("history.noTickets")}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 5,
    backgroundColor: "#121212",
    zIndex: 100,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#F5F5F5",
    marginBottom: 15,
  },
  searchBox: {
    position: "relative",
    marginBottom: 15,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#262626",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 14,
    paddingHorizontal: 15,
    height: 44,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: "#F5F5F5",
    fontSize: 14,
  },
  filterScroll: {
    paddingBottom: 10,
    gap: 10,
  },
  filterPill: {
    backgroundColor: "#262626",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 10,
  },
  filterPillActive: {
    backgroundColor: "#10B981",
    borderColor: "#10B981",
  },
  filterPillText: {
    fontSize: 12,
    color: "#A3A3A3",
    fontWeight: "500",
  },
  filterPillTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  mainContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  dateHeader: {
    fontSize: 12,
    fontWeight: "600",
    color: "#A3A3A3",
    marginTop: 20,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  historyItem: {
    backgroundColor: "#262626",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  historyItemTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ballsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 8,
    flexWrap: "wrap",
  },
  ball: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  ballLetter: {
    backgroundColor: "#EF4444",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  ballLetterText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  ballNumber: {
    backgroundColor: "#FACC15",
  },
  ballNumberText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "700",
  },
  hLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  hIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  hInfo: {
    flexDirection: "column",
  },
  hName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  hMeta: {
    fontSize: 11,
    color: "#A3A3A3",
    marginTop: 2,
  },
  hRight: {
    alignItems: "flex-end",
  },
  statusPendingBg: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  statusPending: {
    color: "#F59E0B",
    fontSize: 12,
    fontWeight: "500",
  },
  statusLoss: {
    color: "#A3A3A3",
    fontSize: 12,
    fontWeight: "500",
  },
  winAmount: {
    color: "#10B981",
    fontSize: 15,
    fontWeight: "700",
  },
  statusWinner: {
    fontSize: 10,
    color: "#10B981",
    marginTop: 2,
  },
});