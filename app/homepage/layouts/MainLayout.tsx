import React from "react";
import { View } from "react-native";

// This is a layout component, not a route
export const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return <View style={{ flex: 1 }}>{children}</View>;
};

// Dummy default export to prevent Expo Router from treating this as a route
export default function MainLayoutDummy() {
  return null;
}
