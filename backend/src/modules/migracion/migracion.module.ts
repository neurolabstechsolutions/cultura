import { Module } from '@nestjs/common';
import { MigracionService } from './services/migracion.service';
import { MigracionController } from './migracion.controller';
import { BienesModule } from '../bienes/bienes.module';

@Module({
  imports: [BienesModule],
  controllers: [MigracionController],
  providers: [MigracionService],
  exports: [MigracionService],
})
export class MigracionModule {}
