// File: src/shared/components/FeatureDisabledView.tsx
// Descrizione: Placeholder condiviso per funzionalità disabilitate o non disponibili.
// Responsabilità: Mostrare in modo coerente titolo e descrizione quando una feature è inattiva.
// Utilizzo: <FeatureDisabledView title="..." description="..." />

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import stili o tema
// Nota: qui usiamo una forma minimale; in futuro può essere collegato ai tokens globali.

export interface FeatureDisabledViewProps {
  title: string;
  description?: string;
}

// Nome e ruolo: FeatureDisabledView — componente condiviso per stato "feature disabilitata".
// Quando viene usato: schermate o sezioni protette da feature flag o rollout graduale.
// Note tecniche: UI semplice, facilmente sostituibile con design system futuro.
export function FeatureDisabledView({ title, description }: FeatureDisabledViewProps) {
  return (
    <View style={ui.container}>
      <Text style={ui.title}>{title}</Text>
      {description ? <Text style={ui.description}>{description}</Text> : null}
    </View>
  );
}

const ui = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    gap: 4,
    justifyContent: 'center',
  },
  description: {
    fontSize: 14,
    opacity: 0.8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
});
