/**
 * apps/mobile/components/auth/AuthField.tsx
 *
 * Themed text field for authentication forms. Uses the deplo.ai surface,
 * border, and accent tokens and keeps password visibility local to the field.
 */

import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { BorderRadius, Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';

interface AuthFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  secure?: boolean;
  autoComplete?: TextInputProps['autoComplete'];
  keyboardType?: TextInputProps['keyboardType'];
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  error?: string | null;
  helper?: string;
}

export const AuthField: React.FC<AuthFieldProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  secure = false,
  autoComplete,
  keyboardType,
  returnKeyType,
  onSubmitEditing,
  error,
  helper,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const [revealed, setRevealed] = useState(false);
  const isPassword = secure && !revealed;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, error ? styles.inputRowError : undefined]}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.gray500}
          secureTextEntry={isPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete}
          keyboardType={keyboardType}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
        />
        {secure && (
          <Pressable
            onPress={() => setRevealed((current) => !current)}
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            hitSlop={8}
            style={styles.visibilityButton}
          >
            <Feather name={revealed ? 'eye-off' : 'eye'} size={18} color={colors.gray400} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helperText}>{helper}</Text>
      ) : null}
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      marginBottom: Spacing.base,
    },
    label: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '600',
      color: colors.gray300,
      marginBottom: Spacing.sm,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 50,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: colors.gray700,
      backgroundColor: colors.gray950,
      paddingHorizontal: Spacing.base,
    },
    inputRowError: {
      borderColor: colors.red500,
    },
    input: {
      flex: 1,
      color: colors.text,
      fontSize: Typography.fontSizes.base,
      paddingVertical: Spacing.sm,
    },
    visibilityButton: {
      paddingLeft: Spacing.sm,
    },
    errorText: {
      marginTop: Spacing.sm,
      fontSize: Typography.fontSizes.xs,
      color: colors.red400,
    },
    helperText: {
      marginTop: Spacing.sm,
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      lineHeight: 16,
    },
  });
