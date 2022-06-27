import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ModelsService } from './models.service';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { JwtAuthGuard } from '../auth/jwtAuth.guard';

@Controller('models/:project_id')
export class ModelsController {
  constructor(private readonly modelService: ModelsService) {}

  @Post()
  create(@Param() params, @Body() createModelDto: CreateModelDto) {
    const { project_id } = params;

    return this.modelService.create(
      Number.parseInt(project_id),
      createModelDto,
    );
  }

  // @UseGuards(JwtAuthGuard)
  @Get()
  findAll(@Param() params) {
    const { project_id }: { project_id: string } = params;

    return this.modelService.findAll(Number.parseInt(project_id));
  }

  @Get(':physical_name')
  findOne(@Param() params) {
    const {
      project_id,
      physical_name,
    }: { project_id: string; physical_name: string } = params;
    return this.modelService.findOne(
      Number.parseInt(project_id),
      physical_name,
    );
  }

  @Patch(':physicName')
  update(
    @Param('physicName') physicName: string,
    @Body() updateModelDto: UpdateModelDto,
  ) {
    return this.modelService.update(physicName, updateModelDto);
  }

  @Delete(':physical_name')
  remove(@Param() params) {
    const {
      project_id,
      physical_name,
    }: { project_id: string; physical_name: string } = params;

    return this.modelService.remove(Number.parseInt(project_id), physical_name);
  }
}
