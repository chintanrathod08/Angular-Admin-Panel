export interface Leave{
    id: number;
    employeeId: number;
    employeeName?: string;
    leaveType: string;
    leaveFrom: Date;
    leaveTo: Date;
    noOfDays: number;
    status: string;
    reason: string;
    note: string;
}   