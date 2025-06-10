import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Center,
  Container,
  Divider,
  Group,
  Loader,
  Modal,
  rem,
  Stack,
  Text,
  TextInput,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { useUpdateRecipe } from '../../lib/queries/recipe';
import { useRecipeStore } from '../../lib/store/recipe-store';
import { getTaskTypeColor } from '../../lib/utils';
import { Icons } from '../icons';
import { RecipeNavigationGuard } from './navigation-guard';
import { ModelConfigStep } from './steps/model-config-step';
import { RegionSetupStep } from './steps/region-setup-step';

const steps = [
  {
    description: 'creation.regionSetup.description',
    icon: Icons.Map,
    id: 'regionSetup',
    title: 'creation.stepper.regionSetup',
  },
  {
    description: 'creation.modelConfig.description',
    icon: Icons.Brain,
    id: 'modelConfig',
    title: 'creation.stepper.modelConfig',
  },
];

export function RecipeEditStepper({ recipeId }: { recipeId: string }) {
  const { t } = useTranslation('recipes');
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Set initial step based on task type - model config for train detection, regions for others
  const [currentStep, setCurrentStep] = useState(0);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [tempRecipeName, setTempRecipeName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { formValues, isDirty, isLoadingEdit, error, markStepCompleted, loadRecipeForEdit } =
    useRecipeStore();

  const updateRecipe = useUpdateRecipe();

  // Load recipe data when component mounts
  useEffect(() => {
    // Load the recipe data into the store
    // In production, this would fetch from API
    loadRecipeForEdit(recipeId);
  }, [recipeId, loadRecipeForEdit]);

  // Always start with region setup step (step 0) when editing
  useEffect(() => {
    // For train detection, regions define the ROI (bounding box)
    // For traffic statistics, regions define the counting areas
    // Both need region setup, so always start at step 0
    setCurrentStep(0);
  }, []);

  const handleNext = () => {
    // Validate current step before proceeding
    if (currentStep === 0) {
      // Region setup validation
      if (formValues.taskType === 'trainDetection') {
        // For train detection, require ROI
        if (!formValues.roi) {
          notifications.show({
            color: 'red',
            message: t(
              'errors.roiRequired',
              'Please define a detection area (ROI) before proceeding'
            ),
            title: t('errors.validationFailed', 'Validation Failed'),
          });
          return;
        }
      } else if (formValues.taskType === 'trafficStatistics') {
        // For traffic statistics, require at least one region
        if (!formValues.regions || formValues.regions.length === 0) {
          notifications.show({
            color: 'red',
            message: t(
              'errors.regionsRequired',
              'Please define at least one region before proceeding'
            ),
            title: t('errors.validationFailed', 'Validation Failed'),
          });
          return;
        }
      }
      markStepCompleted(1, true);
    } else if (currentStep === 1) {
      markStepCompleted(2, true);
    }

    if (currentStep === steps.length - 1) {
      handleSubmit();
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleCancel = () => {
    if (isDirty) {
      setShowCancelModal(true);
    } else {
      // Set flag to prevent navigation guard from showing
      sessionStorage.setItem('recipe-navigation-confirmed', 'true');
      navigate(`/recipes/${recipeId}`);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // The generateAPIPayload in the store will create the proper format
      await updateRecipe.mutateAsync({
        data: formValues as Parameters<typeof updateRecipe.mutateAsync>[0]['data'],
        id: recipeId,
      });

      notifications.show({
        color: 'green',
        message: t('notifications.updateSuccessMessage'),
        title: t('notifications.updateSuccess'),
      });

      // Set flag to prevent navigation guard
      sessionStorage.setItem('recipe-navigation-confirmed', 'true');
      navigate(`/recipes/${recipeId}`);
    } catch (error) {
      notifications.show({
        color: 'red',
        message: error instanceof Error ? error.message : 'Unknown error',
        title: t('errors.updateFailed'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading screen while loading recipe data
  if (isLoadingEdit) {
    return (
      <Box
        style={{
          alignItems: 'center',
          backgroundColor: isDark ? theme.colors.dark[7] : theme.colors.gray[0],
          display: 'flex',
          height: 'calc(100vh - 70px)',
          justifyContent: 'center',
        }}
      >
        <Center>
          <Stack align="center" gap="lg">
            <Loader size="xl" />
            <Stack align="center" gap="xs">
              <Title order={3}>{t('edit.loading.title', 'Loading Recipe')}</Title>
              <Text c="dimmed" size="sm">
                {t(
                  'edit.loading.message',
                  'Please wait while we load the recipe data and frame image...'
                )}
              </Text>
            </Stack>
          </Stack>
        </Center>
      </Box>
    );
  }

  // Show error state if loading failed
  if (error) {
    return (
      <Box
        style={{
          alignItems: 'center',
          backgroundColor: isDark ? theme.colors.dark[7] : theme.colors.gray[0],
          display: 'flex',
          height: 'calc(100vh - 70px)',
          justifyContent: 'center',
        }}
      >
        <Center>
          <Stack align="center" gap="lg">
            <Icons.AlertTriangle size={48} color={theme.colors.red[6]} />
            <Stack align="center" gap="xs">
              <Title order={3}>{t('edit.error.title', 'Failed to Load Recipe')}</Title>
              <Text c="dimmed" size="sm" ta="center">
                {error}
              </Text>
              <Button mt="md" onClick={() => navigate('/recipes')} variant="light">
                {t('common:button.backToRecipes', 'Back to Recipes')}
              </Button>
            </Stack>
          </Stack>
        </Center>
      </Box>
    );
  }

  return (
    <Box
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 70px)',
      }}
    >
      {/* Fixed Header */}
      <Box
        style={{
          backgroundColor: isDark ? theme.colors.dark[8] : theme.white,
          borderBottom: `1px solid ${isDark ? theme.colors.dark[5] : theme.colors.gray[2]}`,
          zIndex: 10,
        }}
      >
        <Container size="xl" py="md">
          <Stack gap="sm">
            {/* Recipe Info Section */}
            <Group justify="space-between" align="center" wrap="nowrap">
              <Group gap="md" align="center" style={{ flex: 1 }}>
                <div>
                  <Text size="sm" c="dimmed" fw={500}>
                    {t('edit.editingRecipe', 'Editing Recipe')}
                  </Text>
                  <Group gap="xs" align="baseline">
                    <Title order={4} fw={600}>
                      {formValues.name || t('edit.unnamedRecipe', 'Unnamed Recipe')}
                    </Title>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      onClick={() => setShowEditNameModal(true)}
                      title={t('edit.editName', 'Edit recipe name')}
                    >
                      <Icons.Edit size={14} />
                    </ActionIcon>
                  </Group>
                </div>
                <Divider orientation="vertical" h={40} />
                <div>
                  <Text size="xs" c="dimmed">
                    {t('edit.taskType', 'Task Type')}
                  </Text>
                  <Badge size="lg" variant="light" color={getTaskTypeColor(formValues.taskType)}>
                    {t(`recipes:taskTypes.${formValues.taskType}`)}
                  </Badge>
                </div>
              </Group>
              <Button
                variant="filled"
                color="red"
                onClick={handleCancel}
                size="sm"
                style={{
                  '&:hover': {
                    backgroundColor: isDark ? theme.colors.red[7] : theme.colors.red[5],
                  },
                  backgroundColor: isDark ? theme.colors.red[8] : theme.colors.red[6],
                }}
              >
                {t('common:button.exit')}
              </Button>
            </Group>

            {/* Step indicators */}
            <Group gap="lg" align="center" wrap="nowrap" style={{ flexShrink: 0 }}>
              {steps.map((step, index) => {
                  const isActive = index === currentStep;
                  const isCompleted = index < currentStep;

                  return (
                    <Group key={index} gap="xs" wrap="nowrap">
                      <Group gap="xs" align="center" wrap="nowrap">
                        {/* Step indicator */}
                        <Box
                          style={{
                            alignItems: 'center',
                            backgroundColor: isCompleted
                              ? theme.colors.green[6]
                              : isActive
                                ? theme.colors.blue[6]
                                : isDark
                                  ? theme.colors.dark[6]
                                  : theme.colors.gray[1],
                            border:
                              isActive && !isCompleted
                                ? `2px solid ${theme.colors.blue[6]}`
                                : 'none',
                            borderRadius: '50%',
                            color:
                              isCompleted || isActive
                                ? 'white'
                                : isDark
                                  ? theme.colors.gray[5]
                                  : theme.colors.gray[6],
                            display: 'flex',
                            fontSize: rem(13),
                            fontWeight: 600,
                            height: rem(28),
                            justifyContent: 'center',
                            transition: 'all 0.2s ease',
                            width: rem(28),
                          }}
                        >
                          {isCompleted ? <Icons.Check size={14} /> : index + 1}
                        </Box>

                        {/* Step label */}
                        <Text
                          size="sm"
                          fw={isActive ? 600 : 400}
                          c={isActive || isCompleted ? (isDark ? 'white' : 'black') : 'dimmed'}
                        >
                          {t(step.title)}
                        </Text>
                      </Group>

                      {/* Separator */}
                      {index < steps.length - 1 && (
                        <Box
                          style={{
                            backgroundColor: isCompleted
                              ? theme.colors.green[6]
                              : isDark
                                ? theme.colors.dark[5]
                                : theme.colors.gray[3],
                            height: rem(2),
                            marginLeft: rem(8),
                            marginRight: rem(8),
                            transition: 'all 0.2s ease',
                            width: rem(40),
                          }}
                        />
                      )}
                    </Group>
                  );
                })}
            </Group>
          </Stack>
        </Container>
      </Box>

      {/* Scrollable Content */}
      <Box
        style={{
          backgroundColor: isDark ? theme.colors.dark[7] : theme.colors.gray[0],
          flex: 1,
          overflowY: 'auto',
        }}
      >
        <Container size="lg" py="xl">
          {currentStep === 0 && <RegionSetupStep />}
          {currentStep === 1 && <ModelConfigStep />}
        </Container>
      </Box>

      {/* Fixed Footer */}
      <Box
        style={{
          backgroundColor: isDark ? theme.colors.dark[8] : theme.white,
          borderTop: `1px solid ${isDark ? theme.colors.dark[4] : theme.colors.gray[2]}`,
          boxShadow: isDark ? '0 -2px 8px rgba(0, 0, 0, 0.3)' : '0 -2px 8px rgba(0, 0, 0, 0.05)',
        }}
      >
        <Container size="xl" py="md">
          <Group justify="space-between">
            <Button
              variant="filled"
              leftSection={<Icons.ChevronLeft size={16} />}
              onClick={handlePrevious}
              disabled={currentStep === 0}
              size="md"
              style={{
                '&:hover': {
                  backgroundColor: theme.colors.blue[7],
                },
                color: 'white',
                visibility: currentStep === 0 ? 'hidden' : 'visible',
              }}
            >
              {t('common:button.back')}
            </Button>

            <Button
              rightSection={
                currentStep === steps.length - 1 ? (
                  <Icons.Check size={16} />
                ) : (
                  <Icons.ChevronRight size={16} />
                )
              }
              onClick={handleNext}
              loading={isSubmitting}
              disabled={
                currentStep === 0 && formValues.taskType === 'trainDetection' && !formValues.roi
              }
              size="md"
              style={{
                '&:hover': {
                  backgroundColor: theme.colors.blue[7],
                },
                backgroundColor: theme.colors.blue[6],
                color: 'white',
              }}
            >
              {currentStep === steps.length - 1 ? t('edit.save') : t('common:button.next')}
            </Button>
          </Group>
        </Container>
      </Box>

      {/* Cancel Confirmation Modal */}
      <Modal
        opened={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title={t('edit.unsavedChanges.title')}
        centered
        size="sm"
        styles={{
          content: {
            backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
          },
          header: {
            backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
          },
        }}
      >
        <Stack gap="md">
          <Text size="sm">{t('edit.unsavedChanges.message')}</Text>
          <Group justify="space-between">
            <Button
              variant="outline"
              onClick={() => setShowCancelModal(false)}
              style={{
                borderColor: isDark ? theme.colors.dark[4] : theme.colors.gray[4],
                color: isDark ? theme.colors.gray[3] : theme.colors.gray[7],
              }}
            >
              {t('common:button.continueEditing')}
            </Button>
            <Button
              onClick={() => {
                setShowCancelModal(false);
                // Set flag to prevent navigation guard from showing
                sessionStorage.setItem('recipe-navigation-confirmed', 'true');
                navigate(`/recipes/${recipeId}`);
              }}
              style={{
                '&:hover': {
                  backgroundColor: theme.colors.red[7],
                },
                backgroundColor: theme.colors.red[6],
              }}
            >
              {t('common:action.discard')}
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Edit Name Modal */}
      <Modal
        opened={showEditNameModal}
        onClose={() => {
          setShowEditNameModal(false);
          setTempRecipeName('');
        }}
        title={t('edit.editRecipeName', 'Edit Recipe Name')}
        centered
        size="sm"
      >
        <Stack gap="md">
          <TextInput
            label={t('recipes:creation.basicInfo.name', 'Recipe Name')}
            placeholder={t(
              'recipes:creation.basicInfo.namePlaceholder',
              'Enter a descriptive name for this recipe'
            )}
            value={tempRecipeName || formValues.name}
            onChange={(event) => setTempRecipeName(event.currentTarget.value)}
            data-autofocus
          />
          <Group justify="flex-end">
            <Button
              variant="outline"
              onClick={() => {
                setShowEditNameModal(false);
                setTempRecipeName('');
              }}
            >
              {t('common:button.cancel')}
            </Button>
            <Button
              onClick={() => {
                if (tempRecipeName.trim()) {
                  useRecipeStore.getState().updateForm({ name: tempRecipeName.trim() });
                }
                setShowEditNameModal(false);
                setTempRecipeName('');
              }}
              disabled={!tempRecipeName.trim()}
            >
              {t('common:button.save')}
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Navigation Guard */}
      <RecipeNavigationGuard />
    </Box>
  );
}
