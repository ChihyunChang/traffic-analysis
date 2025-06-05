import {
  Box,
  Button,
  Center,
  Container,
  Group,
  Loader,
  Modal,
  rem,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useEffect,useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { useUpdateRecipe } from "../../lib/queries/recipe";
import { useRecipeStore } from "../../lib/store/recipe-store";
import { Icons } from "../icons";
import { ModelConfigStep } from "./steps/model-config-step";
import { RegionSetupStep } from "./steps/region-setup-step";

const steps = [
  {
    description: "creation.regionSetup.description",
    icon: Icons.Map,
    id: "regionSetup",
    title: "creation.stepper.regionSetup",
  },
  {
    description: "creation.modelConfig.description",
    icon: Icons.Brain,
    id: "modelConfig",  
    title: "creation.stepper.modelConfig",
  },
];

export function RecipeEditStepper({ recipeId }: { recipeId: string }) {
  const { t } = useTranslation("recipes");
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Set initial step based on task type - model config for train detection, regions for others
  const [currentStep, setCurrentStep] = useState(0);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    formValues,
    isDirty,
    isLoadingEdit,
    error,
    markStepCompleted,
    loadRecipeForEdit,
  } = useRecipeStore();

  const updateRecipe = useUpdateRecipe();

  // Load recipe data when component mounts
  useEffect(() => {
    // Load the recipe data into the store
    // In production, this would fetch from API
    loadRecipeForEdit(recipeId);
  }, [recipeId, loadRecipeForEdit]);

  // Set initial step based on task type after recipe is loaded
  useEffect(() => {
    if (formValues.taskType === 'trainDetection') {
      setCurrentStep(1); // Start with model config for train detection
    } else {
      setCurrentStep(0); // Start with regions for other task types
    }
  }, [formValues.taskType]);

  const handleNext = () => {
    // Mark current step as completed
    if (currentStep === 0) {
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
      sessionStorage.setItem("recipe-navigation-confirmed", "true");
      navigate(`/recipes/${recipeId}`);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // In production, call the update API
      const submitData = {
        ...formValues,
        regions: formValues.regions.map(region => ({
          ...region,
          type: region.type || "countLine" as const
        })),
        taskType: formValues.taskType || "trafficStatistics" as const,
        videoFile: formValues.videoFile || undefined
      };
      
      await updateRecipe.mutateAsync({
        data: submitData,
        id: recipeId,
      });

      notifications.show({
        color: "green",
        message: t("notifications.updateSuccessMessage"),
        title: t("notifications.updateSuccess"),
      });

      navigate(`/recipes/${recipeId}`);
    } catch (error) {
      notifications.show({
        color: "red",
        message: error instanceof Error ? error.message : "Unknown error",
        title: t("errors.updateFailed"),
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
          alignItems: "center",
          backgroundColor: isDark
            ? theme.colors.dark[7]
            : theme.colors.gray[0],
          display: "flex",
          height: "calc(100vh - 70px)",
          justifyContent: "center",
        }}
      >
        <Center>
          <Stack align="center" gap="lg">
            <Loader size="xl" />
            <Stack align="center" gap="xs">
              <Title order={3}>{t("edit.loading.title", "Loading Recipe")}</Title>
              <Text c="dimmed" size="sm">
                {t("edit.loading.message", "Please wait while we load the recipe data and frame image...")}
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
          alignItems: "center",
          backgroundColor: isDark
            ? theme.colors.dark[7]
            : theme.colors.gray[0],
          display: "flex",
          height: "calc(100vh - 70px)",
          justifyContent: "center",
        }}
      >
        <Center>
          <Stack align="center" gap="lg">
            <Icons.AlertTriangle size={48} color={theme.colors.red[6]} />
            <Stack align="center" gap="xs">
              <Title order={3}>{t("edit.error.title", "Failed to Load Recipe")}</Title>
              <Text c="dimmed" size="sm" ta="center">
                {error}
              </Text>
              <Button
                mt="md"
                onClick={() => navigate("/recipes")}
                variant="light"
              >
                {t("common:button.backToRecipes", "Back to Recipes")}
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
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 70px)",
      }}
    >
      {/* Fixed Header */}
      <Box
        style={{
          backgroundColor: isDark
            ? theme.colors.dark[8]
            : theme.white,
          borderBottom: `1px solid ${isDark ? theme.colors.dark[5] : theme.colors.gray[2]}`,
          zIndex: 10,
        }}
      >
        <Container size="xl" py="md">
          <Group justify="space-between" align="center" wrap="nowrap">
            <Group gap="xl" align="center" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
              <div style={{ flexShrink: 0 }}>
                <Title order={3} fw={600}>
                  {t("edit.title")}
                </Title>
                <Text size="xs" c="dimmed">
                  {t("edit.description")}
                </Text>
              </div>
              
              {/* Step indicators */}
              <Group gap="lg" align="center" wrap="nowrap" style={{ flexShrink: 0 }}>
                {steps.map((step, index) => {
                  const StepIcon = step.icon;
                  const isActive = index === currentStep;
                  const isCompleted = index < currentStep;
                  
                  return (
                    <Group key={index} gap="xs" wrap="nowrap">
                      <Group gap="xs" align="center" wrap="nowrap">
                        {/* Step indicator */}
                        <Box
                          style={{
                            alignItems: "center",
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
                                : "none",
                            borderRadius: "50%",
                            color:
                              isCompleted || isActive
                                ? "white"
                                : isDark
                                  ? theme.colors.gray[5]
                                  : theme.colors.gray[6],
                            display: "flex",
                            fontSize: rem(13),
                            fontWeight: 600,
                            height: rem(28),
                            justifyContent: "center",
                            transition: "all 0.2s ease",
                            width: rem(28),
                          }}
                        >
                          {isCompleted ? (
                            <Icons.Check size={14} />
                          ) : (
                            index + 1
                          )}
                        </Box>

                        {/* Step label */}
                        <Text
                          size="sm"
                          fw={isActive ? 600 : 400}
                          c={
                            isActive || isCompleted
                              ? isDark
                                ? "white"
                                : "black"
                              : "dimmed"
                          }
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
                            transition: "all 0.2s ease",
                            width: rem(40),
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
                "&:hover": {
                  backgroundColor: isDark
                    ? theme.colors.red[7]
                    : theme.colors.red[5],
                },
                backgroundColor: isDark
                  ? theme.colors.red[8]
                  : theme.colors.red[6],
              }}
            >
              {t("common:button.exit")}
            </Button>
          </Group>
        </Container>
      </Box>

      {/* Scrollable Content */}
      <Box
        style={{
          backgroundColor: isDark
            ? theme.colors.dark[7]
            : theme.colors.gray[0],
          flex: 1,
          overflowY: "auto",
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
          backgroundColor: isDark
            ? theme.colors.dark[8]
            : theme.white,
          borderTop: `1px solid ${isDark ? theme.colors.dark[4] : theme.colors.gray[2]}`,
          boxShadow: isDark
            ? "0 -2px 8px rgba(0, 0, 0, 0.3)"
            : "0 -2px 8px rgba(0, 0, 0, 0.05)",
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
                "&:hover": {
                  backgroundColor: theme.colors.blue[7],
                },
                color: "white",
                visibility: currentStep === 0 ? "hidden" : "visible",
              }}
            >
              {t("common:button.back")}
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
              size="md"
              style={{
                "&:hover": {
                  backgroundColor: theme.colors.blue[7],
                },
                backgroundColor: theme.colors.blue[6],
                color: "white",
              }}
            >
              {currentStep === steps.length - 1
                ? t("edit.save")
                : t("common:button.next")}
            </Button>
          </Group>
        </Container>
      </Box>

      {/* Cancel Confirmation Modal */}
      <Modal
        opened={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title={t("edit.unsavedChanges.title")}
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
          <Text size="sm">
            {t("edit.unsavedChanges.message")}
          </Text>
          <Group justify="space-between">
            <Button
              variant="outline"
              onClick={() => setShowCancelModal(false)}
              style={{
                borderColor: isDark
                  ? theme.colors.dark[4]
                  : theme.colors.gray[4],
                color: isDark ? theme.colors.gray[3] : theme.colors.gray[7],
              }}
            >
              {t("common:button.continueEditing")}
            </Button>
            <Button
              onClick={() => {
                setShowCancelModal(false);
                // Set flag to prevent navigation guard from showing
                sessionStorage.setItem("recipe-navigation-confirmed", "true");
                navigate(`/recipes/${recipeId}`);
              }}
              style={{
                "&:hover": {
                  backgroundColor: theme.colors.red[7],
                },
                backgroundColor: theme.colors.red[6],
              }}
            >
              {t("common:action.discard")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}