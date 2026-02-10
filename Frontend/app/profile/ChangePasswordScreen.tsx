import { Ionicons } from "@expo/vector-icons";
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

export default function ChangePasswordScreen() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [ancienMotDePasse, setAncienMotDePasse] = useState("");
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [confirmerMotDePasse, setConfirmerMotDePasse] = useState("");

  const validateForm = () => {
    if (!ancienMotDePasse || !nouveauMotDePasse || !confirmerMotDePasse) {
      showToast({ type: "warning", title: "Erreur", message: "Tous les champs sont obligatoires." });
      return false;
    }
    if (nouveauMotDePasse.length < 6) {
      showToast({
        type: "warning",
        title: "Erreur",
        message: "Le nouveau mot de passe doit contenir au moins 6 caractères."
      });
      return false;
    }
    if (nouveauMotDePasse !== confirmerMotDePasse) {
      showToast({
        type: "warning",
        title: "Erreur",
        message: "Le nouveau mot de passe et sa confirmation ne correspondent pas."
      });
      return false;
    }
    if (ancienMotDePasse === nouveauMotDePasse) {
      showToast({
        type: "warning",
        title: "Erreur",
        message: "Le nouveau mot de passe doit être différent de l'ancien."
      });
      return false;
    }
    return true;
  };

  const handleChangePassword = async () => {
    if (!validateForm() || !user?._id) {
      return;
    }
    setLoading(true);

    try {
      const payload = {
        ancienMotDePasse,
        nouveauMotDePasse,
      };

      await api.put(`/users/change-password/${user._id}`, payload);

      showToast({
        type: "success",
        title: "Succès",
        message: "Mot de passe changé. Vous allez être déconnecté."
      });

      setAncienMotDePasse('');
      setNouveauMotDePasse('');
      setConfirmerMotDePasse('');

      setTimeout(() => logout(), 800);
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Erreur lors du changement de mot de passe. Veuillez réessayer.";

      if (error.response?.status === 401) {
        showToast({ type: "error", title: "Échec de la mise à jour", message: "L'ancien mot de passe est incorrect." });
      } else {
        showToast({ type: "error", title: "Erreur de mise à jour", message: errorMessage });
      }
    } finally {
      setLoading(false);
    }
  };

  const LabeledSecureInput = ({ label, value, onChangeText, placeholder }: any) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>
        {label}
        <Text style={{ color: COLORS.danger }}> *</Text>
      </Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.placeholderText}
        secureTextEntry={true}
        editable={!loading}
      />
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="lock-closed" size={36} color={COLORS.primary} style={{ marginBottom: 10 }} />
        <Text style={styles.headerTitle}>Changer votre Mot de Passe</Text>
        <Text style={styles.headerSubtitle}>
          Pour des raisons de sécurité, veuillez confirmer votre ancien mot de passe.
        </Text>
      </View>

      <View style={styles.formContainer}>
        <LabeledSecureInput
          label="Ancien Mot de Passe"
          value={ancienMotDePasse}
          onChangeText={setAncienMotDePasse}
          placeholder="Entrez votre mot de passe actuel"
        />

        <LabeledSecureInput
          label="Nouveau Mot de Passe (min. 6 caractères)"
          value={nouveauMotDePasse}
          onChangeText={setNouveauMotDePasse}
          placeholder="Créez un nouveau mot de passe"
        />

        <LabeledSecureInput
          label="Confirmer le Nouveau Mot de Passe"
          value={confirmerMotDePasse}
          onChangeText={setConfirmerMotDePasse}
          placeholder="Confirmez le nouveau mot de passe"
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleChangePassword}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.card} />
          ) : (
            <Text style={styles.saveButtonText}>
              Confirmer le changement
            </Text>
          )}
        </TouchableOpacity>
      </View>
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
    alignItems: 'center',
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
    textAlign: 'center',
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
});
