/* eslint-disable no-case-declarations */
import { BadRequestException, InternalServerErrorException, UnprocessableEntityException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as EmailValidator from 'email-validator';
import { Knex } from 'knex';
import moment from 'moment';
import { PinoLogger } from 'nestjs-pino';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import FieldEntity, { Field, Relation } from 'src/lib/entities/field.entity';
import { Model } from 'src/lib/entities/model.entity';
import RelationEnum from 'src/lib/types/relation.enum';
import * as v from 'valibot';

export const validateInput = async (
  fields: Array<FieldEntity>,
  content: Record<string, unknown>,
  connection: Knex,
  projectPhysicalName: string,
  logger: PinoLogger,
) => {
  const data = { fields: {}, relations: [] };

  for await (const field of fields) {
    const currentValue = content[field.physicalName];
    if (field.required && !currentValue) {
      throw new BadRequestException([`field '${field.physicalName}' is required`]);
    }

    switch (field.type) {
      case FieldTypeEnum.TEXT:
        if (typeof currentValue !== 'string') {
          throw new BadRequestException([
            `field '${field.physicalName}' must be a string, not '${typeof currentValue}'`,
          ]);
        }

        data.fields[field.physicalName] = currentValue;
        break;

      case FieldTypeEnum.HIDDEN_TEXT:
        if (typeof currentValue !== 'string') {
          throw new BadRequestException([
            `field '${field.physicalName}' must be a string, not '${typeof currentValue}'`,
          ]);
        }

        try {
          const hash = await bcrypt.hash(currentValue, 12);
          data.fields[field.physicalName] = hash;
        } catch (error) {
          logger.error({
            context: 'content.service, validateInput',
            message: 'Error while hashing text content',
            data: {
              error: error.message,
              stack: error.stack,
            },
          });
          throw new InternalServerErrorException('Error during text hashing');
        }
        break;

      case FieldTypeEnum.FORMATTED_TEXT:
        try {
          JSON.parse(currentValue as string);
          data.fields[field.physicalName] = currentValue;
        } catch (error) {
          logger.error({
            context: 'content.service, validateInput',
            message: 'Error while parsing formatted text',
            data: {
              error: error.message,
              stack: error.stack,
            },
          });
          throw new BadRequestException([`'${field.physicalName}' value must be a JSON`]);
        }
        break;

      case FieldTypeEnum.EMAIL:
        if (!EmailValidator.validate(currentValue as string))
          throw new BadRequestException([`'${field.physicalName}' value must be a email string`]);

        data.fields[field.physicalName] = currentValue;
        break;

      case FieldTypeEnum.NUMBER:
        if (!Number.isInteger(currentValue))
          throw new BadRequestException([`'${field.physicalName}' value must be a INTEGER number`]);

        data.fields[field.physicalName] = currentValue;
        break;

      case FieldTypeEnum.DECIMAL_NUMBER:
        if (!Number.isFinite(currentValue))
          throw new BadRequestException([`'${field.physicalName}' value must be a finite number`]);

        data.fields[field.physicalName] = currentValue;
        break;

      case FieldTypeEnum.BOOLEAN:
        if (typeof currentValue !== 'boolean')
          throw new BadRequestException([
            `field '${field.physicalName}' must be a boolean, not '${typeof currentValue}'`,
          ]);

        data.fields[field.physicalName] = currentValue;
        break;

      case FieldTypeEnum.DATE:
        if (!moment(currentValue, 'YYYY-MM-DD', true).isValid())
          throw new BadRequestException([`'${field.physicalName}' value must be a valid YYYY-MM-DD date`]);

        data.fields[field.physicalName] = currentValue;
        break;

      case FieldTypeEnum.MEDIA:
        if (!Array.isArray(currentValue) || !currentValue.every((element) => typeof element === 'number'))
          throw new BadRequestException([`field '${field.physicalName}' must contain a numeric array`]);

        if (currentValue.length !== new Set(currentValue).size)
          throw new BadRequestException([`field '${field.physicalName}' must contain an array with unique numbers`]);

        if (!field.multipleValues && currentValue.length > 1)
          throw new BadRequestException([`field '${field.physicalName}' must contain a single value`]);

        data.fields[field.physicalName] = currentValue;
        break;

      case FieldTypeEnum.RELATION:
        if (!field.relation) throw new BadRequestException([`field '${field.physicalName}' has no related entity`]);

        if (!Array.isArray(currentValue) || !currentValue.every((element) => typeof element === 'number'))
          throw new BadRequestException([`field '${field.physicalName}' must contain a numeric array`]);

        if (currentValue.length !== new Set(currentValue).size)
          throw new BadRequestException([`field '${field.physicalName}' must contain an array with unique numbers`]);

        if (field.relation.relationType === '1x1' && currentValue.length > 1)
          throw new BadRequestException([`field '${field.physicalName}' must contain a single value`]);

        const [relation] = await connection
          .withSchema(projectPhysicalName)
          .from('relations')
          .where({ field: field.physicalName });

        data.relations = [
          ...data.relations,
          ...currentValue.map((id) => ({
            field: field.physicalName,
            table: relation.relation_table,
            source: relation.source_model,
            destination: relation.destination_model,
            value: id,
          })),
        ];

        break;

      default:
        throw new Error(`Unknown field type: ${field.type}`);
    }
  }

  return data;
};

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
      v.trim(),
      v.nonEmpty(`${config.name} cannot be empty.`),
    );
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.FORMATTED_TEXT]: (config: FieldSchemaInput) => {
    const schema = v.pipe(v.any(), v.trim(), v.nonEmpty(`${config.name} cannot be empty.`));
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.EMAIL]: (config: FieldSchemaInput) => {
    const schema = v.pipe(
      v.string(`${config.name} must be a valid email address.`),
      v.trim(),
      v.email(`${config.name} must be a valid email address.`),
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
    const schema = v.date(`${config.name} must be a valid date.`);
    if (!config.required) {
      return v.optional(schema, null);
    }

    return schema;
  },
  [FieldTypeEnum.HIDDEN_TEXT]: (config: FieldSchemaInput) => {
    const schema = v.pipe(
      v.string(`${config.name} must be a valid string.`),
      v.trim(),
      v.nonEmpty(`${config.name} cannot be empty.`),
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
          relation: field.relation,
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
  model: Model,
  content: Record<string, unknown>,
  connection: Knex,
) => {
  const validator = getContentValidator(project, model.fields, connection);
  const parsed = await v.safeParseAsync(validator, content);

  if (!parsed.success) {
    throw new UnprocessableEntityException({
      message: 'Content validation error',
      response: v.flatten(parsed.issues).nested,
    });
  }

  const fields = {};
  const relations = {};

  model.fields.forEach((field) => {
    if (field.type === FieldTypeEnum.RELATION) {
      relations[field.physicalName] = parsed.output[field.physicalName];
    } else {
      fields[field.physicalName] = parsed.output[field.physicalName];
    }
  });

  return { fields, relations };
};
