import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Transaction } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PortoneService } from '../portone/portone.service';
import { S3Service } from '../s3/s3.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { RefundPaymentLinkDto } from '../portone/dto/refund-payment-link.dto';
import { PortonePaymentLinkResponse, PortoneRefundResponse } from '../portone/interfaces/portone.types';
import { buildReceiptPdf } from './receipt-pdf.util';
import type { Readable } from 'stream';

@Injectable()
export class TransactionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly portoneService: PortoneService,
    private readonly s3Service: S3Service,
  ) {}

  async create(dto: CreateTransactionDto): Promise<PortonePaymentLinkResponse> {
    this.assertCoverageRange(dto.coverageStart, dto.coverageEnd);

    const merchantOrderId = await this.nextMerchantOrderId();
    const paymentLink = await this.portoneService.createPaymentLink({
      ...dto.paymentLink,
      merchantOrderId,
    });

    const documentKey = await this.uploadReceipt(merchantOrderId, dto, paymentLink);

    await this.prisma.transaction.create({
      data: {
        occNo: dto.occNo,
        startTrip: dto.startTrip,
        destinations: dto.destinations,
        endTrip: dto.endTrip,
        coverageStart: dto.coverageStart,
        coverageEnd: dto.coverageEnd,
        portoneOrderRef: paymentLink.payment_link_ref,
        documentKey,
      },
    });

    return paymentLink;
  }

  async refund(id: number, dto: RefundPaymentLinkDto): Promise<PortoneRefundResponse> {
    const transaction = await this.findOne(id);
    return this.refundTransaction(transaction, dto);
  }

  async refundByOccNo(occNo: string, dto: RefundPaymentLinkDto): Promise<PortoneRefundResponse> {
    const transaction = await this.findByOccNo(occNo);
    return this.refundTransaction(transaction, dto);
  }

  async getDocumentUrl(id: number): Promise<{ url: string }> {
    const transaction = await this.findOne(id);
    return this.documentUrlForTransaction(transaction);
  }

  async getDocumentUrlByOccNo(occNo: string): Promise<{ url: string }> {
    const transaction = await this.findByOccNo(occNo);
    return this.documentUrlForTransaction(transaction);
  }

  async getTransactionByOccNo(occNo: string): Promise<Omit<Transaction, 'documentKey'>> {
    const { documentKey, ...transaction } = await this.findByOccNo(occNo);
    return transaction;
  }

  async getDocumentFile(id: number): Promise<{ stream: Readable; contentType: string }> {
    const transaction = await this.findOne(id);
    const documentKey = this.requireDocumentKeyOn(transaction);
    const { stream, contentType } = await this.s3Service.getObject(documentKey);
    return { stream, contentType: contentType ?? 'application/pdf' };
  }

  private refundTransaction(
    transaction: Transaction,
    dto: RefundPaymentLinkDto,
  ): Promise<PortoneRefundResponse> {
    return this.portoneService.refundPaymentLink(transaction.portoneOrderRef, dto);
  }

  private async documentUrlForTransaction(transaction: Transaction): Promise<{ url: string }> {
    const documentKey = this.requireDocumentKeyOn(transaction);
    const url = await this.s3Service.getPresignedUrl(documentKey);
    return { url };
  }

  private requireDocumentKeyOn(transaction: Transaction): string {
    if (!transaction.documentKey) {
      throw new NotFoundException(`No document found for transaction ${transaction.transactionId}`);
    }
    return transaction.documentKey;
  }

  private async uploadReceipt(
    merchantOrderId: string,
    dto: CreateTransactionDto,
    paymentLink: PortonePaymentLinkResponse,
  ): Promise<string> {
    const pdf = await buildReceiptPdf({
      merchantOrderId,
      occNo: dto.occNo,
      startTrip: dto.startTrip,
      destinations: dto.destinations,
      endTrip: dto.endTrip,
      coverageStart: dto.coverageStart,
      coverageEnd: dto.coverageEnd,
      amount: dto.paymentLink.amount,
      currency: dto.paymentLink.currency,
      paymentLink: paymentLink.payment_link,
    });
    return this.s3Service.upload(`transactions/${merchantOrderId}.pdf`, pdf, 'application/pdf');
  }

  private async nextMerchantOrderId(): Promise<string> {
    const last = await this.prisma.transaction.findFirst({
      orderBy: { transactionId: 'desc' },
    });
    const nextId = (last?.transactionId ?? 0) + 1;
    return `ORDER-${String(nextId).padStart(4, '0')}`;
  }

  private async findOne(id: number): Promise<Transaction> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { transactionId: id },
    });
    if (!transaction) {
      throw new NotFoundException(`Transaction ${id} not found`);
    }
    return transaction;
  }

  private async findByOccNo(occNo: string): Promise<Transaction> {
    const transaction = await this.prisma.transaction.findFirst({
      where: { occNo },
      orderBy: { transactionId: 'desc' },
    });
    if (!transaction) {
      throw new NotFoundException(`No transaction found with OCC number ${occNo}`);
    }
    return transaction;
  }

  private assertCoverageRange(start: Date, end: Date): void {
    if (end < start) {
      throw new BadRequestException('coverageEnd must not precede coverageStart');
    }
  }
}
