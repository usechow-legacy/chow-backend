import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { AtGuard } from 'src/auth/guards';
import { CreatePaymentIntentDto } from './dto/create-payment-Intent.dto';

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

  @Post('payment-intent')
  @UseGuards(AtGuard)
  async createPaymentIntent(@Body() body: CreatePaymentIntentDto) {
    return this.paymentsService.createPaymentIntent(body.plan_id);
  }
}
