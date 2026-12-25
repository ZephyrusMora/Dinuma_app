import { supabase } from "@/src/lib/supabase";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Helper for UI date format like 'Jan 26, 2026'
const formatDisplayDate = (date: Date) => {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function ResultsScreen() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("Today");
  const tabs = [
    t("results.tabToday"),
    t("results.tabYesterday"),
    t("results.tabPast"),
  ];

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [searchDrawNo, setSearchDrawNo] = useState("");

  // Data states
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Update selected date based on tab
  useEffect(() => {
    const today = new Date();
    if (activeTab === t("results.tabToday")) {
      setSearchDrawNo("");
      setSelectedDate(today);
      fetchResults(today, "");
    } else if (activeTab === t("results.tabYesterday")) {
      setSearchDrawNo("");
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      setSelectedDate(yesterday);
      fetchResults(yesterday, "");
    } else {
      // Past Results Tab
      setResults([]);
      setSearchDrawNo("");
    }
  }, [activeTab]);

  const fetchResults = async (targetDate: Date, drawNo: string = "") => {
    try {
      setIsLoading(true);

      let nlbQuery = supabase.from("jaya_draws").select("*");
      let dlbQuery = supabase.from("dlb_draws").select("*");

      if (activeTab === t("results.tabPast") && drawNo.trim() !== "") {
        const parsedDrawNo = parseInt(drawNo, 10);
        nlbQuery = nlbQuery.eq("draw_no", parsedDrawNo);
        dlbQuery = dlbQuery.eq("draw_no", String(parsedDrawNo));
      } else {
        const dateString = getLocalDateString(targetDate);
        nlbQuery = nlbQuery.eq("date", dateString);
        dlbQuery = dlbQuery.eq("date", dateString);
      }

      const [nlbRes, dlbRes] = await Promise.all([
        nlbQuery.order("lottery_name", { ascending: true }),
        dlbQuery.order("lottery_name", { ascending: true }),
      ]);

      if (nlbRes.error) {
        console.error("Error fetching NLB results:", nlbRes.error);
      }
      if (dlbRes.error) {
        console.error("Error fetching DLB results:", dlbRes.error);
      }

      const combined = [...(nlbRes.data || []), ...(dlbRes.data || [])].sort(
        (a, b) => (a.lottery_name || "").localeCompare(b.lottery_name || ""),
      );
      setResults(combined);
    } catch (err) {
      console.error("Exception fetching results:", err);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDateChange = (event: any, selected?: Date) => {
    setShowDatePicker(false); // Hide picker on selection
    if (selected) {
      setSelectedDate(selected);
      setSearchDrawNo("");
      fetchResults(selected, "");
    }
  };

  const handleDrawNoSearch = () => {
    if (searchDrawNo.trim() !== "") {
      fetchResults(selectedDate, searchDrawNo);
    }
  };

  // Get lottery image styling
  const getLotteryDisplayInfo = (lotteryName: string) => {
    const nameUpper = lotteryName.toUpperCase();
    if (nameUpper.includes("MAHAJANA") || nameUpper.includes("මහජන")) {
      return { image: require("../../assets/images/mahajana-sampatha-logo.png") };
    } else if (nameUpper.includes("GOVI") || nameUpper.includes("ගොවි")) {
      return { image: require("../../assets/images/govisetha-logo.png") };
    } else if (nameUpper.includes("DHANA") || nameUpper.includes("ධන")) {
      return { image: require("../../assets/images/dhana-nidanaya-logo.png") };
    } else if (nameUpper.includes("MEGA") || nameUpper.includes("මෙගා")) {
      return { image: require("../../assets/images/mega-power-logo.png") };
    } else if (nameUpper.includes("SUBA") || nameUpper.includes("සුබ")) {
      return { image: require("../../assets/images/nlb-jaya-logo.png") };
    } else {
      return { image: require("../../assets/images/nlb-jaya-logo.png") };
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.pageTitle}>{t("results.latestResults")}</Text>
        </View>

        <View style={styles.dateTabs}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && styles.tabTextActive,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === t("results.tabPast") && (
          <View style={styles.pastResultsFilters}>
            <TouchableOpacity
              style={styles.filterBtn}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={18} color="#10B981" />
              <Text style={styles.filterBtnText}>
                {t("results.dateLabel")} {formatDisplayDate(selectedDate)}
              </Text>
            </TouchableOpacity>

            <View style={styles.searchDrawBox}>
              <TextInput
                style={styles.searchDrawInput}
                placeholder={t("results.searchDrawNo")}
                placeholderTextColor="#A3A3A3"
                value={searchDrawNo}
                onChangeText={setSearchDrawNo}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={styles.searchDrawBtn}
                onPress={handleDrawNoSearch}
              >
                <Ionicons name="search" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Date Display (useful for Today/Yesterday) */}
        {activeTab !== t("results.tabPast") && (
          <View style={{ alignItems: "center", marginTop: 12 }}>
            <Text style={{ color: "#10B981", fontSize: 13, fontWeight: "600" }}>
              {t("results.showingDrawsFor")} {formatDisplayDate(selectedDate)}
            </Text>
          </View>
        )}
      </View>

      {/* Native Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={handleDateChange}
          maximumDate={new Date()}
        />
      )}

      {/* Results List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.mainContent}
      >
        {isLoading ? (
          <ActivityIndicator
            size="large"
            color="#10B981"
            style={{ marginTop: 50 }}
          />
        ) : results.length > 0 ? (
          <View style={styles.resultsContainer}>
            {results.map((item, index) => {
              const info = getLotteryDisplayInfo(item.lottery_name);
              return (
                <View key={`${item.idx || index}`} style={styles.resultCard}>
                  <View style={styles.cardHeader}>
                    <View style={styles.lotteryIdentity}>
                      <View style={styles.lottoIcon}>
                        <Image source={info.image} style={{ width: "100%", height: "100%", borderRadius: 10, resizeMode: "cover" }} />
                      </View>
                      <View style={styles.lottoDetails}>
                        <Text style={styles.lottoName}>
                          {t(
                            `lotteries.${item.lottery_name.toLowerCase().replace(/ /g, "_")}`,
                            { defaultValue: item.lottery_name },
                          )}
                        </Text>
                        <Text style={styles.drawDate}>
                          {formatDisplayDate(new Date(item.date))}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.drawNo}>
                      {t("results.drawNo")} {item.draw_no}
                    </Text>
                  </View>

                  <View style={styles.ballsRow}>
                    {/* Render Letter if exists */}
                    {item.letter && (
                      <View style={[styles.ball, styles.ballLetter]}>
                        <Text style={styles.ballLetterText}>{item.letter}</Text>
                      </View>
                    )}

                    {/* Render Numbers array */}
                    {Array.isArray(item.numbers) &&
                      item.numbers.map((num: any, i: number) => (
                        <View
                          key={`num-${i}`}
                          style={[styles.ball, styles.ballNumber]}
                        >
                          <Text style={styles.ballNumberText}>{num}</Text>
                        </View>
                      ))}

                    {/* Render DLB Special Number (e.g. Kapruka, Waasi) */}
                    {item.special_number !== null &&
                      item.special_number !== undefined &&
                      String(item.special_number).trim() !== "" && (
                        <View style={[styles.ball, styles.ballSpecialNumber]}>
                          <Text style={styles.ballSpecialText}>
                            {item.special_number}
                          </Text>
                        </View>
                      )}

                    {/* Render DLB Special Symbol (e.g. Lagna Wasana Zodiac) */}
                    {Boolean(item.special_symbol?.trim()) && (
                      <View style={styles.ballSpecialSymbol}>
                        <Text style={styles.ballSpecialText}>
                          {item.special_symbol}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={{ alignItems: "center", marginTop: 80 }}>
            <Ionicons name="receipt-outline" size={64} color="#334155" />
            <Text style={{ color: "#64748B", marginTop: 16, fontSize: 16 }}>
              {activeTab === t("results.tabPast")
                ? t("results.promptSelectDate")
                : t("results.promptNoDraws")}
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
    marginBottom: 5,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  dateTabs: {
    flexDirection: "row",
    backgroundColor: "#262626",
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: "#10B981",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#A3A3A3",
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  pastResultsFilters: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 15,
    gap: 10,
  },
  filterBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#262626",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 8,
  },
  filterBtnText: {
    color: "#F5F5F5",
    fontSize: 13,
    fontWeight: "500",
  },
  searchDrawBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#262626",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    paddingLeft: 12,
    height: 42,
  },
  searchDrawInput: {
    flex: 1,
    color: "#F5F5F5",
    fontSize: 13,
    paddingVertical: 0,
  },
  searchDrawBtn: {
    backgroundColor: "#10B981",
    height: "100%",
    paddingHorizontal: 12,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  mainContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  resultsContainer: {
    flexDirection: "column",
    gap: 16,
    paddingTop: 10,
  },
  resultCard: {
    backgroundColor: "#262626",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  lotteryIdentity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  lottoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  lottoDetails: {
    flexDirection: "column",
  },
  lottoName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F5F5F5",
    textTransform: "capitalize",
  },
  drawDate: {
    fontSize: 11,
    color: "#A3A3A3",
    marginTop: 2,
  },
  drawNo: {
    fontSize: 11,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    color: "#F5F5F5",
    fontFamily: "Courier",
  },
  ballsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 5,
    marginBottom: 5,
    gap: 10,
    flexWrap: "wrap",
  },
  ball: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  ballLetter: {
    backgroundColor: "#EF4444",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  ballLetterText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  ballNumber: {
    backgroundColor: "#FACC15",
  },
  ballNumberText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "700",
  },
  ballSpecialNumber: {
    backgroundColor: "#3B82F6",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  ballSpecialSymbol: {
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#8B5CF6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  ballSpecialText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});