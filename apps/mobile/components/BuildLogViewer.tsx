/**
 * apps/mobile/components/BuildLogViewer.tsx
 *
 * Terminal-style build log viewer with monospace font, color-coded
 * log levels (INFO/WARN/ERROR), scrollable container, and Copy button.
 */

import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BorderRadius, Palette, Spacing } from '../constants/theme';

interface BuildLogViewerProps {
  logs: string[];
}

export const BuildLogViewer: React.FC<BuildLogViewerProps> = ({ logs }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLogs = () => {
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <View style={styles.terminalContainer}>
      {/* Terminal Bar Header */}
      <View style={styles.terminalHeader}>
        <View style={styles.windowDots}>
          <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
          <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
          <View style={[styles.dot, { backgroundColor: '#10B981' }]} />
        </View>

        <Text style={styles.terminalTitle}>runner-edge-worker.log</Text>

        <Pressable
          onPress={handleCopyLogs}
          hitSlop={8}
          style={({ pressed }) => [styles.copyBtn, pressed && styles.copyBtnPressed]}
        >
          <Feather
            name={copied ? 'check' : 'copy'}
            size={12}
            color={copied ? Palette.emerald400 : Palette.gray400}
          />
          <Text style={[styles.copyText, copied && { color: Palette.emerald400 }]}>
            {copied ? 'Copied' : 'Copy'}
          </Text>
        </Pressable>
      </View>

      {/* Terminal Log Output Stream */}
      <ScrollView
        nestedScrollEnabled
        style={styles.logsScroll}
        contentContainerStyle={styles.logsContent}
        showsVerticalScrollIndicator
      >
        {logs.map((line, index) => {
          const isError = line.includes('[ERROR]') || line.toLowerCase().includes('failed');
          const isWarn = line.includes('[WARN]') || line.toLowerCase().includes('deprecated');
          const isInfo = line.includes('[INFO]');

          return (
            <View key={index} style={styles.logLineRow}>
              <Text style={styles.lineNumber}>{(index + 1).toString().padStart(2, '0')}</Text>

              <Text
                style={[
                  styles.logText,
                  isError && styles.errorText,
                  isWarn && styles.warnText,
                  isInfo && styles.infoText,
                ]}
                selectable
              >
                {line}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  terminalContainer: {
    backgroundColor: Palette.gray950,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Palette.gray800,
    overflow: 'hidden',
    marginVertical: Spacing.sm,
  },
  terminalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.gray900,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Palette.gray800,
  },
  windowDots: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  terminalTitle: {
    fontSize: 11,
    color: Palette.gray400,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '500',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: Palette.gray800,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
    borderColor: Palette.gray700,
  },
  copyBtnPressed: {
    backgroundColor: Palette.gray700,
  },
  copyText: {
    fontSize: 10,
    color: Palette.gray300,
    fontWeight: '600',
  },
  logsScroll: {
    maxHeight: 240,
  },
  logsContent: {
    padding: Spacing.md,
    gap: 6,
  },
  logLineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  lineNumber: {
    fontSize: 11,
    color: Palette.gray600,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    width: 20,
    textAlign: 'right',
  },
  logText: {
    fontSize: 11,
    color: Palette.gray300,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 16,
    flex: 1,
  },
  errorText: {
    color: Palette.red400,
    fontWeight: '600',
  },
  warnText: {
    color: Palette.amber400,
  },
  infoText: {
    color: Palette.gray300,
  },
});
