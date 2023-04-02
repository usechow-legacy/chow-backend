import { NotFoundException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common/exceptions/bad-request.exception';
import { Knex } from 'knex';
import constants from 'src/constants';
import { getFieldTypeById } from 'src/constants/fieldTypes';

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
};
