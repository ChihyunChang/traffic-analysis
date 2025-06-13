import JSZip from 'jszip';
import { v4 as uuidv4 } from 'uuid';

import type {
  APIModelLabel,
  ModelConfig,
  ModelLabel,
  ModelParseResult,
  UIModelLabel,
} from '@/lib/validator/model';
import { toAPILabels } from '@/lib/validator/model';

export class ModelParser {
  static async parseModelZip(file: File): Promise<ModelParseResult> {
    try {
      const zip = new JSZip();
      const zipContent = await zip.loadAsync(file);

      // Try multiple patterns to find the required files
      let labelFile: JSZip.JSZipObject | null = null;
      let configFile: JSZip.JSZipObject | null = null;

      // Common patterns to search for
      const labelPatterns = [
        'cfg/model.label',
        'model.label',
        'labels.txt',
        'classes.txt',
        'cfg/labels.txt',
        'cfg/classes.txt',
      ];

      const configPatterns = [
        'cfg/model_info.json',
        'model_info.json',
        'config.json',
        'model.json',
        'cfg/config.json',
        'cfg/model.json',
      ];

      // Search for label file
      for (const pattern of labelPatterns) {
        labelFile = zipContent.file(pattern);
        if (labelFile) break;
      }

      // Search for config file
      for (const pattern of configPatterns) {
        configFile = zipContent.file(pattern);
        if (configFile) break;
      }

      // If not found, search in nested folders
      if (!labelFile || !configFile) {
        const files = Object.keys(zipContent.files);

        for (const fileName of files) {
          const lowerName = fileName.toLowerCase();

          // Check for label files
          if (
            !labelFile &&
            (lowerName.endsWith('model.label') ||
              lowerName.endsWith('labels.txt') ||
              lowerName.endsWith('classes.txt') ||
              lowerName === 'names.txt')
          ) {
            labelFile = zipContent.file(fileName);
          }

          // Check for config files
          if (
            !configFile &&
            (lowerName.endsWith('model_info.json') ||
              lowerName.endsWith('config.json') ||
              lowerName.endsWith('model.json') ||
              lowerName.endsWith('metadata.json'))
          ) {
            configFile = zipContent.file(fileName);
          }
        }
      }

      // If still no files found, create a basic config from the model file itself
      if (!labelFile && !configFile) {
        // Look for any model files to infer task type
        const modelFiles = Object.keys(zipContent.files).filter(
          (name) =>
            name.endsWith('.onnx') ||
            name.endsWith('.pt') ||
            name.endsWith('.pth') ||
            name.endsWith('.pb') ||
            name.endsWith('.tflite')
        );

        // TODO: remove this is for mock
        if (modelFiles.length > 0) {
          // Create a basic config based on file name
          const modelFileName = modelFiles[0];
          const baseName = modelFileName.split('/').pop()?.split('.')[0] || 'model';

          // Infer task type from filename
          let taskType: string | undefined;
          if (baseName.toLowerCase().includes('train') || baseName.toLowerCase().includes('rail')) {
            taskType = 'trainDetection';
          } else if (
            baseName.toLowerCase().includes('traffic') ||
            baseName.toLowerCase().includes('vehicle')
          ) {
            taskType = 'trafficStatistics';
          }
          // If we can't infer, leave taskType undefined so user must select

          // Create default labels based on task type (only if task type is determined)
          const defaultLabels =
            taskType === 'trainDetection'
              ? ['train', 'rail', 'platform']
              : taskType === 'trafficStatistics'
                ? ['vehicle']
                : []; // No labels when task type is unknown - user must select task first

          // Try to extract model_id from filename
          let modelId: number | undefined;
          const filenameMatch = file.name.match(/model[_-]?(\d+)/i);
          if (filenameMatch) {
            modelId = parseInt(filenameMatch[1], 10);
          }

          // Create a minimal config
          const modelConfig: ModelConfig = {
            id: modelId,
            kind: taskType || '',
            // No default description - let user decide
            labels: defaultLabels.map((name, index) => ({
              areaThreshold: 0,
              color: this.generateDefaultColor(index),
              confidence: 0.5,
              enabled: false,
              heightThreshold: 32,
              id: uuidv4(),
              name,
              widthThreshold: 32,
            })),
            name: baseName.replace(/_/g, ' '),
          };

          return {
            config: modelConfig,
            labelFile: defaultLabels,
            success: true,
          };
        }

        return {
          error: 'noConfigurationFound', // Return translation key instead of hardcoded message
          success: false,
        };
      }

      // Parse available files
      let labels: string[] = [];
      let configJson: Partial<ModelConfig> & { 
        labels?: (string | ModelLabel)[];
        model_id?: number | string;
        modelId?: number;
      } = {};

      // Parse label file if available
      if (labelFile) {
        const labelContent = await labelFile.async('text');
        labels = labelContent
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0);
      }

      // Parse config file if available
      if (configFile) {
        try {
          const configContent = await configFile.async('text');
          configJson = JSON.parse(configContent);
        } catch (e) {
          // If JSON parsing fails, continue with empty config
          console.warn('Failed to parse config file:', e);
        }
      }

      // If no labels found in label file, try to extract from config
      if (labels.length === 0 && configJson.labels) {
        if (Array.isArray(configJson.labels)) {
          // If labels is an array of objects, extract names
          labels = configJson.labels.map((label) =>
            typeof label === 'string'
              ? label
              : (label as ModelLabel).name || (label as ModelLabel).label || 'Unknown'
          );
        }
      }

      // If still no labels, create defaults based on task type
      if (labels.length === 0 && configJson.kind) {
        // Only create default labels if task is explicitly specified in config
        const taskType = configJson.kind;
        labels = taskType === 'trainDetection' ? ['train', 'rail', 'platform'] : ['vehicle'];
      }
      // If no task is specified, leave labels empty - user must select task type first

      // Create model config with defaults
      const baseName = configJson.name || file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
      
      // Extract model_id from config if available, otherwise try to extract from filename
      let modelId = configJson.id || configJson.model_id;
      if (!modelId && typeof configJson.modelId === 'number') {
        modelId = configJson.modelId;
      }
      
      // If still no model_id, try to extract from filename (e.g., "model_1234.zip" -> 1234)
      if (!modelId) {
        const filenameMatch = file.name.match(/model[_-]?(\d+)/i);
        if (filenameMatch) {
          modelId = parseInt(filenameMatch[1], 10);
        }
      }
      
      const modelConfig: ModelConfig = {
        algorithm: configJson.algorithm,
        created_time: configJson.created_time,
        deployment: configJson.deployment,
        description: configJson.description, // Only use description if provided in config
        id: modelId,
        kind: configJson.kind || '',
        labels: this.mergeLabelsWithConfig(labels, configJson.labels),
        name: baseName,
        updated_time: configJson.updated_time,
      };

      return {
        config: modelConfig,
        labelFile: labels,
        success: true,
      };
    } catch (error) {
      return {
        error: `Failed to parse model zip: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      };
    }
  }

  private static mergeLabelsWithConfig(
    labelNames: string[],
    configLabels?: (
      | Partial<UIModelLabel>
      | Partial<APIModelLabel>
      | { name?: string; label?: string }
    )[]
  ): UIModelLabel[] {
    type LabelConfig =
      | Partial<UIModelLabel>
      | Partial<APIModelLabel>
      | { name?: string; label?: string };
    const labelMap = new Map<string, LabelConfig>();

    // Helper to get name from various label formats
    const getLabelName = (label: LabelConfig): string | undefined => {
      if ('name' in label && label.name) return label.name;
      if ('label' in label && label.label) return label.label;
      return undefined;
    };

    // Helper to get threshold values with proper type checking
    const getThresholdValue = (
      label: LabelConfig | undefined,
      uiKey: keyof UIModelLabel,
      apiKey: keyof APIModelLabel,
      defaultValue: number
    ): number => {
      if (!label) return defaultValue;

      // Check UI format first
      if (uiKey in label) {
        const value = (label as Partial<UIModelLabel>)[uiKey];
        return typeof value === 'number' ? value : defaultValue;
      }

      // Check API format
      if (apiKey in label) {
        const value = (label as Partial<APIModelLabel>)[apiKey];
        return typeof value === 'number' ? value : defaultValue;
      }

      return defaultValue;
    };

    // Create map from config labels if they exist
    if (configLabels) {
      configLabels.forEach((label) => {
        const name = getLabelName(label);
        if (name) labelMap.set(name, label);
      });
    }

    // Helper to safely get color
    const getColor = (label: LabelConfig | undefined, defaultIndex: number): string => {
      if (!label) return this.generateDefaultColor(defaultIndex);
      if ('color' in label && typeof label.color === 'string') return label.color;
      return this.generateDefaultColor(defaultIndex);
    };

    // Helper to safely get confidence
    const getConfidence = (label: LabelConfig | undefined, defaultValue: number): number => {
      if (!label) return defaultValue;
      if ('confidence' in label && typeof label.confidence === 'number') return label.confidence;
      return defaultValue;
    };

    // Helper to safely get enabled status
    const getEnabled = (label: LabelConfig | undefined): boolean => {
      if (!label) return false;
      if ('enabled' in label && typeof label.enabled === 'boolean') return label.enabled;
      return false;
    };

    // Merge label names with config data
    return labelNames.map((name, index) => {
      const configLabel = labelMap.get(name);

      return {
        areaThreshold: getThresholdValue(configLabel, 'areaThreshold', 'area_threshold', 0),
        color: getColor(configLabel, index),
        confidence: getConfidence(configLabel, 0.5),
        enabled: getEnabled(configLabel),
        heightThreshold: getThresholdValue(configLabel, 'heightThreshold', 'height_threshold', 32),
        id: uuidv4(),
        name,
        widthThreshold: getThresholdValue(configLabel, 'widthThreshold', 'width_threshold', 32),
      };
    });
  }

  private static generateDefaultColor(index: number): string {
    // Generate a diverse set of colors using HSL
    const hue = (index * 137.508) % 360; // Golden angle approximation
    const saturation = 70 + (index % 3) * 10; // 70%, 80%, 90%
    const lightness = 45 + (index % 2) * 10; // 45%, 55%

    return this.hslToHex(hue, saturation, lightness);
  }

  private static hslToHex(h: number, s: number, l: number): string {
    l /= 100;
    const a = (s * Math.min(l, 1 - l)) / 100;
    const f = (n: number) => {
      const k = (n + h / 30) % 12;
      const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color)
        .toString(16)
        .padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }

  static exportModelConfig(config: ModelConfig): { labelFile: string; configFile: string } {
    // Generate label file content
    const labelFile =
      config.labels
        .filter((label) => label.enabled !== false)
        .map((label) => label.name)
        .join('\n') + '\n';

    // Generate config file content
    const configFile = JSON.stringify(
      {
        ...config,
        labels: toAPILabels(config.labels),
      },
      null,
      2
    );

    return { configFile, labelFile };
  }
}
