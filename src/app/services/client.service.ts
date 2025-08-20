import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Client } from '../model/client';

@Injectable({
  providedIn: 'root'
})
export class ClientService {
  
  private clientApi = 'http://localhost:3000/client';

  constructor(private http: HttpClient) {}

  // Get all clients
  getAllClients(): Observable<Client[]> {
    return this.http.get<Client[]>(this.clientApi);
  }

  // Get single client by ID
  getClientById(id: number): Observable<Client> {
    return this.http.get<Client>(`${this.clientApi}/${id}`);
  }

  // Create new client
  createClient(client: Client): Observable<Client> {
    return this.http.post<Client>(this.clientApi, client);
  }

  // Update existing client
  updateClient(id: number, client: Client): Observable<Client> {
    return this.http.put<Client>(`${this.clientApi}/${id}`, client);
  }

  // Delete client
  deleteClient(id: number): Observable<void> {
    return this.http.delete<void>(`${this.clientApi}/${id}`);
  }

  // Alternative method names if you prefer (keeping your original naming)
  postClient(data: Client): Observable<Client> {
    return this.createClient(data);
  }
}