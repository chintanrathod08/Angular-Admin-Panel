import {
  AfterViewInit,
  Component,
  OnInit,
  QueryList,
  ViewChildren
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
  ReactiveFormsModule,
  FormsModule
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { TaskService } from '../../services/task.service';
import { Tasks } from '../../model/tasks';
import { Employees } from '../../model/employee';
import { EmployeeService } from '../../services/employee.service';
import {
  MatFormField,
  MatFormFieldModule
} from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { NgClass, NgIf, NgFor } from '@angular/common';

@Component({
  selector: 'app-task',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    NgClass,
    NgIf,
    NgFor
  ],
  templateUrl: './task.component.html',
  styleUrls: ['./task.component.scss']
})
export class TaskComponent implements OnInit, AfterViewInit {
  @ViewChildren(MatFormField) matFormFields!: QueryList<MatFormField>;

  addTaskForm!: FormGroup;
  taskRecord: Tasks[] = [];
  employees: Employees[] = [];
  priorityList = ['Low', 'Normal', 'High'];
  isTaskMenuOpen = false;
  isEditMode = false;
  editId: number | null = null;
  formSubmitted = false;
  searchText = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private taskService: TaskService,
    private employeeService: EmployeeService
  ) { }

  ngOnInit(): void {
    this.initializeForm();
    this.getTaskList();
    this.loadEmployees();
    this.handleEditMode();
  }

  ngAfterViewInit(): void {
    this.updateMaterialFormFieldAppearance();
  }

  initializeForm(): void {
    this.addTaskForm = this.fb.group({
      title: ['', Validators.required],
      assignedTo: ['', Validators.required],
      assignedName: [''],
      clientname: ['', Validators.required],
      priority: ['', Validators.required],
      taskdate: ['', Validators.required],
      duedate: ['', [Validators.required, this.validateDueDate.bind(this)]],
      eventdetails: ['', Validators.required],
      completed: [false]
    });
  }

  validateDueDate(control: AbstractControl): ValidationErrors | null {
    const taskDate = this.addTaskForm?.get('taskdate')?.value;
    const dueDate = control.value;
    if (!taskDate || !dueDate) return null;
    return new Date(dueDate) < new Date(taskDate)
      ? { invalidDueDate: true }
      : null;
  }

  loadEmployees(): void {
    this.employeeService.getAllEmployee().subscribe((employees) => {
      this.employees = employees;
    });
  }

  getTaskList(): void {
    this.taskService.getTasks().subscribe((data) => {
      this.taskRecord = data.map((task) => ({
        ...task,
        completed: task.completed ?? false,
        taskdate: this.formatDate(task.taskdate),
        duedate: this.formatDate(task.duedate)
      }));
    });
  }

  handleEditMode(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['editId']) {
        this.isEditMode = true;
        this.editId = +params['editId'];
        this.taskService.getTaskById(this.editId).subscribe((task) => {
          this.addTaskForm.patchValue({
            ...task,
            taskdate: this.parseDate(task.taskdate),
            duedate: this.parseDate(task.duedate)
          });
          this.toggleTaskMenu(true);
        });
      }
    });
  }

  onSubmit(): void {
    this.formSubmitted = true;
    if (this.addTaskForm.invalid) {
      this.addTaskForm.markAllAsTouched();
      this.showError('Please fill all required fields.');
      return;
    }

    const formData = this.prepareFormData();
    const request$ = this.isEditMode && this.editId !== null
      ? this.taskService.updateTask(this.editId, formData)
      : this.taskService.postData(formData);

    request$.subscribe({
      next: () => this.handleSuccess(),
      error: (err) => this.handleError(err)
    });
  }

  showError(message: string): void {
    Swal.fire({
      toast: true,
      icon: 'error',
      title: message,
      position: 'top',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
    });
  }

  prepareFormData(): Tasks {
    const emp = this.employees.find(e => e.id === this.addTaskForm.value.assignedTo);
    return {
      ...this.addTaskForm.value,
      assignedName: emp ? `${emp.firstName} ${emp.lastName}` : '',
      taskdate: this.formatDate(this.addTaskForm.value.taskdate),
      duedate: this.formatDate(this.addTaskForm.value.duedate)
    };
  }

  handleSuccess(): void {
    Swal.fire({
      toast: true,
      icon: 'success',
      title: this.isEditMode ? 'Task updated!' : 'Task added!',
      position: 'top',
      showConfirmButton: false,
      timer: 3000
    });

    this.getTaskList();

    // ✅ Don't reset edit state here — move it to toggleTaskMenu
    this.addTaskForm.reset();
    this.formSubmitted = false;

    // Close task menu AFTER update is successful
    this.toggleTaskMenu(); // Don't pass false here
  }

  handleError(error: any): void {
    console.error('Error:', error);
    Swal.fire('Error!', 'Something went wrong.', 'error');
  }

  toggleTaskMenu(forceOpen: boolean = false): void {
    this.isTaskMenuOpen = forceOpen || !this.isTaskMenuOpen;

    if (!this.isTaskMenuOpen) {
      // ✅ Clear edit mode only when we're closing the form
      this.isEditMode = false;
      this.editId = null;
      this.addTaskForm.reset();
      this.formSubmitted = false;
    }

    setTimeout(() => this.updateMaterialFormFieldAppearance());
  }


  onEdit(id: number): void {
    this.taskService.getTaskById(id).subscribe((task) => {
      this.isEditMode = true;
      this.editId = id;

      this.addTaskForm.patchValue({
        ...task,
        taskdate: this.parseDate(task.taskdate),
        duedate: this.parseDate(task.duedate)
      });
      this.toggleTaskMenu(true);
    });
  }

  onDelete(id: number): void {
    Swal.fire({
      title: 'Are you sure?',
      text: 'This action cannot be undone!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!'
    }).then((result) => {
      if (result.isConfirmed) {
        this.taskService.deleteTask(id).subscribe(() => {
          Swal.fire('Deleted!', 'Task has been deleted.', 'success');
          this.getTaskList();
        });
      }
    });
  }

  onView(id: number): void {
    this.router.navigate(['viewtask', id]);
  }

  toggleCompletion(task: Tasks): void {
    task.completed = !task.completed;
    const updatedTask = {
      ...task,
      taskdate: this.formatDate(task.taskdate),
      duedate: this.formatDate(task.duedate)
    };
    this.taskService.updateTask(task.id!, updatedTask).subscribe(() => {
      this.getTaskList();
    });
  }

  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'Low': return 'text-green-500';
      case 'Normal': return 'text-blue-500';
      case 'High': return 'text-red-500';
      default: return '';
    }
  }

  getPriorityIcon(priority: string): string {
    switch (priority) {
      case 'Low': return 'arrow_downward';
      case 'Normal': return 'remove';
      case 'High': return 'arrow_upward';
      default: return '';
    }
  }

  updateMaterialFormFieldAppearance(): void {
    this.matFormFields?.forEach(field => {
      (field as any)._elementRef.nativeElement.classList.remove('mat-form-field-appearance-outline');
    });
  }

  get filteredRecords(): Tasks[] {
    if (!this.searchText) return this.taskRecord;
    const normalize = (val: string) => val.toLowerCase().replace(/\s+/g, '');
    const search = normalize(this.searchText);
    return this.taskRecord.filter(record =>
      normalize(record.title).includes(search) ||
      normalize(record.priority).includes(search) ||
      (record.assignedName && normalize(record.assignedName).includes(search))
    );
  }

  get totalTasks(): number {
    return this.taskRecord.length;
  }

  get completedTasks(): number {
    return this.taskRecord.filter(task => task.completed).length;
  }

  sortByPriority(priority: 'High' | 'Normal' | 'Low'): void {
    const priorityOrder: Record<string, number> = { High: 3, Normal: 2, Low: 1 };
    const isAsc = priority === 'Low';
    this.taskRecord = [...this.taskRecord].sort((a, b) =>
      isAsc
        ? priorityOrder[a.priority] - priorityOrder[b.priority]
        : priorityOrder[b.priority] - priorityOrder[a.priority]
    );
  }

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return '';
    const d = new Date(date);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d
      .getDate()
      .toString()
      .padStart(2, '0')}`;
  }

  parseDate(date: string | Date): Date {
    return new Date(date);
  }
}
