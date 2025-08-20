import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';
import { Observable, of } from 'rxjs';
import { Leave } from '../model/leave';

@Injectable({
  providedIn: 'root'
})
export class LeaveService {

  leaveApi = 'http://localhost:3000/leave';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ){}

  getLeaves(): Observable<Leave[]>{
    const user = this.authService.getUser();
    if(user?.role === 'admin'){
      return this.http.get<Leave[]>(this.leaveApi);
    }else if (user?.role === 'employee'){
      return this.http.get<Leave[]>(`${this.leaveApi}?employeeId=${user.id}`);
    }
    return of([])
  }

  //postleave
  postLeave(data: Leave): Observable<Leave>{
    return this.http.post<Leave>(this.leaveApi, data)
  }

  //getBtId
  getLeaveById(id: number): Observable<Leave>{
    return this.http.get<Leave>(`${this.leaveApi}/${id}`);
  }

  //update
  updateLeave(id: number, leave: any): Observable<any>{
    return this.http.put(`${this.leaveApi}/${id}`, leave);
  }
 
  //delete-leave
  deleteLeave(id: number){
    return this.http.delete(`${this.leaveApi}/${id}`);
  }

  //getEmployee
  getEmployees(): Observable<any[]>{
    return this.http.get<any[]>(`${this.leaveApi}/employees`)
  }

}