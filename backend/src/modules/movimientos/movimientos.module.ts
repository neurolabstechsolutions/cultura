import { Module } from '@nestjs/common';
import { MovimientosService } from './services/movimientos.service';
import { HashIntegrityService } from './services/hash-integrity.service';
import { ActaPdfService } from './services/acta-pdf.service';
import { MovimientosController } from './movimientos.controller';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  controllers: [MovimientosController],
  providers: [MovimientosService, HashIntegrityService, ActaPdfService],
  exports: [MovimientosService, HashIntegrityService, ActaPdfService],
})
export class MovimientosModule {}
