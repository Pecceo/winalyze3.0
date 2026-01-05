import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Search, X } from "lucide-react-native";
import React from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  FlatList,
  ActivityIndicator,
} from "react-native";

import { SearchResult } from "../types";

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onSearch: (query: string) => void;
  searchResults: SearchResult[];
  searching: boolean;
  onClear: () => void;
}

const SearchBar = ({
  searchQuery,
  onSearchChange,
  onSearch,
  searchResults,
  searching,
  onClear,
}: SearchBarProps) => {
  const router = useRouter();

  const handleResultPress = (item: SearchResult) => {
    if (item.type === "team") {
      router.push(`/team/${item.id}`);
    } else if (item.type === "player") {
      router.push(`/player/${item.id}`);
    } else if (item.type === "referee") {
      router.push(`/referee/${item.id}`);
    }
    onClear();
  };

  return (
    <View>
      {/* Search Input and Compare Teams Button */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        {/* Search Input - Shortened */}
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            borderRadius: 25,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderWidth: 1,
            borderColor: "rgba(255, 255, 255, 0.2)",
          }}
        >
          <Search size={20} color="#ffffff" />
          <TextInput
            style={{
              flex: 1,
              marginLeft: 8,
              fontSize: 16,
              color: "#ffffff",
            }}
            placeholder="Cerca squadre, giocatori o arbitri..."
            placeholderTextColor="rgba(255, 255, 255, 0.6)"
            value={searchQuery}
            onChangeText={(text: string) => {
              onSearchChange(text);
              if (text.length >= 3) {
                onSearch(text);
              } else if (text.length === 0) {
                onClear();
              }
            }}
          />
          {searching && (
            <ActivityIndicator
              size="small"
              color="#ffffff"
              style={{ marginRight: 8 }}
            />
          )}
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={onClear}
              accessibilityLabel="Cancella ricerca"
            >
              <X size={20} color="#ffffff" />
            </TouchableOpacity>
          )}
        </View>

        {/* Compare Teams Button */}
        <TouchableOpacity
          onPress={() => router.push("/compare")}
          style={{
            padding: 0,
          }}
          accessibilityLabel="Confronta Squadre"
        >
          <Image
            source={{ uri: "https://i.ibb.co/Z6VCmGG4/CONFRONTA-SQUADRE.png" }}
            style={{
              width: 36,
              height: 36,
            }}
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      {/* Search Results */}
      {searchResults.length > 0 && searchQuery.length >= 3 && (
        <View
          style={{
            backgroundColor: "#272C32",
            borderRadius: 8,
            marginTop: 8,
            maxHeight: 320,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
        >
          <FlatList
            data={searchResults}
            keyExtractor={(item: SearchResult) => `${item.type}-${item.id}`}
            renderItem={({ item, index }: { item: SearchResult; index: number }) => (
              <TouchableOpacity
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 12,
                  borderBottomWidth: index < searchResults.length - 1 ? 1 : 0,
                  borderBottomColor: "rgba(255, 255, 255, 0.1)",
                }}
                onPress={() => handleResultPress(item)}
              >
                <Image
                  source={{
                    uri:
                      item.image ||
                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.name}`,
                  }}
                  style={{ width: 40, height: 40, borderRadius: 20 }}
                  contentFit="contain"
                />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text
                    style={{
                      color: "#ffffff",
                      fontWeight: "bold",
                      fontSize: 16,
                    }}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={{ color: "#E0E0E0", fontSize: 12, marginTop: 2 }}
                  >
                    {item.type === "team"
                      ? "Squadra"
                      : item.type === "player"
                        ? "Giocatore"
                        : "Arbitro"}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {!searching && searchResults.length === 0 && searchQuery.length >= 3 && (
        <View
          style={{
            backgroundColor: "#272C32",
            borderRadius: 8,
            marginTop: 8,
            padding: 16,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
        >
          <Text style={{ textAlign: "center", color: "#E0E0E0" }}>
            Nessun risultato trovato
          </Text>
        </View>
      )}
    </View>
  );
};

export default SearchBar;
