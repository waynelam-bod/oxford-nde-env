# Pickup Location Customization Service

## Overview

`NetworkInterceptorService` applies filtering and label transformations to pickup locations in AlmaRequest and AlmaItemRequest XHR responses. It supports **blacklisting** desks and **transforming** pickup location labels (renaming, appending text, removing text).

## Configuration Sources

Both configurations are loaded from **i18n translation files** (via ngx-translate):

### 1. Blacklist Configuration: `fulldisplay.constants.request_blacklist`

Defines which pickup locations should be hidden from the pickup location dropdown.

**Supported Formats:**

- **Array of strings** (location keys or values to hide):
  ```json
  ["DESK_1", "DESK_2", "READ_AT_LOCATION_A"]
  ```

- **Object with `blacklist_keys` property**:
  ```json
  {
    "blacklist_keys": ["DESK_1", "DESK_2"]
  }
  ```

- **Array of objects with `key` property**:
  ```json
  [
    { "key": "DESK_1" },
    { "key": "DESK_2" }
  ]
  ```

### 2. Label Rules Configuration: `fulldisplay.constants.request_label_rules`

Defines transformations to apply to pickup location labels, including text removal, label replacement, appending text, and custom prefixes.

**Configuration Object Structure:**

```json
{
  "labels": {
    "DESK_KEY_1": {
      "replace": "New Label",
      "append": " (Additional Info)"
    },
    "DESK_KEY_2": {
      "replace": "Alternative Name"
    }
  },
  "remove_text": ["(Old Text)", "[Obsolete]"],
  "prefixes": {
    "CIRCULATION_DESK": "Read At: ",
    "LIBRARY": "Borrow From: "
  },
  "key_prefix_overrides": {
    "SPECIAL_DESK": "Special Location: "
  }
}
```

**Properties:**

- **`labels`** - Per-location label transformation rules
  - `replace`: Replace the entire label with this text
  - `append`: Append this text to the label (applied after replace)

- **`remove_text`** - Array of text snippets to remove from all labels

- **`prefixes`** - Map of location key suffixes to their display prefixes
  - Automatically prepends to labels if the location key ends with the suffix
  - Defaults: `CIRCULATION_DESK: "Read At: "`, `LIBRARY: "Borrow From: "`

- **`key_prefix_overrides`** - Map of location key prefixes to their display prefixes
  - Overrides the suffix-based prefixes for keys that start with these values
  - Sorted by length (longest first) to prefer specificity

## Workflow

1. **Initialization** (`NetworkInterceptorService.init()`)
   - Loads `fulldisplay.constants.request_blacklist` from translation service
   - Loads `fulldisplay.constants.request_label_rules` from translation service
   - Patches XHR response getters to transform AlmaRequest and AlmaItemRequest responses before consumers read them

## Processing Order for Label Transformation

For each pickup location:

1. Apply prefix (based on key suffix or prefix override)
2. Remove known existing prefix from label
3. Apply `labels[key].replace` if defined
4. Apply `labels[key].append` if defined
5. Remove any text in `remove_text` array
6. Prepend final prefix to result

## Example Usage

Add to your i18n translation file (e.g., `en.json`):

```json
{
  "fulldisplay": {
    "constants": {
      "request_blacklist": [
        "TEMP_DESK",
        "MAINTENANCE_LOCATION"
      ],
      "request_label_rules": {
        "labels": {
          "SPECIAL_COLLECTION_A": {
            "replace": "Special Collections - Floor 3"
          },
          "READING_ROOM_B": {
            "append": " (Book Request Only)"
          }
        },
        "remove_text": ["(Closed)", "[Temporary]"],
        "prefixes": {
          "CIRCULATION_DESK": "Pick up from: ",
          "LIBRARY": "Borrow from: ",
          "SPECIAL_ROOM": "Special: "
        }
      }
    }
  }
}
```

XHR responses are transformed without dispatching updates to the ngrx store.
