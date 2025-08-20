import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-task-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatDialogModule,
    ReactiveFormsModule
  ],
  templateUrl: './task-form-dialog.component.html',
  styleUrl: './task-form-dialog.component.scss'
})
export class TaskFormDialogComponent implements OnInit {
  constructor(
    public dialogRef: MatDialogRef<TaskFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: {
      form: FormGroup, 
      employees: any[], 
      priorityList: string[],
      isEdit: boolean,
      currentAssignedName: string
    }
  ) {}

  ngOnInit(): void {
    // Disable all fields except eventdetails
    Object.keys(this.data.form.controls).forEach(key => {
      if (key !== 'eventdetails') {
        this.data.form.get(key)?.disable();
      }
    });
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

  onSubmit(): void {
    if (this.data.form.valid) {
      // Enable all fields temporarily to get their values
      this.data.form.enable();
      const formValue = this.data.form.value;
      
      // Disable fields again before closing
      Object.keys(this.data.form.controls).forEach(key => {
        if (key !== 'eventdetails') {
          this.data.form.get(key)?.disable();
        }
      });
      
      this.dialogRef.close(formValue);
      Swal.fire({
        toast: true,
        icon: 'success',
        title: 'Event details updated successfully',
        position: 'top',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });
    }
  }
}