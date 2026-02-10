import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback } from "react";

import {
    ActivityIndicator,
    FlatList,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { OrderItem, useCookerOrders } from "../../hooks/use-cooker-orders";
import { useConfirm } from "../../components/ConfirmProvider";
import { useToast } from "../../components/ToastProvider";

// === COULEURS MODERNES ===
const COLORS = {
    primary: "#FF7043",
    secondary: "#1E88E5",
    background: "#F7F8F9",
    card: "#FFFFFF",
    text: "#212121",
    subtitle: "#757575",
    placeholderText: "#A0A0A0",
    border: "#E0E0E0",
    danger: "#EF5350",
    success: "#4CAF50",
    warning: "#FFC107",
};

// ===============================================
// 📊 TYPES ET COMPOSANTS RÉUTILISABLES
// ===============================================

interface StatCardProps {
    icon: string;
    label: string;
    value: string | number;
    color: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, color }) => (
    <View style={staticStyles.statPill}>
        <View style={[staticStyles.statPillIcon, { backgroundColor: color + '20' }]}>
            <MaterialCommunityIcons name={icon as any} size={18} color={color} />
        </View>
        <View style={{ flex: 1 }}>
            <Text style={staticStyles.statPillLabel}>{label}</Text>
            <Text style={[staticStyles.statPillValue, { color: color }]}>{value}</Text>
        </View>
    </View>
);

const OrderRow: React.FC<{
    order: OrderItem;
    onPress: () => void;
    onAccept: () => void;
    onRefuse: () => void;
}> = ({ order, onPress, onAccept, onRefuse }) => {
    const getStatusStyle = (status: OrderItem['status']) => {
        switch (status) {
            case 'pending':
                return { color: COLORS.warning, text: 'Re\u00e7ue', icon: 'bell-ring' };
            case 'preparing':
                return { color: COLORS.secondary, text: 'Accept\u00e9e', icon: 'fire' };
            case 'ready':
                return { color: COLORS.success, text: 'Pr\u00e9par\u00e9e', icon: 'check-circle' };
            case 'delivering':
                return { color: COLORS.primary, text: 'En Livraison', icon: 'bike' };
            case 'cancelled':
                return { color: COLORS.danger, text: 'Annul\u00e9e', icon: 'close-circle' };
            default:
                return { color: COLORS.subtitle, text: 'Inconnu', icon: 'help' };
        }
    };

    const statusInfo = getStatusStyle(order.status);

    return (
        <TouchableOpacity
            style={staticStyles.orderRow}
            onPress={onPress}
            activeOpacity={0.7}
            disabled={order.status === 'cancelled' || order.status === 'pending'}
        >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View style={[staticStyles.statusIndicator, { backgroundColor: statusInfo.color }]} />

                <View style={{ flex: 1 }}>
                    <Text style={staticStyles.orderIdText}>#{order.id.substring(order.id.length - 6).toUpperCase()}</Text>
                    <Text style={staticStyles.orderClientText}>{order.client} {"•"} {order.items} article{order.items > 1 ? 's' : ''}</Text>
                </View>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
                <View style={[staticStyles.statusBadge, { borderColor: statusInfo.color }]}>
                    <MaterialCommunityIcons name={statusInfo.icon as any} size={14} color={statusInfo.color} style={{ marginRight: 4 }} />
                    <Text style={[staticStyles.orderStatus, { color: statusInfo.color }]}>
                        {statusInfo.text}
                    </Text>
                </View>
                <Text style={staticStyles.orderTime}>{order.time}</Text>
                <Text style={staticStyles.orderPrice}>{order.totalPrice.toLocaleString()} FCFA</Text>

                {order.status === 'pending' ? (
                    <View style={staticStyles.orderActions}>
                        <TouchableOpacity style={staticStyles.acceptButton} onPress={onAccept}>
                            <Text style={staticStyles.actionText}>Accepter</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={staticStyles.refuseButton} onPress={onRefuse}>
                            <Text style={staticStyles.actionText}>Refuser</Text>
                        </TouchableOpacity>
                    </View>
                ) : null}
            </View>
        </TouchableOpacity>
    );
};

// ===============================================
// 👨‍🍳 COMPOSANT PRINCIPAL
// ===============================================

