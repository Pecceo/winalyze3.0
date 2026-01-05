// File: src/modules/homepage/home/components/SectionTitle.tsx
// Descrizione: Titolo sezione riusabile per la Home.

import React from 'react';

import { Text } from '@/core/theme';

interface SectionTitleProps {
  children: string;
}

export function SectionTitle({ children }: SectionTitleProps) {
  return <Text variant="sectionTitle">{children}</Text>;
}
