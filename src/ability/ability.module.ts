import { Module } from '@nestjs/common';

@Module({
  providers: [AbilityModule],
  exports: [AbilityModule],
})
export class AbilityModule {}
