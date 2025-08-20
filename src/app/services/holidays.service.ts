import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Holidays } from '../model/holidays';

@Injectable({
  providedIn: 'root'
})
export class HolidaysService {

   holidayApi: string = "http://localhost:3000/holidays"

  constructor(private http: HttpClient ) { }

  //post
  postHoliday(data : Holidays){
    return this.http.post<Holidays[]>(this.holidayApi, data)
  }

  //get All
  getHoliday(){
    return this.http.get<Holidays[]>(this.holidayApi)
  }

  //get holiday by id 
  getHolidayById(id: number){
    return this.http.get<Holidays>(`${this.holidayApi}/${id}`)
  } 

  //Update
  updateHoliday(id: number, data: Holidays){
    return this.http.put(`${this.holidayApi}/${id}`,data)
  }

  //delete
  deleteHoliday(id: number){
    return this.http.delete(`${this.holidayApi}/${id}`);
  }

}