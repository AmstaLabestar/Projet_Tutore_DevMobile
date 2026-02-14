import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useConfirm } from "../../components/ConfirmProvider";
import { useToast } from "../../components/ToastProvider";
import api from "../../src/api/api";
import { toImageUri } from "../../src/utils/imageUrl";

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
};

interface Meal {
    _id: string;
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
    isAvailable?: boolean;
    category?: string;
    preparationTime?: number;
    ratingAverage?: number;
    ratingCount?: number;
}

const formatCategory = (category?: string): string => {
    switch (category) {
        case "plat_principal":
            return "Plat principal";
        case "accompagnement":
            return "Accompagnement";
        case "dessert":
            return "Dessert";
        case "boisson":
            return "Boisson";
        case "autre":
            return "Autre";
        default:
            return "Non classé";
    }
};

export default function ManageDishesScreen() {
    const router = useRouter();
    const { confirm } = useConfirm();
    const { showToast } = useToast();

    const [meals, setMeals] = useState<Meal[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchMeals = useCallback(async () => {
        try {
            if (!refreshing) setLoading(true);
            const response = await api.get("/meals/my-meals?limit=200");
            const data =
                response.data.data?.meals ||
                response.data.meals ||
                response.data.data ||
                [];
            setMeals(data);
        } catch (error: any) {
            console.error("❌ Erreur chargement plats:", error);
            showToast({
                type: "error",
                title: "Erreur",
                message: error.response?.data?.message || "Impossible de charger vos plats"
            });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [refreshing, showToast]);

    useFocusEffect(
        useCallback(() => {
            fetchMeals();
        }, [fetchMeals])
    );

    const handleEdit = (meal: Meal) => {
        router.push({ pathname: "/cooker/AddDishScreen", params: { mealId: meal._id } });
    };

    const handleDelete = async (meal: Meal) => {
        const ok = await confirm({
            title: "Supprimer le plat",
            message: `Supprimer "${meal.name}" ?`,
            confirmText: "Supprimer",
            cancelText: "Annuler",
            danger: true
        });
        if (!ok) return;

        try {
            await api.delete(`/meals/${meal._id}`);
            showToast({
                type: "success",
                title: "Supprimé",
                message: "Le plat a été supprimé."
            });
            fetchMeals();
        } catch (error: any) {
            console.error("❌ Erreur suppression plat:", error);
            showToast({
                type: "error",
                title: "Erreur",
                message: error.response?.data?.message || "Impossible de supprimer le plat"
            });
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        fetchMeals();
    };

    return (
        <ScrollView
            style={staticStyles.container}
            contentContainerStyle={staticStyles.scrollContent}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
            }
        >
            <View style={staticStyles.header}>
                <Text style={staticStyles.screenTitle}>Gérer mes Plats</Text>
                <TouchableOpacity
                    style={staticStyles.addButton}
                    onPress={() => router.push('/cooker/AddDishScreen')}
                >
                    <Ionicons name="add" size={18} color={COLORS.card} />
                    <Text style={staticStyles.addButtonText}>Ajouter</Text>
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={staticStyles.loadingBox}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={staticStyles.loadingText}>Chargement de vos plats...</Text>
                </View>
            ) : meals.length === 0 ? (
                <View style={staticStyles.emptyState}>
                    <Ionicons name="restaurant-outline" size={42} color={COLORS.subtitle} />
                    <Text style={staticStyles.emptyTitle}>Aucun plat trouvé</Text>
                    <Text style={staticStyles.emptySubtitle}>Ajoutez votre premier plat pour démarrer.</Text>
                </View>
            ) : (
                meals.map((meal) => {
                    const imageUri = toImageUri(meal.imageUrl);
                    return (
                    <View key={meal._id} style={staticStyles.card}>
                        <View style={staticStyles.cardHeader}>
                            {imageUri ? (
                                <Image
                                    source={{ uri: imageUri }}
                                    style={staticStyles.cardImage}
                                    onError={(event) => {
                                        console.log("Manage dish image failed:", meal.imageUrl, event.nativeEvent);
                                    }}
                                />
                            ) : (
                                <View style={staticStyles.imagePlaceholder}>
                                    <Ionicons name="image-outline" size={24} color={COLORS.placeholderText} />
                                </View>
                            )}
                            <View style={staticStyles.cardInfo}>
                                <Text style={staticStyles.cardTitle}>{meal.name}</Text>
                                <Text style={staticStyles.cardSubtitle}>{formatCategory(meal.category)}</Text>
                                <Text style={staticStyles.cardPrice}>{meal.price.toLocaleString()} FCFA</Text>
                                <View style={staticStyles.metaRow}>
                                    <View style={[staticStyles.statusPill, { backgroundColor: meal.isAvailable ? COLORS.success + '20' : COLORS.danger + '20' }]}
                                    >
                                        <Text style={[staticStyles.statusText, { color: meal.isAvailable ? COLORS.success : COLORS.danger }]}>
                                            {meal.isAvailable ? "Disponible" : "Indisponible"}
                                        </Text>
                                    </View>
                                    <View style={staticStyles.metaItem}>
                                        <Ionicons name="time-outline" size={14} color={COLORS.subtitle} />
                                        <Text style={staticStyles.metaText}>{meal.preparationTime || 0} min</Text>
                                    </View>
                                </View>
                                <Text numberOfLines={2} style={staticStyles.cardDescription}>
                                    {meal.description || "Aucune description"}
                                </Text>
                            </View>
                        </View>

                        <View style={staticStyles.cardActions}>
                            <TouchableOpacity style={staticStyles.editButton} onPress={() => handleEdit(meal)}>
                                <Ionicons name="pencil-outline" size={16} color={COLORS.secondary} />
                                <Text style={staticStyles.editButtonText}>Modifier</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={staticStyles.deleteButton} onPress={() => handleDelete(meal)}>
                                <Ionicons name="trash-outline" size={16} color={COLORS.card} />
                                <Text style={staticStyles.deleteButtonText}>Supprimer</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                    );
                })
            )}
        </ScrollView>
    );
}

const staticStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        paddingTop: Platform.OS === "android" ? 30 : 0,
    },
    scrollContent: {
        paddingBottom: 40,
        paddingHorizontal: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
        marginTop: 10,
    },
    screenTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.text,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.primary,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
        gap: 6,
    },
    addButtonText: {
        color: COLORS.card,
        fontWeight: '700',
        fontSize: 13,
    },
    loadingBox: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    loadingText: {
        marginTop: 10,
        color: COLORS.subtitle,
        fontSize: 14,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyTitle: {
        marginTop: 10,
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
    },
    emptySubtitle: {
        marginTop: 6,
        fontSize: 13,
        color: COLORS.subtitle,
        textAlign: 'center',
    },
    card: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 14,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    cardImage: {
        width: 90,
        height: 90,
        borderRadius: 12,
        marginRight: 12,
        backgroundColor: COLORS.background,
    },
    imagePlaceholder: {
        width: 90,
        height: 90,
        borderRadius: 12,
        marginRight: 12,
        backgroundColor: COLORS.background,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    cardInfo: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.text,
    },
    cardSubtitle: {
        fontSize: 12,
        color: COLORS.subtitle,
        marginTop: 2,
    },
    cardPrice: {
        fontSize: 14,
        fontWeight: '800',
        color: COLORS.primary,
        marginTop: 6,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 8,
    },
    statusPill: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        color: COLORS.subtitle,
        fontWeight: '600',
    },
    cardDescription: {
        marginTop: 8,
        fontSize: 12,
        color: COLORS.subtitle,
    },
    cardActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 14,
        gap: 10,
    },
    editButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.secondary,
        gap: 6,
    },
    editButtonText: {
        color: COLORS.secondary,
        fontWeight: '700',
        fontSize: 13,
    },
    deleteButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: COLORS.danger,
        gap: 6,
    },
    deleteButtonText: {
        color: COLORS.card,
        fontWeight: '700',
        fontSize: 13,
    },
});
