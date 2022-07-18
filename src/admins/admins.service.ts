import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isEmpty } from 'lodash';
import constants from '../constants';
import { DatabaseService } from '../database/database.service';
import { FindOneResponseDto } from './dto/findOne.response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';

@Injectable()
export class AdminsService {
  constructor(private readonly databaseService: DatabaseService) {}

  /**
   * Returns an admin filtered by id.
   *
   * @param id Admin id
   * @returns Found admin
   */
  async findOne(id: number): Promise<FindOneResponseDto | null> {
    const data = await this.databaseService
      .connection(constants.database.tables.main.admins)
      .where({ id });
    const admin = data[0];

    if (!admin) {
      throw new NotFoundException();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { hash, ...response } = admin;

    return response;
  }

  /**
   * Updates an admin.
   *
   * @param id Admin id
   * @param updateAdminDto Update data
   * @returns Updated admin
   */
  async update(id: number, updateAdminDto: UpdateAdminDto) {
    const updatedAdmin = await this.databaseService
      .connection(constants.database.tables.main.admins)
      .where({ id })
      .update(updateAdminDto)
      .returning(['id', 'firstname', 'lastname', 'username', 'email']);

    return updatedAdmin[0];
  }

  /**
   * Deletes an admin
   *
   * @param id Admin id
   * @returns No content
   */
  async remove(id: number) {
    const projects = await this.databaseService
      .connection(constants.database.tables.main.project_admins)
      .where({ admin_id: id });

    if (!isEmpty(projects)) {
      throw new BadRequestException();
    }

    const foundAdmin = await this.databaseService
      .connection(constants.database.tables.main.admins)
      .where({ id });

    if (isEmpty(foundAdmin)) {
      throw new NotFoundException();
    }

    await this.databaseService
      .connection(constants.database.tables.main.admins)
      .delete()
      .where({ id });

    return;
  }

  /**
   * Finds an admins projects.
   *
   * @param id Admin id
   * @returns Admins projects
   */
  async findAllProjects(id: number) {
    const projects = await this.databaseService
      .connection(constants.database.tables.main.project_admins)
      .join(
        constants.database.tables.main.projects,
        'project_admins.project_id',
        'projects.id',
      )
      .where({ admin_id: id })
      .select('projects.*');

    return projects;
  }
}
