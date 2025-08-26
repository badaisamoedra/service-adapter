import { Module } from '@nestjs/common';
import { OcppService } from './ocpp.service';

@Module({
  providers: [OcppService],
  exports: [OcppService],
})
export class OcppModule {}
