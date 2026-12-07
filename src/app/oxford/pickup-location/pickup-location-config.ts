// Shared configuration parsing for pickup location customization
// Used by NetworkInterceptorService to transform XHR responses

export interface PickupLocation {
  key: string;
  value: string;
  category?: string;
  userAffiliatedCampus?: boolean;
}

export interface PickupLocationLabelRule {
  append?: string;
  replace?: string;
}

export interface PickupLocationConfig {
  blacklist: string[];
  labelRules: Record<string, PickupLocationLabelRule>;
  textToRemove: string[];
  keySuffixPrefixes: Record<string, string>;
  keyPrefixOverrides: Record<string, string>;
}

export const DEFAULT_KEY_SUFFIX_PREFIXES: Record<string, string> = {
  CIRCULATION_DESK: 'Read At: ',
  LIBRARY: 'Borrow From: ',
};

export function parseBlacklistConfig(value: unknown): string[] {
  let normalizedValue = value;
  if (typeof normalizedValue === 'string') {
    const trimmedValue = normalizedValue.trim();
    if (!trimmedValue || trimmedValue === 'fulldisplay.constants.request_blacklist') return [];

    const unquotedValue = trimmedValue.startsWith('"') && trimmedValue.endsWith('"')
      ? trimmedValue.slice(1, -1)
      : trimmedValue;

    try {
      normalizedValue = JSON.parse(unquotedValue);
      if (typeof normalizedValue === 'string') normalizedValue = JSON.parse(normalizedValue);
    } catch {
      return [];
    }
  }

  const translatedKeys = Array.isArray(normalizedValue)
    ? normalizedValue
    : (normalizedValue as { blacklist_keys?: unknown } | null)?.blacklist_keys;

  if (!Array.isArray(translatedKeys)) return [];

  return translatedKeys
    .map((entry) => typeof entry === 'string' ? entry : (entry as { key?: unknown } | null)?.key)
    .filter((key): key is string => typeof key === 'string' && key.length > 0);
}

function parsePrefixMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([key, prefix]) => key.length > 0 && typeof prefix === 'string')
  );
}

export function parseLabelRulesConfig(value: unknown): Omit<PickupLocationConfig, 'blacklist'> {
  let normalizedValue = value;
  try {
    for (let depth = 0; depth < 2 && typeof normalizedValue === 'string'; depth++) {
      normalizedValue = JSON.parse(normalizedValue as string);
    }
  } catch {
    return {
      labelRules: {},
      textToRemove: [],
      keySuffixPrefixes: DEFAULT_KEY_SUFFIX_PREFIXES,
      keyPrefixOverrides: {},
    };
  }

  if (!normalizedValue || typeof normalizedValue !== 'object' || Array.isArray(normalizedValue)) {
    return {
      labelRules: {},
      textToRemove: [],
      keySuffixPrefixes: DEFAULT_KEY_SUFFIX_PREFIXES,
      keyPrefixOverrides: {},
    };
  }

  const config = normalizedValue as {
    labels?: unknown;
    remove_text?: unknown;
    prefixes?: unknown;
    key_prefix_overrides?: unknown;
  };

  const labels: Record<string, PickupLocationLabelRule> = Object.create(null);
  if (config.labels && typeof config.labels === 'object' && !Array.isArray(config.labels)) {
    for (const [key, rule] of Object.entries(config.labels)) {
      if (!rule || typeof rule !== 'object' || Array.isArray(rule)) continue;
      const { append, replace } = rule as { append?: unknown; replace?: unknown };
      labels[key] = {
        ...(typeof append === 'string' && append ? { append } : {}),
        ...(typeof replace === 'string' ? { replace } : {}),
      };
    }
  }

  const textToRemove = Array.isArray(config.remove_text)
    ? config.remove_text.filter((text): text is string => typeof text === 'string' && text.length > 0)
    : [];

  const keySuffixPrefixes = { ...DEFAULT_KEY_SUFFIX_PREFIXES, ...parsePrefixMap(config.prefixes) };
  const keyPrefixOverrides = parsePrefixMap(config.key_prefix_overrides);

  return {
    labelRules: labels,
    textToRemove,
    keySuffixPrefixes,
    keyPrefixOverrides,
  };
}

export function isBlacklisted(loc: PickupLocation, blacklist: string[]): boolean {
  return blacklist.includes(loc.key) || blacklist.includes(loc.value);
}

export function prefixForKey(key = '', config: PickupLocationConfig): string | undefined {
  const override = Object.entries(config.keyPrefixOverrides)
    .filter(([start]) => key.startsWith(start))
    .sort(([first], [second]) => second.length - first.length)[0];
  if (override) return override[1];

  for (const [suffix, prefix] of Object.entries(config.keySuffixPrefixes)) {
    if (key.endsWith(suffix)) return prefix;
  }

  return undefined;
}

export function withoutKnownPrefix(label: string, config: PickupLocationConfig): string {
  const prefixes = [
    ...Object.values(DEFAULT_KEY_SUFFIX_PREFIXES),
    ...Object.values(config.keySuffixPrefixes),
    ...Object.values(config.keyPrefixOverrides),
  ]
    .filter(prefix => prefix.length > 0)
    .sort((first, second) => second.length - first.length);

  const existingPrefix = prefixes.find(prefix => label.startsWith(prefix));
  return existingPrefix ? label.slice(existingPrefix.length) : label;
}

export function transformPickupLocation(loc: PickupLocation, config: PickupLocationConfig): PickupLocation {
  if (typeof loc.value !== 'string') return loc;

  const prefix = prefixForKey(loc.key, config);
  let label = prefix === undefined ? loc.value : withoutKnownPrefix(loc.value, config);
  const rule = config.labelRules[loc.key];

  if (rule?.replace !== undefined) label = rule.replace;
  if (rule?.append && !label.includes(rule.append)) label += rule.append;

  for (const text of config.textToRemove) label = label.split(text).join('');

  return { ...loc, value: `${prefix ?? ''}${label}` };
}

export function transformAlmaRequestLocations(json: any, config: PickupLocationConfig): any {
  if (!json) return json;

  const services = json?.['services-arr']?.services;
  if (!Array.isArray(services)) return json;

  let changed = false;
  const updatedServices = services.map((service: Record<string, unknown>) => {
    const groupsListMap = service?.['groups-list-map'];
    if (!Array.isArray(groupsListMap)) return service;

    let groupsChanged = false;
    const updatedGroups = groupsListMap.map((group: Record<string, unknown>) => {
      const pickupLocationList = group['pickupLocation'];
      if (!Array.isArray(pickupLocationList)) return group;

      let locationChanged = false;
      const pickupLocation = pickupLocationList
        .filter((loc: PickupLocation) => {
          if (isBlacklisted(loc, config.blacklist)) {
            locationChanged = true;
            return false;
          }
          return true;
        })
        .map((loc: PickupLocation) => {
          const transformed = transformPickupLocation(loc, config);
          if (JSON.stringify(transformed) !== JSON.stringify(loc)) {
            locationChanged = true;
          }
          return transformed;
        });

      if (!locationChanged) return group;

      groupsChanged = true;
      changed = true;
      return { ...group, ['pickupLocation']: pickupLocation };
    });

    if (!groupsChanged) return service;

    return { ...service, 'groups-list-map': updatedGroups };
  });

  if (!changed) return json;

  return { ...json, 'services-arr': { ...json['services-arr'], services: updatedServices } };
}
