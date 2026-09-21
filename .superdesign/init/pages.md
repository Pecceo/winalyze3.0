# Key page dependency trees

## App bootstrap and native splash

Entry: `app/_layout.tsx`
Dependencies:

- `src/app-lib/root-layout/useAppBootstrap.ts`
  - `expo-splash-screen`
  - `src/core/config/env.ts`
  - `src/core/queryClient/index.ts`
  - `src/core/supabase/index.ts`
- `app/components/LoadingScreen.tsx`
- `src/app-lib/root-layout/AppShell.tsx`
- `src/core/theme/provider.tsx`
  - `src/core/theme/mode.tsx`
  - `src/core/theme/theme.ts`

## /auth/login

Entry: `app/auth/login.tsx`
Dependencies:

- `src/modules/auth/index.ts`
  - `src/modules/auth/screens/LoginScreen.tsx`
    - `src/modules/auth/components/AuthShell.tsx`
    - `src/modules/auth/components/AuthCard.tsx`
    - `src/modules/auth/components/AuthTextField.tsx`
    - `src/modules/auth/components/AuthPrimaryButton.tsx`
    - `src/modules/auth/constants/copy.ts`
    - `src/modules/auth/utils/mapAuthErrorMessage.ts`
    - `src/app-lib/hooks/useForm.ts`
    - `src/app-lib/hooks/useToggle.ts`
    - `src/core/auth/useAuth.ts`
    - `src/core/theme/index.ts`
    - `src/shared/assets/images.ts`

## /auth/register

Entry: `app/auth/register.tsx`
Dependencies:

- `src/modules/auth/index.ts`
  - `src/modules/auth/screens/RegisterScreen.tsx`
    - `src/modules/auth/components/AuthShell.tsx`
    - `src/modules/auth/components/AuthCard.tsx`
    - `src/modules/auth/components/AuthTextField.tsx`
    - `src/modules/auth/components/AuthSelectField.tsx`
    - `src/modules/auth/components/AuthPrimaryButton.tsx`
    - `src/modules/auth/components/AuthLegalConsentField.tsx`
    - `src/modules/auth/components/CountryPickerModal.tsx`
    - `src/modules/auth/components/BirthDatePickerDialog.tsx`
    - `src/modules/auth/constants/copy.ts`
    - `src/modules/auth/services/countries.ts`
    - `src/core/utils/birthDate.ts`
    - `src/core/theme/index.ts`

## /homepage/(tabs)

Entry: `app/homepage/(tabs)/_layout.tsx`
Dependencies:

- `src/modules/homepage/shared/index.ts`
- `src/modules/homepage/shared/components/AppBackground.tsx`
- `src/core/theme/index.ts`

## /league/[id]

Entry: `app/league/[id]/_layout.tsx`
Dependencies:

- `src/core/theme/index.ts`
- league tab routes under `app/league/[id]/(tabs)/`

## /team/[id]

Entry: `app/team/[id]/_layout.tsx`
Dependencies:

- `src/core/theme/index.ts`
- team tab routes under `app/team/[id]/(tabs)/`

## /player/[id]

Entry: `app/player/[id]/_layout.tsx`
Dependencies:

- `src/core/theme/index.ts`
- player tab routes under `app/player/[id]/(tabs)/`

## /match/[id]

Entry: `app/match/[id]/_layout.tsx`
Dependencies:

- `src/core/theme/index.ts`
- match tab routes under `app/match/[id]/(tabs)/`
