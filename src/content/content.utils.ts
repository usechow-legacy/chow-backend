import { NotFoundException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common/exceptions/bad-request.exception';
import { Knex } from 'knex';
import constants from 'src/constants';
import { FieldTypeEnum, getFieldTypeById } from 'src/constants/fieldTypes';
import * as EmailValidator from 'email-validator';
import * as moment from 'moment';
import { ModelFieldType } from 'src/models/entities';

export const validateMediaFieldIds = async (
  projectDatabase: Knex.QueryBuilder,
  modelFieldDetails: ModelFieldType,
  mediaIds,
) => {
  if (
    !Array.isArray(mediaIds) ||
    !mediaIds.length ||
    !mediaIds.every((element) => {
      return typeof element === 'number';
    })
  )
    throw new BadRequestException([
      `field '${modelFieldDetails.physicalName}' must contain a numeric array`,
    ]);

  if (mediaIds.length !== new Set(mediaIds).size)
    throw new BadRequestException([
      `field '${modelFieldDetails.physicalName}' must contain an array with unique numbers`,
    ]);

  if (!modelFieldDetails.multiple && mediaIds.length > 1)
    throw new BadRequestException([
      `field '${modelFieldDetails.physicalName}' does not accept multiple values`,
    ]);

  const existingMedia = await projectDatabase
    .from(constants.database.tables.tenant.media)
    .whereIn('id', mediaIds);

  if (existingMedia.length !== mediaIds.length)
    throw new NotFoundException([
      `field '${modelFieldDetails.physicalName}' must contain only existing media ids`,
    ]);
};

export const validateContentDtoField = (
  modelField: ModelFieldType,
  fieldValue: unknown,
) => {
  const fieldType = getFieldTypeById(+modelField.typeId);

  if (typeof fieldValue !== fieldType.jsVarType)
    throw new BadRequestException([
      `${modelField.physicalName} data-type must be '${
        fieldType.jsVarType
      }', not '${typeof fieldValue}'`,
    ]);

  switch (fieldType.id) {
    case FieldTypeEnum.FORMATTED_TEXT:
      try {
        JSON.parse(fieldValue as string);
      } catch (e) {
        console.log(e);

        throw new BadRequestException([
          `'${modelField.physicalName}' value must be a JSON string`,
        ]);
      }
      break;

    case FieldTypeEnum.EMAIL:
      if (!EmailValidator.validate(fieldValue as string))
        throw new BadRequestException([
          `'${modelField.physicalName}' value must be a email string`,
        ]);
      break;

    case FieldTypeEnum.NUMBER:
      if (!Number.isInteger(fieldValue))
        throw new BadRequestException([
          `'${modelField.physicalName}' value must be a INTEGER number`,
        ]);
      break;

    case FieldTypeEnum.DATE:
      if (!moment(fieldValue, 'YYYY-MM-DD', true).isValid())
        throw new BadRequestException([
          `'${modelField.physicalName}' value must be a valid YYYY-MM-DD date.`,
        ]);
      break;

    default:
      break;
  }
};
