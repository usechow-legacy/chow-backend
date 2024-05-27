import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import type { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('plans')
  @UseGuards(AtGuard)
  async getPlans() {
    return this.paymentsService.getPlans();
  }

  @Get('plans/:id')
  @UseGuards(AtGuard)
  async getPlan(@Param('id') id: string) {
    return this.paymentsService.getPlan(id);
  }

  @Get('portal/:project')
  @UseGuards(AtGuard)
  async getCustomerPortal(@Param('project') project: string) {
    return this.paymentsService.getCustomerPortal(project);
  }
}
