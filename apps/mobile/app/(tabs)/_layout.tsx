/**
 * apps/mobile/app/(tabs)/_layout.tsx
 *
 * Bottom Tab Navigation Architecture for deplo.ai.
 * Tabs: Home, Projects, Monitoring, Alerts, Profile.
 * The Alerts badge follows the shared session-local unread count.
 */

import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { Typography, ThemePalette } from '../../constants/theme';
import { useAlerts, useAppTheme } from '../../context';
import { useThemedStyles } from '../../hooks/useThemedStyles';

export default function TabLayout() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const { unreadCount } = useAlerts();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.blue400,
        tabBarInactiveTintColor: colors.gray500,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Feather name="home" size={size - 2} color={typeof color === 'string' ? color : undefined} />,
        }}
      />
      <Tabs.Screen
        name="projects"
        options={{
          title: 'Projects',
          tabBarIcon: ({ color, size }) => <Feather name="folder" size={size - 2} color={typeof color === 'string' ? color : undefined} />,
        }}
      />
      <Tabs.Screen
        name="monitoring"
        options={{
          title: 'Monitoring',
          tabBarIcon: ({ color, size }) => (
            <Feather name="activity" size={size - 2} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }) => <Feather name="bell" size={size - 2} color={typeof color === 'string' ? color : undefined} />,
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: styles.badge,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size - 2} color={typeof color === 'string' ? color : undefined} />,
        }}
      />
    </Tabs>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    tabBar: {
      backgroundColor: colors.gray950,
      borderTopWidth: 1,
      borderTopColor: colors.gray800,
      height: Platform.OS === 'ios' ? 84 : 64,
      paddingTop: 6,
      paddingBottom: Platform.OS === 'ios' ? 28 : 8,
    },
    tabLabel: {
      fontSize: Typography.fontSizes.xs - 1,
      fontWeight: '600',
      letterSpacing: 0.2,
    },
    tabItem: {
      paddingVertical: 2,
    },
    badge: {
      backgroundColor: colors.blue500,
      color: colors.onAccent,
      fontSize: 10,
      fontWeight: '700',
    },
  });
