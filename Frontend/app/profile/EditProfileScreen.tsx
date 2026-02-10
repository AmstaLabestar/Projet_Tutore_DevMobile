import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useAuth } from "../../src/context/AuthContext";

// Couleurs (Les mêmes que ProfileScreen.tsx pour la cohérence)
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
};

interface ProfileUpdateData {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  adresse: string;
}

export default function EditProfileScreen() {
  const { user, updateUserContext } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<ProfileUpdateData>({
    nom: user?.nom || "",
    prenom: user?.prenom || "",
    email: user?.email || "",
    telephone: user?.telephone || "",
    adresse: user?.adresse || "",
  });

  const handleChange = (key: keyof ProfileUpdateData, value: string) => {
    setFormData({ ...formData, [key]: value });
  };

  const handleSaveProfile = async () => {
    if (!user?._id) {
      showToast({ type: "error", title: "Erreur", message: "ID utilisateur manquant pour la mise à jour." });
      return;
    }
    setLoading(true);

    const updates = {
      nom: formData.nom,
      prenom: formData.prenom,
      email: formData.email,
      telephone: formData.telephone,
      adresse: formData.adresse,
    };

    try {
      const response = await api.put(`/users/${user._id}`, updates);
      const updatedUser = response.data.data.user;
      updateUserContext(updatedUser);

      showToast({
        type: "success",
        title: "Succès",
        message: "Votre profil a été mis à jour avec succès !"
      });
      router.back();
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Erreur lors de la mise à jour du profil.";
      showToast({ type: "error", title: "Erreur de mise à jour", message: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const LabeledInput = ({ label, value, onChangeText, placeholder, keyboardType = 'default', isRequired = false }: any) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>
        {label}
        {isRequired && <Text style={{ color: COLORS.danger }}> *</Text>}
      </Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.placeholderText}
        keyboardType={keyboardType}
        editable={!loading}
      />
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Modifier mon Profil</Text>
        <Text style={styles.headerSubtitle}>
          Mettez à jour vos informations personnelles et de contact.
        </Text>
      </View>

      <View style={styles.formContainer}>
        <LabeledInput
          label="Prénom"
          value={formData.prenom}
          onChangeText={(text: string) => handleChange("prenom", text)}
          placeholder="Votre prénom"
          isRequired={true}
        />
        <LabeledInput
          label="Nom"
          value={formData.nom}
          onChangeText={(text: string) => handleChange("nom", text)}
          placeholder="Votre nom de famille"
          isRequired={true}
        />

        <LabeledInput
          label="Email"
          value={formData.email}
          onChangeText={(text: string) => handleChange("email", text)}
          placeholder="exemple@domaine.com"
          keyboardType="email-address"
          isRequired={true}
        />
        <LabeledInput
          label="Téléphone (8 chiffres)"
          value={formData.telephone}
          onChangeText={(text: string) => handleChange("telephone", text)}
          placeholder="ex: 60123456"
          keyboardType="numeric"
          isRequired={true}
        />

        <LabeledInput
          label="Adresse (Rue, Ville, Code Postal)"
          value={formData.adresse}
          onChangeText={(text: string) => handleChange("adresse", text)}
          placeholder="Ex: 10 Rue de la Liberté, Ouagadougou"
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveProfile}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.card} />
          ) : (
            <Text style={styles.saveButtonText}>
              Enregistrer les modifications
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.passwordLink}
        onPress={() => router.push('/profile/ChangePasswordScreen')}
        disabled={loading}
      >
        <Ionicons name="lock-closed-outline" size={18} color={COLORS.secondary} style={{ marginRight: 8 }} />
        <Text style={styles.passwordLinkText}>Changer le mot de passe</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: Platform.OS === "android" ? 30 : 0,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.subtitle,
  },
  formContainer: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
    marginBottom: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  saveButtonText: {
    color: COLORS.card,
    fontSize: 18,
    fontWeight: "700",
  },
  passwordLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    marginHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: COLORS.secondary,
    marginBottom: 20,
  },
  passwordLinkText: {
    color: COLORS.secondary,
    fontSize: 16,
    fontWeight: '600',
  }
});
