import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { Platform } from "react-native";

const BACKEND_URL =
  process.env.EXPO_PUBLIC_BACKEND_URL ||
  "https://lottery-results-scraper-6c6133da80ae.herokuapp.com";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const registerForPushNotifications = async (
  userId: string | null = null,
  lotteryName: string | null = null,
) => {
  try {
    if (!Device.isDevice) {
      console.warn("Push notifications require a physical device");
      return null;
    }

    if (Platform.OS === "android") {
      try {
        await Notifications.setNotificationChannelAsync("default", {
          name: "Default Notifications",
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#FF231F7C",
        });

        await Notifications.setNotificationChannelAsync("wins", {
          name: "Jackpot & Wins",
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 500, 250, 500, 250, 500],
          lightColor: "#FFD700",
        });
      } catch (channelError) {
        console.warn("Failed to configure Android notification channels:", channelError);
      }
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.warn("Notification permission denied");
      return null;
    }

    const tokenData = await Notifications.getDevicePushTokenAsync();
    const fcmToken = tokenData.data;
    console.log("FCM Token obtained:", fcmToken);

    await registerTokenToBackend(fcmToken, userId, lotteryName);

    return fcmToken;
  } catch (error) {
    console.warn("Push notification registration skipped:", error);
    return null;
  }
};

export const registerTokenToBackend = async (
  fcmToken: string,
  userId: string | null = null,
  lotteryName: string | null = null,
) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/notifications/register-token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fcm_token: fcmToken,
          user_id: userId,
          lottery_name: lotteryName,
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Backend error: ${response.status}`);
    }

    const data = await response.json();
    console.log("Token registered to backend:", data);
    return data;
  } catch (error) {
    console.error("Failed to register token to backend:", error);
    return null;
  }
};

export const setupNotificationListeners = () => {
  // Fired when notification received while app is OPEN
  const foregroundSub = Notifications.addNotificationReceivedListener(
    (notification) => {
      console.log("Notification received in foreground:", notification);
      const data = notification.request.content.data as {
        lottery_name: string;
        draw_no: string;
      };
      console.log(`New draw: ${data.lottery_name} #${data.draw_no}`);
    },
  );

  const responseSub = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      console.log("User tapped notification:", response);
      const data = response.notification.request.content.data as {
        lottery_name: string;
        draw_no: string;
      };

      router.push({
        pathname: "/results",
        params: {
          lottery_name: data.lottery_name,
          draw_no: data.draw_no,
        },
      });
    },
  );

  return () => {
    foregroundSub.remove();
    responseSub.remove();
  };
};
