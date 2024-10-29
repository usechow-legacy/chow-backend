/* eslint-disable no-case-declarations */
import { UnprocessableEntityException } from '@nestjs/common';
import { Knex } from 'knex';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import { Entity } from 'src/entities/entities/entity.entity';
import { Field } from 'src/fields/entities/field.entity';
import { Relation } from 'src/lib/entities/field.entity';
import RelationEnum from 'src/lib/types/relation.enum';
import * as v from 'valibot';

type FieldSchemaInput = {
  name: string;
  required: boolean;
  multipleValues?: boolean;
  relation?: Relation;
};

export const fieldSchemas = {
  [FieldTypeEnum.TEXT]: (config: FieldSchemaInput) => {
    const schema = v.pipe(
      v.string(`${config.name} must be a valid string.`),
      v.nonEmpty(`${config.name} cannot be empty.`),
      v.trim(),
    );
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.UUID]: (config: FieldSchemaInput) => {
    const schema = v.pipe(
      v.string(`${config.name} must be a valid string.`),
      v.trim(),
      v.nonEmpty(`${config.name} cannot be empty.`),
      v.regex(/^(?!-)((?:[a-z0-9]+-?)+)(?<!-)$/),
    );
    if (!config.required) {
      return v.union([v.literal(''), schema]);
    }

    return schema;
  },
  [FieldTypeEnum.FORMATTED_TEXT]: (config: FieldSchemaInput) => {
    const schema = v.any();
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.EMAIL]: (config: FieldSchemaInput) => {
    const schema = v.pipe(
      v.string(`${config.name} must be a valid email address.`),
      v.email(`${config.name} must be a valid email address.`),
      v.trim(),
    );
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.NUMBER]: (config: FieldSchemaInput) => {
    const schema = v.number(`${config.name} must be a valid number.`);
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.DECIMAL_NUMBER]: (config: FieldSchemaInput) => {
    const schema = v.number(`${config.name} must be a valid number.`);
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.DATE]: (config: FieldSchemaInput) => {
    const schema = v.pipe(
      v.string(`${config.name} must be a valid date.`),
      v.transform((input) => new Date(input)),
      v.date(`${config.name} must be a valid date.`),
    );

    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.HIDDEN_TEXT]: (config: FieldSchemaInput) => {
    const schema = v.pipe(
      v.string(`${config.name} must be a valid string.`),
      v.nonEmpty(`${config.name} cannot be empty.`),
      v.trim(),
    );
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.MEDIA]: (config: FieldSchemaInput, project: string, connection: Knex) => {
    if (config.multipleValues) {
      const schema = v.pipeAsync(
        v.array(
          v.number(`${config.name} must be a valid numeric array.`),
          `${config.name} must be a valid numeric array.`,
        ),
        v.excludes(0, 'Selected ID cannot contain 0.'),
        v.checkAsync(async (value) => {
          if (!value || !Array.isArray(value) || value.length === 0) {
            return true;
          }
          const found = await connection.withSchema(project).from('media').whereIn('id', value);

          return found.length === value.length;
        }, 'Selected media IDs must exist.'),
      );
      if (!config.required) {
        return v.optionalAsync(schema, []);
      }

      return v.pipeAsync(schema, v.minLength(1, `${config.name} must contain at least one value.`));
    }

    const schema = v.pipeAsync(
      v.array(
        v.number(`${config.name} must be a valid numeric array.`),
        `${config.name} must be a valid numeric array.`,
      ),
      v.excludes(0, 'Selected ID cannot contain 0.'),
      v.maxLength(1, `${config.name} must contain a single value.`),
      v.checkAsync(async (value) => {
        if (!value[0]) {
          return true;
        }
        const found = await connection.withSchema(project).from('media').whereIn('id', value);
        return found.length === value.length;
      }, 'Selected media IDs must exist.'),
    );

    if (!config.required) {
      return v.optionalAsync(schema, []);
    }

    return v.pipeAsync(schema, v.minLength(1, `${config.name} must contain at least one value.`));
  },
  [FieldTypeEnum.RELATION]: (config: FieldSchemaInput, project: string, connection: Knex) => {
    if (config.relation.relationType === RelationEnum.ONE_TO_ONE) {
      const schema = v.pipeAsync(
        v.array(
          v.number(`${config.name} must be a valid numeric array.`),
          `${config.name} must be a valid numeric array.`,
        ),
        v.excludes(0, 'Selected ID cannot contain 0.'),
        v.maxLength(1, `${config.name} must contain a single value.`),
        v.checkAsync(async (value) => {
          if (!value[0]) {
            return true;
          }
          const found = await connection
            .withSchema(project)
            .from(`m_${config.relation.destinationModel}`)
            .where({ id: value[0] })
            .first();
          return !!found;
        }, `${config.name} selected ID not found in ${config.relation.destinationModel}.`),
      );
      if (!config.required) {
        return v.optionalAsync(schema, []);
      }

      return v.pipeAsync(schema, v.minLength(1, `${config.name} must contain at least one value.`));
    }

    if (config.relation.relationType === RelationEnum.ONE_TO_MANY) {
      const schema = v.pipeAsync(
        v.array(
          v.number(`${config.name} must be a valid numeric array.`),
          `${config.name} must be a valid numeric array.`,
        ),
        v.excludes(0, 'Selected ID cannot contain 0.'),
        v.maxLength(1, `${config.name} must contain a single value.`),
        v.checkAsync(async (value) => {
          if (!value[0]) {
            return true;
          }
          const found = await connection
            .withSchema(project)
            .from(`m_${config.relation.destinationModel}`)
            .where({ id: value[0] })
            .first();
          return !!found;
        }, `${config.name} selected ID not found in ${config.relation.destinationModel}.`),
      );
      if (!config.required) {
        return v.optionalAsync(schema, []);
      }

      return v.pipeAsync(schema, v.minLength(1, `${config.name} must contain at least one value.`));
    }

    if (config.relation.relationType === RelationEnum.MANY_TO_MANY) {
      const schema = v.pipeAsync(
        v.array(
          v.number(`${config.name} must be a valid numeric array.`),
          `${config.name} must be a valid numeric array.`,
        ),
        v.excludes(0, 'Selected ID cannot contain 0.'),
        v.checkAsync(async (value) => {
          if (!value || !Array.isArray(value) || value.length === 0) {
            return true;
          }
          const found = await connection
            .withSchema(project)
            .from(`m_${config.relation.destinationModel}`)
            .whereIn('id', value);

          return found.length === value.length;
        }, `${config.name} selected ID not found in ${config.relation.destinationModel}.`),
      );
      if (!config.required) {
        return v.optionalAsync(schema, []);
      }

      return v.pipeAsync(schema, v.minLength(1, `${config.name} must contain at least one value.`));
    }

    const schema = v.array(
      v.number(`${config.name} must be a valid numeric array.`),
      `${config.name} must be a valid numeric array.`,
    );
    if (!config.required) {
      return v.optional(schema, []);
    }

    return schema;
  },
  [FieldTypeEnum.BOOLEAN]: (config: FieldSchemaInput) => {
    const schema = v.boolean(`${config.name} must be a valid boolean value.`);
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
};

export const getContentValidator = (project: string, fields: Array<Field>, connection: Knex) => {
  let schema = v.objectAsync({});
  fields?.forEach((field) => {
    schema = v.objectAsync({
      ...schema.entries,
      [field.physicalName]: fieldSchemas[field.type](
        {
          name: field.logicalName,
          required: field.required,
          multipleValues: field.multipleValues,
          // relation: field.relation,
        },
        project,
        connection,
      ),
    });
  });

  return schema;
};

export const getUpdateContentValidator = ({
  connection,
  project,
  fields,
  content,
}: {
  connection: Knex;
  project: string;
  fields: Array<Field>;
  content: Record<string, unknown>;
}) => {
  let schema = v.objectAsync({});
  fields
    .filter((field) => field.physicalName in content)
    .forEach((field) => {
      schema = v.objectAsync({
        ...schema.entries,
        [field.physicalName]: fieldSchemas[field.type](
          {
            name: field.logicalName,
            required: field.required,
            multipleValues: field.multipleValues,
            // relation: field.relation,
          },
          project,
          connection,
        ),
      });
    });

  return schema;
};

export const validateAndFormatContent = async (
  project: string,
  entity: Entity,
  content: Record<string, unknown>,
  connection: Knex,
  isUpdate: boolean = false,
) => {
  const validator = isUpdate
    ? getUpdateContentValidator({ connection, project, fields: entity.fields || [], content })
    : getContentValidator(project, entity.fields, connection);
  const parsed = await v.safeParseAsync(validator, content);

  if (!parsed.success) {
    throw new UnprocessableEntityException({
      message: 'Content validation error',
      response: v.flatten(parsed.issues).nested,
    });
  }

  const fields = {};
  const relations = {};

  entity.fields.forEach((field) => {
    if (field.type === FieldTypeEnum.RELATION) {
      relations[field.physicalName] = parsed.output[field.physicalName];
    } else {
      fields[field.physicalName] = parsed.output[field.physicalName];
    }
  });

  return { fields, relations };
};
