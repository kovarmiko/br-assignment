export type EventPropertyType = 'string' | 'number';

export type EventPropertyDefinition = Readonly<{
  property: string;
  type: EventPropertyType;
}>;

export type EventDefinition = Readonly<{
  type: string;
  properties: readonly EventPropertyDefinition[];
}>;

export type EventSchemaResponse = Readonly<{
  events: readonly EventDefinition[];
}>;

