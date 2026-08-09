import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentLinkDto } from './dto/create-payment-link.dto';
import { RefundPaymentLinkDto } from './dto/refund-payment-link.dto';
import {
  PortoneAuthToken,
  PortoneEnvelope,
  PortonePaymentLinkResponse,
  PortonePaymentLinkStatus,
  PortoneRefundResponse,
  PortoneTransactionDetails,
  PortoneTransactionStatus,
} from './interfaces/portone.types';

@Injectable()
export class PortoneService {
  private readonly clientKey: string;
  private readonly secret: string;
  private readonly authUrl: string;
  private readonly baseUrl: string;
  private readonly defaultEnvironment: string;

  private cachedToken?: { token: string; expiresAt: number };

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.clientKey = this.config.getOrThrow<string>('PORTONE_KEY');
    this.secret = this.config.getOrThrow<string>('PORTONE_SECRET');
    this.authUrl = this.config.getOrThrow<string>('PORTONE_AUTH_URL');
    this.baseUrl = this.config.get<string>(
      'PORTONE_BASE_URL',
      'https://api.portone.cloud/api',
    );
    this.defaultEnvironment = this.config.get<string>('PORTONE_ENV', 'sandbox');
  }

  createPaymentLink(
    dto: CreatePaymentLinkDto,
  ): Promise<PortonePaymentLinkResponse> {
    const signatureHash = this.buildSignatureHash({
      amount: dto.amount,
      currency: dto.currency,
      failureUrl: dto.failureUrl,
      merchantOrderId: dto.merchantOrderId,
      successUrl: dto.successUrl,
    });

    return this.request<PortonePaymentLinkResponse>(
      'POST',
      `${this.baseUrl}/paymentLink`,
      {
        portone_key: this.clientKey,
        merchant_order_id: dto.merchantOrderId,
        amount: dto.amount,
        currency: dto.currency,
        country_code: dto.countryCode,
        signature_hash: signatureHash,
        success_url: dto.successUrl,
        failure_url: dto.failureUrl,
        pending_url: dto.pendingUrl,
        description: dto.description,
        expiry_date: dto.expiryDate,
        source: 'api',
        environment: dto.environment ?? this.defaultEnvironment,
        merchant_details: {
          name: dto.merchantDetails.name,
          back_url: dto.merchantDetails.backUrl,
          promo_code: dto.merchantDetails.promoCode,
          promo_discount: dto.merchantDetails.promoDiscount ?? 0,
          shipping_charges: dto.merchantDetails.shippingCharges ?? 0,
        },
        billing_details: dto.billingDetails && {
          billing_name: dto.billingDetails.billingName,
          billing_surname: dto.billingDetails.billingSurname,
          billing_email: dto.billingDetails.billingEmail,
          billing_phone: dto.billingDetails.billingPhone,
          billing_address: dto.billingDetails.billingAddress && {
            city: dto.billingDetails.billingAddress.city,
            country_code: dto.billingDetails.billingAddress.countryCode,
            country_name: dto.billingDetails.billingAddress.countryName,
            locale: dto.billingDetails.billingAddress.locale,
            line_1: dto.billingDetails.billingAddress.line1,
            line_2: dto.billingDetails.billingAddress.line2,
            postal_code: dto.billingDetails.billingAddress.postalCode,
            state: dto.billingDetails.billingAddress.state,
          },
        },
        order_details: dto.orderDetails?.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
        })),
        show_shipping_details: !!dto.shippingDetails,
        shipping_details: dto.shippingDetails && {
          shipping_name: dto.shippingDetails.shippingName,
          shipping_surname: dto.shippingDetails.shippingSurname,
          shipping_email: dto.shippingDetails.shippingEmail,
          shipping_phone: dto.shippingDetails.shippingPhone,
          shipping_address: dto.shippingDetails.shippingAddress && {
            city: dto.shippingDetails.shippingAddress.city,
            country_code: dto.shippingDetails.shippingAddress.countryCode,
            country_name: dto.shippingDetails.shippingAddress.countryName,
            locale: dto.shippingDetails.shippingAddress.locale,
            line_1: dto.shippingDetails.shippingAddress.line1,
            line_2: dto.shippingDetails.shippingAddress.line2,
            postal_code: dto.shippingDetails.shippingAddress.postalCode,
            state: dto.shippingDetails.shippingAddress.state,
          },
        },
      },
    );
  }

  async getPaymentLinkStatus(paymentLinkRef: string) {
    const linkStatus = await this.fetchPaymentLinkStatus(paymentLinkRef);

    const transactions = await Promise.all(
      linkStatus.transactionsList.map((txn) =>
        this.getFullTransactionDetails(txn.merchantOrderRef),
      ),
    );

    return {
      paymentLinkRef: linkStatus.paymentLinkRef,
      merchantOrderRef: linkStatus.merchantOrderRef,
      linkStatus: linkStatus.status,
      transactions,
    };
  }

  async refundPaymentLink(
    paymentLinkRef: string,
    dto: RefundPaymentLinkDto,
  ): Promise<PortoneRefundResponse> {
    const linkStatus = await this.fetchPaymentLinkStatus(paymentLinkRef);

    const successfulTxn = [...linkStatus.transactionsList]
      .reverse()
      .find((txn) => txn.status === 'Success');
    if (!successfulTxn) {
      throw new BadRequestException(
        'No successful transaction found for this payment link',
      );
    }

    const details = await this.getFullTransactionDetails(
      successfulTxn.merchantOrderRef,
    );
    if (!details.is_refund_allowed) {
      throw new BadRequestException(
        'Refund is not allowed for this transaction',
      );
    }
    console.log('Refunding transaction:', {
      amount: details.amount,
      channel: details.channel_name,
      description: dto.description,
      environment: dto.environment ?? this.defaultEnvironment,
      refund_type: 'full',
      refund_reason: dto.refundReason,
    });
    const refundResponse = await this.request<PortoneRefundResponse>(
      'POST',
      `${this.baseUrl}/refund/${details.order_ref}`,
      {
        amount: details.amount,
        channel: details.channel_name,
        description: dto.description,
        environment: dto.environment ?? this.defaultEnvironment,
        refund_type: 'full',
        refund_reason: dto.refundReason,
      },
    );

    const latestRefund = refundResponse.refundDetails.at(-1);
    await this.prisma.refund.upsert({
      where: { portoneOrderRef: details.order_ref },
      create: {
        portoneOrderRef: details.order_ref,
        amount: latestRefund?.amount ?? details.amount,
        refundDate: latestRefund?.refund_date
          ? new Date(latestRefund.refund_date)
          : new Date(),
      },
      update: {
        amount: latestRefund?.amount ?? details.amount,
        refundDate: latestRefund?.refund_date
          ? new Date(latestRefund.refund_date)
          : new Date(),
      },
    });

    return refundResponse;
  }

  private async fetchPaymentLinkStatus(
    paymentLinkRef: string,
  ): Promise<PortonePaymentLinkStatus> {
    const { content } = await this.request<
      PortoneEnvelope<PortonePaymentLinkStatus>
    >('GET', `${this.baseUrl}/paymentLink/${paymentLinkRef}/fetch-status`);
    return content;
  }

  private async getFullTransactionDetails(
    merchantOrderRef: string,
  ): Promise<PortoneTransactionDetails> {
    const { content: txnStatus } = await this.request<
      PortoneEnvelope<PortoneTransactionStatus>
    >('GET', `${this.baseUrl}/transaction/${merchantOrderRef}/status`);

    const { content: details } = await this.request<
      PortoneEnvelope<PortoneTransactionDetails>
    >('POST', `${this.baseUrl}/${this.clientKey}/transaction-details`, {
      order_ref: txnStatus.order_ref,
    });

    return details;
  }

  private buildSignatureHash(params: {
    amount: number;
    currency: string;
    failureUrl: string;
    merchantOrderId: string;
    successUrl: string;
  }): string {
    const fields = {
      amount: this.formatAmount(params.amount),
      client_key: this.clientKey,
      currency: params.currency,
      failure_url: params.failureUrl,
      merchant_order_id: params.merchantOrderId,
      success_url: params.successUrl,
    };
    const message = new URLSearchParams(fields).toString();
    return createHmac('sha256', this.secret).update(message).digest('base64');
  }

  private formatAmount(amount: number): string {
    return amount.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  }

  private async getAuthToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) {
      return this.cachedToken.token;
    }

    const response = await fetch(this.authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        portone_key: this.clientKey,
        portone_secret: this.secret,
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      throw new UnauthorizedException(
        body?.message ?? 'Failed to authenticate with PortOne',
      );
    }

    const { token, expires_in }: PortoneAuthToken = body.content;
    this.cachedToken = {
      token,
      expiresAt: Date.now() + (expires_in - 30) * 1000,
    };
    return token;
  }

  private async request<T>(
    method: 'GET' | 'POST',
    url: string,
    body?: unknown,
  ): Promise<T> {
    const token = await this.getAuthToken();
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Portone-Client-Key': this.clientKey,
        Authorization: `Bearer ${token}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      const message = this.extractErrorMessage(data);
      if (response.status === 401) throw new UnauthorizedException(message);
      if (response.status === 400) throw new BadRequestException(message);
      throw new BadGatewayException(message);
    }
    return data as T;
  }

  private extractErrorMessage(data: any): string {
    const raw = data?.message ?? data?.Message ?? data?.status_reason;
    if (typeof raw === 'string') return raw;
    if (raw?.error) return raw.error;
    if (raw) return JSON.stringify(raw);
    return 'PortOne request failed';
  }
}
