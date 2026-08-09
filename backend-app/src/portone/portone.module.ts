import { Module } from '@nestjs/common';
import { PortoneController } from './portone.controller';
import { PortoneService } from './portone.service';

@Module({
  controllers: [PortoneController],
  providers: [PortoneService],
  exports: [PortoneService],
})
export class PortoneModule {}
