/**
 * apps/mobile/components/SearchBar.tsx
 *
 * Developer-grade search input with search icon, clear button,
 * and dark theme focus styling.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';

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
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const [isFocused, setIsFocused] = React.useState(false);

  const handleClear = () => {
    onChangeText('');
    onClear?.();
  };

  return (
    <View style={[styles.container, isFocused && styles.containerFocused, style]}>
      <Feather
        name="search"
        size={16}
        color={isFocused ? colors.blue400 : colors.gray400}
        style={styles.searchIcon}
      />

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.gray500}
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
          <Feather name="x" size={14} color={colors.gray300} />
        </Pressable>
      )}
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.gray850,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: colors.gray750,
      paddingHorizontal: Spacing.md,
      height: 42,
      marginBottom: Spacing.sm,
    },
    containerFocused: {
      borderColor: colors.blue500,
      backgroundColor: colors.gray900,
    },
    searchIcon: {
      marginRight: Spacing.sm,
    },
    input: {
      flex: 1,
      color: colors.text,
      fontSize: Typography.fontSizes.sm,
      paddingVertical: 0,
    },
    clearButton: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: colors.gray700,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: Spacing.xs,
    },
    clearButtonPressed: {
      backgroundColor: colors.gray600,
    },
  });