export default function CookerDashboardScreen() {
    const { orders, loading, refreshing, stats, fetchCookOrders, onRefresh, updateOrderStatus } =
        useCookerOrders();
    const { confirm } = useConfirm();
    const { showToast } = useToast();

    // ✅ GESTION DES CLICS SUR COMMANDES
    const handleOrderPress = async (order: OrderItem) => {
        let backendStatus = '';
        let actionLabel = '';

        if (order.status === 'pending') {
            backendStatus = 'acceptée';
            actionLabel = 'Accepter et démarrer la préparation 🍳';
        } else if (order.status === 'preparing') {
            backendStatus = 'préparée';
            actionLabel = 'Marquer comme prêt à livrer ✅';
        } else if (order.status === 'ready') {
            backendStatus = 'en_livraison';
            actionLabel = 'Marquer en livraison 🚴';
        } else {
            const deliveryInfo = order.deliveryOption === 'livraison'
                ? `\nAdresse: ${order.deliveryAddress || 'Non spécifiée'}`
                : '\nMode: Retrait sur place';

            showToast({
                type: "info",
                title: "Détails Commande",
                message: `Commande #${order.id.substring(order.id.length - 6)}\nClient: ${order.client}\n${order.items} article(s)\nTotal: ${order.totalPrice.toLocaleString()} FCFA${deliveryInfo}`
            });
            return;
        }

        const ok = await confirm({
            title: "Action Commande",
            message: `${actionLabel}\n\nCommande: #${order.id.substring(order.id.length - 6)}\nClient: ${order.client}`,
            confirmText: "Confirmer",
            cancelText: "Annuler"
        });
        if (ok) updateOrderStatus(order.id, backendStatus);
    };

    // Charge les données quand l'écran est focus
    useFocusEffect(
        useCallback(() => {
            fetchCookOrders();
        }, [fetchCookOrders])
    );

    const statsData = [
        { icon: "food-drumstick", label: "Plats actifs", value: stats.activeMeals, color: COLORS.primary },
        { icon: "star-circle", label: "Note moyenne", value: stats.averageRating, color: COLORS.success },
    ];

    const handleManagementAction = (action: string) => {
        if (action === "Liste des Plats") {
            router.push('/cooker/ManageDishesScreen');
        } else if (action === "Ajouter un Nouveau Plat") {
            router.push('/cooker/AddDishScreen');
        } else {
            showToast({
                type: "info",
                title: "Action",
                message: `Naviguer vers: ${action}`
            });
        }
    };

    const handleAcceptOrder = async (order: OrderItem) => {
        const ok = await confirm({
            title: "Accepter la commande",
            message: `Confirmer l'acceptation de la commande #${order.id.substring(order.id.length - 6)} ?`,
            confirmText: "Accepter",
            cancelText: "Annuler"
        });
        if (ok) updateOrderStatus(order.id, "accept\u00e9e");
    };

    const handleRefuseOrder = async (order: OrderItem) => {
        const ok = await confirm({
            title: "Refuser la commande",
            message: `Confirmer le refus de la commande #${order.id.substring(order.id.length - 6)} ?`,
            confirmText: "Refuser",
            cancelText: "Annuler",
            danger: true
        });
        if (ok) updateOrderStatus(order.id, "refus\u00e9e");
    };

    return (
        <ScrollView
            style={staticStyles.container}
            contentContainerStyle={staticStyles.scrollContent}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
            }
        >
            {/* HEADER */}
            <View style={staticStyles.header}>
                <View>
                    <Text style={staticStyles.welcomeText}>Bienvenue,</Text>
                    <Text style={staticStyles.dashboardTitle}>Espace Cuisinier</Text>
                </View>
                <TouchableOpacity style={staticStyles.profileButton}>
                    <Ionicons name="person-circle-outline" size={36} color={COLORS.primary} />
                </TouchableOpacity>
            </View>

            {/* STATISTIQUES */}
            <View style={staticStyles.sectionContainer}>
                <View style={staticStyles.sectionHeader}>
                    <Text style={staticStyles.sectionTitle}>Statistiques</Text>
                    <View style={staticStyles.timePill}>
                        <Ionicons name="today-outline" size={14} color={COLORS.secondary} style={{ marginRight: 6 }} />
                        <Text style={staticStyles.timePillText}>Aujourd&apos;hui</Text>
                    </View>
                </View>
                <View style={staticStyles.statsSpotlight}>
                    <View style={staticStyles.statsBackdrop}>
                        <View style={staticStyles.statsGlowA} />
                        <View style={staticStyles.statsGlowB} />
                    </View>
                    <Text style={staticStyles.statsEyebrow}>Apercu du jour</Text>
                    <View style={staticStyles.statsMainRow}>
                        <Text style={staticStyles.statsMainValue}>{stats.activeOrders}</Text>
                        <View style={staticStyles.statsMainIcon}>
                            <MaterialCommunityIcons name="chef-hat" size={22} color={COLORS.primary} />
                        </View>
                    </View>
                    <Text style={staticStyles.statsHint}>Priorisez les commandes urgentes.</Text>
                    <View style={staticStyles.statsPillRow}>
                        {statsData.map((stat, index) => (
                            <StatCard key={index} {...stat} />
                        ))}
                    </View>
                </View>
            </View>

            {/* COMMANDES */}
            <View style={staticStyles.sectionContainer}>
                <View style={staticStyles.sectionHeader}>
                    <Text style={staticStyles.sectionTitle}>Commandes</Text>
                    <TouchableOpacity style={staticStyles.viewAllButton} onPress={() => router.push('/cooker/CookerOrdersScreen')}>
                        <Text style={staticStyles.viewAllText}>Voir tout</Text>
                    </TouchableOpacity>
                    <View style={staticStyles.orderCountBadge}>
                        <Text style={staticStyles.orderCountText}>{orders.length}</Text>
                    </View>
                </View>
                <View style={staticStyles.card}>
                    {loading ? (
                        <ActivityIndicator size="large" color={COLORS.primary} style={{ margin: 20 }} />
                    ) : orders.length > 0 ? (
                        <FlatList
                            data={orders}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => (
                                <OrderRow order={item} onPress={() => handleOrderPress(item)} onAccept={() => handleAcceptOrder(item)} onRefuse={() => handleRefuseOrder(item)} />
                            )}
                            ItemSeparatorComponent={() => <View style={staticStyles.divider} />}
                            scrollEnabled={false}
                        />
                    ) : (
                        <View style={staticStyles.emptyState}>
                            <Ionicons name="restaurant-outline" size={48} color={COLORS.subtitle} style={{ marginBottom: 10 }} />
                            <Text style={staticStyles.noDataText}>Aucune commande pour le moment.</Text>
                            <Text style={staticStyles.noDataSubtext}>Les nouvelles commandes apparaîtront ici.</Text>
                        </View>
                    )}
                </View>
            </View>

            {/* ACTIONS RAPIDES */}
            <View style={staticStyles.sectionContainer}>
                <Text style={staticStyles.sectionTitle}>Gestion Rapide</Text>
                <View style={staticStyles.actionGrid}>
                    <TouchableOpacity
                        style={[staticStyles.actionCard, { borderLeftWidth: 4, borderLeftColor: COLORS.primary }]}
                        onPress={() => handleManagementAction("Liste des Plats")}
                        activeOpacity={0.8}
                    >
                        <View style={[staticStyles.actionIconContainer, { backgroundColor: COLORS.primary + '15' }]}>
                            <Ionicons name="restaurant-outline" size={26} color={COLORS.primary} />
                        </View>
                        <Text style={staticStyles.actionTitle}>Gérer mes Plats</Text>
                        <Text style={staticStyles.actionSubtitle}>Voir & éditer</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[staticStyles.actionCard, { borderLeftWidth: 4, borderLeftColor: COLORS.secondary }]}
                        onPress={() => handleManagementAction("Ajouter un Nouveau Plat")}
                        activeOpacity={0.8}
                    >
                        <View style={[staticStyles.actionIconContainer, { backgroundColor: COLORS.secondary + '15' }]}>
                            <Ionicons name="add-circle-outline" size={26} color={COLORS.secondary} />
                        </View>
                        <Text style={staticStyles.actionTitle}>Ajouter un Plat</Text>
                        <Text style={staticStyles.actionSubtitle}>Créer nouveau</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </ScrollView>
    );
}

