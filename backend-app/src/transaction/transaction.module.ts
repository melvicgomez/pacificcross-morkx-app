import { Module } from '@nestjs/common';
import { PortoneModule } from '../portone/portone.module';
import { S3Module } from '../s3/s3.module';
import { TransactionController } from './transaction.controller';
import { TransactionService } from './transaction.service';

@Module({
  imports: [PortoneModule, S3Module],
  controllers: [TransactionController],
  providers: [TransactionService],
  exports: [TransactionService],
})
export class TransactionModule {}
