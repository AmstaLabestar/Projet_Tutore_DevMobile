import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  type?: ToastType;
  title?: string;
  message?: string;
  durationMs?: number;
}

interface ToastItem extends Required<Pick<ToastOptions, "type">> {
  id: string;
  title?: string;
  message?: string;
  durationMs: number;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const DEFAULT_DURATION = 2800;

const TYPE_STYLES: Record<ToastType, { bg: string; fg: string }> = {
  success: { bg: "#E8F5E9", fg: "#2E7D32" },
  error: { bg: "#FFEBEE", fg: "#C62828" },
  warning: { bg: "#FFF8E1", fg: "#EF6C00" },
  info: { bg: "#E3F2FD", fg: "#1565C0" }
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout> | number>>({});

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timersRef.current[id];
    if (timer) {
      clearTimeout(timer as ReturnType<typeof setTimeout>);
      delete timersRef.current[id];
    }
  }, []);

  const showToast = useCallback(
    ({ type = "info", title, message, durationMs = DEFAULT_DURATION }: ToastOptions) => {
      const id = `${Date.now()}-${Math.random()}`;
      const toast: ToastItem = { id, type, title, message, durationMs };
      setToasts((prev) => [...prev, toast]);
      timersRef.current[id] = setTimeout(() => removeToast(id), durationMs);
    },
    [removeToast]
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View pointerEvents="none" style={styles.container}>
        {toasts.map((toast) => {
          const colors = TYPE_STYLES[toast.type];
          return (
            <View key={toast.id} style={[styles.toast, { backgroundColor: colors.bg }]}>
              {toast.title && (
                <Text style={[styles.title, { color: colors.fg }]}>{toast.title}</Text>
              )}
              {toast.message && (
                <Text style={[styles.message, { color: colors.fg }]}>{toast.message}</Text>
              )}
            </View>
          );
        })}
      </View>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast doit être utilisé dans ToastProvider");
  }
  return ctx;
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999
  },
  toast: {
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  title: {
    fontWeight: "700",
    fontSize: 14,
    marginBottom: 2
  },
  message: {
    fontSize: 13
  }
});
