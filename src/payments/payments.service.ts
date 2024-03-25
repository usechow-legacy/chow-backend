import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private stripe: Stripe;

  constructor(private readonly configService: ConfigService) {
    this.stripe = new Stripe(configService.get('payments.stripe.private'));
  }

  async getPlans() {
    try {
      const plans = await this.stripe.products.list({
        expand: ['data.default_price'],
      });

      return plans.data
        .map((plan) => ({
          id: plan.id,
          name: plan.name,
          price: (plan.default_price as Stripe.Price).unit_amount,
        }))
        .sort((a, b) => a.price - b.price);
    } catch (error) {
      this.logger.error(error.message);
      throw error;
    }
  }

  async getPlan(id: string) {
    try {
      const plan = await this.stripe.products.retrieve(id, {
        expand: ['default_price'],
      });

      return {
        id: plan.id,
        name: plan.name,
        price: (plan.default_price as Stripe.Price).unit_amount,
      };
    } catch (error) {
      this.logger.error(error.message);
      throw error;
    }
  }

  async createPaymentIntent(id: string) {
    try {
      const plan = await this.getPlan(id);
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: plan.price,
        currency: 'eur',
        automatic_payment_methods: {
          enabled: true,
        },
      });

      return {
        client_secret: paymentIntent.client_secret,
      };
    } catch (error) {
      this.logger.error(error.message);
      throw error;
    }
  }
}
