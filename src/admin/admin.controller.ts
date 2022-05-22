import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  NotFoundException,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { FindOneResponseDto } from './dto/findOne.response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';

@Controller('admins')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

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
    const admin = await this.adminService.findOne(+id);
    if (!admin) {
      throw new NotFoundException();
    }

    return {
      id: admin.id,
      firstname: admin.firstname,
      lastname: admin.lastname,
      username: admin.username,
      email: admin.email,
    };
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAdminDto: UpdateAdminDto) {
    return this.adminService.update(+id, updateAdminDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adminService.remove(+id);
  }
}
