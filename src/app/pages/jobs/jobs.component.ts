import { Component, Inject, isStandalone, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Jobs } from '../../model/jobs';
import * as XLSX from 'xlsx'
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { JobsService } from '../../services/jobs.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-jobs',
  templateUrl: './jobs.component.html',
  styleUrl: './jobs.component.scss',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    MatIconModule,
    MatTableModule,
    MatButtonModule,
    MatInputModule,
    MatSortModule,
    MatPaginatorModule,
    MatDialogModule,
    ReactiveFormsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSelectModule
  ]
})
export class JobsComponent implements OnInit {
  displayedColumns: string[] = ['no', 'jobTitle', 'status', 'datePosted', 'closeDate', 'role', 'vacancies', 'department', 'jobType', 'actions'];
  dataSource = new MatTableDataSource<Jobs>();
  isLoading = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    public dialog: MatDialog,
    private jobsService: JobsService
  ) { }

  ngOnInit(): void {
    this.loadJobs();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadJobs(): void {
    this.isLoading = true;
    this.jobsService.getAllJobs().subscribe({
      next: (jobs) => {
      this.dataSource = new MatTableDataSource(jobs); // recreate datasource
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
      this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading jobs:', err);
        this.isLoading = false;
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

  openAddJobs(): void {
    const dialogRef = this.dialog.open(AddJobsDialogComponent, {
      width: '600px',
      data: {} as Jobs
    });

    dialogRef.afterClosed().subscribe((res) => {
      if (res) this.loadJobs();
    });
  }

  onEdit(job: Jobs): void {
    const dialogRef = this.dialog.open(AddJobsDialogComponent, {
      width: '600px',
      data: job
    });

    dialogRef.afterClosed().subscribe((res) => {
      if (res) this.loadJobs();
    });
  }

  onDelete(job: Jobs): void {
    if (!job.id) {
      console.error('Invalid job ID:', job);
      return;
    }

    Swal.fire({
      title: 'Are you sure?',
      text: `Delete job: "${job.jobTitle}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
    }).then((result) => {
      if (result.isConfirmed) {
        this.jobsService.deleteJobs(job.id!).subscribe({
          next: () => {
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Deleted!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000
            });
            this.loadJobs();
          },
          error: () => {
            Swal.fire('Error', 'Failed to delete job record.', 'error');
          }
        });
      }
    });
  }

  exportToExcel() {
    const exportData = this.dataSource.data.map((job, i) => ({
      'No': i + 1,
      'Job Title': job.jobTitle,
      'Status': job.status,
      'Date Posted': job.datePosted,
      'Close Date': job.closeDate,
      'Role': job.role,
      'Vacancies': job.vacancies,
      'Department': job.department,
      'Job Type': job.jobType
    }));

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
    const workbook: XLSX.WorkBook = {
      Sheets: { Jobs: worksheet },
      SheetNames: ['Jobs']
    };
    const buffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(buffer, 'jobs');
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${fileName}_export_${new Date().getTime()}.xlsx`;
    anchor.click();
    window.URL.revokeObjectURL(url);
  }
}


@Component({
  selector: 'add-jobs-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule
  ],
  styles: [`
    .w-full { width: 100%; }
    .grid { display: grid; gap: 1rem; }
  `],
  template: `
    <h2 mat-dialog-title>{{ isEditMode ? 'Edit Job' : 'Add New Job' }}</h2>

    <mat-dialog-content>
      <form [formGroup]="jobsForm" class="grid grid-cols-1 gap-4">

        <mat-form-field appearance="outline" class="mt-3" ><mat-label>Job Title</mat-label>
          <input matInput formControlName="jobTitle"><mat-icon matSuffix>description</mat-icon>
          <mat-error *ngIf="jobsForm.get('jobTitle')?.hasError('required')">Job Title is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline"><mat-label>Department</mat-label>
          <input matInput formControlName="department"><mat-icon matSuffix>work</mat-icon>
          <mat-error *ngIf="jobsForm.get('department')?.hasError('required')">Department is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline"><mat-label>Role</mat-label>
          <input matInput formControlName="role"><mat-icon matSuffix>flag</mat-icon>
          <mat-error *ngIf="jobsForm.get('role')?.hasError('required')">Role is required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>JobType</mat-label>
          <mat-select formControlName="jobType">
            <mat-option value="Full Time">Full Time</mat-option>
            <mat-option value="Part Time">Part Time</mat-option>
            <mat-option value="Internship">Internship</mat-option>
          </mat-select>
        </mat-form-field>

        <div class="grid grid-cols-2">
        <mat-form-field appearance="outline"><mat-label>Vacancies</mat-label>
          <input matInput formControlName="vacancies"><mat-icon matSuffix>people</mat-icon>
          <mat-error *ngIf="jobsForm.get('vacancies')?.hasError('required')">Vacancies required</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Status</mat-label>
          <mat-select formControlName="status">
            <mat-option value="Open">Open</mat-option>
            <mat-option value="Cancelled">Cancelled</mat-option>
          </mat-select>
        </mat-form-field>
        </div>
      
        <div class="grid grid-cols-2">
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Date Posted</mat-label>
          <input matInput [matDatepicker]="fromPicker" formControlName="datePosted">
          <mat-datepicker-toggle matSuffix [for]="fromPicker"></mat-datepicker-toggle>
          <mat-datepicker #fromPicker></mat-datepicker>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Close Date</mat-label>
          <input matInput [matDatepicker]="toPicker" formControlName="closeDate">
          <mat-datepicker-toggle matSuffix [for]="toPicker"></mat-datepicker-toggle>
          <mat-datepicker #toPicker></mat-datepicker>
        </mat-form-field>
        </div>

      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancel</button>
      <button mat-raised-button color="primary" (click)="onSubmit()">
        {{ isEditMode ? 'Update' : 'Save' }}
      </button>
    </mat-dialog-actions>
  `
})
export class AddJobsDialogComponent implements OnInit {
  jobsForm: FormGroup;
  isEditMode = false;

  constructor(
    private fb: FormBuilder,
    private jobsService: JobsService,
    public dialogRef: MatDialogRef<AddJobsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: Jobs
  ) {
    this.isEditMode = !!data?.id;
    this.jobsForm = this.fb.group({
      id: [data?.id ?? null],
      jobTitle: [data?.jobTitle ?? '', Validators.required],
      department: [data?.department ?? '', Validators.required],
      role: [data?.role ?? '', Validators.required],
      jobType: [data?.jobType ?? '', Validators.required],
      vacancies: [data?.vacancies ?? '', Validators.required],
      status: [data?.status ?? '', Validators.required],
      datePosted: [data?.datePosted ? new Date(data.datePosted) : '', Validators.required],
      closeDate: [data?.closeDate ? new Date(data.closeDate) : '', Validators.required]
    });
  }

  ngOnInit(): void { }

  onSubmit(): void {
    if (this.jobsForm.valid) {
      const jobData = this.jobsForm.value;

      if (this.isEditMode && jobData.id != null) {
        this.jobsService.updateJobs(jobData.id, jobData).subscribe({
          next: () => {
            this.dialogRef.close(true);
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Job record updated successfully!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
          },
          error: (error) => {
            Swal.fire({
              toast: true,
              icon: 'error',
              title: 'Failed to update job record',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
          }
        });
      } else {
        delete jobData.id;
        this.jobsService.postJobs(jobData).subscribe({
          next: () => {
          this.dialogRef.close(true);
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Job record added successfully!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
          },
          error: (error) => {
            Swal.fire({
              toast: true,
              icon: 'error',
              title: 'Failed to add job record',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
          }
        });
      }
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
