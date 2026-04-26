import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
const { width, height } = Dimensions.get('window');

interface NotificationsPanelProps {
    isVisible: boolean;
    onClose: () => void;
    slideAnim: Animated.Value;
}

interface NotificationItem {
    id: string;
    title: string;
    message: string;
    time: string;
    type: string;
    read: boolean;
}

export default function NotificationsPanel({ isVisible, onClose, slideAnim }: NotificationsPanelProps) {
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);

    useEffect(() => {
        const formatNotification = (n: Notifications.Notification): NotificationItem => {
            const data = n.request.content.data || {};
            let type = 'alert';
            if (n.request.content.title?.toLowerCase().includes('win')) type = 'success';
            if (data.type) type = String(data.type);

            return {
                id: n.request.identifier,
                title: n.request.content.title || 'Notification',
                message: n.request.content.body || '',
                time: new Date(n.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                type: type,
                read: false,
            };
        };

        const fetchExisting = async () => {
            const presented = await Notifications.getPresentedNotificationsAsync();
            setNotifications(presented.map(formatNotification));
        };
        
        fetchExisting();

        const sub = Notifications.addNotificationReceivedListener(notification => {
            setNotifications(prev => [formatNotification(notification), ...prev]);
        });

        const responseSub = Notifications.addNotificationResponseReceivedListener(response => {
            const id = response.notification.request.identifier;
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        });

        return () => {
            sub.remove();
            responseSub.remove();
        };
    }, []);

    const markAllRead = async () => {
        await Notifications.dismissAllNotificationsAsync();
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    };

    if (!isVisible) return null;

    const getIconForType = (type: string) => {
        switch (type) {
            case 'alert': return <Ionicons name="notifications" size={20} color="#3B82F6" />;
            case 'warning': return <Ionicons name="warning" size={20} color="#F59E0B" />;
            case 'promo': return <Ionicons name="star" size={20} color="#8B5CF6" />;
            case 'success': return <Ionicons name="trophy" size={20} color="#10B981" />;
            default: return <Ionicons name="information-circle" size={20} color="#94A3B8" />;
        }
    };

    return (
        <>
            <Animated.View
                style={[
                    styles.backdrop,
                    {
                        opacity: slideAnim.interpolate({
                            inputRange: [width * 0.2, width],
                            outputRange: [1, 0],
                            extrapolate: 'clamp',
                        })
                    }
                ]}
                pointerEvents={isVisible ? "auto" : "none"}>
                <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
            </Animated.View>

            <Animated.View
                style={[
                    styles.container,
                    {
                        transform: [{ translateX: slideAnim }]
                    }
                ]}
            >
                <SafeAreaView edges={['top', 'bottom']} style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Notifications</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={24} color="#F8FAFC" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollArea}>
                        {notifications.length === 0 ? (
                            <View style={{ alignItems: 'center', marginTop: 40 }}>
                                <Ionicons name="notifications-off-outline" size={48} color="#334155" />
                                <Text style={{ color: '#64748B', marginTop: 12 }}>No new notifications.</Text>
                            </View>
                        ) : (
                            notifications.map((item) => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={[styles.notificationCard, !item.read && styles.unreadCard]}
                                    activeOpacity={0.7}
                                    onPress={() => {
                                        setNotifications(prev => prev.map(n => n.id === item.id ? { ...n, read: true } : n));
                                    }}
                                >
                                    <View style={styles.iconContainer}>
                                        {getIconForType(item.type)}
                                    </View>
                                    <View style={styles.textContainer}>
                                        <View style={styles.titleRow}>
                                            <Text style={[styles.title, !item.read && styles.unreadText]}>{item.title}</Text>
                                            <Text style={styles.time}>{item.time}</Text>
                                        </View>
                                        <Text style={styles.message} numberOfLines={2}>{item.message}</Text>
                                    </View>
                                    {!item.read && <View style={styles.unreadDot} />}
                                </TouchableOpacity>
                            ))
                        )}

                        {notifications.length > 0 && (
                            <TouchableOpacity style={styles.markAllRead} onPress={markAllRead}>
                                <Text style={styles.markAllReadText}>Mark all as read / Dismiss</Text>
                            </TouchableOpacity>
                        )}
                    </ScrollView>
                </SafeAreaView>
            </Animated.View>
        </>
    );
}

import { SafeAreaView } from 'react-native-safe-area-context';

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        zIndex: 900,
    },
    container: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        right: 0,
        width: width * 0.85,
        backgroundColor: '#121212',
        borderLeftWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        zIndex: 1000,
        shadowColor: '#000',
        shadowOffset: { width: -10, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 20,
    },
    content: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#F8FAFC',
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollArea: {
        padding: 15,
        paddingBottom: 40,
    },
    notificationCard: {
        flexDirection: 'row',
        backgroundColor: '#1E293B',
        borderRadius: 16,
        padding: 15,
        marginBottom: 12,
        alignItems: 'flex-start',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    unreadCard: {
        backgroundColor: 'rgba(16, 185, 129, 0.05)',
        borderColor: 'rgba(16, 185, 129, 0.2)',
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    textContainer: {
        flex: 1,
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    title: {
        fontSize: 15,
        fontWeight: '600',
        color: '#E2E8F0',
        flex: 1,
    },
    unreadText: {
        color: '#F8FAFC',
        fontWeight: '700',
    },
    time: {
        fontSize: 11,
        color: '#64748B',
        marginLeft: 10,
    },
    message: {
        fontSize: 13,
        color: '#94A3B8',
        lineHeight: 18,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#10B981',
        marginTop: 6,
        marginLeft: 8,
    },
    markAllRead: {
        marginTop: 10,
        alignItems: 'center',
        paddingVertical: 15,
    },
    markAllReadText: {
        color: '#10B981',
        fontWeight: '600',
        fontSize: 14,
    }
});
