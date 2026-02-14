import { Feather, Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useToast } from "../../components/ToastProvider";
import api from "../../src/api/api";
import { toImageUri } from "../../src/utils/imageUrl";

// === COULEURS MODERNES & UX ===
const COLORS = {
  primary: "#FF7043",
  secondary: "#1E88E5",
  background: "#F7F8F9",
  card: "#FFFFFF",
  text: "#212121",
  subtitle: "#757575",
  border: "#E0E0E0",
  error: "#EF5350",
  success: "#4CAF50",
};

export default function AddMealScreen() {
  const { mealId } = useLocalSearchParams<{ mealId?: string | string[] }>();
  const router = useRouter();
  const mealIdValue = Array.isArray(mealId) ? mealId[0] : mealId;
  const isEditing = Boolean(mealIdValue);
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [price, setPrice] = useState("");
  const [preparationTime, setPreparationTime] = useState("");
  const [category, setCategory] = useState("plat_principal");
  const [image, setImage] = useState<string | null>(null);
  const [imageIsRemote, setImageIsRemote] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!mealIdValue) return;

    const fetchMeal = async () => {
      try {
        setIsFetching(true);
        const response = await api.get(`/meals/${mealIdValue}`);
        const meal = response.data.data?.meal || response.data.meal;
        if (!meal) return;

        setName(meal.name || "");
        setDescription(meal.description || "");
        setIngredients(Array.isArray(meal.ingredients) ? meal.ingredients.join(', ') : "");
        setPrice(meal.price != null ? String(meal.price) : "");
        setPreparationTime(meal.preparationTime != null ? String(meal.preparationTime) : "");
        setCategory(meal.category || "plat_principal");
        if (meal.imageUrl) {
          setImage(toImageUri(meal.imageUrl) || null);
          setImageIsRemote(true);
        } else {
          setImage(null);
        }
      } catch (error: any) {
        console.error("Erreur chargement plat:", error);
        showToast({
          type: "error",
          title: "Erreur",
          message: error.response?.data?.message || "Impossible de charger le plat"
        });
      } finally {
        setIsFetching(false);
      }
    };

    fetchMeal();
  }, [mealIdValue, showToast]);

  const uploadImage = async (): Promise<string | null> => {
    if (!image) return null;
    if (imageIsRemote) return image;

    try {
      const fileExtension = image.split('.').pop();
      const mimeType = `image/${fileExtension === 'jpg' ? 'jpeg' : fileExtension}`;

      const formData = new FormData();
      formData.append("file", {
        uri: image,
        name: `meal.${fileExtension}`,
        type: mimeType,
      } as any);

      showToast({ type: "info", title: "Téléchargement", message: "Image en cours d'envoi..." });

      const response = await api.post("/upload/image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      return response.data.url;
    } catch (error: any) {
      console.error("❌ Erreur upload:", error.response?.data || error.message);
      showToast({
        type: "error",
        title: "Erreur d'Upload",
        message: error.response?.data?.message || "Échec de l'upload de l'image. Veuillez réessayer."
      });
      return null;
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast({
        type: "warning",
        title: "Permission requise",
        message: "Nous avons besoin de la permission d'accéder à la galerie pour choisir une image."
      });
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
      setImageIsRemote(false);
    }
  };

  const handleSubmit = async () => {
    if (!name || !price || !preparationTime) {
      showToast({
        type: "warning",
        title: "Champs Manquants",
        message: "Veuillez remplir au moins le nom, le prix et le temps de préparation."
      });
      return;
    }

    const numericPrice = parseFloat(price.replace(',', '.'));
    const numericTime = parseInt(preparationTime, 10);

    if (isNaN(numericPrice) || numericPrice <= 0 || isNaN(numericTime) || numericTime <= 0) {
      showToast({
        type: "warning",
        title: "Erreur de Format",
        message: "Le prix et le temps de préparation doivent être des nombres positifs valides."
      });
      return;
    }

    setLoading(true);

    let uploadedImageUrl = null;

    if (image) {
      uploadedImageUrl = await uploadImage();
      if (!uploadedImageUrl) {
        setLoading(false);
        return;
      }
    }

    try {
      const payload = {
        name,
        description,
        ingredients: ingredients.split(',').map(s => s.trim()).filter(s => s.length > 0),
        price: numericPrice,
        preparationTime: numericTime,
        category,
        imageUrl: uploadedImageUrl,
      };

      const response = isEditing
        ? await api.patch(`/meals/${mealIdValue}`, payload)
        : await api.post("/meals", payload);

      showToast({
        type: "success",
        title: isEditing ? "Plat mis \u00e0 jour" : "Succ\u00e8s",
        message: isEditing
          ? `Le plat "${response.data.data.meal.name}" a \u00e9t\u00e9 mis \u00e0 jour.`
          : `Le plat "${response.data.data.meal.name}" a \u00e9t\u00e9 ajout\u00e9 \u00e0 votre menu.`
      });

      if (isEditing) {
        router.back();
      } else {
        setName("");

        setDescription("");
        setIngredients("");
        setPrice("");
        setPreparationTime("");
        setCategory("plat_principal");
        setImage(null);
      }

    } catch (error: any) {
      console.error("❌ Erreur de création du plat:", error.response?.data || error.message);
      showToast({
        type: "error",
        title: "Échec de l'ajout",
        message: error.response?.data?.message || "Une erreur est survenue lors de la création du plat."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      {isFetching && (
        <View style={styles.loadingBanner}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingBannerText}>Chargement du plat...</Text>
        </View>
      )}
      <Text style={styles.screenTitle}>{isEditing ? "Modifier le Plat" : "Ajouter un Nouveau Plat"}</Text>

      <View style={styles.sectionContainer}>
        <Text style={styles.label}>Photo du Plat</Text>

        {image ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: image }} style={styles.imagePreview} />
            <TouchableOpacity style={styles.removeImageButton} onPress={() => { setImage(null); setImageIsRemote(false); }}>
              <Ionicons name="close-circle" size={24} color={COLORS.card} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="camera-outline" size={30} color={COLORS.subtitle} />
            <Text style={styles.placeholderText}>Ajouter une belle photo pour attirer les clients</Text>
          </View>
        )}

        <TouchableOpacity
          onPress={pickImage}
          style={[styles.actionButton, { backgroundColor: COLORS.secondary }]}
        >
          <Feather name="image" size={18} color={COLORS.card} />
          <Text style={styles.actionButtonText}>Choisir une image</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.divider} />

      <View style={styles.sectionContainer}>
        <Text style={styles.label}>Nom du plat <Text style={{ color: COLORS.error }}>*</Text></Text>
        <TextInput
          placeholder="Ex : Poulet Yassa Traditionnel"
          value={name}
          onChangeText={setName}
          style={styles.input}
        />

        <Text style={styles.label}>Catégorie <Text style={{ color: COLORS.error }}>*</Text></Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={category}
            onValueChange={(v) => setCategory(v)}
            style={styles.picker}
            itemStyle={styles.pickerItem}
          >
            <Picker.Item label="Plat principal" value="plat_principal" />
            <Picker.Item label="Entrée" value="entrée" />
            <Picker.Item label="Accompagnement" value="accompagnement" />
            <Picker.Item label="Dessert" value="dessert" />
            <Picker.Item label="Boisson" value="boisson" />
            <Picker.Item label="Autre" value="autre" />
          </Picker>
        </View>

        <Text style={styles.label}>Description</Text>
        <TextInput
          placeholder="Décrivez brièvement le goût et l'expérience du repas."
          value={description}
          onChangeText={setDescription}
          multiline
          style={[styles.input, styles.textArea]}
        />

        <Text style={styles.label}>Ingrédients (Séparés par une virgule)</Text>
        <TextInput
          placeholder="Ex : riz, oignons, poulet, moutarde, citron"
          value={ingredients}
          onChangeText={setIngredients}
          style={styles.input}
        />
      </View>

      <View style={styles.divider} />

      <View style={styles.sectionContainer}>
        <Text style={styles.sectionHeader}>Tarification et Logistique</Text>
        <View style={styles.row}>
          <View style={styles.halfInput}>
            <Text style={styles.label}>Prix (FCFA) <Text style={{ color: COLORS.error }}>*</Text></Text>
            <TextInput
              placeholder="1500"
              keyboardType="decimal-pad"
              value={price}
              onChangeText={setPrice}
              style={styles.input}
            />
          </View>

          <View style={styles.halfInput}>
            <Text style={styles.label}>Temps de prép. (min) <Text style={{ color: COLORS.error }}>*</Text></Text>
            <TextInput
              placeholder="30"
              keyboardType="numeric"
              value={preparationTime}
              onChangeText={setPreparationTime}
              style={styles.input}
            />
          </View>
        </View>
      </View>

      <TouchableOpacity
        onPress={handleSubmit}
        disabled={loading}
        style={[styles.submitButton, loading && { opacity: 0.6 }]}
      >
        {loading ? (
          <ActivityIndicator color={COLORS.card} />
        ) : (
          <Text style={styles.submitButtonText}>{isEditing ? "Mettre \u00e0 jour le Plat" : "Ajouter le Plat au Menu"}</Text>
        )}
      </TouchableOpacity>

      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 20,
  },
  loadingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  loadingBannerText: {
    color: COLORS.subtitle,
    fontSize: 12,
    fontWeight: '600',
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.text,
    marginBottom: 25,
    textAlign: 'center',
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.secondary,
    marginBottom: 10,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },
  label: {
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 6,
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: Platform.OS === 'ios' ? 14 : 10,
    marginBottom: 15,
    backgroundColor: COLORS.card,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  halfInput: {
    width: '48%',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    marginBottom: 15,
    backgroundColor: COLORS.card,
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
  },
  picker: {
    height: 50,
    width: '100%',
  },
  pickerItem: {
    fontSize: 16,
  },

  imagePlaceholder: {
    backgroundColor: COLORS.border + '30',
    height: 180,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    marginBottom: 15,
  },
  placeholderText: {
    color: COLORS.subtitle,
    marginTop: 5,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  imagePreviewContainer: {
    marginBottom: 15,
  },
  imagePreview: {
    width: "100%",
    height: 200,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  removeImageButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: COLORS.error,
    borderRadius: 15,
    padding: 2,
    zIndex: 10,
  },

  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 10,
  },
  actionButtonText: {
    color: COLORS.card,
    fontWeight: 'bold',
    marginLeft: 8,
    fontSize: 16,
  },

  submitButton: {
    backgroundColor: COLORS.success,
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  submitButtonText: {
    color: COLORS.card,
    fontWeight: "800",
    fontSize: 18,
  },
});
