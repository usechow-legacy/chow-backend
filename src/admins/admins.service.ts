import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { isEmpty } from 'lodash';
import constants from '../constants';
import { DatabaseService } from '../database/database.service';
import { FindOneResponseDto, UpdateAdminDto } from './dto';
import { InvitesDto } from './dto/invites.dto';
import { generateOTP } from 'src/lib/utils';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class AdminsService {
  private readonly logger = new Logger(AdminsService.name);

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Sends an invite to a user.
   *
   * @param data Invite data
   * @returns Invite code, loops response
   */
  async invites(data: InvitesDto) {
    try {
      const code = generateOTP(6);
      const [alreadyExists] = await this.databaseService.connection('beta_invites').where({ email: data.email });

      if (alreadyExists) {
        if (!data.resend) {
          this.logger.error({ message: 'admins.service, invites', error: 'An invite already exists for this email.' });
          return new ConflictException('An invite already exists for this email.');
        }

        await this.databaseService.connection('beta_invites').update({ code }).where({ email: data.email });
      } else {
        await this.databaseService.connection('beta_invites').insert({
          email: data.email,
          code,
        });
      }

      const response = await this.mailService.sendTransactional(data.email, constants.mail.transactional.betaAccepted, {
        code,
        email: data.email,
      });

      return { code, loops: await response.json() };
    } catch (error) {
      this.logger.error({ message: 'admins.service, invites', error: error.message, stack: error.stack });
      return new InternalServerErrorException();
    }
  }

  /**
   * Returns an admin filtered by id.
   *
   * @param id Admin id
   * @returns Found admin
   */
  async findOne(id: number): Promise<FindOneResponseDto | null> {
    const data = await this.databaseService.connection(constants.database.tables.main.admins).where({ id });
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

    const foundAdmin = await this.databaseService.connection(constants.database.tables.main.admins).where({ id });

    if (isEmpty(foundAdmin)) {
      throw new NotFoundException();
    }

    await this.databaseService.connection(constants.database.tables.main.admins).delete().where({ id });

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
      .join(constants.database.tables.main.projects, 'project_admins.project_id', 'projects.id')
      .where({ admin_id: id })
      .select('projects.*');

    return projects;
  }
}
