# Recipe Format Conversion Guide

## UI Format vs API Format

### UI Format (for display/editing)
```json
{
  "taskType": "train_detection_tra",
  "modelId": "29",
  "modelConfig": {
    "confidence": 0.75,
    "labels": [
      {
        "areaThreshold": 200,
        "heightThreshold": 20,
        "widthThreshold": 10,
        "enabled": true,
        "color": "#FF6B6B",
        "name": "小型車"
      }
    ]
  },
  "trainDirections": {
    "upperbound": "upward",
    "lowerbound": "downward"
  },
  "roi": {
    "x1": 136, "y1": 171,
    "x2": 290, "y2": 267
  }
}
```

### API Format (for create/update)
```json
{
  "recipe_kind": "train_detection_tra",
  "modelops_id": 29,
  "models": [
    {
      "confidence": 0.75,
      "width_threshold": 10,
      "height_threshold": 20,
      "area_threshold": 200,
      "color": "#FF6B6B",
      "label": "小型車"
    }
  ],
  "direction": {
    "left": "up",
    "right": "down"
  },
  "points": [
    {"x": 136, "y": 171},
    {"x": 290, "y": 171},
    {"x": 290, "y": 267},
    {"x": 136, "y": 267}
  ]
}
```

## Key Differences

1. **Task Type**:
   - UI: `taskType` (e.g., "train_detection_tra")
   - API: `recipe_kind` (same values)

2. **Model ID**:
   - UI: `modelId` (string)
   - API: `modelops_id` (number)

3. **Labels/Models**:
   - UI: `modelConfig.labels` with camelCase fields
   - API: `models` array with snake_case fields
   - Only enabled labels are sent to API

4. **Train Directions**:
   - UI: `trainDirections` with `upperbound/lowerbound` and `upward/downward`
   - API: `direction` with `left/right` and `up/down`

5. **ROI/Points**:
   - UI: `roi` object with `x1,y1,x2,y2`
   - API: `points` array with `{x,y}` objects

## Conversion Functions

- `parseAPIRecipeToUI()` - Converts API response to UI format
- `generateAPIPayload()` - Converts UI state to API request format
- `convertUIToAPIFormat()` - Helper for converting UI JSON to API format