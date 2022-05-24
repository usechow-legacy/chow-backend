import { ForbiddenError } from '@casl/ability';
import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { AbilityFactory, Action } from 'src/ability/ability.factory';
import { AdminService } from './admin.service';
import { FindOneResponseDto } from './dto/findOne.response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { Admin } from './entities/admin.entity';

@Controller('admins')
export class AdminController {
  constructor(
    private adminService: AdminService,
    private abilityFactory: AbilityFactory,
  ) {}

  @Get()
  findAll() {
    return this.adminService.findAll();
  }

  /**
   * Returns user found by id.
   *
   * @param id User id
   * @returns Found user
   */
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<FindOneResponseDto> {
    const ability = this.abilityFactory.defineAbility({});
    const isAllowed = ability.can(Action.Read, Admin);

    if (!isAllowed) {
      throw new ForbiddenException();
    }

    const admin = await this.adminService.findOne(+id);
    if (!admin) {
      throw new NotFoundException();
    }

    return admin;
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAdminDto: UpdateAdminDto) {
    const ability = this.abilityFactory.defineAbility({});

    try {
      ForbiddenError.from(ability).throwUnlessCan(Action.Update, Admin);

      return this.adminService.update(+id, updateAdminDto);
    } catch (error) {
      if (error instanceof ForbiddenError) {
        throw new ForbiddenException();
      }

      throw error;
    }
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adminService.remove(+id);
  }
}
