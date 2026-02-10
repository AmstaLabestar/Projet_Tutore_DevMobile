import { useCallback, useState } from "react";
import api from "../src/api/api";
import { useToast } from "../components/ToastProvider";

export interface OrderItem {
  id: string;
  client: string;
  time: string;
  status: "pending" | "preparing" | "ready" | "delivering" | "cancelled";
  items: number;
  totalPrice: number;
  deliveryAddress?: string;
  deliveryOption?: string;
  createdAt?: string;
}

interface CookerStats {
  activeMeals: number;
  activeOrders: number;
  averageRating: string;
}

const mapBackendStatusToFrontend = (status: string): OrderItem["status"] => {
  switch (status) {
    case "re\u00e7u":
      return "pending";
    case "accept\u00e9e":
      return "preparing";
    case "pr\u00e9par\u00e9e":
      return "ready";
    case "en_livraison":
      return "delivering";
    case "refus\u00e9e":
    case "cancelled":
      return "cancelled";
    default:
      return "pending";
  }
};

const isInactiveStatus = (status?: string): boolean => {
  const value = (status || "").toLowerCase();
  return (
    value === "refus\u00e9e" ||
    value === "refusee" ||
    value === "livr\u00e9e" ||
    value === "livree"
  );
};
const formatOrderTime = (dateString: string): string => {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) {
      return diffMins <= 1 ? "À l'instant" : `Il y a ${diffMins} min`;
    }

    if (diffHours < 24) {
      return `Il y a ${diffHours}h`;
    }

    if (diffDays < 7) {
      return `Il y a ${diffDays}j`;
    }

    return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
  } catch {
    return "Date invalide";
  }
};

export const useCookerOrders = () => {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<CookerStats>({
    activeMeals: 0,
    activeOrders: 0,
    averageRating: "0.0 / 5"
  });

  const fetchCookOrders = useCallback(async () => {
    try {
      if (!refreshing) setLoading(true);

      const [ordersResponse, mealsResponse] = await Promise.all([
        api.get("/order/cooker-orders"),
        api.get("/meals/my-meals?limit=200")
      ]);

      const rawOrders =
        ordersResponse.data.data?.orders ||
        ordersResponse.data.orders ||
        ordersResponse.data.data ||
        [];

      const formattedOrders: OrderItem[] = rawOrders.map((order: any) => {
        const user = order.user || order.client || {};
        const clientName =
          user.prenom && user.nom ? `${user.prenom} ${user.nom}` : user.name || "Client";

        const orderItems = order.orderItems || order.items || [];
        const itemsCount = orderItems.reduce(
          (sum: number, item: any) => sum + (item.quantity || 1),
          0
        );

        const totalPrice = order.totalAmount || order.total || 0;
        const createdAt = order.createdAt || order.date || new Date().toISOString();

        return {
          id: order._id || order.id,
          client: clientName,
          time: formatOrderTime(createdAt),
          createdAt: createdAt,
          status: mapBackendStatusToFrontend(order.status || "reçu"),
          items: itemsCount,
          totalPrice: totalPrice,
          deliveryAddress: order.deliveryAddress,
          deliveryOption: order.deliveryOption
        };
      });

      formattedOrders.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      });

      setOrders(formattedOrders);

      const meals =
        mealsResponse.data.data?.meals ||
        mealsResponse.data.meals ||
        mealsResponse.data.data ||
        [];

      const activeMeals = meals.filter((m: any) => m.isAvailable).length;
      const ratingCountTotal = meals.reduce(
        (sum: number, m: any) => sum + (m.ratingCount || 0),
        0
      );
      const ratingSum = meals.reduce(
        (sum: number, m: any) => sum + (m.ratingAverage || 0) * (m.ratingCount || 0),
        0
      );
      const averageRatingValue =
        ratingCountTotal > 0 ? (ratingSum / ratingCountTotal).toFixed(1) : "0.0";

      const activeOrders = rawOrders.filter((o: any) => !isInactiveStatus(o.status)).length;

      setStats({
        activeMeals,
        activeOrders,
        averageRating: `${averageRatingValue} / 5`
      });
    } catch (error: any) {
      console.error("❌ Erreur chargement commandes cuisinier:", error);
      console.error("Détails:", error.response?.data);
      showToast({
        type: "error",
        title: "Erreur de chargement",
        message: error.response?.data?.message || "Impossible de charger les commandes"
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshing]);

  const updateOrderStatus = useCallback(
    async (orderId: string, newStatus: string) => {
      try {
        await api.patch(`/order/${orderId}/status`, { status: newStatus });
        await fetchCookOrders();
        showToast({
          type: "success",
          title: "Succès",
          message: `Commande passée au statut "${newStatus}"`
        });
      } catch (error: any) {
        console.error("❌ Erreur mise à jour statut:", error);
        console.error("Détails:", error.response?.data);
        showToast({
          type: "error",
          title: "Erreur",
          message: error.response?.data?.message || "Impossible de mettre à jour le statut"
        });
      }
    },
    [fetchCookOrders]
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCookOrders();
  }, [fetchCookOrders]);

  return {
    orders,
    loading,
    refreshing,
    stats,
    fetchCookOrders,
    onRefresh,
    updateOrderStatus
  };
};
