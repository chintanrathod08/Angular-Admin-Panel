import { ChangeDetectionStrategy, Component, OnInit, inject, Inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TableComponent } from '../../components/table/table.component';
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  ScatterController,
  PointElement,
  LinearScale as LinearScaleScatter,
} from 'chart.js';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HolidaysService } from '../../services/holidays.service';
import { CommonModule, DatePipe } from '@angular/common';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule, MatListItem } from '@angular/material/list';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  ScatterController,
  PointElement,
  LinearScaleScatter
);

@Component({
  standalone: true,
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  imports: [
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    TableComponent,
    BaseChartDirective,
    CommonModule,
    MatDividerModule,
    MatListModule,
    MatListItem,
    DatePipe,
    MatButtonModule,
    RouterLink,
    MatDialogModule,
    MatToolbarModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  public barChartLegend = true;
  public barChartPlugins = [];
  public doughnutChartLabels: string[] = ['Download Sales', 'In-Store Sales', 'Mail-Order Sales'];
  public scatterChartDatasets: ChartConfiguration<'scatter'>['data']['datasets'] = [
    {
      data: [
        { x: 1, y: 1 },
        { x: 2, y: 3 },
        { x: 3, y: -2 },
        { x: 4, y: 4 },
        { x: 5, y: -3 },
      ],
      label: 'Series A',
      backgroundColor: 'rgba(255, 99, 132, 0.7)',
      pointRadius: 10,
    },
  ];

  upcomingHolidays: any[] = [];
  allHolidays: any[] = [];
  isLoading = false;

  constructor(
    private route: ActivatedRoute,
    private holidayService: HolidaysService,
    private router: Router
  ) { }

  // Chart configurations
  public barChartData: ChartConfiguration<'bar'>['data'] = {
    labels: ['2006', '2007', '2008', '2009', '2010', '2011', '2012'],
    datasets: [
      {
        data: [65, 59, 80, 81, 56, 55, 40],
        label: 'Series A',
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        hoverBackgroundColor: 'rgba(54, 162, 235, 0.9)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
      },
      {
        data: [28, 48, 40, 19, 86, 27, 90],
        label: 'Series B',
        backgroundColor: 'rgba(255, 99, 132, 0.6)',
        hoverBackgroundColor: 'rgba(255, 99, 132, 0.9)',
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 1,
      },
    ],
  };

  public barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    plugins: {
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(0,0,0,0.7)',
        titleColor: '#fff',
        bodyColor: '#fff'
      },
      legend: {
        display: true,
        labels: {
          color: '#333',
          font: {
            size: 12
          }
        }
      }
    },
    interaction: {
      mode: 'index',
      intersect: false
    },
    hover: {
      mode: 'nearest',
      intersect: true
    },
    scales: {
      x: {
        ticks: {
          color: '#333'
        }
      },
      y: {
        beginAtZero: true,
        ticks: {
          color: '#333'
        }
      }
    }
  };

  public doughnutChartDatasets: ChartConfiguration<'doughnut'>['data']['datasets'] = [
    {
      data: [350, 450, 100],
      label: 'Series A',
      backgroundColor: [
        'rgba(255, 99, 132, 0.7)',
        'rgba(54, 162, 235, 0.7)',
        'rgba(255, 206, 86, 0.7)',
      ],
      borderColor: 'rgba(255, 255, 255, 1)',
      borderWidth: 2,
    },
    {
      data: [50, 150, 120],
      label: 'Series B',
      backgroundColor: [
        'rgba(75, 192, 192, 0.7)',
        'rgba(153, 102, 255, 0.7)',
        'rgba(255, 159, 64, 0.7)',
      ],
      borderColor: 'rgba(255, 255, 255, 1)',
      borderWidth: 2,
    },
  ];

  public doughnutChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: false,
  };

  public scatterChartOptions: ChartConfiguration<'scatter'>['options'] = {
    responsive: false,
  };

  // Holiday functions
  isToday(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  }

  ngOnInit(): void {
    this.loadUpcomingHolidays();
  }

  loadUpcomingHolidays(): void {
    this.isLoading = true;
    this.holidayService.getHoliday().subscribe({
      next: (holidays) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        this.allHolidays = holidays.map(holiday => ({
          ...holiday,
          holidayDate: new Date(holiday.holidayDate)
        }));

        this.upcomingHolidays = this.allHolidays
          .filter(holiday => holiday.holidayDate >= today)
          .sort((a, b) => a.holidayDate.getTime() - b.holidayDate.getTime())
          .slice(0, 3);

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading holidays:', error);
        this.isLoading = false;
      }
    });
  }

  readonly dialog = inject(MatDialog);

  openHolidaysDialog(): void {
    this.dialog.open(HolidaysListDialog, {
      width: '800px',
      data: { holidays: this.allHolidays }
    });
  }
}

@Component({
  selector: 'holidays-list-dialog',
  template: `
    <div class="holiday-dialog-container">
    
    <mat-toolbar color="primary">
        <span>All Holidays</span>
        <span class="spacer"></span>
        <button mat-icon-button (click)="onClose()">
          <mat-icon>close</mat-icon>
        </button>
      </mat-toolbar>
      
      <div class="dialog-content overflow-auto">
        <table mat-table [dataSource]="dataSource" class="mat-elevation-z8">
          <!-- No. Column -->
          <ng-container matColumnDef="no">
            <th mat-header-cell *matHeaderCellDef>No.</th>
            <td mat-cell *matCellDef="let element; let i = index">{{i + 1}}</td>
          </ng-container>
          
          <!-- Name Column -->
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Holiday Name</th>
            <td mat-cell *matCellDef="let element">{{element.holidayName}}</td>
          </ng-container>
          
          <!-- Date Column -->
          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Date</th>
            <td mat-cell *matCellDef="let element">{{element.holidayDate | date:'mediumDate'}}</td>
          </ng-container>
          
          <!-- Details Column -->
          <ng-container matColumnDef="details">
            <th mat-header-cell *matHeaderCellDef>Details</th>
            <td mat-cell *matCellDef="let element">{{element.holidayDetails || '-'}}</td>
          </ng-container>
          
          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .holiday-dialog-container {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .dialog-content {
      padding: 20px;
      overflow: auto;
      flex: 1;
    }
    .spacer {
      flex: 1 1 auto;
    }
    table {
      width: 100%;
    }
  `],
  standalone: true,
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatTableModule,
    MatToolbarModule,
    MatIconModule,
    DatePipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HolidaysListDialog {
  displayedColumns: string[] = ['no', 'name', 'date', 'details'];
  dataSource: any[] = [];

  constructor(
    public dialogRef: MatDialogRef<HolidaysListDialog>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.dataSource = data.holidays;
  }

  onClose(): void {
    this.dialogRef.close();
  }
}