import { EntityTypes } from 'src/common/types';

export type Entity = {
  id: number;
  logicalName: string;
  physicalName: string;
  description: string | null;
  section: number | null;
  entityType: EntityTypes;
  createdAt: string;
  updatedAt: string;
};

export type EntityRaw = {
  id: number;
  logical_name: string;
  physical_name: string;
  description: string | null;
  section: number | null;
  entity_type: EntityTypes;
  created_at: string;
  updated_at: string;
};

export class EntityClass {
  static fromJson(entity: EntityRaw): Entity {
    return {
      id: entity.id,
      logicalName: entity.logical_name,
      physicalName: entity.physical_name,
      description: entity.description,
      section: entity.section,
      entityType: entity.entity_type,
      createdAt: entity.created_at,
      updatedAt: entity.updated_at,
    };
  }

  static toJson(entity: Entity): EntityRaw {
    return {
      id: entity.id,
      logical_name: entity.logicalName,
      physical_name: entity.physicalName,
      description: entity.description,
      section: entity.section,
      entity_type: entity.entityType,
      created_at: entity.createdAt,
      updated_at: entity.updatedAt,
    };
  }
}

export const getTableName = (name: string, entityType: EntityTypes) => {
  if (entityType === 'models') {
    return `m_${name}`;
  }

  return `p_${name}`;
};
