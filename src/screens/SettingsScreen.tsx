import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuthStore } from '../stores/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';

export function SettingsScreen() {
  const { colors, mode, toggleMode, refreshConfig } = useTheme();
  const { user, logout } = useAuthStore();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>Account</Text>
        <Text style={{ color: colors.text, marginTop: 6 }}>{user?.name}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>{user?.email}</Text>
        <Text style={{ color: colors.accent, fontSize: 13, marginTop: 4 }}>
          Role: {user?.role.name}
        </Text>
      </View>

      <TouchableOpacity
        onPress={toggleMode}
        style={[
          styles.actionBtn,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={{ color: colors.text, fontWeight: '600' }}>
          Appearance: {mode === 'light' ? 'Light Mode' : 'Dark Mode'} (Tap to switch)
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => void refreshConfig()}
        style={[
          styles.actionBtn,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={{ color: colors.primary, fontWeight: '600' }}>
          Sync Store Theme & Config
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => void logout()}
        style={[
          styles.actionBtn,
          { backgroundColor: colors.surface, borderColor: colors.error },
        ]}
      >
        <Text style={{ color: colors.error, fontWeight: '600' }}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  actionBtn: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
  },
});
