import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PortoneService } from './portone.service';

@ApiTags('portone')
@Controller('portone/payment-links')
export class PortoneController {
  constructor(private readonly portoneService: PortoneService) {}

  @Get(':paymentLinkRef/status')
  @ApiOperation({ summary: 'Get full status details for a payment link' })
  @ApiParam({
    name: 'paymentLinkRef',
    example: '2kxG67L5yd3d6spRv76uE1QWnR5',
    description: 'The payment_link_ref returned when the link was created',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment link status with full details for every underlying transaction',
    schema: {
      example: {
        paymentLinkRef: '2kxG67L5yd3d6spRv76uE1QWnR5',
        merchantOrderRef: 'ORDER-2026-0001',
        linkStatus: 'Success',
        transactions: [
          {
            currency: 'PHP',
            amount: 15,
            order_ref: '2U9H9Fax1AtSb9zdyxVpTtGOcwQ_1',
            channel_order_ref: '6G457114F4645741R',
            merchant_order_ref: 'ORDER-2026-0001',
            country_code: 'PH',
            status: 'Success',
            channel_key: 'OMISE',
            method_name: 'CARD',
            buyer_name: 'Juan Dela Cruz',
            buyer_email: 'juan.delacruz@example.com',
            date: '2026-08-09T09:30:45.152761Z',
            is_refund_allowed: true,
            is_multi_refund_allowed: true,
            refund_completed: false,
          },
        ],
      },
    },
  })
  getStatus(@Param('paymentLinkRef') paymentLinkRef: string) {
    return this.portoneService.getPaymentLinkStatus(paymentLinkRef);
  }
}
