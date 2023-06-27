import { ConflictException } from '@nestjs/common';
import { Knex } from 'knex';
import constants from 'src/constants';
import { getFieldTypeById } from 'src/constants/fieldTypes';
import {
  Page,
  PageType,
  PageJsonType,
  PageField,
  PageFieldType,
  PageFieldJsonType,
} from './entities';

export const checkIfPageExists: (
  connection: Knex,
  pagePhysicalName: string,
) => Promise<boolean> = async (connection, pagePhysicalName) => {
  const [alreadyExists] = await connection(
    constants.database.tables.tenant.pages,
  )
    .select('*')
    .where({ physical_name: pagePhysicalName });

  return alreadyExists ? true : false;
};

export const insertPage: (
  connection: Knex,
  model: PageType,
) => Promise<Page> = async (connection, page) => {
  const [inserted]: PageJsonType[] = await connection(
    constants.database.tables.tenant.pages,
  )
    .insert({
      logical_name: page.logicalName,
      physical_name: page.physicalName,
      description: page.description,
      section_id: page.sectionId,
    })
    .returning('*');

  if (!inserted) {
    throw new Error('Error inserting page');
  }

  return Page.fromJson(inserted);
};
