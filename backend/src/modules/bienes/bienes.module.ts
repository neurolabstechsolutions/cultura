import { Module } from '@nestjs/common';
import { BienesService } from './services/bienes.service';
import { PlacaGeneratorService } from './services/placa-generator.service';
import { QrLabelService } from './services/qr-label.service';
import { BienesController } from './bienes.controller';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  controllers: [BienesController],
  providers: [BienesService, PlacaGeneratorService, QrLabelService],
  exports: [BienesService, PlacaGeneratorService, QrLabelService],
})
export class BienesModule {}
