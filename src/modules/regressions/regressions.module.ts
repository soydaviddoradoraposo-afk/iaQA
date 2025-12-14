import { Module } from '@nestjs/common';
import { RegressionsController } from './regressions.controller';
import { RegressionsService } from './regressions.service';

@Module({
  controllers: [RegressionsController],
  providers: [RegressionsService],
  exports: [RegressionsService],
})
export class RegressionsModule {}

