import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class RefundPaymentLinkDto {
  @ApiProperty({ example: 'Customer requested cancellation' })
  @IsString()
  description: string;

  @ApiProperty({ example: 'Trip cancelled before coverage start date' })
  @IsString()
  refundReason: string;

  @ApiPropertyOptional({ enum: ['sandbox', 'live'], example: 'sandbox' })
  @IsOptional()
  @IsIn(['sandbox', 'live'])
  environment?: 'sandbox' | 'live';
}
