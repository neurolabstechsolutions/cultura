import { Module } from '@nestjs/common';
import { PazYSalvoService } from './services/paz-y-salvo.service';
import { PazYSalvoPdfService } from './services/paz-y-salvo-pdf.service';
import { PazYSalvoController } from './paz-y-salvo.controller';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  controllers: [PazYSalvoController],
  providers: [PazYSalvoService, PazYSalvoPdfService],
  exports: [PazYSalvoService],
})
export class PazYSalvoModule {}
