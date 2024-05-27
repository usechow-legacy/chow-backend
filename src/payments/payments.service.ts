import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from 'src/database/database.service';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private stripe: Stripe;

  constructor(
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService,
  ) {
    this.stripe = new Stripe(configService.get('payments.stripe.private'));
  }

  async getPlans() {
    try {
      return this.databaseService.connection('plans').select('*');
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

  async createSubscription(projectPhysicalName: string, product: string, email: string) {
    if (product === 'free') {
      return {
        success: true,
        data: { customer: '', url: `${this.configService.get('app_url')}/${projectPhysicalName}/models/content` },
      };
    }

    try {
      const prices = await this.getProductPrices(product);
      const customer = await this.createCustomer(projectPhysicalName, email);

      const session = await this.stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: prices.data.map((price) => {
          console.log(price);
          if (price.lookup_key === 'standard_monthly') {
            return {
              price: price.id,
              quantity: 1,
            };
          }

          return { price: price.id };
        }),
        metadata: {
          project: projectPhysicalName,
        },
        customer: customer.id,
        payment_method_types: ['card'],
        allow_promotion_codes: true,
        success_url: `${this.configService.get('app_url')}/activate?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${this.configService.get('app_url')}/cancel?project=${projectPhysicalName}`,
      });

      return { success: true, data: { url: session.url, customer: customer.id } };
    } catch (error) {
      this.logger.error({ message: 'Error creating subscription', error: error.message });
      return { success: false, error: 'Error creating subscription' };
    }
  }

  async createCustomer(project: string, email: string) {
    try {
      const customer = await this.stripe.customers.create({
        name: project,
        email,
      });

      return customer;
    } catch (error) {
      this.logger.error(error.message);
      throw error;
    }
  }

  async getCustomerBySessionId(sessionId: string) {
    const session = await this.stripe.checkout.sessions.retrieve(sessionId);
    return session.customer;
  }

  async getCustomerPortal(project: string) {
    try {
      const customer = await this.databaseService.connection.table('projects').where('physical_name', project).first();
      const session = await this.stripe.billingPortal.sessions.create({
        customer: customer.stripe_customer_id,
        return_url: `${this.configService.get('app_url')}/${project}/settings`,
      });

      return { success: true, data: { url: session.url } };
    } catch (error) {
      this.logger.error({ message: 'Error creating customer portal', error: error.message });
      return { success: false, error: 'Error creating customer portal' };
    }
  }

  async updateMeter(customer: string, meter: string, quantity: number) {
    return this.stripe.billing.meterEvents.create({
      event_name: meter,
      payload: {
        value: quantity.toString(),
        stripe_customer_id: customer,
      },
    });
  }

  private async getProductPrices(product: string) {
    return this.stripe.prices.list({ product });
  }
}
