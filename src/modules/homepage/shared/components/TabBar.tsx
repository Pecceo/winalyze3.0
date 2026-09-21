// File: src/modules/homepage/shared/components/TabBar.tsx
// Descrizione: Componente UI per la bottom TabBar della homepage (stile "Revolut").
// Responsabilità: Renderizzare la barra tab in basso con icone attive/inattive e label; delega la gestione stato al chiamante.
// Utilizzo: Importato dagli screen in app/ per mantenere gli schermi "thin"; nessuna dipendenza da routing.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Image } from '@/shared/components/SafeImage';

// Import stili o tema
import { HOMEPAGE_UI_TOKENS } from '../constants/ui';

// Tipi interni
export type TabItem<K extends string> = {
  key: K;
  label: string;
  activeIcon: string;
  inactiveIcon: string;
};

export type TabBarProps<K extends string> = {
  items: Array<TabItem<K>>;
  activeKey: K;
  onChange: (key: K) => void;
  containerStyle?: React.ComponentProps<typeof View>['style'];
  testID?: string;
};

// Nome e ruolo: TabBar — componente presentazionale, stateless.
// Quando viene usata: in tutti gli screen che necessitano la bottom bar della homepage.
// Note tecniche: include SafeArea bottom; usa tokens per colori/spacing.
export function TabBar<K extends string>({
  items,
  activeKey,
  onChange,
  containerStyle,
  testID,
}: TabBarProps<K>) {
  return (
    <View style={[styles.wrapper, containerStyle]} testID={testID}>
      <SafeAreaView edges={['bottom']}>
        <View style={styles.tabBar}>
          {items.map((tab) => {
            const isActive = activeKey === tab.key;
            return (
              <TouchableRipple
                key={tab.key}
                style={styles.tabBtn}
                onPress={() => onChange(tab.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={tab.label}
              >
                <View style={styles.tabContent}>
                  <Image
                    source={{ uri: isActive ? tab.activeIcon : tab.inactiveIcon }}
                    style={styles.tabIcon}
                    contentFit="contain"
                  />
                  <Text
                    style={[
                      styles.tabLabel,
                      isActive ? styles.tabLabelActive : styles.tabLabelInactive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </View>
              </TouchableRipple>
            );
          })}
        </View>
      </SafeAreaView>
    </View>
  );
}

const COLORS = HOMEPAGE_UI_TOKENS.colors;

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.background,
    borderTopColor: COLORS.divider,
    borderTopWidth: 0.5,
    flexDirection: 'row',
    paddingTop: 8,
  },
  tabBtn: { flex: 1 },
  tabContent: { alignItems: 'center', paddingVertical: 6 },
  tabIcon: { height: 24, marginBottom: 4, width: 24 },
  tabLabel: { fontSize: 10, fontWeight: '500', textAlign: 'center' },
  tabLabelActive: { color: COLORS.tabTextActive },
  tabLabelInactive: { color: COLORS.tabTextInactive },
  wrapper: {
    backgroundColor: COLORS.background,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    zIndex: 10,
  },
});

// Esportazioni: named export per coerenza con policy src/ (no default export)
// nessun default export per coerenza con le regole del progetto
