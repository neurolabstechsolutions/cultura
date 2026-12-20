import { Module } from '@nestjs/common';
import { BajasService } from './services/bajas.service';
import { BajasController } from './bajas.controller';
import { MovimientosModule } from '../movimientos/movimientos.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [MovimientosModule, StorageModule],
  controllers: [BajasController],
  providers: [BajasService],
  exports: [BajasService],
})
export class BajasModule {}
