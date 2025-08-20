import { Component, ViewChild, OnInit, AfterViewInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CommonModule, DatePipe } from '@angular/common';
import { Leave } from '../../model/leave';
import { LeaveService } from '../../services/leave.service';
import { EmployeeService } from '../../services/employee.service';
import { Employees } from '../../model/employee';
import { LeaveDetailsDialogComponent } from '../leave-details-dialog/leave-details-dialog.component';
import { AddLeaveDialog } from '../leave/leave.component';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx'

@Component({
  selector: 'app-myleave',
  standalone: true,
  imports: [
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    CommonModule,
    DatePipe
  ],
  templateUrl: './myleave.component.html',
  styleUrl: './myleave.component.scss'
})
export class MyleaveComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ['no', 'leaveFrom', 'leaveTo',  'noOfDays' , 'leaveType', 'status', 'reason', 'note', 'action'];
  dataSource = new MatTableDataSource<Leave>();
  employees: Employees[] = [];
  currentEmployeeId: string = '';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private leaveService: LeaveService,
    private employeeService: EmployeeService,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    this.currentEmployeeId =
      user?.employeeId || user?.userId || user?.id || '';

    if (!this.currentEmployeeId) {
      console.error('No employee ID found in user object:', user);
      Swal.fire('Error', 'Could not identify employee', 'error');
      return;
    }

    this.loadEmployees().then(() => {
      this.loadLeaves();
    }).catch(error => {
      console.error('Error loading employees:', error);
      Swal.fire('Error', 'Failed to load employee data', 'error');
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadLeaves(): void {
    this.leaveService.getLeaves().subscribe({
      next: (leaves: Leave[]) => {
        const filteredLeaves = leaves.filter(
          leave => Number(leave.employeeId) === Number(this.currentEmployeeId)
        );

         this.dataSource.data = filteredLeaves.map((leave, index) => ({
          ...leave,
          leaveFrom: new Date(leave.leaveFrom),
          leaveTo: new Date(leave.leaveTo),
          noOfDays: this.calculateDays(leave.leaveFrom, leave.leaveTo),
          no: index + 1,
          employeeName: leave.employeeName || this.getEmployeeName(leave.employeeId)
        }));
      },
      error: (error) => {
        console.error('Error loading leaves:', error);
        Swal.fire('Error', 'Failed to load leave records', 'error');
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
    if (date instanceof Date) {
      return date;
    }
    if (typeof date === 'string') {
      return new Date(date);
    }
    return new Date();
  }

  loadEmployees(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.employeeService.getAllEmployee().subscribe({
        next: (employees) => {
          this.employees = employees;
          resolve();
        },
        error: (error) => {
          console.error('Error loading employees:', error);
          reject(error);
        }
      });
    });
  }

  private getEmployeeName(employeeId: number): string {
    const employee = this.employees.find(emp => emp.id === employeeId);
    return employee ? `${employee.firstName} ${employee.lastName}` : 'Unknown';
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  showLeaveDetails(leave: Leave): void {
    this.dialog.open(LeaveDetailsDialogComponent, {
      width: '600px',
      data: leave
    });
  }

  onEdit(leave: Leave): void {
    const employee = this.employees.find(e => e.id === Number(this.currentEmployeeId));
    if (!employee) {
      Swal.fire('Error', 'Employee not found', 'error');
      return;
    }

    const dialogRef = this.dialog.open(AddLeaveDialog, {
      width: '600px',
      data: {
        employees: [employee],
        ...leave,
        leaveFrom: new Date(leave.leaveFrom),
        leaveTo: new Date(leave.leaveTo),
        isAdmin: false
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

  onDelete(leave: Leave): void {
    Swal.fire({
      title: 'Are you sure?',
      text: 'You want to delete this leave record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: 'Deleting...',
          text: 'Please wait while we delete this record.',
          allowOutsideClick: false,
          didOpen: () => Swal.showLoading()
        });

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
            console.error('Error deleting leave:', err);
            Swal.fire({
              title: 'Error!',
              text: 'Failed to delete leave record. Please try again.',
              icon: 'error',
              confirmButtonText: 'OK'
            });
          }
        });
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'Approved': return 'p-2 text-[#2B8F61] bg-[#CEDED8]';
      case 'Pending': return 'p-2 text-[#6F42C1] bg-[#DBD4E8]';
      case 'Rejected': return 'p-2 text-[#FC831D] bg-[#F0DDCE]';
      default: return '';
    }
  }

  openAddLeaveDialog(): void {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const employee = this.employees.find(e => e.id === Number(this.currentEmployeeId));

    if (!employee) {
      Swal.fire('Error', 'Employee not found', 'error');
      return;
    }

    const dialogRef = this.dialog.open(AddLeaveDialog, {
      width: '600px',
      data: {
        employees: [employee],
        employeeId: employee.id,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        leaveType: '',
        leaveFrom: new Date(),
        leaveTo: new Date(),
        status: 'Pending',
        reason: '',
        note: '',
        mode: 'add',
        isAdmin: false
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.leaveService.postLeave(result).subscribe({
          next: () => {
            Swal.fire({
              toast: true,
              icon: 'success',
              title: 'Leave added successfully',
              position: 'top',
              showConfirmButton: false,
              timer: 3000,
              timerProgressBar: true,
            });
            this.loadLeaves();
          },
          error: () => {
            Swal.fire({
              toast: true,
              icon: 'error',
              title: 'Failed to added leave',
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


  exportToExcel(): void {
      const exportData = this.dataSource.data.map((leave, index) => ({
        'No.': index + 1,
        'From Date': new Date(leave.leaveFrom).toLocaleDateString(),
        'To Date': new Date(leave.leaveTo).toLocaleDateString(),
        'Total Days': leave.noOfDays,
        'Leave Type': leave.leaveType,
        'Status': leave.status,
        'Reason': leave.reason || 'N/A',
        'Note': leave.note || 'N/A'
      }));
  
      const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  
      // Set column widths
      const wscols = [
        { wch: 5 },   // No.
        { wch: 12 },  // From Date
        { wch: 12 },  // To Date
        { wch: 5 }, //Days
        { wch: 15 },  // Leave Type
        { wch: 12 },  // Status
        { wch: 30 },  // Reason
        { wch: 30 }   // Note
      ];
      worksheet['!cols'] = wscols;
  
      // Create workbook
      const workbook: XLSX.WorkBook = {
        Sheets: { 'Leaves': worksheet },
        SheetNames: ['Leaves']
      };
  
      // Generate Excel file and download
      const excelBuffer: any = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'array'
      });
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
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 100);
  }

}