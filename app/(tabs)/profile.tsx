import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Image, Switch, Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { LotteryManager } from '@/src/singletons/LotteryManager';
import { SupabaseDatabaseService } from '@/src/services/SupabaseDatabaseService';
import { registerForPushNotifications } from '@/src/services/NotificationService';

const NOTIFICATIONS_PREF_KEY = '@dinuma_notifications_enabled';

export default function ProfileScreen() {
    const { t, i18n } = useTranslation();
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [isDeleting, setIsDeleting] = useState(false);
    const { signOut } = useAuth();
    const { user } = useUser();
    const router = useRouter();

    const [stats, setStats] = useState({ tickets: 0, wins: 0, luckRate: 0 });

    useEffect(() => {
        AsyncStorage.getItem(NOTIFICATIONS_PREF_KEY).then((val) => {
            if (val !== null) {
                setNotificationsEnabled(val === 'true');
            }
        }).catch(() => {});
    }, []);

    useEffect(() => {
        if (user?.id) {
            const fetchStats = async () => {
                try {
                    const manager = LotteryManager.getInstance();
                    const tickets = await manager.getUserTickets(user.id);
                    const totalTickets = tickets.length;
                    const totalWins = tickets.filter(t => t.getStatus() === "WIN").length;
                    let luckRate = 0;
                    if (totalTickets > 0) {
                        luckRate = Math.round((totalWins / totalTickets) * 100);
                    }
                    setStats({ tickets: totalTickets, wins: totalWins, luckRate });
                } catch (e) {
                    console.error("Failed to fetch stats:", e);
                }
            };
            fetchStats();
        }
    }, [user?.id]);

    const handleToggleNotifications = async (nextValue: boolean) => {
        setNotificationsEnabled(nextValue);
        try {
            await AsyncStorage.setItem(NOTIFICATIONS_PREF_KEY, String(nextValue));
            if (nextValue) {
                await registerForPushNotifications(user?.id ?? null, null);
            }
        } catch (error) {
            console.error("Failed to update notification preference:", error);
        }
    };

    const handleSignOut = async () => {
        try {
            await signOut();
        } catch (error) {
            console.error("Error signing out:", error);
        }
    };

    const handleDeleteAccount = () => {
        if (!user || isDeleting) return;
        Alert.alert(
            t('profile.deleteAccountConfirmTitle', 'Delete Account'),
            t('profile.deleteAccountConfirmMessage', 'This will permanently delete your account and all scanned ticket history. This action cannot be undone.'),
            [
                { text: t('profile.cancel', 'Cancel'), style: 'cancel' },
                {
                    text: t('profile.delete', 'Delete'),
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setIsDeleting(true);
                            await SupabaseDatabaseService.getInstance().deleteUserData(user.id);
                            await user.delete();
                            await signOut();
                        } catch (error) {
                            console.error("Error deleting account:", error);
                            Alert.alert(
                                t('common.error', 'Error'),
                                t('profile.deleteAccountError', 'Failed to delete account. Please sign out, sign back in, and try again.')
                            );
                        } finally {
                            setIsDeleting(false);
                        }
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Profile Header */}
            <View style={styles.profileHeader}>
                <View style={styles.avatarContainer}>
                    <View style={styles.avatarLg}>
                        <Image
                            source={user?.imageUrl ? { uri: user.imageUrl } : require('../../assets/images/profilephoto.png')}
                            style={styles.avatarImg}
                        />
                    </View>
                </View>
                <Text style={styles.userName}>{user?.fullName || 'User Name'}</Text>
                <Text style={styles.userEmail}>{user?.primaryEmailAddress?.emailAddress || 'user@example.com'}</Text>
            </View>

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                    <Text style={[styles.statVal, { color: '#10B981' }]}>{stats.tickets}</Text>
                    <Text style={styles.statLabel}>{t('profile.statTickets', 'Tickets')}</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={[styles.statVal, { color: '#F59E0B' }]}>{stats.wins}</Text>
                    <Text style={styles.statLabel}>{t('profile.statWins', 'Wins')}</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={[styles.statVal, { color: '#F5F5F5' }]}>{stats.luckRate}%</Text>
                    <Text style={styles.statLabel}>{t('profile.statLuckRate', 'Luck Rate')}</Text>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.mainContent}>

                <Text style={styles.menuTitle}>{t('profile.accountSettings')}</Text>
                <View style={styles.menuGroup}>

                    <View style={[styles.menuItem, { borderBottomWidth: 0 }]}>
                        <View style={styles.menuLeft}>
                            <View style={styles.menuIcon}>
                                <Ionicons name="notifications" size={18} color="#F5F5F5" />
                            </View>
                            <Text style={styles.menuText}>{t('profile.notifications')}</Text>
                        </View>
                        <View style={styles.menuRight}>
                            <Switch
                                trackColor={{ false: '#404040', true: '#10B981' }}
                                thumbColor={'#FFFFFF'}
                                ios_backgroundColor="#404040"
                                onValueChange={handleToggleNotifications}
                                value={notificationsEnabled}
                                style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                            />
                        </View>
                    </View>
                </View>

                <Text style={styles.menuTitle}>{t('profile.appSettings')}</Text>
                <View style={styles.menuGroup}>
                    <TouchableOpacity style={styles.menuItem} activeOpacity={0.7} onPress={() => { i18n.changeLanguage(i18n.language === 'en' ? 'si' : 'en'); }}>
                        <View style={styles.menuLeft}>
                            <View style={styles.menuIcon}>
                                <Ionicons name="language" size={18} color="#F5F5F5" />
                            </View>
                            <Text style={styles.menuText}>{t('profile.language')}</Text>
                        </View>
                        <View style={styles.menuRight}>
                            <Text style={styles.menuRightText}>{t('profile.currentLanguage')}</Text>
                            <Ionicons name="chevron-forward" size={18} color="#A3A3A3" />
                        </View>
                    </TouchableOpacity>
                </View>

                <Text style={styles.menuTitle}>{t('profile.support')}</Text>
                <View style={styles.menuGroup}>
                    <TouchableOpacity style={styles.menuItem} activeOpacity={0.7} onPress={() => router.push('/help')}>
                        <View style={styles.menuLeft}>
                            <View style={styles.menuIcon}>
                                <Ionicons name="help-circle" size={18} color="#F5F5F5" />
                            </View>
                            <Text style={styles.menuText}>{t('profile.helpFaq')}</Text>
                        </View>
                        <View style={styles.menuRight}>
                            <Ionicons name="chevron-forward" size={18} color="#A3A3A3" />
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.menuItem, { borderBottomWidth: 0 }]} activeOpacity={0.7} onPress={() => router.push('/privacy')}>
                        <View style={styles.menuLeft}>
                            <View style={styles.menuIcon}>
                                <Ionicons name="shield-checkmark" size={18} color="#F5F5F5" />
                            </View>
                            <Text style={styles.menuText}>{t('profile.privacyPolicy')}</Text>
                        </View>
                        <View style={styles.menuRight}>
                            <Ionicons name="chevron-forward" size={18} color="#A3A3A3" />
                        </View>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8} onPress={handleSignOut}>
                    <Ionicons name="log-out-outline" size={20} color="#EF4444" style={{ fontWeight: 'bold' }} />
                    <Text style={styles.logoutBtnText}>{t('profile.logOut')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.deleteBtn, isDeleting && { opacity: 0.6 }]}
                    activeOpacity={0.8}
                    onPress={handleDeleteAccount}
                    disabled={isDeleting}
                >
                    {isDeleting ? (
                        <ActivityIndicator size="small" color="#EF4444" />
                    ) : (
                        <>
                            <Ionicons name="trash-outline" size={18} color="#EF4444" />
                            <Text style={styles.deleteBtnText}>{t('profile.deleteAccount', 'Delete Account')}</Text>
                        </>
                    )}
                </TouchableOpacity>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    profileHeader: {
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 20,
        backgroundColor: '#121212',
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 15,
    },
    avatarLg: {
        width: 90,
        height: 90,
        borderRadius: 45,
        borderWidth: 3,
        borderColor: '#262626',
        overflow: 'hidden',
    },
    avatarImg: {
        width: '100%',
        height: '100%',
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#10B981',
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#121212',
    },
    userName: {
        fontSize: 20,
        fontWeight: '700',
        color: '#F5F5F5',
        marginBottom: 2,
    },
    userEmail: {
        fontSize: 13,
        color: '#A3A3A3',
    },
    statsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 25,
        gap: 12,
    },
    statBox: {
        flex: 1,
        backgroundColor: '#262626',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        paddingVertical: 15,
        paddingHorizontal: 10,
        borderRadius: 16,
        alignItems: 'center',
    },
    statVal: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 11,
        color: '#A3A3A3',
    },
    mainContent: {
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    menuTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: '#A3A3A3',
        marginBottom: 10,
        marginLeft: 10,
        textTransform: 'uppercase',
    },
    menuGroup: {
        backgroundColor: '#262626',
        borderRadius: 20,
        padding: 10,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 15,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    menuLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
    },
    menuIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    menuText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#F5F5F5',
    },
    menuRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    menuRightText: {
        fontSize: 12,
        color: '#A3A3A3',
    },
    logoutBtn: {
        width: '100%',
        padding: 15,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.2)',
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 12,
    },
    logoutBtnText: {
        color: '#EF4444',
        fontWeight: '600',
        fontSize: 14,
    },
    deleteBtn: {
        width: '100%',
        padding: 14,
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.25)',
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 30,
    },
    deleteBtnText: {
        color: '#EF4444',
        fontWeight: '600',
        fontSize: 14,
    }
});