// ===============================================
// STYLES
// ===============================================

const staticStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        paddingTop: Platform.OS === "android" ? 40 : 0,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    header: {
        paddingVertical: 18,
        paddingHorizontal: 20,
        backgroundColor: COLORS.card,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    profileButton: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 12,
        backgroundColor: COLORS.background,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    welcomeText: {
        fontSize: 14,
        color: COLORS.subtitle,
        fontWeight: '500',
    },
    dashboardTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: COLORS.text,
        marginTop: 4,
    },
    sectionContainer: {
        marginHorizontal: 20,
        marginTop: 22,
        marginBottom: 12,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
    },
    timePill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    timePillText: {
        fontSize: 12,
        color: COLORS.secondary,
        fontWeight: '600',
    },
    card: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: COLORS.border,
        overflow: 'hidden',
    },
    statsSpotlight: {
        position: 'relative',
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 18,
        borderWidth: 1,
        borderColor: COLORS.border,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.08,
                shadowRadius: 12,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    statsBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    statsGlowA: {
        position: 'absolute',
        width: 180,
        height: 180,
        borderRadius: 999,
        backgroundColor: COLORS.primary + '14',
        top: -60,
        right: -40,
    },
    statsGlowB: {
        position: 'absolute',
        width: 140,
        height: 140,
        borderRadius: 999,
        backgroundColor: COLORS.secondary + '18',
        bottom: -50,
        left: -30,
    },
    statsEyebrow: {
        fontSize: 12,
        color: COLORS.subtitle,
        fontWeight: '600',
        letterSpacing: 0.4,
        textTransform: 'uppercase',
    },
    statsMainRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    statsMainValue: {
        fontSize: 36,
        fontWeight: '800',
        color: COLORS.text,
    },
    statsMainIcon: {
        width: 44,
        height: 44,
        borderRadius: 16,
        backgroundColor: COLORS.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    statsHint: {
        fontSize: 12,
        color: COLORS.subtitle,
        marginTop: 8,
        marginBottom: 12,
    },
    statsPillRow: {
        flexDirection: 'row',
        gap: 10,
    },
    statPill: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 16,
        backgroundColor: COLORS.background,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    statPillIcon: {
        width: 34,
        height: 34,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    statPillLabel: {
        fontSize: 11,
        color: COLORS.subtitle,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },
    statPillValue: {
        fontSize: 16,
        fontWeight: '800',
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
    },
    orderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    statusIndicator: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 12,
    },
    orderIdText: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
    },
    orderClientText: {
        fontSize: 13,
        color: COLORS.subtitle,
        marginTop: 3,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1.5,
        marginBottom: 4,
    },
    orderStatus: {
        fontSize: 12,
        fontWeight: '700',
    },
    orderTime: {
        fontSize: 11,
        color: COLORS.placeholderText,
        marginBottom: 2,
    },
    orderPrice: {
        fontSize: 13,
        color: COLORS.text,
        fontWeight: '600',
    },
    orderActions: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 8,
    },
    acceptButton: {
        backgroundColor: COLORS.success,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
    },
    refuseButton: {
        backgroundColor: COLORS.danger,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
    },
    actionText: {
        color: COLORS.card,
        fontSize: 12,
        fontWeight: '700',
    },
    emptyState: {
        paddingVertical: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    noDataText: {
        textAlign: 'center',
        color: COLORS.text,
        fontWeight: '600',
        fontSize: 15,
    },
    noDataSubtext: {
        textAlign: 'center',
        color: COLORS.subtitle,
        fontSize: 13,
        marginTop: 6,
    },
    orderCountBadge: {
        backgroundColor: COLORS.primary,
        borderRadius: 10,
        minWidth: 28,
        height: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    orderCountText: {
        color: COLORS.card,
        fontSize: 13,
        fontWeight: '800',
    },
    actionGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        paddingBottom: 8,
    },
    actionCard: {
        flex: 1,
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 18,
        alignItems: 'flex-start',
        borderWidth: 1,
        borderColor: COLORS.border,
        minHeight: 140,
        justifyContent: 'space-between',
        ...Platform.select({
            ios: {
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 3,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    actionIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    actionTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: COLORS.text,
    },
    actionSubtitle: {
        fontSize: 12,
        color: COLORS.subtitle,
        marginTop: 4,
    },
    viewAllButton: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    viewAllText: {
        color: COLORS.secondary,
        fontWeight: '700',
        fontSize: 12,
    },
});

