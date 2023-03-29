import { NotFoundException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common/exceptions/bad-request.exception';
import { Knex } from 'knex';
import constants from 'src/constants';

export const validateMediaFieldIds = async (
  projectDatabase: Knex,
  fieldPhysicalName,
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
      `field '${fieldPhysicalName}' must contain a numeric array`,
    ]);

  if (mediaIds.length !== new Set(mediaIds).size)
    throw new BadRequestException([
      `field '${fieldPhysicalName}' must contain an array with unique numbers`,
    ]);

  const existingMedia = await projectDatabase(
    constants.database.tables.tenant.media,
  ).whereIn('id', mediaIds);

  if (existingMedia.length !== mediaIds.length)
    throw new NotFoundException([
      `field '${fieldPhysicalName}' must contain only existing media ids`,
    ]);
};
