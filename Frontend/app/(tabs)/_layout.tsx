// import { Ionicons } from '@expo/vector-icons';
// import { Tabs } from 'expo-router';
// import { useAuth } from '@/src/context/AuthContext';
// import React from 'react';
// import { Platform } from 'react-native';

// // === Thème Simulé ===
// const MODERN_COLORS = {
//   tint: '#FF7043',       // Orange Chaud (Couleur active)
//   inactive: '#757575',   // Gris neutre (Couleur inactive)
//   background: '#FFFFFF', // Fond de la barre
// };
// const getThemeColors = () => MODERN_COLORS;
// // ===================================

// export default function TabLayout() {
//   const colors = getThemeColors();
//   const { user } = useAuth();
//   const isCooker = user?.role === 'cuisinier';

//   // Valeurs recommand?es (sans utiliser useSafeAreaInsets directement dans Tabs.Screen)
//   const TAB_BAR_HEIGHT = 80; // Augment? de 68 ? 80
//   const PADDING_BOTTOM = Platform.OS === 'android' ? 14 : 35; // Augment? pour l'espace de geste

//   const screens: React.ReactElement[] = [
//     <Tabs.Screen
//       key="index"
//       name="index"
//       options={{
//         title: 'Explorer',
//         tabBarIcon: ({ color, focused }) => (
//           <Ionicons size={24} name={focused ? 'compass' : 'compass-outline'} color={color} />
//         )
//       }}
//     />,
//     <Tabs.Screen
//       key="explore"
//       name="explore"
//       options={{
//         title: 'Panier',
//         tabBarIcon: ({ color, focused }) => (
//           <Ionicons size={24} name={focused ? 'cart' : 'cart-outline'} color={color} />
//         )
//       }}
//     />
//   ];

//   if (isCooker) {
//     screens.push(
//       <Tabs.Screen
//         key="cooker-orders"
//         name="cooker-orders"
//         options={{
//           title: 'Voir Commandes',
//           tabBarIcon: ({ color, focused }) => (
//             <Ionicons size={24} name={focused ? 'clipboard' : 'clipboard-outline'} color={color} />
//           )
//         }}
//       />
//     );
//   }

//   screens.push(
//     <Tabs.Screen
//       key="orders"
//       name="orders"
//       options={{
//         title: 'Commandes',
//         tabBarIcon: ({ color, focused }) => (
//           <Ionicons size={24} name={focused ? 'receipt' : 'receipt-outline'} color={color} />
//         )
//       }}
//     />,
//     <Tabs.Screen
//       key="profile"
//       name="profile"
//       options={{
//         title: 'Profil',
//         tabBarIcon: ({ color, focused }) => (
//           <Ionicons size={24} name={focused ? 'person-circle' : 'person-circle-outline'} color={color} />
//         )
//       }}
//     />
//   );

//   return (
//     <Tabs
//       screenOptions={{
//         tabBarActiveTintColor: colors.tint,
//         tabBarInactiveTintColor: colors.inactive,
//         headerShown: false,
//         tabBarStyle: {
//           backgroundColor: colors.background,
//           // NOUVELLE HAUTEUR
//           height: TAB_BAR_HEIGHT,
//           // NOUVEAU PADDING : ?loigne l'?tiquette et l'ic?ne du bas.
//           paddingBottom: PADDING_BOTTOM,
//           paddingTop: 6,
//           borderTopWidth: 0,
//           elevation: 12,
//           shadowColor: '#000',
//           shadowOpacity: 0.10,
//           shadowRadius: 8,
//           shadowOffset: { width: 0, height: -2 }
//         },
//         tabBarLabelStyle: {
//           fontSize: 12,
//           fontWeight: '600',
//           // R?ajustement de la marge inf?rieure pour compenser le grand padding
//           marginBottom: 0
//         }
//       }}
//     >
//       {screens}
//     </Tabs>
//   );
// }


import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
import React from 'react';
import { Platform } from 'react-native';

const MODERN_COLORS = {
  tint: '#FF7043',
  inactive: '#757575',
  background: '#FFFFFF',
};

const getThemeColors = () => MODERN_COLORS;

export default function TabLayout() {
  const colors = getThemeColors();
  const { user } = useAuth();
  
  // On vérifie si c'est un cuisinier
  const isCooker = user?.role === 'cuisinier';

  const TAB_BAR_HEIGHT = 80;
  const PADDING_BOTTOM = Platform.OS === 'android' ? 14 : 35;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tint,
        tabBarInactiveTintColor: colors.inactive,
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.background,
          height: TAB_BAR_HEIGHT,
          paddingBottom: PADDING_BOTTOM,
          paddingTop: 6,
          borderTopWidth: 0,
          elevation: 12,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Explorer',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={24} name={focused ? 'compass' : 'compass-outline'} color={color} />
          )
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: 'Panier',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={24} name={focused ? 'cart' : 'cart-outline'} color={color} />
          )
        }}
      />

      {/* --- ONGLETS SPÉCIFIQUES CUISINIER --- */}
      <Tabs.Screen
        name="cooker-orders"
        options={{
          title: 'Voir Commandes',
          // Force le masquage complet si l'utilisateur n'est pas cuisinier
          href: isCooker ? '/cooker-orders' : null,
          tabBarItemStyle: !isCooker ? { display: 'none' } : {}, // Sécurité visuelle supplémentaire
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={24} name={focused ? 'clipboard' : 'clipboard-outline'} color={color} />
          )
        }}
      />

      <Tabs.Screen
        name="orders"
        options={{
          title: 'Commandes',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={24} name={focused ? 'receipt' : 'receipt-outline'} color={color} />
          )
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={24} name={focused ? 'person-circle' : 'person-circle-outline'} color={color} />
          )
        }}
      />
    </Tabs>
  );
}