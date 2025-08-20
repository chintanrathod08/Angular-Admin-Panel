import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Inject, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Client } from '../../model/client';
import { ClientService } from '../../services/client.service';
import { ClientDetailsDialogComponent } from '../client-details-dialog/client-details-dialog.component';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-client',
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
    ReactiveFormsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSelectModule,
  ],
  templateUrl: './client.component.html',
  styleUrls: ['./client.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class ClientComponent implements OnInit, AfterViewInit {
  
  displayedColumns: string[] = ['no', 'clientName', 'mobile', 'email', 'companyName', 'contactPerson', 'status', 'action'];
  dataSource = new MatTableDataSource<Client>();
  isLoading: boolean = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    public dialog: MatDialog,
    private clientService: ClientService,
  ) { }

  showClientDetails(client: Client): void {
    this.dialog.open(ClientDetailsDialogComponent, {
      width: '600px',
      data: client
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  ngOnInit(): void {
    this.loadClients();
  }

  loadClients(): void {
    this.isLoading = true;
    this.clientService.getAllClients().subscribe({
      next: (clients) => {
        this.dataSource.data = clients;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading clients:', error);
        this.isLoading = false;
      }
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  openAddClientDialog(): void {
    const dialogRef = this.dialog.open(AddClientDialogComponent, {
      width: '600px',
      data: {} as Client
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadClients();
      }
    });
  }

  onEdit(client: Client): void {
    const dialogRef = this.dialog.open(AddClientDialogComponent, {
      width: '600px',
      data: client
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadClients();
      }
    });
  }

  onDelete(client: Client): void {
    Swal.fire({
          title: 'Are you sure?',
          text: `You want to delete this Client record! ${client.clientName}`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#d33',
          cancelButtonColor: '#3085d6',
          confirmButtonText: 'Yes, Delete it! 🗑️',
          cancelButtonText: 'Cancel',
          reverseButtons: true
        }).then((result) => {
          if (result.isConfirmed) {
            this.clientService.deleteClient(client.id).subscribe({
              next: () => {
                Swal.fire({
                  toast: true,
                  icon: 'success',
                  title: 'Client record deleted successfully!',
                  position: 'top',
                  showConfirmButton: false,
                  timer: 3000,
                  timerProgressBar: true,
                });
                this.loadClients();
              },
              error: (err) => {
                Swal.fire({
                  title: 'Error!',
                  text: 'Failed to delete client record.',
                  icon: 'error',
                  confirmButtonText: 'OK'
                });
              }
            });
          }
        });
  }

  exportToExcel(): void {
    const exportData = this.dataSource.data.map((client, index) => ({
      'No.': index + 1,
      'Client Name': client.clientName,
      'Mobile': client.mobile,
      'Email': client.email,
      'Company Name': client.companyName,
      'Contact Person': client.contactPerson,
      'Status': client.status
    }));

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Clients': worksheet },
      SheetNames: ['Clients']
    };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'clients');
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
  selector: 'add-client-dialog',
  template: `
    <h2 mat-dialog-title>{{ isEditMode ? 'Edit Client' : 'Add New Client' }}</h2>
   
    <mat-dialog-content>
   
     <form [formGroup]="clientForm" class="grid grid-cols-1 gap-4">
     
        <!-- Client Name -->
        <mat-form-field appearance="outline" class="mt-1" >
          <mat-label>Client Name</mat-label>
          <input matInput formControlName="clientName" required>
          <mat-icon matSuffix>face</mat-icon>
          <mat-error *ngIf="clientForm.get('clientName')?.hasError('required')">
              Client Name is required
          </mat-error>
        </mat-form-field>
        
        <!-- Mobile -->
        <mat-form-field appearance="outline">
          <mat-label>Mobile</mat-label>
          <input matInput type="number" formControlName="mobile" required >
          <mat-icon matSuffix>call</mat-icon>
          <mat-error *ngIf="clientForm.get('mobile')?.hasError('required')">
              Mobile is required
          </mat-error>
        </mat-form-field>
        
        <!-- Email -->
        <mat-form-field appearance="outline">
          <mat-label>Emial</mat-label>
          <input matInput type="email" formControlName="email" required>
          <mat-icon matSuffix>mail_outline</mat-icon>
          <mat-error *ngIf="clientForm.get('email')?.hasError('required')">
              Email is required
          </mat-error>
        </mat-form-field>

        <!-- Comapny Name -->
        <mat-form-field appearance="outline">
          <mat-label>Company Name</mat-label>
          <input matInput formControlName="companyName" required>
          <mat-icon matSuffix>location_city</mat-icon>
          <mat-error *ngIf="clientForm.get('companyName')?.hasError('required')">
              Company Name is required
          </mat-error>
        </mat-form-field>

        <!-- currency -->
        <mat-form-field  appearance="outline" class="w-full">
          <mat-label>Currency</mat-label>
          <mat-select formControlName="currency" required>
            <mat-option value="Euro">Euro</mat-option>
            <mat-option value="Rupees">Rupees</mat-option>
            <mat-option value="Dollar">Dollar</mat-option>
            <mat-option value="Pound">Pound</mat-option>
          </mat-select>
          <mat-error *ngIf="clientForm.get('currency')?.hasError('required')">
              Please enter a currency
          </mat-error>
        </mat-form-field> 

        <!-- Billing Method -->
        <mat-form-field appearance="outline">
          <mat-label>Billing Method</mat-label>
          <input matInput formControlName="billingMethod" required>
          <mat-icon matSuffix>receipt</mat-icon>
          <mat-error *ngIf="clientForm.get('billingMethod')?.hasError('required')">
               Please enter a billing method
          </mat-error>
        </mat-form-field>

        <!-- Contact Person -->
        <mat-form-field appearance="outline">
          <mat-label>Contact Person</mat-label>
          <input matInput formControlName="contactPerson" required>
          <mat-icon matSuffix>person_outline</mat-icon>
          <mat-error *ngIf="clientForm.get('contactPerson')?.hasError('required')">
               Contact phone is required
          </mat-error>
        </mat-form-field>

        <!-- status -->
        <mat-form-field  appearance="outline" class="w-full">
          <mat-label>Status</mat-label>
          <mat-select formControlName="status" required>
            <mat-option value="Active">Active</mat-option>
            <mat-option value="InActive">InActive</mat-option>
          </mat-select>
        </mat-form-field> 
        
         <!-- Contract Document -->
        <mat-form-field appearance="outline">
          <mat-label>Contract Document</mat-label>
          <input matInput formControlName="contractDocument" required>
          <mat-icon matSuffix> attach_file</mat-icon>
        </mat-form-field>
        
         <!-- Address -->
        <mat-form-field appearance="outline">
          <mat-label>Address</mat-label>
          <input matInput formControlName="address" required>
          <mat-icon matSuffix>room</mat-icon>
        </mat-form-field>

        <!-- Note -->
        <mat-form-field appearance="outline">
          <mat-label>Note</mat-label>
          <textarea matInput formControlName="note" rows="3"></textarea>
          <mat-icon matSuffix > notes</mat-icon>
        </mat-form-field>
   
      </form>
   
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancel</button>
      <button mat-raised-button color="primary" (click)="onSubmit()">
        {{ isEditMode ? 'Update' : 'Save' }}
      </button>
    </mat-dialog-actions>
  `,
  standalone: true,
  styles: [`
    .w-full { width: 100%; }
    .grid { display: grid; gap: 1rem; }
  `],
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
  ]
})
export class AddClientDialogComponent implements OnInit {
  clientForm: FormGroup;
  isEditMode = false;

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    public dialogRef: MatDialogRef<AddClientDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: Client
  ) {
    this.isEditMode = !!data.id;
    this.clientForm = this.fb.group({
      id: [data.id || 0],
      clientName: [data.clientName || ''],
      mobile: [data.mobile || ''],
      email: [data.email || ''],
      companyName: [data.companyName || ''],
      currency: [data.currency || ''],
      billingMethod: [data.billingMethod || ''],
      contactPerson: [data.contactPerson || ''],
      status: [data.status || ''],
      contractDocument: [data.contractDocument || ''],
      address: [data.address || ''],
      note: [data.note || '']
    });
  }

  ngOnInit(): void { }

  onSubmit(): void {
    if (this.clientForm.valid) {
      const clientData = this.clientForm.value;
      if (this.isEditMode) {
        this.clientService.updateClient(clientData.id, clientData).subscribe({
          next: () => this.dialogRef.close(true),
          error: (error) => console.error('Error updating client:', error)
        });
      } else {
        this.clientService.createClient(clientData).subscribe({
          next: () => this.dialogRef.close(true),
          error: (error) => console.error('Error adding client:', error)
        });
      }
    }
  }


  onCancel(): void {
    this.dialogRef.close();
  }
}
