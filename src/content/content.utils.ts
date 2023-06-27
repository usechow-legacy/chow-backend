import { NotFoundException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common/exceptions/bad-request.exception';
import { Knex } from 'knex';
import constants from 'src/constants';
import { getFieldTypeById } from 'src/constants/fieldTypes';
import * as EmailValidator from 'email-validator';
import * as moment from 'moment';

export const validateMediaFieldIds = async (
  projectDatabase: Knex,
  modelFieldDetails,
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
      `field '${modelFieldDetails.physical_name}' must contain a numeric array`,
    ]);

  if (mediaIds.length !== new Set(mediaIds).size)
    throw new BadRequestException([
      `field '${modelFieldDetails.physical_name}' must contain an array with unique numbers`,
    ]);

  if (!modelFieldDetails.multiple_values && mediaIds.length > 1)
    throw new BadRequestException([
      `field '${modelFieldDetails.physical_name}' does not accept multiple values`,
    ]);

  const existingMedia = await projectDatabase(
    constants.database.tables.tenant.media,
  ).whereIn('id', mediaIds);

  if (existingMedia.length !== mediaIds.length)
    throw new NotFoundException([
      `field '${modelFieldDetails.physical_name}' must contain only existing media ids`,
    ]);
};

export const validateContentDtoField = (modelField, fieldValue) => {
  const fieldType = getFieldTypeById(+modelField.type);

  if (typeof fieldValue !== fieldType.jsVarType)
    throw new BadRequestException([
      `${modelField.physical_name} data-type must be '${
        fieldType.jsVarType
      }', not '${typeof fieldValue}'`,
    ]);

  switch (fieldType.id) {
    case 1:
      try {
        JSON.parse(fieldValue);
      } catch (e) {
        console.log(e);

        throw new BadRequestException([
          `'${modelField.physical_name}' value must be a JSON string`,
        ]);
      }
      break;

    case 2:
      if (!EmailValidator.validate(fieldValue))
        throw new BadRequestException([
          `'${modelField.physical_name}' value must be a email string`,
        ]);
      break;

    case 4:
      if (!Number.isInteger(fieldValue))
        throw new BadRequestException([
          `'${modelField.physical_name}' value must be a INTEGER number`,
        ]);
      break;

    case 5:
      if (!moment(fieldValue, 'YYYY-MM-DD', true).isValid())
        throw new BadRequestException([
          `'${modelField.physical_name}' value must be a valid YYYY-MM-DD date.`,
        ]);
      break;

    default:
      break;
  }
};
