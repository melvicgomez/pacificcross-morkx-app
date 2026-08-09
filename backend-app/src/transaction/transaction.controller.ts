import { Body, Controller, Get, Param, ParseIntPipe, Post, Res, StreamableFile } from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { TransactionService } from './transaction.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { RefundPaymentLinkDto } from '../portone/dto/refund-payment-link.dto';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Post()
  @ApiOperation({ summary: 'Create a transaction and its PortOne payment link' })
  @ApiBody({
    type: CreateTransactionDto,
    examples: {
      default: {
        summary: 'Minimal example',
        value: {
          occNo: 'OCC-2026-0001',
          startTrip: 'Manila',
          destinations: 'Tokyo, Osaka',
          endTrip: 'Manila',
          coverageStart: '2026-09-01',
          coverageEnd: '2026-09-10',
          paymentLink: {
            amount: 15,
            currency: 'PHP',
            countryCode: 'PH',
            successUrl: 'https://ph.pacificcross.com.ph/payment/success',
            failureUrl: 'https://ph.pacificcross.com.ph/payment/failure',
            description: 'Travel insurance policy payment',
            environment: 'sandbox',
            merchantDetails: {
              name: 'Pacific Cross',
            },
            billingDetails: {
              billingName: 'Juan',
              billingSurname: 'Dela Cruz',
              billingEmail: 'juan.delacruz@example.com',
              billingPhone: '+639171234567',
              billingAddress: {
                city: 'Manila',
                countryCode: 'PH',
                countryName: 'Philippines',
                locale: 'en',
                line1: '123 Ayala Avenue',
                line2: 'Unit 4B',
                postalCode: '1226',
                state: 'Metro Manila',
              },
            },
            shippingDetails: {
              shippingName: 'Juan',
              shippingSurname: 'Dela Cruz',
              shippingEmail: 'juan.delacruz@example.com',
              shippingPhone: '+639171234567',
              shippingAddress: {
                city: 'Manila',
                countryCode: 'PH',
                countryName: 'Philippines',
                locale: 'en',
                line1: '123 Ayala Avenue',
                line2: 'Unit 4B',
                postalCode: '1226',
                state: 'Metro Manila',
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Transaction saved and payment link created',
    schema: {
      example: {
        payment_link_ref: '2BEemUknaImTq5ljmoNQQV2tSll',
        payment_link: 'https://checkout.portone.cloud?ref=2BEemUknaImTq5ljmoNQQV2tSll',
      },
    },
  })
  create(@Body() dto: CreateTransactionDto) {
    return this.transactionService.create(dto);
  }

  @Post(':id/refund')
  @ApiOperation({ summary: "Refund a transaction's underlying PortOne payment" })
  @ApiParam({
    name: 'id',
    example: 1,
    description: 'The transactionId of the transaction to refund',
  })
  @ApiBody({
    type: RefundPaymentLinkDto,
    examples: {
      default: {
        summary: 'Full refund',
        value: {
          description: 'Customer requested cancellation',
          refundReason: 'Policy voided',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Refund processed',
    schema: {
      example: {
        amountToRefund: 1500,
        refundDetails: [
          {
            refund_date: '2026-08-09T06:20:41.052983Z',
            refund_id: '',
            psp_refund_id: '13785967',
            amount: 1500,
            currency: 'PHP',
            refund_status: 'SUCCESS',
            refund_type: 'full',
            refund_reason: 'Policy voided',
          },
        ],
      },
    },
  })
  refund(@Param('id', ParseIntPipe) id: number, @Body() dto: RefundPaymentLinkDto) {
    return this.transactionService.refund(id, dto);
  }

  @Get(':id/document')
  @ApiOperation({ summary: 'Get a presigned URL for the transaction receipt PDF' })
  @ApiParam({
    name: 'id',
    example: 1,
    description: 'The transactionId of the transaction',
  })
  @ApiResponse({
    status: 200,
    description: 'Presigned S3 URL for the receipt, valid for a limited time',
    schema: {
      example: {
        url: 'https://my-bucket.s3.ap-southeast-1.amazonaws.com/transactions/ORDER-0001.pdf?X-Amz-...',
      },
    },
  })
  getDocument(@Param('id', ParseIntPipe) id: number) {
    return this.transactionService.getDocumentUrl(id);
  }

  @Get(':id/document/file')
  @ApiOperation({ summary: 'Download the transaction receipt PDF' })
  @ApiParam({
    name: 'id',
    example: 1,
    description: 'The transactionId of the transaction',
  })
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: 200,
    description: 'The receipt PDF file',
    content: {
      'application/pdf': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async getDocumentFile(
    @Param('id', ParseIntPipe) id: number,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { stream, contentType } = await this.transactionService.getDocumentFile(id);
    res.set({
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="transaction-${id}.pdf"`,
    });
    return new StreamableFile(stream);
  }
}
