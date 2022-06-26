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

@Controller('models')
export class ModelsController {
  constructor(private readonly modelService: ModelsService) {}

  @Post()
  create(@Body() createModelDto: CreateModelDto) {
    return this.modelService.create(createModelDto);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  findAll() {
    return this.modelService.findAll();
  }

  @Get(':physicName')
  findOne(@Param('physicName') physicName: string) {
    return this.modelService.findOne(physicName);
  }

  @Patch(':physicName')
  update(
    @Param('physicName') physicName: string,
    @Body() updateModelDto: UpdateModelDto,
  ) {
    return this.modelService.update(physicName, updateModelDto);
  }

  @Delete(':physicName')
  remove(@Param('physicName') physicName: string) {
    return this.modelService.remove(physicName);
  }
}
