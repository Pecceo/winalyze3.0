# Extractable components

## AppShell

- Source: `src/app-lib/root-layout/AppShell.tsx`
- Category: layout
- Description: Root Paper and Navigation provider shell with route-aware backgrounds and status bar.
- Extractable props: none; children is a slot.
- Hardcoded: provider composition, route categories, status bar behavior, all layout styles.

## AuthShell

- Source: `src/modules/auth/components/AuthShell.tsx`
- Category: layout
- Description: Full-screen auth background with WinAlyze brand header, gradient, glow fields, safe area, content slot and optional footer.
- Extractable props: none; children and footer are slots.
- Hardcoded: logo asset, brand copy, gradient, glow placement, spacing and typography.

## AuthCard

- Source: `src/modules/auth/components/AuthCard.tsx`
- Category: basic
- Description: Main form surface with title, optional subtitle and content slot.
- Extractable props: none.
- Hardcoded: surface, radius, shadow and spacing.

## AuthPrimaryButton

- Source: `src/modules/auth/components/AuthPrimaryButton.tsx`
- Category: basic
- Description: Emerald primary action with disabled, pressed and loading states.
- Extractable props: none.
- Hardcoded: label style, height, radius and activity indicator.
