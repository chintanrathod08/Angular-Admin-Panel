import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeaveDetailsDialogComponent } from './leave-details-dialog.component';

describe('LeaveDetailsDialogComponent', () => {
  let component: LeaveDetailsDialogComponent;
  let fixture: ComponentFixture<LeaveDetailsDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LeaveDetailsDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LeaveDetailsDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
