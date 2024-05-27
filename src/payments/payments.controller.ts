import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { PaymentsService } from './payments.service';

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

  @Post('meters')
  @UseGuards(AtGuard)
  async updateMeter(
    @Body('customer') customer: string,
    @Body('meter') meter: string,
    @Body('quantity') quantity: number,
  ) {
    return this.paymentsService.updateMeter(customer, meter, quantity);
  }
}
