import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { useConfirm } from "../../components/ConfirmProvider";
import { useToast } from "../../components/ToastProvider";
import { OrderItem, useCookerOrders } from "../../hooks/use-cooker-orders";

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

const getStatusStyle = (status: OrderItem["status"]) => {
  switch (status) {
    case "pending":
      return { color: COLORS.warning, text: "Re\u00e7ue", icon: "bell-ring" };
    case "preparing":
      return { color: COLORS.secondary, text: "Accept\u00e9e", icon: "fire" };
    case "ready":
      return { color: COLORS.success, text: "Pr\u00e9par\u00e9e", icon: "check-circle" };
    case "delivering":
      return { color: COLORS.primary, text: "En Livraison", icon: "bike" };
    case "cancelled":
      return { color: COLORS.danger, text: "Annul\u00e9e", icon: "close-circle" };
    default:
      return { color: COLORS.subtitle, text: "Inconnu", icon: "help" };
  }
};

const OrderRow: React.FC<{
  order: OrderItem;
  onPress: () => void;
  onAccept: () => void;
  onRefuse: () => void;
}> = ({ order, onPress, onAccept, onRefuse }) => {
  const statusInfo = getStatusStyle(order.status);

  return (
    <TouchableOpacity
      style={styles.orderRow}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={order.status === "cancelled" || order.status === "pending"}
    >
      <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
        <View style={[styles.statusIndicator, { backgroundColor: statusInfo.color }]} />

        <View style={{ flex: 1 }}>
          <Text style={styles.orderIdText}>#{order.id.substring(order.id.length - 6).toUpperCase()}</Text>
          <Text style={styles.orderClientText}>
            {order.client} {"\u2022"} {order.items} article{order.items > 1 ? "s" : ""}
          </Text>
        </View>
      </View>

      <View style={{ alignItems: "flex-end" }}>
        <View style={[styles.statusBadge, { borderColor: statusInfo.color }]}>
          <MaterialCommunityIcons name={statusInfo.icon as any} size={14} color={statusInfo.color} style={{ marginRight: 4 }} />
          <Text style={[styles.orderStatus, { color: statusInfo.color }]}>{statusInfo.text}</Text>
        </View>
        <Text style={styles.orderTime}>{order.time}</Text>
        <Text style={styles.orderPrice}>{order.totalPrice.toLocaleString()} FCFA</Text>

        {order.status === "pending" && (
          <View style={styles.orderActions}>
            <TouchableOpacity style={styles.acceptButton} onPress={onAccept}>
              <Text style={styles.actionText}>Accepter</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.refuseButton} onPress={onRefuse}>
              <Text style={styles.actionText}>Refuser</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default function CookerOrdersScreen() {
  const { orders, loading, refreshing, fetchCookOrders, onRefresh, updateOrderStatus } = useCookerOrders();
  const { confirm } = useConfirm();
  const { showToast } = useToast();

  useFocusEffect(
    useCallback(() => {
      fetchCookOrders();
    }, [fetchCookOrders])
  );

  const handleOrderPress = (order: OrderItem) => {
    const deliveryInfo = order.deliveryOption === "livraison"
      ? `\nAdresse: ${order.deliveryAddress || "Non sp\u00e9cifi\u00e9e"}`
      : "\nMode: Retrait sur place";

    showToast({
      type: "info",
      title: "D\u00e9tails Commande",
      message: `Commande #${order.id.substring(order.id.length - 6)}\nClient: ${order.client}\n${order.items} article(s)\nTotal: ${order.totalPrice.toLocaleString()} FCFA${deliveryInfo}`
    });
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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Commandes Cuisinier</Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          loading ? null : (
            <View style={styles.emptyState}>
              <Ionicons name="restaurant-outline" size={48} color={COLORS.subtitle} style={{ marginBottom: 10 }} />
              <Text style={styles.noDataText}>Aucune commande pour le moment.</Text>
              <Text style={styles.noDataSubtext}>Les nouvelles commandes appara\u00eetront ici.</Text>
            </View>
          )
        }
        ListHeaderComponent={
          loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Chargement des commandes...</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <OrderRow
            order={item}
            onPress={() => handleOrderPress(item)}
            onAccept={() => handleAcceptOrder(item)}
            onRefuse={() => handleRefuseOrder(item)}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.divider} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: Platform.OS === "android" ? 30 : 0,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.text,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 10,
  },
  orderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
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
    fontWeight: "700",
    color: COLORS.text,
  },
  orderClientText: {
    fontSize: 13,
    color: COLORS.subtitle,
    marginTop: 3,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1.5,
    marginBottom: 4,
  },
  orderStatus: {
    fontSize: 12,
    fontWeight: "700",
  },
  orderTime: {
    fontSize: 11,
    color: COLORS.placeholderText,
    marginBottom: 2,
  },
  orderPrice: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: "600",
  },
  orderActions: {
    flexDirection: "row",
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
    fontWeight: "700",
  },
  loadingBox: {
    alignItems: "center",
    paddingVertical: 30,
  },
  loadingText: {
    marginTop: 10,
    color: COLORS.subtitle,
    fontSize: 14,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  noDataText: {
    textAlign: "center",
    color: COLORS.text,
    fontWeight: "600",
    fontSize: 15,
  },
  noDataSubtext: {
    textAlign: "center",
    color: COLORS.subtitle,
    fontSize: 13,
    marginTop: 6,
  },
});
