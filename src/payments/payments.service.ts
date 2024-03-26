import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProjectsService } from 'src/projects/projects.service';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private stripe: Stripe;

  constructor(
    private readonly configService: ConfigService,
    private readonly projectService: ProjectsService,
  ) {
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

  async createSubscription(projectPhysicalName: string, priceId: string, email: string) {
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      payment_method_types: ['card'],
      allow_promotion_codes: true,
      customer_email: email,
      success_url: 'http://localhost:3000?status=success&session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'http://localhost:3000?status=cancel',
    });
    await this.projectService.updatePaymentInfo(projectPhysicalName, true, session.id);

    return { url: session.url };
  }
}
