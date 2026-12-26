// src/app/features/mining/mining.module.ts
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UnlockComponent } from '../../shared/unlock/unlock.component';
import { MiningRoutingModule } from './mining-routing.module';
import { MiningComponent } from './mining.component';

@NgModule({
  declarations: [
    MiningComponent
  ],
  imports: [
    CommonModule,
    UnlockComponent,
    MiningRoutingModule
  ]
})
export class MiningModule { }