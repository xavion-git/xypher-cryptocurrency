// src/app/shared/shared.module.ts
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ShaderBackgroundComponent } from './shader-background/shader-background.component';

@NgModule({
  declarations: [ShaderBackgroundComponent],
  imports: [CommonModule],
  exports: [ShaderBackgroundComponent]
})
export class SharedModule { }