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
  ScrollArea,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

// Helper function to determine step text color based on state and theme
const getStepTextColor = (isActive: boolean, isCompleted: boolean, isDark: boolean): string => {
  if (isActive || isCompleted) {
    return isDark ? 'white' : 'black';
  }
  return 'dimmed';
};

import { useUpdateRecipe } from '../../lib/queries/recipe';
import { useRecipeStore } from '../../lib/store/recipe-store';
import { getTaskTypeColor } from '../../lib/utils';
import { ErrorFormatter, formatLongMessage } from '../../lib/utils/error-formatter';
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
  const { t } = useTranslation(['recipes', 'common']);
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Set initial step based on task type - model config for train detection, regions for others
  const [currentStep, setCurrentStep] = useState(0);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [tempRecipeName, setTempRecipeName] = useState('');
  const [tempRecipeDescription, setTempRecipeDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorDetails, setErrorDetails] = useState<{
    title: string;
    message: string;
    details: string[];
    type: string;
  } | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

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
      if (formValues.taskType?.startsWith('trainDetection')) {
        // For train detection, require ROI
        if (!formValues.points || formValues.points.length === 0) {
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
      } else if (formValues.taskType?.startsWith('traffic_statistics')) {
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

        // For traffic statistics with multiple regions, validate connections
        if (
          formValues.regions.length > 1 &&
          (!formValues.connections || formValues.connections.length === 0)
        ) {
          notifications.show({
            color: 'red',
            message: t(
              'recipes:validation.connectionsRequired',
              'Please define at least one route between regions. Routes determine valid traffic flow paths for vehicle tracking.'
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

  const handleSave = async () => {
    setIsSubmitting(true);
    setIsNavigating(true); // Disable blocker before navigation
    try {
      // The generateAPIPayload in the store will create the proper format
      await updateRecipe.mutateAsync({
        id: recipeId,
      });

      notifications.show({
        autoClose: 5000,
        color: 'green',
        icon: <Icons.Check size={20} />,
        message: t(
          'notifications.updateSuccessMessage',
          'Your recipe has been updated successfully.'
        ),
        title: t('notifications.updateSuccess', 'Recipe Updated'),
      });

      // Set flag to prevent navigation guard and navigate to recipe detail
      sessionStorage.setItem('recipe-navigation-confirmed', 'true');
      navigate(`/recipes/${recipeId}`);
    } catch (error) {
      // Use the error formatter to parse the error
      const fullDetails = ErrorFormatter.getFullDetails(error);
      const shortSummary = ErrorFormatter.getShortSummary(error);
      const formattedMessage = formatLongMessage(fullDetails.message, 80);

      // Store error details for modal
      setErrorDetails(fullDetails);

      // Show notification with shortened message and view details action
      notifications.show({
        autoClose: 10000,
        // Auto-close after 10 seconds
        color: 'red',
        icon: <Icons.X size={20} />,
        id: 'recipe-update-error',
        message: (
          <Stack gap="xs">
            <Text size="sm">{formattedMessage}</Text>
            <Button
              size="xs"
              variant="light"
              color="red"
              onClick={() => {
                setShowErrorModal(true);
                notifications.hide('recipe-update-error');
              }}
            >
              View Details
            </Button>
          </Stack>
        ),
        title: shortSummary,
      });
      setIsNavigating(false); // Re-enable blocker if error occurs
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setIsNavigating(true); // Disable blocker before navigation
    try {
      // The generateAPIPayload in the store will create the proper format
      await updateRecipe.mutateAsync({
        id: recipeId,
      });

      notifications.show({
        autoClose: 5000,
        color: 'green',
        icon: <Icons.Check size={20} />,
        message: t(
          'notifications.updateSuccessMessage',
          'Your recipe has been updated successfully.'
        ),
        title: t('notifications.updateSuccess', 'Recipe Updated'),
      });

      // Set flag to prevent navigation guard
      sessionStorage.setItem('recipe-navigation-confirmed', 'true');
      navigate(`/recipes/${recipeId}`);
    } catch (error) {
      // Use the error formatter to parse the error
      const fullDetails = ErrorFormatter.getFullDetails(error);
      const shortSummary = ErrorFormatter.getShortSummary(error);
      const formattedMessage = formatLongMessage(fullDetails.message, 80);

      // Store error details for modal
      setErrorDetails(fullDetails);

      // Show notification with shortened message and view details action
      notifications.show({
        autoClose: 10000,
        color: 'red',
        icon: <Icons.X size={20} />,
        id: 'recipe-update-error',
        message: (
          <Stack gap="xs">
            <Text size="sm">{formattedMessage}</Text>
            <Button onClick={() => setShowErrorModal(true)} size="xs" variant="subtle" color="blue">
              {t('common:action.viewDetails', 'View Details')}
            </Button>
          </Stack>
        ),
        title: shortSummary,
      });
      setIsNavigating(false); // Re-enable blocker if error occurs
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
          {/* All header content in one line */}
          <Group justify="space-between" align="center" wrap="nowrap">
            <Group gap="xs" align="center" wrap="nowrap" style={{ flex: 1, overflow: 'hidden' }}>
              {/* Recipe info */}
              <Text size="sm" c="dimmed" fw={500} style={{ flexShrink: 0 }}>
                {t('edit.editingRecipe', 'Editing Recipe')}
              </Text>
              <Title
                order={4}
                fw={600}
                style={{
                  flexShrink: 0,
                  maxWidth: '250px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {formValues.name || t('edit.unnamedRecipe', 'Unnamed Recipe')}
              </Title>
              <ActionIcon
                size="sm"
                variant="subtle"
                onClick={() => setShowEditNameModal(true)}
                title={t('edit.editDetailsTooltip', 'Edit recipe name and description')}
                style={{ flexShrink: 0 }}
              >
                <Icons.Edit size={14} />
              </ActionIcon>

              {/* Task Type */}
              <Divider orientation="vertical" h={24} mx="sm" style={{ flexShrink: 0 }} />
              <Group gap={4} align="center" wrap="nowrap" style={{ flexShrink: 0 }}>
                <Text size="xs" c="dimmed">
                  {t('edit.taskType', 'Task Type')}:
                </Text>
                <Badge size="sm" variant="light" color={getTaskTypeColor(formValues.taskType)}>
                  {t(`recipes:taskTypes.${formValues.taskType}`)}
                </Badge>
              </Group>

              {/* Step indicators */}
              <Divider orientation="vertical" h={24} mx="md" style={{ flexShrink: 0 }} />
              <Group gap="sm" align="center" wrap="nowrap" style={{ flexShrink: 0 }}>
                {steps.map((step, index) => {
                  const isActive = index === currentStep;
                  const isCompleted = index < currentStep;

                  return (
                    <Group key={index} gap="xs" wrap="nowrap">
                      <Group gap={4} align="center" wrap="nowrap">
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
                            fontSize: rem(12),
                            fontWeight: 600,
                            height: rem(24),
                            justifyContent: 'center',
                            transition: 'all 0.2s ease',
                            width: rem(24),
                          }}
                        >
                          {isCompleted ? <Icons.Check size={12} /> : index + 1}
                        </Box>

                        {/* Step label */}
                        <Text
                          size="xs"
                          fw={isActive ? 600 : 400}
                          c={getStepTextColor(isActive, isCompleted, isDark)}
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
                            marginLeft: rem(4),
                            marginRight: rem(4),
                            transition: 'all 0.2s ease',
                            width: rem(30),
                          }}
                        />
                      )}
                    </Group>
                  );
                })}
              </Group>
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

            <Group gap="md">
              {currentStep !== steps.length - 1 && (
                <Button
                  variant="light"
                  onClick={handleSave}
                  loading={isSubmitting}
                  size="md"
                  style={{
                    '&:hover': {
                      backgroundColor: isDark ? theme.colors.gray[8] : theme.colors.gray[0],
                    },
                  }}
                >
                  {t('edit.save')}
                </Button>
              )}
              <Button
                rightSection={
                  currentStep === steps.length - 1 ? undefined : <Icons.ChevronRight size={16} />
                }
                onClick={handleNext}
                loading={isSubmitting}
                disabled={
                  currentStep === 0 &&
                  formValues.taskType?.startsWith('trainDetection') &&
                  (!formValues.points || formValues.points.length === 0)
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
                {currentStep === steps.length - 1
                  ? t('common:button.saveAndExit')
                  : t('common:button.next')}
              </Button>
            </Group>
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

      {/* Edit Name and Description Modal */}
      <Modal
        opened={showEditNameModal}
        onClose={() => {
          setShowEditNameModal(false);
          setTempRecipeName('');
          setTempRecipeDescription('');
        }}
        title={t('edit.editBasicInfo', 'Edit Basic Information')}
        centered
        size="md"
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
            required
          />
          <Textarea
            label={t('recipes:creation.basicInfo.descriptionLabel', 'Description')}
            placeholder={t(
              'recipes:creation.basicInfo.descriptionPlaceholder',
              'Enter recipe description (optional)'
            )}
            value={tempRecipeDescription || formValues.description}
            onChange={(event) => setTempRecipeDescription(event.currentTarget.value)}
            rows={3}
            autosize
            maxRows={5}
          />
          <Group justify="flex-end">
            <Button
              variant="outline"
              onClick={() => {
                setShowEditNameModal(false);
                setTempRecipeName('');
                setTempRecipeDescription('');
              }}
            >
              {t('common:button.cancel')}
            </Button>
            <Button
              onClick={() => {
                const updates: { name?: string; description?: string } = {};
                const newName = tempRecipeName || formValues.name;
                const newDescription = tempRecipeDescription || formValues.description;

                if (newName.trim()) {
                  updates.name = newName.trim();
                }
                if (newDescription !== formValues.description) {
                  updates.description = newDescription.trim();
                }

                if (Object.keys(updates).length > 0) {
                  useRecipeStore.getState().updateForm(updates);
                }

                setShowEditNameModal(false);
                setTempRecipeName('');
                setTempRecipeDescription('');
              }}
              disabled={!(tempRecipeName || formValues.name).trim()}
            >
              {t('common:button.save')}
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Error Details Modal */}
      <Modal
        opened={showErrorModal}
        onClose={() => {
          setShowErrorModal(false);
          setCopiedMessage(false);
        }}
        withCloseButton={false}
        centered
        size="lg"
        styles={{
          body: {
            paddingTop: 0,
          },
          content: {
            backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
          },
          header: {
            backgroundColor: isDark ? theme.colors.dark?.[7] || theme.colors.gray[9] : theme.white,
            paddingBottom: 0,
          },
        }}
      >
        {/* Custom header */}
        <Group justify="space-between" align="center" mb="md">
          <Group gap="xs">
            <Icons.AlertCircle size={20} color={theme.colors.red[6]} />
            <Text fw={500}>Error</Text>
          </Group>
          <ActionIcon
            onClick={() => {
              setShowErrorModal(false);
              setCopiedMessage(false);
            }}
            variant="subtle"
            color="gray"
          >
            <Icons.X size={18} />
          </ActionIcon>
        </Group>
        {errorDetails && (
          <Stack gap="md">
            {/* Main error message */}
            <Box
              p="md"
              style={{
                backgroundColor: isDark ? theme.colors.dark[6] : theme.colors.gray[0],
                borderRadius: theme.radius.sm,
              }}
            >
              <Group justify="space-between" align="center" mb="xs">
                <Text size="sm" fw={500}>
                  Error Message
                </Text>
                <ActionIcon
                  size="sm"
                  variant="subtle"
                  color="gray"
                  onClick={() => {
                    navigator.clipboard.writeText(errorDetails.message);
                    setCopiedMessage(true);
                    setTimeout(() => setCopiedMessage(false), 2000);
                  }}
                >
                  {copiedMessage ? <Icons.Check size={16} /> : <Icons.CopyCheck size={16} />}
                </ActionIcon>
              </Group>
              <Text size="sm" style={{ wordBreak: 'break-word' }}>
                {errorDetails.message}
              </Text>
            </Box>

            {/* Additional details if available */}
            {errorDetails.details && errorDetails.details.length > 0 && (
              <Box>
                <Text size="sm" fw={500} mb="xs">
                  Additional Details
                </Text>
                <ScrollArea.Autosize
                  mah={300}
                  offsetScrollbars
                  styles={{
                    viewport: {
                      backgroundColor: isDark ? theme.colors.dark[6] : theme.colors.gray[0],
                      borderRadius: theme.radius.sm,
                      padding: theme.spacing.md,
                    },
                  }}
                >
                  <Stack gap="xs">
                    {errorDetails.details.map((detail, index) => (
                      <Text key={index} size="sm" style={{ wordBreak: 'break-word' }}>
                        • {detail}
                      </Text>
                    ))}
                  </Stack>
                </ScrollArea.Autosize>
              </Box>
            )}
          </Stack>
        )}
      </Modal>

      {/* Navigation Guard - disabled when navigating after submit */}
      {!isNavigating && <RecipeNavigationGuard />}
    </Box>
  );
}
