/**
 * apps/mobile/app/projects/import.tsx
 *
 * Import GitHub Repositories Screen.
 * Allows users to browse their connected GitHub repositories, search by name,
 * and import them into deplo.ai as monitored projects.
 */

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  CardContainer,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenContainer,
  SearchBar,
} from '../../components';
import { BorderRadius, Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { integrationErrorMessage, integrationService } from '../../services/integrationService';
import type { ConnectedAccountStatus, GitHubRepoItem } from '../../types/integrations';

export default function ImportProjectsScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { requestWithAuth } = useAuth();

  const [githubStatus, setGithubStatus] = useState<ConnectedAccountStatus | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [repositories, setRepositories] = useState<GitHubRepoItem[]>([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [importingRepoId, setImportingRepoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkGitHubStatus = useCallback(async () => {
    setIsCheckingStatus(true);
    try {
      const status = await requestWithAuth((token) => integrationService.getGitHubStatus(token));
      setGithubStatus(status);
      return status;
    } catch {
      const fallback: ConnectedAccountStatus = {
        connected: false,
        username: null,
        avatarUrl: null,
        email: null,
        connectedAt: null,
      };
      setGithubStatus(fallback);
      return fallback;
    } finally {
      setIsCheckingStatus(false);
    }
  }, [requestWithAuth]);

  const loadRepositories = useCallback(
    async (query = '') => {
      setIsLoadingRepos(true);
      setError(null);
      try {
        const result = await requestWithAuth((token) =>
          integrationService.listGitHubRepositories(token, {
            search: query.trim() || undefined,
            limit: 30,
          })
        );
        setRepositories(result.repositories);
      } catch (err) {
        setError(integrationErrorMessage(err));
      } finally {
        setIsLoadingRepos(false);
        setIsRefreshing(false);
      }
    },
    [requestWithAuth]
  );

  useEffect(() => {
    void checkGitHubStatus();
  }, [checkGitHubStatus]);

  // Debounced search when query changes
  useEffect(() => {
    if (!githubStatus?.connected) return;
    const timer = setTimeout(() => {
      void loadRepositories(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, githubStatus?.connected, loadRepositories]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const status = await checkGitHubStatus();
    if (status?.connected) {
      await loadRepositories(searchQuery);
    } else {
      setIsRefreshing(false);
    }
  }, [checkGitHubStatus, loadRepositories, searchQuery]);

  const handleConnectGitHub = async () => {
    setIsConnecting(true);
    try {
      const { url } = await requestWithAuth((token) =>
        integrationService.getGitHubConnectUrl(token)
      );
      if (url) {
        await Linking.openURL(url);
      }
    } catch (err) {
      Alert.alert('Connection Error', integrationErrorMessage(err));
    } finally {
      setIsConnecting(false);
    }
  };

  const handleImport = async (repo: GitHubRepoItem) => {
    setImportingRepoId(repo.id);
    try {
      const imported = await requestWithAuth((token) =>
        integrationService.importGitHubRepository(token, {
          githubRepoId: repo.id,
          repositoryName: repo.name,
          repositoryUrl: repo.url,
          defaultBranch: repo.defaultBranch,
          repositoryOwner: repo.owner,
        })
      );
      Alert.alert(
        'Project Imported!',
        `"${repo.fullName}" has been successfully imported into deplo.ai.`,
        [
          {
            text: 'View Project',
            onPress: () => {
              router.replace({
                pathname: '/project/[id]',
                params: { id: imported.id },
              });
            },
          },
        ]
      );
    } catch (err) {
      const msg = integrationErrorMessage(err);
      Alert.alert('Import Failed', msg);
    } finally {
      setImportingRepoId(null);
    }
  };

  if (isCheckingStatus) {
    return (
      <ScreenContainer>
        <AppHeader title="Import from GitHub" showBack />
        <LoadingState message="Checking GitHub integration…" />
      </ScreenContainer>
    );
  }

  if (!githubStatus?.connected) {
    return (
      <ScreenContainer contentContainerStyle={styles.container}>
        <AppHeader title="Import from GitHub" showBack />
        <CardContainer variant="accent" style={styles.notConnectedCard}>
          <View style={styles.iconCircle}>
            <Feather name="github" size={36} color={colors.blue400} />
          </View>
          <Text style={styles.notConnectedTitle}>GitHub Account Required</Text>
          <Text style={styles.notConnectedDesc}>
            Connect your GitHub account to authorize deplo.ai to read your repositories and import
            them for automated deployment monitoring.
          </Text>
          <Button
            title={isConnecting ? 'Connecting…' : 'Connect GitHub'}
            icon={<Feather name="github" size={16} color={colors.white} />}
            variant="primary"
            size="md"
            loading={isConnecting}
            onPress={() => void handleConnectGitHub()}
            style={styles.connectButton}
          />
        </CardContainer>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer refreshing={isRefreshing} onRefresh={() => void handleRefresh()}>
      <AppHeader
        title="Import from GitHub"
        subtitle={`Connected as @${githubStatus.username || 'github-user'}`}
        showBack
      />

      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Filter repositories..."
          onClear={() => setSearchQuery('')}
        />
      </View>

      <View style={styles.repoList}>
        {isLoadingRepos ? (
          <LoadingState message="Fetching repositories from GitHub…" />
        ) : error ? (
          <ErrorState
            title="Unable to load repositories"
            message={error}
            onRetry={() => void loadRepositories(searchQuery)}
          />
        ) : repositories.length > 0 ? (
          repositories.map((repo) => {
            const isImporting = importingRepoId === repo.id;
            return (
              <Card key={repo.id} variant="elevated" style={styles.repoCard}>
                <View style={styles.repoHeader}>
                  <View style={styles.repoTitleGroup}>
                    <Feather
                      name={repo.isPrivate ? 'lock' : 'git-branch'}
                      size={15}
                      color={colors.blue400}
                    />
                    <Text style={styles.repoFullName} numberOfLines={1}>
                      {repo.fullName}
                    </Text>
                  </View>
                  <Button
                    title={isImporting ? 'Importing…' : 'Import'}
                    variant="primary"
                    size="sm"
                    loading={isImporting}
                    onPress={() => void handleImport(repo)}
                    style={styles.importButton}
                    textStyle={styles.importButtonText}
                  />
                </View>

                {repo.description ? (
                  <Text style={styles.repoDescription} numberOfLines={2}>
                    {repo.description}
                  </Text>
                ) : null}

                <View style={styles.repoMetaRow}>
                  {repo.language ? (
                    <View style={styles.metaChip}>
                      <View style={styles.languageDot} />
                      <Text style={styles.metaText}>{repo.language}</Text>
                    </View>
                  ) : null}

                  <View style={styles.metaChip}>
                    <Feather name="star" size={12} color={colors.amber400} />
                    <Text style={styles.metaText}>{repo.stars}</Text>
                  </View>

                  <View style={styles.metaChip}>
                    <Feather name="git-commit" size={12} color={colors.gray400} />
                    <Text style={styles.metaText}>{repo.defaultBranch}</Text>
                  </View>

                  <View
                    style={[
                      styles.metaChip,
                      repo.isPrivate ? styles.privateChip : styles.publicChip,
                    ]}
                  >
                    <Text
                      style={[
                        styles.visibilityText,
                        repo.isPrivate ? styles.privateText : styles.publicText,
                      ]}
                    >
                      {repo.isPrivate ? 'Private' : 'Public'}
                    </Text>
                  </View>
                </View>
              </Card>
            );
          })
        ) : (
          <EmptyState
            icon="github"
            title="No repositories found"
            description={
              searchQuery.trim()
                ? `No repositories matched "${searchQuery.trim()}".`
                : 'No repositories available to import on this GitHub account.'
            }
            actionTitle={searchQuery.trim() ? 'Clear search' : 'Refresh'}
            onActionPress={() => {
              if (searchQuery.trim()) {
                setSearchQuery('');
              } else {
                void loadRepositories();
              }
            }}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    notConnectedCard: {
      marginTop: Spacing.xl,
      alignItems: 'center',
      padding: Spacing.xl,
      borderRadius: BorderRadius.lg,
    },
    iconCircle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: 'rgba(59, 130, 246, 0.12)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.lg,
    },
    notConnectedTitle: {
      fontSize: Typography.fontSizes.lg,
      fontWeight: '700',
      color: colors.text,
      marginBottom: Spacing.sm,
      textAlign: 'center',
    },
    notConnectedDesc: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray400,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: Spacing.xl,
      maxWidth: 320,
    },
    connectButton: {
      minWidth: 200,
    },
    searchSection: {
      marginBottom: Spacing.md,
    },
    repoList: {
      gap: Spacing.md,
      paddingBottom: Spacing.xl,
    },
    repoCard: {
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
    },
    repoHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
      marginBottom: Spacing.xs,
    },
    repoTitleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs + 2,
      flex: 1,
    },
    repoFullName: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
      flex: 1,
    },
    importButton: {
      minWidth: 76,
      height: 32,
      paddingHorizontal: Spacing.sm + 2,
    },
    importButtonText: {
      fontSize: 12,
      fontWeight: '600',
    },
    repoDescription: {
      fontSize: Typography.fontSizes.xs + 1,
      color: colors.gray400,
      lineHeight: 18,
      marginBottom: Spacing.sm,
    },
    repoMetaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: Spacing.sm,
      marginTop: Spacing.xs,
    },
    metaChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.gray800,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: BorderRadius.xs,
    },
    languageDot: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: colors.blue400,
    },
    metaText: {
      fontSize: 11,
      color: colors.gray300,
      fontWeight: '500',
    },
    privateChip: {
      backgroundColor: 'rgba(239, 68, 68, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(239, 68, 68, 0.25)',
    },
    publicChip: {
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(16, 185, 129, 0.25)',
    },
    visibilityText: {
      fontSize: 10,
      fontWeight: '600',
      textTransform: 'uppercase',
    },
    privateText: {
      color: colors.red400,
    },
    publicText: {
      color: colors.emerald400,
    },
  });
