/**
 * apps/mobile/components/SearchBar.tsx
 *
 * Developer-grade search input with search icon, clear button,
 * and dark theme focus styling.
 */

import { Feather } from '@expo/vector-icons';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '../constants/theme';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
  style?: ViewStyle;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search projects or frameworks...',
  onClear,
  style,
}) => {
  const [isFocused, setIsFocused] = React.useState(false);

  const handleClear = () => {
    onChangeText('');
    onClear?.();
  };

  return (
    <View
      style={[
        styles.container,
        isFocused && styles.containerFocused,
        style,
      ]}
    >
      <Feather
        name="search"
        size={16}
        color={isFocused ? Palette.blue400 : Palette.gray400}
        style={styles.searchIcon}
      />

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Palette.gray500}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />

      {value.length > 0 && (
        <Pressable
          onPress={handleClear}
          hitSlop={8}
          style={({ pressed }) => [styles.clearButton, pressed && styles.clearButtonPressed]}
        >
          <Feather name="x" size={14} color={Palette.gray300} />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.gray850,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Palette.gray750,
    paddingHorizontal: Spacing.md,
    height: 42,
    marginBottom: Spacing.sm,
  },
  containerFocused: {
    borderColor: Palette.blue500,
    backgroundColor: Palette.gray900,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    color: Palette.white,
    fontSize: Typography.fontSizes.sm,
    paddingVertical: 0,
  },
  clearButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Palette.gray700,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.xs,
  },
  clearButtonPressed: {
    backgroundColor: Palette.gray600,
  },
});
