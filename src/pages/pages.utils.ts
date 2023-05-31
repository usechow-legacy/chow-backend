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

export const createPageTable = async (connection: Knex, page: PageType) => {
  try {
    await connection.schema.createTable(`p_${page.physicalName}`, (table) => {
      table.increments('id');
      table.timestamps(false, true);
    });
  } catch (error) {
    throw new Error("Error creating page's table");
  }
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

export const insertField: (
  connection: Knex,
  model: Page,
  field: PageFieldType,
) => Promise<PageFieldType> = async (connection, page, field) => {
  // Check if field already exists
  const [foundField] = await connection(
    constants.database.tables.tenant.page_fields,
  ).where({
    physical_name: field.physicalName,
    page_id: page.id,
  });
  if (foundField) {
    throw new ConflictException('Field already exists');
  }

  try {
    // Adds field to page table
    await connection.schema.alterTable(page.physicalName, (table) => {
      table[getFieldTypeById(field.typeId).physicalName](
        field.physicalName,
      ).nullable(!field.required);
    });

    // Adds field to page_fields table
    const [inserted]: PageFieldJsonType[] = await connection(
      constants.database.tables.tenant.page_fields,
    )
      .insert({
        page_id: page.id,
        logical_name: field.logicalName,
        physical_name: field.physicalName,
        type_id: field.typeId,
        required: field.required,
      })
      .returning('*');

    return PageField.fromJson(inserted);
  } catch (error) {
    console.log({ error });
    throw new Error('Error inserting field');
  }
};
