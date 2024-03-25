import { Controller, Get, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { AtGuard } from 'src/auth/guards';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('plans')
  @UseGuards(AtGuard)
  async getPlans() {
    return this.paymentsService.getPlans();
  }

  // @Post('payment-intent')
  // async createPaymentIntent() {
  //   return this.paymentsService.createPaymentIntent();
  // }
}
