import { CommonModule, DatePipe } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Leave } from '../../model/leave';

@Component({
  selector: 'app-leave-details-dialog',
  standalone: true,
  imports: [
    MatDialogModule,
    MatButtonModule,
    CommonModule,
    DatePipe
  ],
  templateUrl: './leave-details-dialog.component.html',
  styleUrl: './leave-details-dialog.component.scss'
})

export class LeaveDetailsDialogComponent {
    constructor(
      public dialogRef: MatDialogRef<LeaveDetailsDialogComponent>,
      @Inject(MAT_DIALOG_DATA) public data: Leave
    ){}

    closeDialog(): void{
      this.dialogRef.close();
    }
}