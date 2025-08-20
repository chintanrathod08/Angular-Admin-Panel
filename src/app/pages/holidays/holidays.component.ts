import { AfterViewInit, Component, ViewChild, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { DatePipe } from '@angular/common';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { HolidaysService } from '../../services/holidays.service';
import { MatMenuModule } from '@angular/material/menu';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-holidays',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatDialogModule,
    DatePipe,
    MatMenuModule,
  ],
  templateUrl: './holidays.component.html',
  styleUrls: ['./holidays.component.scss']
})
export class HolidaysComponent implements OnInit, AfterViewInit {

  displayedColumns: string[] = ['no', 'holidayName', 'holidayDate', 'holidayDetails', 'actions'];
  dataSource = new MatTableDataSource<Holiday>();

  userRole: string = '';

  exportToExcel(): void{
     const exportData = this.dataSource.data.map((holiday, index) => ({
      'No.': index + 1,
      'Holiday Name': holiday.holidayName,
      'Date': new Date(holiday.holidayDate).toLocaleDateString(),
      'Details': holiday.holidayDetails
    }));

     const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
    
    // Create workbook
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Holidays': worksheet },
      SheetNames: ['Holidays']
    };

    // Generate Excel file and download
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'holidays');
  }

   private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url: string = window.URL.createObjectURL(data);
    const link: HTMLAnchorElement = document.createElement('a');
    link.href = url;
    link.download = `${fileName}_${new Date().getTime()}.xlsx`;
    link.click();
  }

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    public dialog: MatDialog,
    private holidayService: HolidaysService,
  ) { }

  ngOnInit(): void {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    this.userRole = user?.role || '';
    this.loadHolidays();
  }

  ngAfterViewInit() { 
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadHolidays(): void {
    this.holidayService.getHoliday().subscribe({
      next: (holidays) => {
        this.dataSource.data = holidays;
      },
      error: (error) => {
        console.error('Error loading holidays:', error);
        Swal.fire({
          title: "Error!",
          text: "Failed to load holidays. Please try again.",
          icon: "error",
          confirmButtonText: "OK"
        });
      }
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  openAddHolidayDialog(): void {
    const dialogRef = this.dialog.open(AddHolidayDialog, {
      width: '500px',
      data: { holidayName: '', holidayDate: new Date(), holidayDetails: '' }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.holidayService.postHoliday(result).subscribe({
          next: () => {
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Holiday added successfully!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
            this.loadHolidays(); // Refresh the list after adding
          },
          error: (error) => {
            console.error('Error adding holiday:', error);
            Swal.fire({
              title: "Error!",
              text: "Failed to add holiday. Please try again.",
              icon: "error",
              confirmButtonText: "OK"
            });
          }
        });
      }
    });
  }

  onEdit(holiday: Holiday) {
    const dialogRef = this.dialog.open(AddHolidayDialog, {
      width: '500px',
      data: {
        id: holiday.id,
        holidayName: holiday.holidayName,
        holidayDate: new Date(holiday.holidayDate),
        holidayDetails: holiday.holidayDetails
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.holidayService.updateHoliday(holiday.id, result).subscribe({
          next: () => {
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Holiday record updated successfully!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
            this.loadHolidays(); // Refresh the list after editing
          },
          error: (error) => {
            console.error('Error updating holiday record:', error);
            Swal.fire({
              title: "Error!",
              text: "Failed to update holiday record. Please try again.",
              icon: "error",
              confirmButtonText: "OK"
            });
          }
        });
      }
    });
  }

  onDelete(holiday: Holiday) {
    Swal.fire({
      title: 'Are you sure?',
      text: 'You want to delete this holiday record! This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, Delete it! 🗑️',
      cancelButtonText: 'Cancel',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: 'Deleting...',
          text: 'Please wait while we delete this record.',
          allowOutsideClick: false,
          didOpen: () => Swal.showLoading()
        });

        this.holidayService.deleteHoliday(holiday.id).subscribe({
          next: () => {
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Holiday record deleted successfully!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
            this.loadHolidays(); // Refresh the list after deletion
          },
          error: (err) => {
            console.error('Error deleting holiday:', err);
            Swal.fire({
              title: 'Error!',
              text: 'Failed to delete holiday record. Please try again.',
              icon: 'error',
              confirmButtonText: 'OK'
            });
          }
        });
      }
    });
  }
}

// Add Holiday Dialog Component
@Component({
  selector: 'add-holiday-dialog',
  template: `
   <h2 mat-dialog-title>{{data.id ? 'Edit' : 'New'}} Holiday</h2>
   
   <mat-dialog-content>
      <form [formGroup]="holidayForm">
       
      <mat-form-field appearance="outline" class="w-full pt-3 mb-4">
          <mat-label>Holiday Name</mat-label>
          <input matInput formControlName="holidayName" required>
          <mat-error *ngIf="holidayForm.get('holidayName')?.hasError('required')">
            Holiday name is required
          </mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Date</mat-label>
          <input matInput [matDatepicker]="picker" formControlName="holidayDate" required>
          <mat-datepicker-toggle matSuffix [for]="picker"></mat-datepicker-toggle>
          <mat-datepicker #picker></mat-datepicker>
          <mat-error *ngIf="holidayForm.get('holidayDate')?.hasError('required')">
            Date is required
          </mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Details</mat-label>
          <textarea matInput formControlName="holidayDetails" rows="3"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" 
              [disabled]="!holidayForm.valid" 
              [mat-dialog-close]="holidayForm.value">
        {{data.id ? 'Update' : 'Save'}}
      </button>
    </mat-dialog-actions>
  `,
  standalone: true,
  imports: [
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    CommonModule
  ]
})
export class AddHolidayDialog {
  holidayForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.holidayForm = this.fb.group({
      holidayName: [data.holidayName, Validators.required],
      holidayDate: [data.holidayDate, Validators.required],
      holidayDetails: [data.holidayDetails]
    });
  }
}

interface Holiday {
  id: number;
  holidayName: string;
  holidayDate: Date | string;
  holidayDetails: string;
}