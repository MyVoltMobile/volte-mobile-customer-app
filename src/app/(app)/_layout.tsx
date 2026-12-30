import { FLOATING_FOOTER_HEIGHT, FloatingFooterInset } from '@/components/shell/floating-footer';
import { useEffect } from 'react';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { authenticatedCustomerFetch } from '@/lib/customer/customer-api';
import { CustomerNotificationAlerts } from '@/lib/customer/customer-notifications';
import {
  Redirect,
  Tabs,
} from 'expo-router';

import {
  ActivityIndicator,
  Text,
  StyleSheet,
  View,
  Platform,
  type ColorValue,
} from 'react-native';

import {
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  useCustomerSession,
} from '@/lib/customer/customer-session-provider';

import { BiometricGate } from '@/lib/auth/biometric-unlock';

function TabIcon({ name, color, focused }: {
  name: SymbolViewProps['name'];
  color: ColorValue;
  focused: boolean;
}) {
  const scale = useSharedValue(focused ? 1.12 : 1);

  useEffect(() => {
    scale.value = withSpring(focused ? 1.12 : 1, {
      damping: 16, stiffness: 240, reduceMotion: ReduceMotion.System,
    });
  }, [focused, scale]);

  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <View style={[styles.iconPill, focused && styles.selected]} importantForAccessibility="no-hide-descendants">
      <Animated.View style={motion}>
        <SymbolView name={name} size={21} tintColor={color} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  iconPill: { width: 38, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: '#F9E7F1' },
});

export default function CustomerAppLayout() {
  const {
    status,
    customer,
    freshlyVerifiedByEmail,
  } =
    useCustomerSession();

  const insets =
    useSafeAreaInsets();

  const customerId = customer?.id;
  useEffect(() => {
    if (Platform.OS === 'web' || status !== 'authenticated' || !customerId) return;
    const controller = new AbortController();
    void authenticatedCustomerFetch('/api/public/customer-welcome-offer', {
      method: 'POST',
      signal: controller.signal,
    }).catch(() => {});
    return () => controller.abort();
  }, [customerId, status]);

  const footerBottom = Math.max(insets.bottom, 8) + 4;

  if (
    status === 'loading'
  ) {
    return (
      <View
        style={{
          flex: 1,
          alignItems:
            'center',
          justifyContent:
            'center',
          backgroundColor:
            '#F3F5F8',
        }}
      >
        <ActivityIndicator
          size="small"
        />
      </View>
    );
  }

  if (
    status !==
    'authenticated' || !customer
  ) {
    return (
      <Redirect
        href="/"
      />
    );
  }

  return (
    <BiometricGate key={customer.id} customerId={customer.id} freshlyVerifiedByEmail={freshlyVerifiedByEmail}>
    <CustomerNotificationAlerts />
    <FloatingFooterInset.Provider value={FLOATING_FOOTER_HEIGHT + footerBottom}>
    <Tabs
      initialRouteName="home"
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor:
          '#C51B74',

        tabBarInactiveTintColor:
          '#697284',

        tabBarHideOnKeyboard:
          true,

        tabBarStyle: {
          position: 'absolute',
          height: FLOATING_FOOTER_HEIGHT,
          left: 12,
          right: 12,
          bottom: footerBottom,
          paddingTop: 5,
          paddingBottom: 5,
          backgroundColor: '#FFFFFF',
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: '#E7DFE5',
          borderRadius: 30,
          shadowColor: '#241620',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.10,
          shadowRadius: 10,
          elevation: 6,
        },

        tabBarItemStyle: {
          paddingTop: 1,
        },

        tabBarLabelStyle: {
          fontSize: 10,
          lineHeight: 13,
          fontWeight: '600',
          marginBottom: 0,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',

          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={{ ios: "house", android: "home", web: "home" }} color={color} focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="services"
        options={{
          title:
            'Services',

          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={{ ios: "square.grid.2x2", android: "grid_view", web: "grid_view" }} color={color} focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="finance"
        options={{
          title:
            'Finance',

          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={{ ios: "creditcard", android: "account_balance_wallet", web: "account_balance_wallet" }} color={color} focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="rewards"
        options={{
          title:
            'Rewards',

          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={{ ios: "gift", android: "redeem", web: "redeem" }} color={color} focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="more"
        options={{
          title:
            'More',

          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={{ ios: "line.3.horizontal", android: "menu", web: "menu" }} color={color} focused={focused} />
          ),
        }}
      />

      <Tabs.Screen name="destination-guide" options={{ href: null }} />
      <Tabs.Screen name="offers" options={{ href: null }} />

      <Tabs.Screen
        name="support"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen name="ask-volt" options={{ href: null, tabBarStyle: { display: 'none' } }} />

      <Tabs.Screen
        name="search"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="devices"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="esim"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="iptv"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="order-history"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen name="notifications" options={{ href: null }} />
    </Tabs>
    </FloatingFooterInset.Provider>
    </BiometricGate>
  );
}

