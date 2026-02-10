import React, { useEffect } from 'react';
import { router } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import CookerOrdersScreen from '../cooker/CookerOrdersScreen';

export default function CookerOrdersTab() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user?.role !== 'cuisinier') {
      router.replace('/(tabs)/index');
    }
  }, [isLoading, user]);

  if (isLoading || user?.role !== 'cuisinier') {
    return null;
  }

  return <CookerOrdersScreen />;
}
