/* eslint-disable no-case-declarations */
import { BadRequestException, InternalServerErrorException, UnprocessableEntityException } from '@nestjs/common';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import FieldEntity, { Field } from 'src/lib/entities/field.entity';
import * as bcrypt from 'bcrypt';
import * as EmailValidator from 'email-validator';
import moment from 'moment';
import { PinoLogger } from 'nestjs-pino';
import { Knex } from 'knex';
import * as v from 'valibot';
import { Model } from 'src/lib/entities/model.entity';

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
  [FieldTypeEnum.MEDIA]: (config: FieldSchemaInput) => {
    let schema:
      | v.ArraySchema<v.NumberSchema<string>, string>
      | v.SchemaWithPipe<[v.ArraySchema<v.NumberSchema<string>, string>, v.MaxLengthAction<number[], 1, string>]>;

    if (config.multipleValues) {
      schema = v.array(
        v.number(`${config.name} must be a valid numeric array.`),
        `${config.name} must be a valid numeric array.`,
      );
    } else {
      schema = v.pipe(
        v.array(
          v.number(`${config.name} must be a valid numeric array.`),
          `${config.name} must be a valid numeric array.`,
        ),
        v.maxLength(1, `${config.name} must contain a single value.`),
      );
    }

    if (!config.required) {
      return v.optional(schema, []);
    }

    return v.pipe(schema, v.minLength(1, `${config.name} must contain at least one value.`));
  },
  [FieldTypeEnum.RELATION]: (config: FieldSchemaInput) => {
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

export const getContentValidator = (fields: Array<Field>) => {
  console.log(fields);
  let schema = v.object({});
  fields?.forEach((field) => {
    schema = v.object({
      ...schema.entries,
      [field.physicalName]: fieldSchemas[field.type]({
        name: field.logicalName,
        required: field.required,
        multipleValues: field.multipleValues,
      }),
    });
  });

  return schema;
};

export const validateAndFormatContent = async (model: Model, content: Record<string, unknown>) => {
  console.log(model);
  const validator = getContentValidator(model.fields);
  const parsed = v.safeParse(validator, content);

  if (!parsed.success) {
    throw new UnprocessableEntityException({
      message: 'Content validation error',
      response: v.flatten(parsed.issues).nested,
    });
  }

  return { content };
};
