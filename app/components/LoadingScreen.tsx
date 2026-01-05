import { Image } from "expo-image";
import React, { memo } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";

const LoadingScreen = memo(function LoadingScreen() {
  return (
    <View style={styles.container}>
      <Image
        source={{
          uri: "https://i.ibb.co/zhmC1hrt/stylized-a-logo.png",
        }}
        style={styles.logo}
        contentFit="contain"
        cachePolicy="memory-disk"
      />
      <Text style={styles.appTitle}>WinAlyze</Text>
      <ActivityIndicator size="large" color="#3B82F6" style={styles.spinner} />
      <Text style={styles.loadingText}>Caricamento in corso...</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  appTitle: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 40,
  },
  container: {
    alignItems: "center",
    backgroundColor: "transparent",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  loadingText: {
    color: "#94a3b8",
    fontSize: 16,
  },
  logo: {
    backgroundColor: "#1e293b",
    borderRadius: 24,
    height: 120,
    marginBottom: 24,
    width: 120,
  },
  spinner: {
    marginBottom: 16,
  },
});

export default LoadingScreen;
