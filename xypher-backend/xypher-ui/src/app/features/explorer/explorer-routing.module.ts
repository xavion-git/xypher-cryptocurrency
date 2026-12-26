// src/app/features/explorer/explorer-routing.module.ts
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ExplorerComponent } from './explorer.component';
import { BlockDetailComponent } from './block-detail/block-detail.component';
import { TransactionDetailComponent } from './transaction-detail/transaction-detail.component';

const routes: Routes = [
  { path: '', component: ExplorerComponent },
  { path: 'block/:hash', component: BlockDetailComponent },
  { path: 'tx/:id', component: TransactionDetailComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ExplorerRoutingModule { }
