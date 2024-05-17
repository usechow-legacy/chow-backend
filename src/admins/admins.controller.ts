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
  HttpStatus,
  Post,
} from '@nestjs/common';
import { isEmpty } from 'lodash';
import { CheckAbilities } from '../ability/abilities.decorator';
import { AdminsService } from './admins.service';
import { FindOneResponseDto, UpdateAdminDto } from './dto';
import { Admin } from './entities';
import { Action } from '../ability/ability.factory';
import { AtGuard } from 'src/auth/guards';
import { AdminsAuthorizationsGuard } from './guards';
import { InvitesDto } from './dto/invites.dto';
import { ChowGuard } from './guards/chow.guard';

@Controller('admins')
export class AdminsController {
  constructor(private adminsService: AdminsService) {}

  @Post('invites')
  @UseGuards(ChowGuard)
  async invites(@Body() dto: InvitesDto) {
    return this.adminsService.invites(dto);
  }

  /**
   * Returns user found by id.
   *
   * @param id User id
   * @returns Found user
   */
  @Get(':id')
  @UseGuards(AtGuard, AdminsAuthorizationsGuard)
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
  @UseGuards(AtGuard, AdminsAuthorizationsGuard)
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
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard, AdminsAuthorizationsGuard)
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
  @UseGuards(AtGuard, AdminsAuthorizationsGuard)
  @CheckAbilities({ action: Action.ReadAll, subject: Admin })
  findAllprojects(@Param('id') id: number) {
    return this.adminsService.findAllProjects(id);
  }
}
