import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  NotFoundException,
  UseGuards,
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
import { isEmpty } from 'lodash';
import { CheckAbilities } from '../ability/abilities.decorator';
import AdminsAuthorizationsGuard from './admins.authorization.guard';
import { JwtAuthGuard } from '../auth/jwtAuth.guard';
import { AdminsService } from './admins.service';
import { FindOneResponseDto } from './dto/findOne.response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { Admin } from './entities/admin.entity';
import { Action } from '../ability/ability.factory';

@Controller('admins')
export class AdminsController {
  constructor(private adminsService: AdminsService) {}

  /**
   * Returns user found by id.
   *
   * @param id User id
   * @returns Found user
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, AdminsAuthorizationsGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Admin })
  async findOne(@Param('id') id: string): Promise<FindOneResponseDto> {
    const admin = await this.adminsService.findOne(+id);
    if (!admin) {
      throw new NotFoundException();
    }

    return admin;
  }

  /**
   * Handles the update of an admin.
   *
   * @param id Admin id
   * @param updateAdminDto Update data
   * @returns Updated admin
   */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminsAuthorizationsGuard)
  @CheckAbilities({ action: Action.Update, subject: Admin })
  update(@Param('id') id: number, @Body() updateAdminDto: UpdateAdminDto) {
    if (isEmpty(updateAdminDto)) {
      throw new BadRequestException();
    }

    return this.adminsService.update(id, updateAdminDto);
  }

  /**
   * Handles the delete of an admin.
   *
   * @param id Admin id
   * @returns No content
   */
  @Delete(':id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, AdminsAuthorizationsGuard)
  @CheckAbilities({ action: Action.Update, subject: Admin })
  remove(@Param('id') id: string) {
    return this.adminsService.remove(+id);
  }

  /**
   * Finds admins projects.
   *
   * @param id Admin id
   * @returns Admins projects
   */
  @Get(':id/projects')
  @UseGuards(JwtAuthGuard, AdminsAuthorizationsGuard)
  @CheckAbilities({ action: Action.ReadAll, subject: Admin })
  findAllprojects(@Param('id') id: number) {
    return this.adminsService.findAllProjects(id);
  }
}
