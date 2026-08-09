import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsString, MaxLength, ValidateNested } from 'class-validator';
import { CreatePaymentLinkDto } from '../../portone/dto/create-payment-link.dto';

export class TransactionPaymentLinkDto extends OmitType(CreatePaymentLinkDto, [
  'merchantOrderId',
]) {}

export class CreateTransactionDto {
  @ApiProperty({ example: 'OCC-2026-0001', description: 'Occurrence/policy number' })
  @IsString()
  @MaxLength(100)
  occNo: string;

  @ApiProperty({ example: 'Manila' })
  @IsString()
  @MaxLength(50)
  startTrip: string;

  @ApiProperty({ example: 'Tokyo, Osaka' })
  @IsString()
  @MaxLength(250)
  destinations: string;

  @ApiProperty({ example: 'Manila' })
  @IsString()
  @MaxLength(50)
  endTrip: string;

  @ApiProperty({ example: '2026-09-01' })
  @Type(() => Date)
  @IsDate()
  coverageStart: Date;

  @ApiProperty({ example: '2026-09-10' })
  @Type(() => Date)
  @IsDate()
  coverageEnd: Date;

  @ApiProperty({ type: () => TransactionPaymentLinkDto })
  @ValidateNested()
  @Type(() => TransactionPaymentLinkDto)
  paymentLink: TransactionPaymentLinkDto;
}
