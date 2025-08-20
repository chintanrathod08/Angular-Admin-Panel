import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Jobs } from '../model/jobs';

@Injectable({
  providedIn: 'root'
})
export class JobsService {

 private jobsApi = 'http://localhost:3000/jobs';  

  constructor(private http: HttpClient) {}

  getAllJobs(): Observable<Jobs[]> {
    return this.http.get<Jobs[]>(this.jobsApi);
  }

  getJobsById(id: number): Observable<Jobs> {
    return this.http.get<Jobs>(`${this.jobsApi}/${id}`);
  }

  postJobs(job: Jobs): Observable<Jobs> {
    return this.http.post<Jobs>(this.jobsApi, job);
  }

  updateJobs(id: number, job: Jobs): Observable<Jobs> {
    return this.http.put<Jobs>(`${this.jobsApi}/${id}`, job);
  }

  deleteJobs(id: number): Observable<void> {
    return this.http.delete<void>(`${this.jobsApi}/${id}`);
  }
}