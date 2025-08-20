import { CommonModule, DatePipe } from '@angular/common';
import { AfterViewInit, Component, Inject, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Leave } from '../../model/leave';
import { LeaveService } from '../../services/leave.service';
import Swal from 'sweetalert2';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { EmployeeService } from '../../services/employee.service';
import { Employees } from '../../model/employee';
import * as XLSX from 'xlsx';
import { LeaveDetailsDialogComponent } from '../leave-details-dialog/leave-details-dialog.component';

@Component({
  selector: 'app-leave',
  standalone: true,
  imports: [
    MatIconModule,
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatDialogModule,
    DatePipe,
    MatMenuModule,
    ReactiveFormsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSelectModule
  ],
  templateUrl: './leave.component.html',
  styleUrls: ['./leave.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class LeaveComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ['no', 'employeeName', 'leaveType', 'leaveFrom', 'leaveTo', 'noOfDays', 'status', 'reason', 'action'];
  dataSource = new MatTableDataSource<Leave>();
  userRole: string = '';
  employees: Employees[] = [];
  isLoading: boolean = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    public dialog: MatDialog,
    private leaveService: LeaveService,
    private employeeService: EmployeeService,
  ) { }

  showLeaveDetails(leave: Leave): void {
    this.dialog.open(LeaveDetailsDialogComponent, {
      width: '600px',
      data: leave
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  ngOnInit(): void {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    this.userRole = user?.role || '';
    this.loadLeaves();
    this.loadEmployees();
  }

  loadLeaves(): void {
    this.isLoading = true;
    this.leaveService.getLeaves().subscribe({
      next: (leaves) => {
        this.dataSource.data = leaves.map(leave => ({
          ...leave,
          leaveFrom: new Date(leave.leaveFrom),
          leaveTo: new Date(leave.leaveTo),
          noOfDays: this.calculateDays(leave.leaveFrom, leave.leaveTo)
        }));
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading leaves:', error);
        this.isLoading = false;
        Swal.fire({
          title: "Error!",
          text: "Failed to load leaves. Please try again.",
          icon: "error",
          confirmButtonText: "OK"
        });
      }
    });
  }

  private calculateDays(from: Date, to: Date): number {
    const start = new Date(from);
    const end = new Date(to);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    const diff = Math.abs(end.getTime() - start.getTime());
    return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  }
  
  private parseDate(date: any): Date {
    if (date instanceof Date) return date;
    if (typeof date === 'string') return new Date(date);
    return new Date();
  }

  loadEmployees(): void {
    this.employeeService.getAllEmployee().subscribe({
      next: (employees) => {
        this.employees = employees;
      },
      error: (error) => {
        console.error('Error loading employees:', error);
      }
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  openAddLeaveDialog(): void {
    const dialogRef = this.dialog.open(AddLeaveDialog, {
      width: '600px',
      data: {
        employees: this.employees,
        employeeId: '',
        employeeName: '',
        leaveType: '',
        leaveFrom: new Date(),
        leaveTo: new Date(),
        noOfDays: 1,
        status: 'Pending',
        reason: '',
        note: '',
        isAdmin: this.userRole === 'admin'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.leaveService.postLeave(result).subscribe({
          next: () => {
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Leave added successfully!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
            this.loadLeaves();
          },
          error: (error) => {
            Swal.fire({
              toast: true,
              icon: 'error',
              title: 'Failed to add leave',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
          }
        });
      }
    });
  }

  onEdit(leave: Leave) {
    const dialogRef = this.dialog.open(AddLeaveDialog, {
      width: '600px',
      data: {
        employees: this.employees,
        id: leave.id,
        employeeId: leave.employeeId,
        employeeName: leave.employeeName,
        leaveType: leave.leaveType,
        leaveFrom: new Date(leave.leaveFrom),
        leaveTo: new Date(leave.leaveTo),
        noOfDays: leave.noOfDays,
        status: leave.status,
        reason: leave.reason,
        note: leave.note,
        isAdmin: this.userRole === 'admin'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.leaveService.updateLeave(leave.id, result).subscribe({
          next: () => {
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Leave updated successfully!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
            this.loadLeaves();
          },
          error: (error) => {
            Swal.fire({
              toast: true,
              icon: 'error',
              title: 'Failed to update leave',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
          }
        });
      }
    });
  }

  onDelete(leave: Leave) {
    Swal.fire({
      title: 'Are you sure?',
      text: 'You want to delete this leave record!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, Delete it! 🗑️',
      cancelButtonText: 'Cancel',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        this.leaveService.deleteLeave(leave.id).subscribe({
          next: () => {
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Leave record deleted successfully!',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
            this.loadLeaves();
          },
          error: (err) => {
            Swal.fire({
              title: 'Error!',
              text: 'Failed to delete leave record.',
              icon: 'error',
              confirmButtonText: 'OK'
            });
          }
        });
      }
    });
  }

  exportToExcel(): void {
    const exportData = this.dataSource.data.map((leave, index) => ({
      'No.': index + 1,
      'Employee ID': leave.employeeId,
      'Employee Name': leave.employeeName,
      'Leave Type': leave.leaveType,
      'From Date': new Date(leave.leaveFrom).toLocaleDateString(),
      'To Date': new Date(leave.leaveTo).toLocaleDateString(),
      'Number of Days': leave.noOfDays,
      'Status': leave.status,
      'Reason': leave.reason || 'N/A',
      'Note': leave.note || 'N/A'
    }));

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Leaves': worksheet },
      SheetNames: ['Leaves']
    };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'leaves');
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url: string = window.URL.createObjectURL(data);
    const link: HTMLAnchorElement = document.createElement('a');
    link.href = url;
    link.download = `${fileName}_export_${new Date().getTime()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => window.URL.revokeObjectURL(url), 100);
  }
}

@Component({
  selector: 'add-leave-dialog',
  template: `
    <h2 mat-dialog-title>{{data.id ? 'Edit' : 'Add'}} Leave</h2>
    
    <mat-dialog-content>
    
      <form [formGroup]="leaveForm" class="pt-3">

        <!-- employee-name -->
        <mat-form-field appearance="outline" class="w-full mb-3">
          <mat-label>Employee</mat-label>
          <mat-select formControlName="employeeId" required>
            <mat-option *ngFor="let emp of employees" [value]="emp.id">
              {{ emp.firstName }} {{ emp.lastName }}
            </mat-option>
          </mat-select>
          <mat-error *ngIf="leaveForm.get('employeeId')?.hasError('required')">
            Employee is required
          </mat-error>
        </mat-form-field>

        <!-- leave-type -->
        <mat-form-field appearance="outline" class="w-full mb-3">
          <mat-label>Leave Type</mat-label>
          <mat-select formControlName="leaveType" required>
            <mat-option value="Sick Leave">Sick Leave</mat-option>
            <mat-option value="Casual Leave">Casual Leave</mat-option>
            <mat-option value="Earned Leave">Earned Leave</mat-option>
            <mat-option value="Maternity Leave">Maternity Leave</mat-option>
            <mat-option value="Paternity Leave">Paternity Leave</mat-option>
          </mat-select>
          <mat-error *ngIf="leaveForm.get('leaveType')?.hasError('required')">
            Leave type is required
          </mat-error>
        </mat-form-field>

        
          <!-- form-date -->
          <mat-form-field appearance="outline" class="w-full mb-3">
            <mat-label>From Date</mat-label>
            <input matInput [matDatepicker]="fromPicker" formControlName="leaveFrom" required>
            <mat-datepicker-toggle matSuffix [for]="fromPicker"></mat-datepicker-toggle>
            <mat-datepicker #fromPicker></mat-datepicker>
            <mat-error *ngIf="leaveForm.get('leaveFrom')?.hasError('required')">
              From date is required
            </mat-error>
          </mat-form-field>

          <!-- to-date -->
          <mat-form-field appearance="outline" class="w-full mb-3">
            <mat-label>To Date</mat-label>
            <input matInput [matDatepicker]="toPicker" formControlName="leaveTo" required>
            <mat-datepicker-toggle matSuffix [for]="toPicker"></mat-datepicker-toggle>
            <mat-datepicker #toPicker></mat-datepicker>
            <mat-error *ngIf="leaveForm.get('leaveTo')?.hasError('required')">
              To date is required
            </mat-error>
            <mat-error *ngIf="leaveForm.hasError('dateRangeInvalid')">
              To date must be after From date
            </mat-error>
          </mat-form-field>
      
       <!-- status -->
        <mat-form-field *ngIf="isAdmin"  appearance="outline" class="w-full mb-3">
          <mat-label>Status</mat-label>
          <mat-select formControlName="status" required>
            <mat-option value="Pending">Pending</mat-option>
            <mat-option value="Approved">Approved</mat-option>
            <mat-option value="Rejected">Rejected</mat-option>
          </mat-select>
          <mat-error *ngIf="leaveForm.get('status')?.hasError('required')">
            Status is required
          </mat-error>
        </mat-form-field> 

        <!-- reason -->
        <mat-form-field appearance="outline" class="w-full mb-3">
          <mat-label>Reason</mat-label>
          <textarea matInput formControlName="reason" rows="2" required></textarea>
          <mat-error *ngIf="leaveForm.get('reason')?.hasError('required')">
            Reason is required
          </mat-error>
        </mat-form-field>

        <!-- note -->
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Note</mat-label>
          <textarea matInput formControlName="note" rows="2"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" 
        [disabled]="!leaveForm.valid" 
        [mat-dialog-close]="getLeaveData()">
        {{data.id ? 'Update' : 'Save'}}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .flex.gap-4 { 
      display: flex; 
      gap: 1rem; 
      flex-wrap: wrap;
    }
    .w-full {
      width: 100%;
    }
    @media (max-width: 600px) {
      .flex.gap-4 {
        flex-direction: column;
      }
    }
  `],
  standalone: true,
  imports: [
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSelectModule,
    CommonModule
  ]
})
export class AddLeaveDialog implements OnInit {
  leaveForm: FormGroup;
  employees: Employees[] = [];
  isAdmin: boolean = false;
  isEditMode: boolean = false;

  constructor(
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.employees = data.employees || [];
    this.isAdmin = data.isAdmin || false;
    this.isEditMode = !!data.id;

    this.leaveForm = this.fb.group({
      id: [data.id],
      employeeId: [{ value: data.employeeId, disabled: !this.isAdmin }, Validators.required],
      employeeName: [data.employeeName],
      leaveType: [data.leaveType, Validators.required],
      leaveFrom: [new Date(data.leaveFrom), Validators.required],
      leaveTo: [new Date(data.leaveTo), Validators.required],
      // noOfDays: [{ value: data.noOfDays, disabled: true }, [Validators.required, Validators.min(1)]],
      status: [{ value: data.status, disabled: !this.isAdmin && this.isEditMode || !this.isAdmin && true }, Validators.required],
      reason: [data.reason, Validators.required],
      note: [data.note]
    }, { validators: this.dateRangeValidator });
  }

  ngOnInit(): void {
    this.setupDateChangeListeners();
    this.updateDaysCount();
  }

  dateRangeValidator(group: FormGroup): { [key: string]: any } | null {
    const fromDate = group.get('leaveFrom')?.value;
    const toDate = group.get('leaveTo')?.value;

    if (fromDate && toDate && new Date(toDate) < new Date(fromDate)) {
      return { 'dateRangeInvalid': true };
    }
    return null;
  }

  setupDateChangeListeners() {
    this.leaveForm.get('leaveFrom')?.valueChanges.subscribe(() => this.updateDaysCount());
    this.leaveForm.get('leaveTo')?.valueChanges.subscribe(() => this.updateDaysCount());
  }

  updateDaysCount() {
    const leaveFrom = this.leaveForm.get('leaveFrom')?.value;
    const leaveTo = this.leaveForm.get('leaveTo')?.value;

    if (leaveFrom && leaveTo) {
      const start = new Date(leaveFrom);
      const end = new Date(leaveTo);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      this.leaveForm.patchValue({ noOfDays: diffDays }, { emitEvent: false });
    }
  }

  calculateWorkingDays(startDate: Date, endDate: Date): number {
    if (!startDate || !endDate) return 0;

    const start = new Date(startDate);
    const end = new Date(endDate);
    let count = 0;

    // Reset time parts to avoid timezone issues
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    const current = new Date(start);

    while (current <= end) {
      const day = current.getDay();
      if (day !== 0 && day !== 6) { // Skip Sunday (0) and Saturday (6)
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return count;
  }

  getLeaveData() {
    if (this.leaveForm.invalid) {
      return null;
    }

    const formValue = this.leaveForm.getRawValue();
    const selectedEmployee = this.employees.find(emp => emp.id === formValue.employeeId);

    return {
      ...formValue,
      employeeName: selectedEmployee ? `${selectedEmployee.firstName} ${selectedEmployee.lastName}` : '',
      leaveFrom: formValue.leaveFrom,
      leaveTo: formValue.leaveTo
    };
  }
}