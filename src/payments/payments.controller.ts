import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { AtGuard } from 'src/auth/guards';
import { CreateSubscription } from './dto/create-susbscription.dto';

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

  @Post('subscription')
  @UseGuards(AtGuard)
  async createSubscription(@Body() body: CreateSubscription) {
    return this.paymentsService.createSubscription(body.project_physical_name, body.price_id, body.email);
  }
}
